// Somente o shell público do editor. Nunca armazenar respostas da API ou dados de conta.
const prefix = 'vyora-editor-'
const version = new URL(self.location.href).searchParams.get('v')
const cacheName = prefix + (/^[a-f0-9]{1,64}$/.test(version||'') ? version : 'base')
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys
    .filter(key=>key.startsWith(prefix)&&key!==cacheName)
    .map(key=>caches.delete(key)))))
})
const root = new URL('./', self.registration.scope)
self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    const cache = await caches.open(cacheName)
    const html = await fetch(root, {cache:'reload'})
    if(!html.ok) throw Error('Página indisponível')
    const source = await html.clone().text()
    const files = new Set(['./icone.png','./manifest.webmanifest'])
    for(const match of source.matchAll(/(?:src|href)="([^"]+)"/g)){
      const url = new URL(match[1],root)
      if(url.origin===root.origin && url.pathname.startsWith(root.pathname+'_expo/static/')) files.add(url.href)
    }
    await cache.addAll([...files].map(path=>new URL(path,root).href))
    await cache.put(root,html)
  })())
})
self.addEventListener('fetch',event=>{
  const req=event.request
  const url=new URL(req.url)
  if(req.method!=='GET'||url.origin!==root.origin||req.headers.has('authorization')) return
  if(url.href===root.href){
    event.respondWith(fetch(req).catch(()=>caches.open(cacheName).then(c=>c.match(root))))
  }else if(url.pathname.startsWith(root.pathname+'_expo/static/')||['icone.png','manifest.webmanifest'].some(p=>url.href===root.href+p)){
    event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(req))||fetch(req)))
  }
})
