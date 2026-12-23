import {useState} from 'react'
import {Button,Text,TextInput,View} from 'react-native'
import {cloud} from './cloud'
import type {Brand} from './BrandEditor'

const worker=process.env.EXPO_PUBLIC_CAPTION_WORKER
export const enabled=!!cloud&&!!worker&&/^https:\/\/[a-z0-9.-]+$/.test(worker)

export function Caption({brand,body,apply,close}:{brand:Brand,body:string,apply:(text:string)=>void,close:()=>void}){
  const [brief,edit]=useState(body)
  const [suggestion,set]=useState('')
  const [notice,tell]=useState('')
  const [busy,wait]=useState(false)
  async function generate(){
    wait(true)
    tell('')
    set('')
    try{
      const token=(await cloud!.auth.getSession()).data.session?.access_token
      if(!enabled||!token)throw Error()
      const res=await fetch(worker+'/caption',{method:'POST',redirect:'error',
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({brief})})
      if(res.status===429)return tell('Limite diário atingido. Tente novamente após 00h UTC.')
      if(!res.ok)throw Error()
      const {text}=await res.json()
      if(typeof text!=='string'||!text.trim()||Array.from(text).length>3000)throw Error()
      set(text)
    }catch{tell('Não foi possível gerar a legenda. Seu texto foi preservado.')}
    finally{wait(false)}
  }
  return <View style={{gap:14,backgroundColor:'white',padding:20,borderRadius:18}}>
    <Text style={{fontSize:24,fontWeight:'700'}}>Assistente de legendas</Text>
    <Text>Revise o pedido abaixo. Ao gerar, você envia esse texto ao Google Gemini. Remova informações privadas. Até 10 tentativas por dia.</Text>
    <TextInput multiline editable={!busy} accessibilityLabel="Pedido para o Gemini" maxLength={4000}
      placeholder="O que você quer divulgar?" style={{minHeight:130,borderWidth:1,borderRadius:12,padding:12}}
      value={brief} onChangeText={v=>{edit(v);set('')}}/>
    <Button title="Incluir dados da marca" disabled={busy||!brand.name} onPress={()=>{
      const extra=[brand.name,brand.audience,brand.goal,brand.tone,brand.rules].filter(Boolean).join(' · ')
      if(brief.length+extra.length+2>4000)return tell('Encurte o pedido antes de incluir a marca.')
      edit(brief+'\n\n'+extra);set('')
    }}/>
    <Button color="#6037ce" title={busy?'Gerando…':'Enviar ao Gemini e gerar'} disabled={busy||!brief.trim()||brief.length>4000} onPress={()=>void generate()}/>
    {!!notice&&<Text accessibilityLiveRegion="polite">{notice}</Text>}
    {!!suggestion&&<>
      <Text selectable>{suggestion}</Text>
      <Text>Confira os fatos antes de usar. Você ainda precisará salvar o rascunho.</Text>
      <Button title={body?'Substituir texto do editor':'Usar no editor'} onPress={()=>apply(suggestion)}/>
    </>}
    <Button title="Voltar sem alterar" onPress={close}/>
  </View>
}
