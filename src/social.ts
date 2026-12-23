import {cloud} from './cloud'

const host=process.env.EXPO_PUBLIC_LINKEDIN_WORKER
export const available=!!host&&/^https:\/\/[a-z0-9.-]+$/.test(host)&&!!cloud

async function post(path:string,body:object){
  const session=(await cloud?.auth.getSession())?.data.session
  if(!session||!available)throw Error('Sessão indisponível')
  const res=await fetch(host+'/linkedin/'+path,{method:'POST',redirect:'error',
    headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
    body:JSON.stringify(body)})
  if(!res.ok)throw Error('Conexão indisponível')
  return res.json()
}

export async function link(){
  const popup=window.open('about:blank','_blank','popup,width=530,height=720')
  if(!popup)throw Error('Janela bloqueada')
  try{
    const url=new URL((await post('start',{})).url)
    const state=url.searchParams.get('state')
    if(url.origin!=='https://www.linkedin.com'||!state)throw Error('Destino inválido')
    const code=await new Promise<string>((resolve,reject)=>{
      const deadline=Date.now()+240000
      const cleanup=()=>{
        window.removeEventListener('message',receive)
        clearInterval(timer)
      }
      function receive(e:MessageEvent){
        if(e.origin!==location.origin||e.source!==popup||e.data?.state!==state)return
        cleanup()
        if(typeof e.data.code==='string'&&e.data.code)resolve(e.data.code)
        else reject(Error('Autorização cancelada'))
      }
      const timer=setInterval(()=>{
        if(popup.closed||Date.now()>deadline){cleanup();reject(Error('Janela encerrada'))}
      },1000)
      window.addEventListener('message',receive)
      popup.location.replace(url.href)
    })
    await post('finish',{state,code})
  }finally{popup.close()}
}
