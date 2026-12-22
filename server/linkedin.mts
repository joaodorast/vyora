export type Config={clientId:string,clientSecret:string,redirectUri:string}
export type Session={author:string,accessToken:string,expiresAt:number}
type Result={state:'published',remoteId:string}|{state:'failed'|'uncertain',status?:number,remoteId?:never}
type Send=(url:string,opts:RequestInit)=>Promise<Response>
// Adaptador exclusivo do servidor. O estado deve residir em armazenamento transacional.
export function authorize({clientId,redirectUri}:Config,state:string){
  if(!clientId || !state || state.length<32 || new URL(redirectUri).protocol!=='https:') throw Error('Configuração OAuth inválida')
  const url=new URL('https://www.linkedin.com/oauth/v2/authorization')
  url.search=new URLSearchParams({response_type:'code',client_id:clientId,redirect_uri:redirectUri,state,scope:'openid profile w_member_social'}).toString()
  return url.href
}

export async function connect(config:Config,{state,code}:{state:string,code:string},consume:(s:string)=>boolean|Promise<boolean>,request:Send=fetch){
  if(!state||!code||!config.clientSecret||!await consume(state)) throw Error('Autorização inválida ou expirada')
  const res=await request('https://www.linkedin.com/oauth/v2/accessToken',{
    method:'POST',redirect:'error',body:new URLSearchParams({grant_type:'authorization_code',code,
      client_id:config.clientId,client_secret:config.clientSecret,redirect_uri:config.redirectUri})
  })
  if(!res.ok) throw Error('Falha na autorização')
  const {access_token,expires_in}=await res.json()
  if(!access_token||!Number.isFinite(expires_in)||expires_in<=0) throw Error('Resposta OAuth inválida')
  const profile=await request('https://api.linkedin.com/v2/userinfo',{
    redirect:'error',headers:{Authorization:'Bearer '+access_token}
  })
  if(!profile.ok) throw Error('Perfil indisponível')
  const {sub,name}=await profile.json()
  if(!sub||!/^[a-zA-Z0-9_-]+$/.test(sub)) throw Error('Identidade inválida')
  return {author:'urn:li:person:'+sub,name,accessToken:access_token,expiresAt:Date.now()+expires_in*1000}
}

export async function publish(connection:Session,version:string,body:string,image:string|null,request:Send=fetch):Promise<Result>{
  const {author,accessToken,expiresAt}=connection
  if(!accessToken||!(expiresAt>Date.now())||!/^urn:li:person:[\w-]+$/.test(author)) throw Error('Reconecte o perfil')
  if(!/^\d{6}$/.test(version)||!body.trim()||Array.from(body).length>3000) throw Error('Parâmetros inválidos')
  if(image&&!/^urn:li:image:[\w-]+$/.test(image)) throw Error('Imagem inválida')
  const payload:Record<string,unknown>={author,commentary:body,visibility:'PUBLIC',distribution:{feedDistribution:'MAIN_FEED',
    targetEntities:[],thirdPartyDistributionChannels:[]},lifecycleState:'PUBLISHED',isReshareDisabledByAuthor:false}
  if(image) payload.content={media:{id:image}}
  try{
    const res=await request('https://api.linkedin.com/rest/posts',{method:'POST',redirect:'error',
      headers:{Authorization:'Bearer '+accessToken,'LinkedIn-Version':version,'X-Restli-Protocol-Version':'2.0.0',
        'Content-Type':'application/json'},body:JSON.stringify(payload)})
    const remoteId=res.headers.get('x-restli-id')
    if(res.status===201&&remoteId) return {state:'published',remoteId}
    return {state:[400,401,403,422].includes(res.status)?'failed':'uncertain',status:res.status}
  }catch{return {state:'uncertain'}}
}
