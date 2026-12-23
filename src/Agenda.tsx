import {useEffect,useState} from 'react'
import {Button,Platform,Text,TextInput,View} from 'react-native'
import {randomUUID} from 'expo-crypto'
import {cloud} from './cloud'
import {link} from './social'
import type {Draft} from './drafts'

type Profile={author:string,connection_id:string,expires_at:string}
type Job={id:string,body:string,due_at:string,state:string}
const labels:Record<string,string>={pending:'Na fila',sending:'Enviando',published:'Publicado',
  cancelled:'Cancelado',uncertain:'Confira no LinkedIn antes de reenviar',failed:'Falhou'}
const display=(date:string)=>new Date(date).toLocaleString('pt-BR',{timeZoneName:'short'})

export function Agenda({draft,close}:{draft:Draft|null,close:()=>void}){
  const [profile,setProfile]=useState<Profile>()
  const [jobs,setJobs]=useState<Job[]>([])
  const [busy,wait]=useState(true)
  const [time,edit]=useState('')
  const [notice,tell]=useState('')
  const [review,preview]=useState<{due:string,request:string,connection:string}>()
  const [cancel,ask]=useState<string>()
  async function refresh(){
    preview(undefined)
    ask(undefined)
    setProfile(undefined)
    const [account,queue]=await Promise.all([
      cloud!.rpc('linkedin_status'),
      cloud!.from('scheduled_posts').select('id,body,due_at,state').order('due_at',{ascending:false}).limit(50)
    ])
    if(account.error||queue.error)throw Error()
    setProfile(account.data[0])
    setJobs(queue.data)
  }
  async function run(task:()=>Promise<void>,success=''){
    wait(true)
    tell('')
    try{await task();tell(success)}
    catch{tell('Não foi possível confirmar o resultado. Atualize a agenda e confira a conexão.')}
    finally{wait(false)}
  }
  useEffect(()=>{void run(refresh)},[])
  function check(){
    const date=new Date(draft?.day+'T'+time+':00')
    if(!profile||!draft?.revision||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||
      !(date.getTime()>Date.now())||date.getHours()!==Number(time.slice(0,2))||
      date.getTime()>=Date.parse(profile.expires_at)){
      tell('Salve uma data no rascunho e escolha um horário futuro antes de expirar a conexão.')
      return
    }
    tell('')
    preview({due:date.toISOString(),request:randomUUID(),connection:profile.connection_id})
  }
  async function confirm(){
    if(!draft||!review)return
    const result=await cloud!.rpc('confirm_linkedin_post',{target:draft.id,expected:draft.revision,...review})
    if(result.error||!result.data)throw Error()
    await refresh()
  }
  async function remove(id:string){
    const result=id==='profile'?await cloud!.rpc('unlink_linkedin'):await cloud!.rpc('cancel_post',{target:id})
    if(result.error||(id!=='profile'&&!result.data?.length))throw Error()
    await refresh()
  }
  const button=(title:string,onPress:()=>void)=><Button {...{title,onPress}} disabled={busy} color="#6037ce"/>
  const cancellation=(id:string)=>cancel===id?<View>
    <Text>{id==='profile'?'Desconectar e cancelar toda a fila pendente?':'Cancelar esta publicação?'}</Text>
    {button('Sim, confirmar',()=>void run(()=>remove(id),'Alteração salva.'))}
    {button('Voltar',()=>ask(undefined))}
  </View>:button(id==='profile'?'Desconectar perfil':'Cancelar agendamento',()=>ask(id))
  return <View style={{gap:14,padding:18,backgroundColor:'white',borderRadius:20}}>
    <Text style={{fontSize:24,fontWeight:'700'}}>Agenda do LinkedIn</Text>
    {button('Voltar ao estúdio',close)}
    <Text accessibilityLiveRegion="polite">{busy?'Consultando…':notice}</Text>
    {button('Atualizar agenda',()=>void run(refresh))}
    {profile?<View style={{gap:12}}>
      <Text>{profile.author} · conexão até {display(profile.expires_at)}</Text>
      {cancellation('profile')}
      {draft?.day?<View style={{gap:10}}>
        <Text>Data salva · {draft.day.split('-').reverse().join('/')}</Text>
        <TextInput accessibilityLabel="Horário local" placeholder="HH:MM" maxLength={5}
          style={{padding:12,borderWidth:1,borderRadius:10}} editable={!busy} value={time}
          onChangeText={v=>{edit(v);preview(undefined)}}/>
        {review?<View style={{gap:12}}>
          <Text>Publicação pública de texto · {display(review.due)}</Text>
          <Text selectable>{draft.body}</Text>
          <Text>Alterações posteriores no rascunho não mudam esta cópia.</Text>
          {button('Autorizar publicação neste horário',()=>void run(confirm,'Agendado.'))}
          {button('Descartar prévia',()=>preview(undefined))}
        </View>:button('Revisar publicação',check)}
      </View>:<Text>Abra um rascunho salvo com data para agendar.</Text>}
    </View>:!busy&&(Platform.OS==='web'?button('Conectar LinkedIn',()=>void run(async()=>{await link();await refresh()})):
      <Text>Conecte o LinkedIn na versão web e atualize a agenda.</Text>)}
    <Text style={{fontWeight:'700'}}>Últimos 50 por data de publicação</Text>
    {jobs.map(job=><View key={job.id} style={{gap:8}}>
      <Text>{display(job.due_at)} · {labels[job.state]}</Text>
      <Text numberOfLines={3}>{job.body}</Text>
      {job.state==='pending'&&cancellation(job.id)}
    </View>)}
  </View>
}
