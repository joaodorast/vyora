import {suggest} from './caption.mts'
type Runtime={GEMINI_KEY?:string,GEMINI_MODEL?:string,SUPABASE_URL:string,SUPABASE_ANON_KEY:string,SUPABASE_SERVICE_KEY:string,LINKEDIN_ID:string,
  LINKEDIN_SECRET:string,LINKEDIN_CALLBACK:string,WEB_ORIGIN:string,ENABLE_PUBLISH?:string,VAULT_KEY:string,LINKEDIN_VERSION:string}
type Job={id:string,owner_id:string,body:string}
type Profile={author:string,sealed:string,expires_at:string}
type Calls={reserve_caption:boolean,claim_post:Job[],delivery_profile:Profile[],finish_post:string[],user:{id:string},begin_linkedin:string,
  consume_linkedin:string[],link_linkedin:string,unlink_linkedin:null}
type Rpc=<K extends keyof Calls>(name:K,args?:Record<string,unknown>)=>Promise<Calls[K]>
import {authorize,connect,publish} from './linkedin.mts'

const encode = (s:string)=>new TextEncoder().encode(s)
const from64 = (s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
export async function vault(key:string,actor:string,author:string,value:string,open=false){
  const raw=from64(key)
  if(raw.length!==32) throw Error('Chave inválida')
  const secret=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
  const data=open?from64(value):encode(value)
  const iv=open?data.slice(0,12):crypto.getRandomValues(new Uint8Array(12))
  const params={name:'AES-GCM',iv,additionalData:encode(JSON.stringify([actor,author]))}
  if(open) return new TextDecoder().decode(await crypto.subtle.decrypt(params,secret,data.slice(12)))
  const encrypted=await crypto.subtle.encrypt(params,secret,data)
  return btoa(String.fromCharCode(...iv,...new Uint8Array(encrypted)))
}

function database(env:Runtime,bearer?:string):Rpc{
  const url=new URL(env.SUPABASE_URL)
  if(url.protocol!=='https:') throw Error('Origem inválida')
  const key=bearer?env.SUPABASE_ANON_KEY:env.SUPABASE_SERVICE_KEY
  return async (name,args={})=>{
    const user=name==='user'
    const response=await fetch(new URL(user?'/auth/v1/user':'/rest/v1/rpc/'+name,url),{
      method:user?'GET':'POST',headers:{apikey:key,Authorization:bearer||'Bearer '+key,'Content-Type':'application/json'},
      redirect:'error',signal:AbortSignal.timeout(12000),body:user?undefined:JSON.stringify(args)
    })
    if(!response.ok) throw Error('Operação recusada')
    return response.status===204?null:response.json()
  }
}

export async function deliver(rpc:Rpc,env:Pick<Runtime,"VAULT_KEY"|"LINKEDIN_VERSION">,request:typeof fetch=fetch){
  const [job]=await rpc('claim_post')
  if(!job) return false
  let outcome='failed',receipt=null
  const [profile]=await rpc('delivery_profile',{target:job.id})
  if(profile){
    const {author,sealed,expires_at}=profile
    const accessToken=await vault(env.VAULT_KEY,job.owner_id,author,sealed,true)
    const session={accessToken,author,expiresAt:Date.parse(expires_at)}
    const result=await publish(session,env.LINKEDIN_VERSION,job.body,null,request)
    outcome=result.state
    receipt=result.remoteId??null
  }
  const saved=await rpc('finish_post',{target:job.id,outcome,receipt})
  if(saved.length!==1) throw Error('Conciliação necessária')
  return true
}

function reply(data:unknown,status=200,origin=''){
  return Response.json(data,{status,headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':origin,
    'Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'POST,OPTIONS','Vary':'Origin'}})
}
export default {
  async fetch(req:Request,env:Runtime){
    const origin=req.headers.get('Origin')
    if(origin&&origin!==env.WEB_ORIGIN) return reply({},403)
    if(req.method==='OPTIONS') return reply({},200,origin||'')
    if(req.method!=='POST') return reply({},405)
    const bearer=req.headers.get('Authorization')
    if(!bearer?.startsWith('Bearer ')) return reply({},401,origin||'')
    const user=database(env,bearer)
    const admin=database(env)
    const config={clientId:env.LINKEDIN_ID,clientSecret:env.LINKEDIN_SECRET,redirectUri:env.LINKEDIN_CALLBACK}
    try{
      const {id:actor}=await user('user')
      if(!actor) return reply({},401,origin||'')
      const path=new URL(req.url).pathname
      if(path==='/caption'){
        if(!env.GEMINI_KEY||!env.GEMINI_MODEL)return reply({},503,origin||'')
        if(!req.body||!req.headers.get('content-type')?.startsWith('application/json'))return reply({},400,origin||'')
        const reader=req.body.getReader()
        const decoder=new TextDecoder()
        let size=0,raw=''
        while(true){
          const {done,value}=await reader.read()
          if(done)break
          size+=value.length
          if(size>20000){await reader.cancel();return reply({},413,origin||'')}
          raw+=decoder.decode(value,{stream:true})
        }
        const {brief}=JSON.parse(raw+decoder.decode())
        const result=await suggest(brief,env.GEMINI_MODEL,env.GEMINI_KEY,()=>admin('reserve_caption',{actor}))
        return reply({text:result.text},result.status,origin||'')
      }
      if(path==='/linkedin/start'){
        const state=await user('begin_linkedin')
        return reply({url:authorize(config,state)},200,origin||'')
      }
      if(path==='/linkedin/finish'){
        const input=await req.json()
        const connection=await connect(config,input,async ticket=>{
          const rows=await admin('consume_linkedin',{ticket,actor})
          return rows.length===1&&rows[0]===actor
        })
        const {author,name,accessToken,expiresAt}=connection
        const envelope=await vault(env.VAULT_KEY,actor,author,accessToken)
        await admin('link_linkedin',{actor,profile:author,envelope,expiry:new Date(expiresAt).toISOString()})
        return reply({author,name,expiresAt},200,origin||'')
      }
      if(path==='/linkedin/disconnect'){
        await user('unlink_linkedin')
        return reply({disconnected:true},200,origin||'')
      }
      return reply({},404,origin||'')
    }catch{return reply({error:'Não foi possível concluir a conexão.'},400,origin||'')}
  },
  async scheduled(event:unknown,env:Runtime){
    if(env.ENABLE_PUBLISH!=='true') return
    const rpc=database(env)
    for(let i=0;i<5;i++){
      if(!await deliver(rpc,env,(url,init)=>fetch(url,{...init,signal:AbortSignal.timeout(15000)}))) break
    }
  }
}
