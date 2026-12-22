import {Calendar,displayDay} from '../src/Calendar'
import {useEffect, useState} from 'react'
import {KeyboardAvoidingView, Platform, Share, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native'
import {SafeAreaView} from 'react-native-safe-area-context'
import storage from '@react-native-async-storage/async-storage'

type Draft = {id:string, body:string, updated:number, day?:string}
const key = 'vyora.drafts.v1'
const format = new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})

export default function Studio(){
  const [items,setItems]=useState<Draft[]>([])
  const [active,select]=useState<Draft|null>(null)
  const [body,edit]=useState('')
  const [busy,lock]=useState(true)
  const [failed,fail]=useState(false)
  const [confirm,ask]=useState(false)
  const [notice,tell]=useState('Carregando rascunhos…')
  const [day,setDay]=useState('')
  const [picker,showPicker]=useState(false)
  const [filter,filterBy]=useState('')
  const [agenda,showAgenda]=useState(false)
  const [search,find]=useState('')
  const clean=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  const visible=items.filter(i=>(!filter||filter===i.day)&&clean(i.body).includes(clean(search.trim())))
  const dates=items.map(i=>i.day||'')
  const dirty=day!==(active?.day??'')||body!==(active?.body??'')
  const count=Array.from(body).length
  async function load(){
    lock(true)
    try{
      const list:unknown=JSON.parse((await storage.getItem(key))??'[]')
      if(!Array.isArray(list)||!list.every(d=>d && typeof d.id==='string' && typeof d.body==='string' && Number.isFinite(d.updated))) throw Error()
      setItems(list)
      tell('')
      fail(false)
    }catch{
      fail(true)
      tell('Não foi possível abrir seus rascunhos. Os dados foram preservados.')
    }finally{lock(false)}
  }
  useEffect(()=>{void load()},[])
  function open(item:Draft|null){
    select(item)
    setDay(item?.day??'')
    showPicker(false)
    edit(item?.body??'')
    ask(false)
    tell('')
  }
  async function persist(remove=false){
    if(busy||failed||(!remove&&(!body.trim()||count>3000)))return
    lock(true)
    const now=Date.now()
    const next={id:active?.id??String(now),body,day,updated:now}
    const rest=items.filter(i=>i.id!==next.id)
    const list=remove?rest:[next,...rest]
    try{
      await storage.setItem(key,JSON.stringify(list))
      setItems(list)
      filterBy('')
      find('')
      open(remove?null:next)
      tell(remove?'Rascunho excluído.':'Salvo neste dispositivo.')
    }catch{tell('Falha ao salvar. Confira o espaço disponível e tente novamente.')}
    finally{lock(false)}
  }
  async function share(){
    try{
      if(Platform.OS==='web'){
        if(navigator.share) await navigator.share({text:body})
        else {await navigator.clipboard.writeText(body);tell('Texto copiado.')}
      }else await Share.share({message:body})
    }catch(e){if((e as Error).name!=='AbortError') tell('N�o foi poss�vel compartilhar. Selecione o texto para copiar.')}
  }
  function action(label:string,run:()=>void,off=false,primary=false){
    return <Pressable accessibilityRole="button" disabled={off||busy} onPress={run}
      style={({pressed})=>[s.button,primary&&s.primary,(off||busy||pressed)&&{opacity:.48}]}>
      <Text style={[s.label,primary&&{color:'white'}]}>{label}</Text>
    </Pressable>
  }
  return <SafeAreaView style={s.screen}>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.wrap}>
        <View style={s.row}><Text style={s.logo}>vyora<Text style={{color:'#7957F5'}}>.</Text></Text>
          <Text style={s.tag}>ESTÚDIO</Text></View>
        <Text style={s.title}>{active?'Editar rascunho':'Nova publicação'}</Text>
        <Text style={s.note}>LinkedIn · Rascunhos locais, sem publicação automática</Text>
        <View style={s.card}>
          <TextInput multiline accessibilityLabel="Texto da publicação" editable={!busy&&!failed}
            value={body} onChangeText={v=>{edit(v);tell('');ask(false)}} style={s.input}
            placeholder="Que ideia você quer compartilhar?" placeholderTextColor="#767287"/>
          <View style={s.row}><Text style={[s.note,count>3000&&{color:'#b32345'}]}>{count} / 3.000</Text>
            {action('Salvar rascunho',()=>void persist(),!dirty||!body.trim()||count>3000||failed,true)}</View>
        </View>
        <View style={s.row}>
          {action(day?displayDay(day):'Planejar data',()=>{showPicker(!picker);ask(false)},failed)}
          {action('Compartilhar',()=>void share(),!body.trim())}
        </View>
        {picker&&<><Text style={s.note}>A data organiza o calend�rio local. O envio � manual.</Text>
          <Calendar value={day} dates={dates} onChange={v=>{setDay(v);showPicker(false);tell('')}}/></>}
        <Text accessibilityLiveRegion="polite" style={s.note}>{notice||(dirty?'Alterações ainda não salvas.':'')}</Text>
        {failed&&action('Tentar novamente',()=>void load())}
        <View style={s.row}>
          {dirty?action('Desfazer edição',()=>open(active)):active? action('Novo texto',()=>open(null)):null}
          {active&&!dirty&&action(confirm?'Confirmar exclusão':'Excluir',()=>confirm?void persist(true):ask(true))}
          {confirm&&action('Cancelar',()=>ask(false))}
        </View>
        <View style={s.row}><Text style={s.section}>Rascunhos · {visible.length}</Text>
          {action('Calendário',()=>showAgenda(!agenda))}</View>
        {agenda&&<Calendar value={filter} dates={dates} onChange={v=>{filterBy(v);showAgenda(false)}}/>}
        {filter&&action(displayDay(filter)+' · Limpar filtro',()=>filterBy(''))}
        {items.length>0&&<TextInput accessibilityLabel="Buscar rascunhos" placeholder="Buscar por palavra" value={search}
          onChangeText={find} style={[s.card,{color:'#211b38',fontSize:16,paddingVertical:12}]}/>}
        {items.length>0&&!visible.length&&<Text style={s.note}>Nenhum texto encontrado com estes filtros.</Text>}
        {!items.length&&!busy&&!failed&&<Text style={s.note}>Seu primeiro texto salvo aparecerá aqui.</Text>}
        {visible.map(item=><Pressable key={item.id} accessibilityRole="button" disabled={dirty||busy}
          onPress={()=>open(item)} style={[s.card,item.id===active?.id&&{borderColor:'#7957F5'}]}>
          {item.day&&<Text style={s.label}>Planejado para {displayDay(item.day)}</Text>}
          <Text numberOfLines={2} style={s.preview}>{item.body}</Text>
          <Text style={s.note}>{format.format(item.updated)}</Text>
        </Pressable>)}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>
}
const s=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#f7f6fb'},
  wrap:{width:'100%',maxWidth:680,alignSelf:'center',padding:20,paddingBottom:64,gap:12},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6,flexWrap:'wrap'},
  logo:{fontSize:38,fontWeight:'900',letterSpacing:-2.4,color:'#1b172c'},
  tag:{fontSize:11,fontWeight:'800',letterSpacing:1.5,color:'#5937c5',backgroundColor:'#ebe6ff',padding:10,borderRadius:18},
  title:{fontWeight:'800',fontSize:30,letterSpacing:-1,color:'#1b172c',marginTop:20},
  section:{fontWeight:'700',fontSize:20,color:'#1b172c'},
  note:{fontSize:14,color:'#645e76',lineHeight:21},
  card:{backgroundColor:'white',borderRadius:22,borderWidth:1,borderColor:'#e6e2ef',padding:17,gap:14},
  input:{minHeight:190,textAlignVertical:'top',fontSize:18,lineHeight:27,color:'#211b38'},
  button:{minHeight:46,paddingHorizontal:14,justifyContent:'center',borderRadius:15,backgroundColor:'#ebe7fb'},
  primary:{backgroundColor:'#613cda'},
  label:{color:'#4d32a4',fontWeight:'700',fontSize:14},
  preview:{color:'#26213a',fontSize:17,lineHeight:24}
})
