import test from 'node:test'
import assert from 'node:assert/strict'
import {unpack,matches} from '../src/projects.ts'

const sample={title:'Edição especial',id:'sample',height:1350,tint:'#a5B8F5',alignment:'left',bright:true,folder:'Inverno',favorite:false,photo:null}
test('busca projetos por título, pasta e favorito sem distinguir acentos',()=>{
  const p=unpack(JSON.stringify(sample))
  assert.ok(matches(p,'edicao',false))
  assert.ok(matches(p,'INVERNO',false))
  assert.ok(!matches(p,'',true))
  assert.ok(matches({...p,favorite:true},'especial',true))
})
test('não abre projetos com origem externa, cor ou formato inválidos',()=>{
  for(const change of [{photo:{uri:'https://example.org/img',width:20,height:20}},{height:0},{tint:'red'}]){
    assert.throws(()=>unpack(JSON.stringify({...sample,...change})))
  }
})
