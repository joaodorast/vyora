import {StyleSheet,Text,View,Pressable,TextInput,Image} from 'react-native'
import {useState} from 'react'
import storage from '@react-native-async-storage/async-storage'
import {choosePhoto} from './photos'

export const brandDefaults={
  name:'',owner:'',sector:'',description:'',website:'',products:'',services:'',audience:'',goal:'',tone:'',
  frequency:'',networks:'',slogan:'',examples:'',rules:'',color:'#6241D8',secondary:'#201635',logo:''
}
export type Brand=typeof brandDefaults
const groups=[
  [['name','Nome da marca'],['owner','Seu nome'],['sector','Segmento'],['description','Descrição da empresa'],['website','Site'],['products','Produtos'],['services','Serviços']],
  [['audience','Público-alvo'],['goal','Objetivo de marketing'],['tone','Tom de voz'],['frequency','Frequência desejada'],['networks','Redes sociais'],['rules','Regras de comunicação'],['examples','Exemplo de publicação']],
  [['slogan','Slogan'],['color','Cor principal'],['secondary','Cor de apoio']]
] as const
export function readBrand(raw:string|null):Brand{
  if(!raw)return {...brandDefaults}
  const data=JSON.parse(raw)
  const result={...brandDefaults}
  for(const k of Object.keys(result) as (keyof Brand)[]){
    if(typeof data[k]==='string'&&data[k].length<=(k==='logo'?640000:1000))result[k]=data[k]
  }
  if(!result.logo.startsWith('data:image/png;base64,'))result.logo=''
  for(const k of ['color','secondary'] as const)if(!/^#[a-f0-9]{6}$/i.test(result[k]))result[k]=brandDefaults[k]
  return result
}

export function BrandEditor({brand,storageKey,onSaved,onClose}:{brand:Brand,storageKey:string,onSaved:(v:Brand)=>void,onClose:()=>void}){
  const [data,change]=useState(brand)
  const [step,move]=useState(0)
  const [error,warn]=useState('')
  const [busy,lock]=useState(false)
  async function save(){
    if(![data.color,data.secondary].every(c=>/^#[a-f0-9]{6}$/i.test(c))){
      move(2);warn('Use seis dígitos após # nas duas cores.');return
    }
    lock(true)
    try{
      await storage.setItem(storageKey,JSON.stringify(data))
      onSaved(data)
    }catch{warn('Não foi possível salvar. Verifique o espaço disponível.')}
    finally{lock(false)}
  }
  async function logo(){
    lock(true)
    try{
      const file=await choosePhoto(true)
      if(file)change({...data,logo:file.uri})
    }catch{warn('Escolha uma imagem menor em PNG ou JPEG.')}
    finally{lock(false)}
  }
  return <View style={s.card}>
    <Text style={s.title}>Minha marca</Text>
    <Text style={s.note}>Preencha o que quiser agora. O perfil fica neste aparelho e personaliza suas artes.</Text>
    <View style={s.row}>{['Empresa','Público','Identidade'].map((name,i)=>
      <Pressable key={name} accessibilityRole="button" accessibilityState={{selected:i===step}} onPress={()=>move(i)} style={[s.btn,i===step&&s.selected]}>
        <Text style={i===step?s.white:s.label}>{name}</Text></Pressable>)}</View>
    {groups[step].map(([key,label])=><View key={key} style={{gap:5}}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} style={s.input} value={data[key]} editable={!busy}
        autoCapitalize={key==='website'?'none':'sentences'} multiline={['description','rules','examples'].includes(key)}
        maxLength={['color','secondary'].includes(key)?7:1000} onChangeText={v=>{change({...data,[key]:v});warn('')}}/>
    </View>)}
    {step===2&&<>
      <View style={s.row}>{[data.color,data.secondary].map((color,i)=><View key={i} style={{height:40,flex:1,borderRadius:12,backgroundColor:/^#[0-9a-f]{6}$/i.test(color)?color:'#eee'}}/>)}</View>
      {!!data.logo&&<Image source={{uri:data.logo}} resizeMode="contain" style={{height:76,width:'100%'}}/>}
      <Pressable accessibilityRole="button" disabled={busy} style={s.btn} onPress={()=>void logo()}><Text style={s.label}>Escolher logotipo</Text></Pressable>
      {!!data.logo&&<Pressable accessibilityRole="button" style={s.btn} onPress={()=>change({...data,logo:''})}><Text>Remover logotipo</Text></Pressable>}
    </>}
    {error&&<Text accessibilityLiveRegion="polite">{error}</Text>}
    <View style={s.row}>
      <Pressable accessibilityRole="button" disabled={busy} style={s.btn} onPress={onClose}><Text>Cancelar</Text></Pressable>
      {step<2&&<Pressable accessibilityRole="button" style={s.btn} onPress={()=>move(step+1)}><Text>Avançar</Text></Pressable>}
      <Pressable accessibilityRole="button" disabled={busy} style={[s.btn,s.selected]} onPress={()=>void save()}><Text style={s.white}>Salvar marca</Text></Pressable>
    </View>
  </View>
}
export const s=StyleSheet.create({
  card:{backgroundColor:'white',borderRadius:20,padding:16,gap:13,borderWidth:1,borderColor:'#e6e2ef'},
  title:{fontSize:24,fontWeight:'800',letterSpacing:-.8,color:'#211934'},note:{fontSize:14,lineHeight:21,color:'#605775'},
  row:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:6},
  btn:{backgroundColor:'#eee9ff',paddingHorizontal:12,borderRadius:13,minHeight:44,alignItems:'center',justifyContent:'center'},
  selected:{backgroundColor:'#5d37d4'},white:{fontWeight:'700',color:'white'},label:{fontWeight:'600',color:'#463777'},
  input:{borderWidth:1,borderColor:'#d6cfea',borderRadius:13,padding:12,fontSize:16,color:'#211934',minHeight:46}
})
