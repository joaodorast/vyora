import {useEffect,useState} from 'react'
import {AppState,Platform,Pressable,StyleSheet,Text,TextInput,View} from 'react-native'
import {cloud} from './cloud'
import type {Session} from '@supabase/supabase-js'

export function useAccount(){
  const [session,set]=useState<Session|null>(null)
  const [loading,wait]=useState(Boolean(cloud))
  useEffect(()=>{
    const client=cloud
    if(!client)return
    const {data}=client.auth.onAuthStateChange((_event,value)=>{set(value);wait(false)})
    const listener=Platform.OS==='web'?null:AppState.addEventListener('change',state=>{
      if(state==='active')void client.auth.startAutoRefresh()
      else void client.auth.stopAutoRefresh()
    })
    return ()=>{listener?.remove();data.subscription.unsubscribe()}
  },[])
  return {session,loading}
}

export function Account({session,disabled}:{session:Session|null,disabled:boolean}){
  const [email,address]=useState('')
  const [code,enter]=useState('')
  const [sent,request]=useState(false)
  const [busy,lock]=useState(false)
  const [expanded,expand]=useState(false)
  const [message,tell]=useState('')
  if(!cloud)return null
  async function submit(){
    if(disabled||busy||!cloud)return
    lock(true)
    tell('')
    try{
      if(session){
        const {error}=await cloud.auth.signOut({scope:'local'})
        if(error)throw error
        return
      }
      if(!sent){
        const {error}=await cloud.auth.signInWithOtp({email:email.trim(),options:{shouldCreateUser:true}})
        if(error)throw error
        request(true)
        tell('Digite o código enviado para o seu e-mail.')
      }else{
        const {error}=await cloud.auth.verifyOtp({email:email.trim(),token:code.trim(),type:'email'})
        if(error)throw error
        enter('')
        expand(false)
      }
    }catch{tell('Não foi possível concluir. Confira os dados e tente novamente.')}
    finally{lock(false)}
  }
  return <View style={s.panel}>
    <Pressable accessibilityRole="button" onPress={()=>expand(!expanded)} style={s.link}>
      <Text style={s.name}>{session?session.user.email:'Entrar ou criar conta'}</Text>
    </Pressable>
    {expanded&&<>
      <Text style={s.note}>{session?'Os rascunhos da conta ficam separados dos textos locais.':'Entre com seu e-mail. No primeiro acesso, o código confirma sua conta. Os textos locais não são enviados automaticamente.'}</Text>
      {!session&&<TextInput accessibilityLabel="E-mail" style={s.input} placeholder="Seu e-mail" autoComplete="email" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={address} editable={!busy&&!sent}/>}
      {!session&&sent&&<TextInput accessibilityLabel="Código" style={s.input} placeholder="Código recebido" keyboardType="number-pad" maxLength={10} value={code} onChangeText={enter} editable={!busy}/>}
      {message&&<Text style={s.note} accessibilityLiveRegion="polite">{message}</Text>}
      {disabled&&<Text style={s.note}>Finalize a edição atual para trocar de conta.</Text>}
      <Pressable accessibilityRole="button" disabled={busy||disabled||(!session&&(!email.includes('@')||(sent&&code.length<6)))} onPress={()=>void submit()} style={s.link}>
        <Text style={s.name}>{busy?'Aguarde…':session?'Sair deste dispositivo':sent?'Confirmar código':'Receber código'}</Text>
      </Pressable>
      {!session&&sent&&<Pressable accessibilityRole="button" disabled={busy} onPress={()=>{request(false);enter('');tell('')}} style={s.link}><Text>Alterar e-mail ou reenviar</Text></Pressable>}
    </>}
  </View>
}
const s=StyleSheet.create({
  panel:{backgroundColor:'#eeeaff',borderRadius:16,paddingHorizontal:16,gap:6},
  link:{minHeight:44,justifyContent:'center'},name:{color:'#502eae',fontWeight:'700'},
  note:{fontSize:14,color:'#514964',lineHeight:20},
  input:{backgroundColor:'white',borderRadius:12,padding:13,fontSize:16,color:'#211934'}
})
