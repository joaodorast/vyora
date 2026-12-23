import {Dock,Overview,type Destination} from '../src/Overview'
import {Caption,enabled} from '../src/Caption'
import {Agenda} from '../src/Agenda'
import {available} from '../src/social'
import {BrandEditor,brandDefaults,readBrand} from '../src/BrandEditor'
import Art from '../src/Art'
import {Calendar,displayDay} from '../src/Calendar'
import {useEffect, useState} from 'react'
import {KeyboardAvoidingView, Platform, Share, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native'
import {SafeAreaView} from 'react-native-safe-area-context'
import storage from '@react-native-async-storage/async-storage'

import {type Draft,localKey as key,parseDrafts} from '../src/drafts'
import {importDrafts,exportDrafts} from '../src/transfer'
import {Account,useAccount} from '../src/Account'
import {listCloud,saveCloud,removeCloud,Conflict} from '../src/cloud'
import type {Session} from '@supabase/supabase-js'
const format = new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})

export default function Studio(){
  const {session,loading}=useAccount()
  if(loading)return <SafeAreaView style={s.screen}><Text style={s.note}>Abrindo sua biblioteca…</Text></SafeAreaView>
  return <Editor key={session?.user.id??'local'} session={session}/>
}

function Editor({session}:{session:Session|null}){
  const [tab,navigate]=useState<Destination>('Criar')
  function go(next:Destination){
    if(next==='Perfil'){show('brand');return}
    find('')
    filterBy('')
    showAgenda(next==='Calendário')
    navigate(next)
  }
  const [brand,applyBrand]=useState(brandDefaults)
  const [panel,show]=useState<'brand'|'art'|'agenda'|'caption'|null>(null)
  const brandKey='vyora.brand.v1.'+(session?.user.id??'local')
  useEffect(()=>{
    let live=true
    storage.getItem(brandKey).then(raw=>{if(live)applyBrand(readBrand(raw))})
      .catch(()=>{if(live)tell('Não foi possível abrir o perfil da marca.')})
    return ()=>{live=false}
  },[brandKey])
  const [conflict,markConflict]=useState(false)
  const [preview,previewImport]=useState<Draft[]|null>(null)
  const [transfer,showTransfer]=useState(false)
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
      const list=session?await listCloud():parseDrafts(JSON.parse((await storage.getItem(key))??'[]'))
      open(null)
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
    markConflict(false)
    select(item)
    setDay(item?.day??'')
    showPicker(false)
    edit(item?.body??'')
    ask(false)
    tell('')
  }
  async function persist(remove=false){
    if(busy||failed||preview||(!remove&&(!body.trim()||count>3000)))return
    lock(true)
    const now=Date.now()
    try{
      let next:Draft|null=null
      if(remove){
        if(!active)return
        if(session)await removeCloud(active)
      }else{
        next=session?await saveCloud(body,day,active):{id:active?.id??String(now),body,day,updated:now}
      }
      const rest=items.filter(i=>i.id!==active?.id)
      const list=next?[next,...rest]:rest
      if(!session)await storage.setItem(key,JSON.stringify(list))
      setItems(list)
      filterBy('')
      find('')
      open(remove?null:next)
      tell(remove?'Rascunho excluído.':session?'Salvo na conta.':'Salvo neste dispositivo.')
    }catch(e){
      if(e instanceof Conflict){
        markConflict(true)
        tell('Outra sessão modificou este texto. Salve uma cópia ou carregue a versão atual.')
      }else tell(session?'Não foi possível sincronizar. Seu texto continua no editor.':'Falha ao salvar. Confira o espaço disponível e tente novamente.')
    }
    finally{lock(false)}
  }
  async function transferData(mode:'export'|'import'|'confirm'){
    if(busy||failed||dirty||mode!=='export'&&session)return
    lock(true)
    try{
      if(mode==='export'){
        await exportDrafts(items)
        tell('Cópia preparada. Guarde o arquivo em um local seguro.')
      }else if(mode==='import'){
        const list=await importDrafts(items)
        if(!list)return
        if(list.length===items.length){tell('Os textos desta cópia já estão na biblioteca.');return}
        previewImport(list)
      }else if(preview){
        await storage.setItem(key,JSON.stringify(preview))
        setItems(preview)
        previewImport(null)
        filterBy('')
        find('')
        tell('Cópia adicionada à biblioteca local.')
      }
    }catch{tell('Não foi possível transferir. Use um arquivo JSON do VYORA de até 4 MB.')}
    finally{lock(false)}
  }
  async function share(){
    try{
      if(Platform.OS==='web'){
        if(navigator.share) await navigator.share({text:body})
        else {await navigator.clipboard.writeText(body);tell('Texto copiado.')}
      }else await Share.share({message:body})
    }catch(e){if((e as Error).name!=='AbortError') tell('Não foi possível compartilhar. Selecione o texto para copiar.')}
  }
  function action(label:string,run:()=>void,off=false,primary=false){
    return <Pressable accessibilityRole="button" disabled={off||busy} onPress={run}
      style={({pressed})=>[s.button,primary&&s.primary,(off||busy||pressed)&&{opacity:.48}]}>
      <Text style={[s.label,primary&&{color:'white'}]}>{label}</Text>
    </Pressable>
  }
  return <SafeAreaView style={s.screen}>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
      <ScrollView key={panel??tab} keyboardShouldPersistTaps="handled" contentContainerStyle={s.wrap}>
        <View style={s.row}><Text style={s.logo}>vyora<Text style={{color:'#7957F5'}}>.</Text></Text>
          <Text style={s.tag}>ESTÚDIO</Text></View>
        <Account session={session} disabled={dirty||busy||!!preview||!!panel}/>
        {panel==='caption'&&<Caption brand={brand} body={body} close={()=>show(null)} apply={v=>{edit(v);ask(false);tell('');show(null)}}/>}
        {panel==='agenda'&&<Agenda draft={active} close={()=>show(null)}/>}
        {!panel&&tab==='Início'&&action(dirty?'Retomar edição':'Abrir editor',()=>go('Criar'))}
        {!panel&&tab==='Início'&&<Overview items={items} brand={brand.name}
          select={v=>{go('Publicações');filterBy(v)}}/>}
        {!panel&&tab==='Criar'&&<View style={s.row}>
          {session&&enabled&&action('Assistente de legendas',()=>show('caption'),!!preview||failed)}
          {session&&available&&action('Agenda do LinkedIn',()=>show('agenda'),!!preview||dirty||failed)}
          {action('Minha marca',()=>show('brand'),!!preview)}
          {action('Criar arte',()=>show('art'),!!preview,true)}
        </View>}
        {panel==='brand'&&<BrandEditor brand={brand} storageKey={brandKey} onClose={()=>show(null)}
          onSaved={data=>{applyBrand(data);show(null);tell('Perfil salvo neste aparelho.')}}/>}
        {panel==='art'&&<Art scope={brandKey} brand={brand} body={body} close={()=>show(null)}/>}
        {!panel&&tab==='Criar'&&<>
        <Text style={s.title}>{active?'Editar rascunho':'Nova publicação'}</Text>
        <Text style={s.note}>{session?'LinkedIn · Rascunhos da conta, envio manual':'LinkedIn · Rascunhos locais, sem publicação automática'}</Text>
        <View style={s.card}>
          <TextInput multiline accessibilityLabel="Texto da publicação" editable={!busy&&!failed&&!preview}
            value={body} onChangeText={v=>{edit(v);tell('');ask(false)}} style={s.input}
            placeholder="Que ideia você quer compartilhar?" placeholderTextColor="#767287"/>
          <View style={s.row}><Text style={[s.note,count>3000&&{color:'#b32345'}]}>{count} / 3.000</Text>
            {action('Salvar rascunho',()=>void persist(),!dirty||!body.trim()||count>3000||failed,true)}</View>
        </View>
        <View style={s.row}>
          {action(day?displayDay(day):'Planejar data',()=>{showPicker(!picker);ask(false)},failed||!!preview)}
          {action('Compartilhar',()=>void share(),!body.trim())}
        </View>
        {picker&&!preview&&<><Text style={s.note}>A data organiza o calendário. O envio é manual.</Text>
          <Calendar value={day} dates={dates} onChange={v=>{setDay(v);showPicker(false);tell('')}}/></>}
        <Text accessibilityLiveRegion="polite" style={s.note}>{notice||(dirty?'Alterações ainda não salvas.':'')}</Text>
        {conflict&&<View style={s.row}>
          {action('Manter como novo texto',()=>{select(null);markConflict(false);tell('Salve para criar uma cópia.')})}
          {action('Recarregar do servidor',()=>void load())}
        </View>}
        {failed&&action('Tentar novamente',()=>void load())}
        <View style={s.row}>
          {dirty?action('Desfazer edição',()=>open(active)):active? action('Novo texto',()=>open(null)):null}
          {active&&!dirty&&action(confirm?'Confirmar exclusão':'Excluir',()=>confirm?void persist(true):ask(true))}
          {confirm&&action('Cancelar',()=>ask(false))}
        </View>
        <View style={s.row}>
          {action('Cópia de segurança',()=>{showTransfer(!transfer);previewImport(null)},dirty||failed)}
          {session&&action('Atualizar lista',()=>void load(),dirty)}
        </View>
        {transfer&&<View style={s.card}>
          <Text style={s.note}>A cópia inclui textos e datas, sem credenciais. Guarde o arquivo em local privado.</Text>
          {preview?<><Text style={s.preview}>Adicionar {preview.length-items.length} rascunho(s) sem apagar os atuais?</Text>
            {action('Confirmar importação',()=>void transferData('confirm'),false,true)}
            {action('Cancelar importação',()=>previewImport(null))}</>:<>
            {action('Exportar rascunhos',()=>void transferData('export'),dirty||!items.length)}
            {!session&&action('Importar arquivo',()=>void transferData('import'),dirty)}
          </>}
        </View>}
        </>}
        {!panel&&tab!=='Início'&&<>
        {tab!=='Criar'&&action(dirty?'Retomar edição':'Voltar ao editor',()=>go('Criar'))}
        <View style={s.row}><Text style={s.section}>Rascunhos · {visible.length}</Text>
          {tab!=='Calendário'&&action(tab==='Criar'?'Abrir calendário':'Filtrar por data',()=>showAgenda(!agenda))}</View>
        {agenda&&<Calendar value={filter} dates={dates} onChange={v=>{filterBy(v);showAgenda(tab==='Calendário')}}/>}
        {filter&&action(displayDay(filter)+' · Limpar filtro',()=>filterBy(''))}
        {items.length>0&&<TextInput accessibilityLabel="Buscar rascunhos" placeholder="Buscar por palavra" value={search}
          onChangeText={find} style={[s.card,{color:'#211b38',fontSize:16,paddingVertical:12}]}/>}
        {items.length>0&&!visible.length&&<Text style={s.note}>Nenhum texto encontrado com estes filtros.</Text>}
        {!items.length&&!busy&&!failed&&<Text style={s.note}>Seu primeiro texto salvo aparecerá aqui.</Text>}
        {visible.map(item=><Pressable key={item.id} accessibilityRole="button" disabled={dirty||busy||!!preview}
          onPress={()=>{open(item);go('Criar')}} style={[s.card,item.id===active?.id&&{borderColor:'#7957F5'}]}>
          {item.day&&<Text style={s.label}>Planejado para {displayDay(item.day)}</Text>}
          <Text numberOfLines={2} style={s.preview}>{item.body}</Text>
          <Text style={s.note}>{format.format(item.updated)}</Text>
        </Pressable>)}
        </>}
      </ScrollView>
      {!panel&&<Dock current={tab} go={go} disabled={busy||!!preview||failed}
        dirty={dirty} create={art=>{go('Criar');if(art)show('art');else open(null)}}/>}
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
