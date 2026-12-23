import test from 'node:test'
import assert from 'node:assert/strict'
import {suggest} from '../server/caption.mts'

test('valida o pedido antes de consumir a cota e bloqueia o envio sem saldo',async()=>{
  const never=async()=>{throw Error('Chamada inesperada')}
  for(const brief of [null,'  ','x'.repeat(4001)]){
    assert.equal((await suggest(brief,'gemini-test','test',never,never)).status,400)
  }
  assert.equal((await suggest('abc','gemini-test','test',async()=>false,never)).status,429)
})

test('omite pensamento e descarta respostas parciais, bloqueadas ou muito longas',async()=>{
  async function run(finishReason:string,text:string){
    return suggest('evento','gemini-test','test',async()=>true,async(url,options)=>{
      assert.equal(new URL(String(url)).search,'')
      assert.equal(options?.redirect,'error')
      return Response.json({candidates:[{finishReason,content:{parts:[{thought:true,text:'interno'},{text}]}}]})
    })
  }
  assert.deepEqual(await run('STOP',' Legenda '),{status:200,text:'Legenda'})
  for(const reason of ['SAFETY','MAX_TOKENS'])assert.equal((await run(reason,'parcial')).status,422)
  assert.equal((await run('STOP','x'.repeat(3001))).status,422)
})
