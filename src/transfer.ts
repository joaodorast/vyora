import {Platform} from 'react-native'
import {File,Paths} from 'expo-file-system'
import {getDocumentAsync} from 'expo-document-picker'
import * as Sharing from 'expo-sharing'
import {combineDrafts,type Draft,maxBytes,serializeDrafts} from './drafts'

export function download(url:string,name:string){
  const anchor=document.createElement('a')
  anchor.href=url
  anchor.download=name
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
}

export async function exportDrafts(items:Draft[]){
  const data=serializeDrafts(items)
  const name='vyora-'+new Date().toISOString().slice(0,10)+'.json'
  if(Platform.OS==='web'){
    const url=URL.createObjectURL(new Blob([data],{type:'application/json'}))
    download(url,name)
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }else{
    if(!await Sharing.isAvailableAsync())throw Error('Compartilhamento indisponível')
    const copy=new File(Paths.cache,name)
    copy.create({overwrite:true})
    copy.write(data)
    try{await Sharing.shareAsync(copy.uri,{mimeType:'application/json',dialogTitle:'Guardar cópia dos rascunhos'})}
    finally{if(copy.exists)copy.delete()}
  }
}

export async function importDrafts(items:Draft[]){
  const picked=await getDocumentAsync({type:'application/json',multiple:false,copyToCacheDirectory:true,base64:false})
  if(picked.canceled)return null
  const asset=picked.assets[0]
  if(Platform.OS==='web'){
    if(!asset.file||asset.file.size>maxBytes)throw Error('Arquivo inválido')
    return combineDrafts(items,await asset.file.text())
  }
  const file=new File(asset.uri)
  try{
    if(file.size>maxBytes)throw Error('Arquivo inválido')
    return combineDrafts(items,await file.text())
  }finally{
    if(file.uri.startsWith(Paths.cache.uri+'/')&&file.exists)file.delete()
  }
}
