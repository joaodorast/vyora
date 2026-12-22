import test from 'node:test'
import assert from 'node:assert/strict'
import {authorize,connect,publish} from '../server/linkedin.mts'

test('consome estado uma vez e preserva a identidade retornada pelo provedor',async()=>{
  const config={clientId:'teste',clientSecret:'teste',redirectUri:'https://example.invalid/callback'}
  const params={state:crypto.randomUUID(),code:'teste'}
  const pending=new Set<string>([params.state])
  const consume=(s:string)=>pending.delete(s)
  assert.equal(new URL(authorize(config,params.state)).searchParams.get('state'),params.state)
  const request=async (url:string)=>Response.json(url.endsWith('userinfo')?{sub:'perfil'}:{access_token:'teste',expires_in:600})
  const session=await connect(config,params,consume,request)
  await assert.rejects(connect(config,params,consume,request))
  const post=(fn:(url:string,opts:RequestInit)=>Promise<Response>)=>publish(session,'202604','Legenda','urn:li:image:foto',fn)
  const result=await post(async(url,opts)=>{
    const payload=JSON.parse(String(opts.body))
    assert.equal(payload.author,'urn:li:person:perfil')
    assert.equal(payload.content.media.id,'urn:li:image:foto')
    return new Response(null,{status:201,headers:{'x-restli-id':'urn:li:share:123'}})
  })
  assert.equal(result.remoteId,'urn:li:share:123')
  assert.equal((await post(async()=>new Response(null,{status:201}))).state,'uncertain')
  assert.equal((await post(async()=>{throw Error()})).state,'uncertain')
  assert.equal((await post(async()=>new Response(null,{status:403}))).state,'failed')
})
