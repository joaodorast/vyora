export type Draft = { id: string; body: string; updated: number; day?: string; revision?: number }
export const localKey='vyora.drafts.v1'
export const maxBytes=4*1024*1024

export function validDay(day:unknown):day is string{
  if(typeof day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(day))return false
  const date=new Date(day+'T00:00:00Z')
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===day
}
export function parseDrafts(value:unknown):Draft[]{
  if(!Array.isArray(value)||value.length>10000)throw Error('Lista inválida')
  const ids=new Set<string>()
  return value.map(data=>{
    if(!data||typeof data.id!=='string'||!data.id||data.id.length>128||ids.has(data.id)
      ||typeof data.body!=='string'||!data.body.trim()||Array.from(data.body).length>3000
      ||!Number.isSafeInteger(data.updated)||data.updated<0||data.updated>8640000000000000
      ||(data.day!==undefined&&data.day!==''&&!validDay(data.day)))throw Error('Rascunho inválido')
    ids.add(data.id)
    return {id:data.id,body:data.body,updated:data.updated,day:data.day||''}
  })
}
export function serializeDrafts(items:Draft[]){
  const json=JSON.stringify({version:1,app:'vyora',drafts:parseDrafts(items)})
  if(new TextEncoder().encode(json).length>maxBytes)throw Error('A cópia ultrapassa o limite de 4 MB.')
  return json
}
export function combineDrafts(current:Draft[],json:string){
  if(json.length>maxBytes)throw Error('Arquivo grande demais')
  const incoming=JSON.parse(json)
  if(incoming?.app!=='vyora'||incoming.version!==1)throw Error('Formato incompatível')
  const list=parseDrafts(incoming.drafts)
  const byId=new Map(current.map(d=>[d.id,d]))
  const signature=(draft:Draft)=>JSON.stringify([draft.body,draft.day||''])
  const signatures=new Set(current.map(signature))
  for(const item of list){
    const sig=signature(item)
    if(signatures.has(sig))continue
    let id=item.id
    for(let n=1;byId.has(id);n++)id=item.id.slice(0,105)+'-copia-'+n
    byId.set(id,{...item,id})
    signatures.add(sig)
  }
  const result=Array.from(byId.values()).sort((a,b)=>b.updated-a.updated)
  serializeDrafts(result)
  return result
}
