import test from 'node:test'
import assert from 'node:assert/strict'
import {combineDrafts,parseDrafts,serializeDrafts,validDay} from '../src/drafts.ts'

const draft={id:'x',body:'Coleção',day:'2028-02-29',updated:100}
test('a exportação não inclui sessão ou revisão do servidor',()=>{
  const json=serializeDrafts([{...draft,revision:8}])
  assert.deepEqual(combineDrafts([],json),[draft])
  assert.equal(json.includes('revision'),false)
})
test('preserva as duas versões e não duplica uma cópia já importada',()=>{
  const initial=[{...draft,body:'Versão local'}]
  const data=serializeDrafts([draft])
  const list=combineDrafts(initial,data)
  assert.equal(list.length,2)
  assert.equal(new Set(list.map(d=>d.id)).size,2)
  assert.deepEqual(combineDrafts(list,data),list)
  assert.equal(initial.length,1)
})
test('recusa datas impossíveis, campos inválidos e arquivos de terceiros',()=>{
  assert.equal(validDay('2027-02-29'),false)
  assert.equal(validDay('2028-02-29'),true)
  assert.throws(()=>parseDrafts([draft,draft]))
  assert.throws(()=>parseDrafts([{...draft,day:{}}]))
  assert.throws(()=>combineDrafts([],'{}'))
  assert.throws(()=>serializeDrafts([{...draft,body:'😀'.repeat(3001)}]))
})
