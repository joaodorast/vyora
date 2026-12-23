import 'react-native-url-polyfill/auto'
import {createClient,processLock} from '@supabase/supabase-js'
import * as Safe from 'expo-secure-store'
import {Platform} from 'react-native'
import {type Draft,parseDrafts} from './drafts'

const url=process.env.EXPO_PUBLIC_SUPABASE_URL
const key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
const native=Platform.OS!=='web'
const storage={
  getItem:(name:string)=>Safe.getItemAsync(name),
  setItem:(name:string,value:string)=>Safe.setItemAsync(name,value),
  removeItem:(name:string)=>Safe.deleteItemAsync(name)
}
// Somente a chave publicável é aceita. No navegador a sessão fica em memória.
export const cloud=url&&/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)&&key?.startsWith('sb_publishable_')
  ?createClient(url,key,{auth:{storage:native?storage:undefined,persistSession:native,
    autoRefreshToken:true,detectSessionInUrl:false,lock:processLock}}):null

type Row={id:string,body:string,planned_day:string|null,revision:number,updated_at:string}
function draft(row:Row):Draft{
  if(!Number.isSafeInteger(row.revision)||row.revision<1)throw Error('Revisão inválida')
  const [validated]=parseDrafts([{id:row.id,body:row.body,day:row.planned_day??'',updated:Date.parse(row.updated_at)}])
  return {...validated,revision:row.revision}
}
export class Conflict extends Error{}
export async function listCloud(){
  if(!cloud)throw Error('Conta indisponível')
  const items:Draft[]=[]
  const size=200
  for(let start=0;start<10000;start+=size){
    const {data,error}=await cloud.from('drafts').select('id,body,planned_day,revision,updated_at')
      .order('updated_at',{ascending:false}).order('id').range(start,start+size-1)
    if(error||!data)throw Error('Falha de leitura')
    items.push(...data.map(draft))
    if(data.length<size) return items
  }
  throw Error('Limite de leitura atingido')
}
export async function saveCloud(body:string,day:string,active:Draft|null){
  if(!cloud)throw Error('Conta indisponível')
  const result=active
    ?await cloud.rpc('revise_draft',{target:active.id,expected:active.revision,content:body,planned:day||null})
    :await cloud.from('drafts').insert({body,planned_day:day||null}).select('id,body,planned_day,revision,updated_at')
  if(result.error)throw Error('Falha na gravação')
  if(result.data?.length!==1)throw new Conflict()
  return draft(result.data[0])
}
export async function removeCloud(active:Draft){
  if(!cloud)throw Error('Conta indisponível')
  const {data,error}=await cloud.rpc('discard_draft',{target:active.id,expected:active.revision})
  if(error)throw Error('Falha na exclusão')
  if(data?.[0]!==active.id)throw new Conflict()
}
