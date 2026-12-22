import assert from 'node:assert/strict'
import test from 'node:test'
import worker,{deliver,vault} from '../server/worker.mts'

test('cifra e vincula a autorização ao titular e ao perfil',async()=>{
  const key=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
  const sealed=await vault(key,'a','p','credencial de teste')
  assert.equal(await vault(key,'a','p',sealed,true),'credencial de teste')
  await assert.rejects(vault(key,'b','p',sealed,true))
  await assert.rejects(vault(key,'a','q',sealed,true))
})
test('não chama a rede sem perfil e registra o identificador apenas com confirmação',async()=>{
  const env={VAULT_KEY:btoa('a'.repeat(32)),LINKEDIN_VERSION:'202604'}
  const author='urn:li:person:teste'
  const sealed=await vault(env.VAULT_KEY,'a',author,'teste')
  const profiles:{author:string,sealed:string,expires_at:string}[]=[]
  const saved:Record<string,unknown>[]=[]
  const rpc=async(name:string,args:Record<string,unknown>={})=>{
    if(name==='claim_post') return [{id:'1',owner_id:'a',body:'Olá'}]
    if(name==='delivery_profile') return profiles
    if(name==='finish_post'){saved.push(args);return ['1']}
    throw Error()
  }
  let calls=0
  const send=async()=>{calls++;return new Response(null,{status:201,headers:{'x-restli-id':'urn:li:share:1'}})}
  await deliver(rpc as Parameters<typeof deliver>[0],env,send)
  assert.equal(calls,0)
  assert.equal(saved[0].outcome,'failed')
  profiles.push({author,sealed,expires_at:'2099-01-01'})
  await deliver(rpc as Parameters<typeof deliver>[0],env,send)
  assert.deepEqual(saved[1],{target:'1',outcome:'published',receipt:'urn:li:share:1'})
  await deliver(rpc as Parameters<typeof deliver>[0],env,async()=>{throw Error()})
  assert.equal(saved[2].outcome,'uncertain')
})
test('bloqueia origens estranhas e cron desativado',async()=>{
  assert.equal((await worker.fetch(new Request('https://example.invalid',{headers:{Origin:'https://outra.invalid'}}),{} as Parameters<typeof worker.fetch>[1])).status,403)
  await worker.scheduled({},{} as Parameters<typeof worker.scheduled>[1])
})
