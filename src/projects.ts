import type {Photo} from './photos'

export type Design={title:string,height:number,tint:string,bright:boolean,alignment:'left'|'center',photo:Photo|null}
export type Project=Design&{id:string,folder:string,favorite:boolean}
export function unpack(raw:string):Project{
  const p=JSON.parse(raw)
  if(!p||typeof p.id!=='string'||typeof p.title!=='string'||p.title.length>200||
    typeof p.folder!=='string'||p.folder.length>50||typeof p.favorite!=='boolean'||
    ![1080,1350,1920].includes(p.height)||!['left','center'].includes(p.alignment)||
    typeof p.tint!=='string'||!/^#[0-9a-f]{6}$/i.test(p.tint)||typeof p.bright!=='boolean')
    throw Error('Projeto inválido')
  if(p.photo!==null){
    const {uri,width,height}=p.photo
    if(typeof uri!=='string'||uri.length>5800100||!/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(uri)||
      !Number.isInteger(width)||!Number.isInteger(height)||Math.min(width,height)<1||Math.max(width,height)>1920)
      throw Error('Foto inválida')
  }
  return p
}

export function matches(project:Project,term:string,starred:boolean){
  const norm=(v:string)=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  return (!starred||project.favorite)&&norm(project.title+' '+project.folder).includes(norm(term.trim()))
}
