import {useState} from 'react'
import {Text,TextInput,View,Image,Pressable} from 'react-native'
import storage from '@react-native-async-storage/async-storage'
import {randomUUID} from 'expo-crypto'
import {matches,unpack,type Design,type Project} from './projects'
import {s} from './BrandEditor'

export function Library({scope,design,apply,disabled}:{scope:string,design:Design,apply:(p:Project)=>void,disabled:boolean}){
  const prefix=scope+'.art.'
  const [list,show]=useState<Project[]|null>(null)
  const [busy,wait]=useState(false)
  const [folder,move]=useState('')
  const [term,search]=useState('')
  const [starred,filter]=useState(false)
  const [notice,tell]=useState('')
  const [pending,ask]=useState('')
  const [opening,review]=useState('')
  async function run(task:()=>Promise<void>){
    wait(true);ask('');review('');tell('')
    try{await task()}catch{tell('Não foi possível acessar a biblioteca. Confira o armazenamento do aparelho.')}
    finally{wait(false)}
  }
  async function load(){
    const keys=(await storage.getAllKeys()).filter(k=>k.startsWith(prefix))
    const items:Project[]=[]
    for(const key of keys){
      const raw=await storage.getItem(key)
      if(!raw)continue
      try{
        const project=unpack(raw)
        if(prefix+project.id!==key)throw Error()
        items.push(project)
      }catch{tell('Alguns arquivos não puderam ser lidos e foram preservados.')}
    }
    show(items)
  }
  async function save(p:Project,copy=false){
    const raw=JSON.stringify(p)
    if(raw.length>1500000){tell('Foto grande demais para a biblioteca local. Exporte o PNG ou use uma foto menor.');return}
    unpack(raw)
    await storage.setItem(prefix+p.id,raw)
    show([p,...(list??[]).filter(v=>v.id!==p.id)])
    if(copy){tell('Projeto salvo neste aparelho.');search('');filter(false)}
  }
  function button(label:string,action:()=>void,off=false){
    return <Pressable accessibilityRole="button" disabled={disabled||busy||off} onPress={action}
      style={[s.btn,(disabled||busy||off)&&{opacity:.5}]}><Text style={s.label}>{label}</Text></Pressable>
  }
  return <View style={{gap:10}}>
    {button(list?'Fechar biblioteca':'Biblioteca de artes',()=>list?show(null):void run(load))}
    {!!notice&&<Text accessibilityLiveRegion="polite" style={s.note}>{notice}</Text>}
    {list&&<>
      <Text style={s.note}>{list.length} projetos · cerca de {Math.ceil(JSON.stringify(list).length/1024)} KB de dados locais. Ao reabrir, a arte usa o perfil de marca atual.</Text>
      <TextInput style={s.input} value={folder} onChangeText={move} maxLength={50} placeholder="Pasta opcional" accessibilityLabel="Pasta do projeto"/>
      {button('Salvar uma cópia editável',()=>void run(()=>save({...design,id:randomUUID(),folder:folder.trim(),favorite:false},true)),!design.title.trim()&&!design.photo)}
      <TextInput style={s.input} value={term} onChangeText={search} placeholder="Buscar título ou pasta" accessibilityLabel="Buscar artes"/>
      {button(starred?'Mostrar todas':'Apenas favoritas',()=>filter(!starred))}
      {list.filter(p=>matches(p,term,starred)).map(p=><View key={p.id} style={s.card}>
        {p.photo&&<Image source={{uri:p.photo.uri}} style={{height:88,borderRadius:10}}/>}
        <Text style={{color:p.bright?'white':'#171327',backgroundColor:p.tint,padding:12,borderRadius:10,fontWeight:'700'}}>{p.title||'Sem título'}</Text>
        <Text style={s.note}>{p.folder||'Sem pasta'} · 1080 × {p.height}</Text>
        <View style={s.row}>
          {button(p.favorite?'Desfavoritar':'Favoritar',()=>void run(()=>save({...p,favorite:!p.favorite})))}
          {button(opening===p.id?'Substituir arte atual':'Abrir projeto',()=>{
            ask('')
            if(opening!==p.id){review(p.id);return}
            apply(p);move(p.folder);review('');show(null);tell('')
          })}
          {button(pending===p.id?'Confirmar exclusão da arte':'Excluir arte',()=>{
            review('')
            if(pending!==p.id){ask(p.id);return}
            void run(async()=>{await storage.removeItem(prefix+p.id);show(list.filter(v=>v.id!==p.id))})
          })}
          {(opening===p.id||pending===p.id)&&button('Cancelar',()=>{ask('');review('')})}
        </View>
      </View>)}
    </>}
  </View>
}
