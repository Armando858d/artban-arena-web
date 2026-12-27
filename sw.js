importScripts('files68.js')
const bucket='arena44-bazar-1',memory=new Map(),keys=new Map(),loading=new Map()
const here=p=>new URL(p,self.registration.scope).href
const shell=['index.html','files68.js','zona68/anton.woff2','zona68/knewave.woff2','zona68/dm-sans.woff2','zona68/logo.png','zona68/barrio-720.webp','zona68/barrio-1200.webp','zona68/barrio-1536.webp','zona68/omega.png']
self.oninstall=e=>e.waitUntil((async()=>{
 const cache=await caches.open(bucket)
 await Promise.all(shell.map(async n=>{const r=await fetch(here(n),{cache:'reload'});if(!r.ok)throw Error(n);await cache.put(here(n),r)}))
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
 await self.clients.claim()
 const cache=await caches.open(bucket),keep=new Set(paths.map(here))
 for(const req of await cache.keys())if((/\/b\d+-\d+\.bin$/.test(req.url)&&!keep.has(req.url))||(/\/files\d+\.js$/.test(req.url)&&req.url!==here('files68.js')))await cache.delete(req)
})())
async function part(i){
 if(memory.has(i)){let a=memory.get(i);memory.delete(i);memory.set(i,a);return a}
 if(!loading.has(i))loading.set(i,(async()=>{
  const cache=await caches.open(bucket),url=here(paths[i])
  let stored=await cache.match(url),bytes
  for(let t=0;t<3;t++){
   try{
    const r=stored||await fetch(url,{cache:t?'reload':'default'})
    if(!r.ok)throw Error('Falta paquete '+i)
    const arr=await r.arrayBuffer()
    const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',arr))].map(x=>x.toString(16).padStart(2,'0')).join('')
    if(hash!==hashes[i])throw Error('Datos incompletos')
    if(!stored)await cache.put(url,new Response(arr)).catch(()=>{})
    bytes=arr;break
   }catch(e){stored=null;if(t===2)throw e;await new Promise(r=>setTimeout(r,400*(t+1)))}
  }
  if(bytes.byteLength<=6000000){memory.set(i,bytes);if(memory.size>5)memory.delete(memory.keys().next().value)}
  return bytes
 })().finally(()=>loading.delete(i)))
 return loading.get(i)
}
async function verify(key){
 const a=await rawFile('modelo/truck.dat')
 await dec(a,key)
}
self.onmessage=e=>{
 const {ticket,key,prepare}=e.data||{},port=e.ports[0]
 if(!key)return
 if(!ticket){keys.set(e.source.id,key);return}
 e.waitUntil((async()=>{
  try{
   await verify(key)
   if(prepare){
    let next=0,done=0,total=sizes.reduce((a,b)=>a+b,0)
    const cache=await caches.open(bucket)
    async function download(){
     while(next<sizes.length){
      const i=next++
      await part(i)
      if(!await cache.match(here(paths[i])))throw Error('Espacio insuficiente')
      port.postMessage({progress:(done+=sizes[i])/total})
     }
    }
    await Promise.all([download(),download(),download()])
   }
   keys.set(ticket,key);port.postMessage({ok:true})
  }catch(err){port.postMessage({error:err.name==='OperationError'?'Contraseña incorrecta.':'Revisa la conexión y el espacio disponible. Puedes volver a intentar.'})}
 })())
}
async function rawFile(name){
 const a=await Promise.all(files[name].map(async([i,b,n])=>new Uint8Array(await part(i),b,n)))
 if(a.length===1&&a[0].byteLength===a[0].buffer.byteLength)return a[0].buffer
 return new Blob(a).arrayBuffer()
}
const dec=(raw,key)=>crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(raw,0,12)},key,new Uint8Array(raw,12))
async function serve(e,name){
 const k=e.request.url.split('?')[1]
 let key=keys.get(e.clientId)||keys.get(k)
 if(key&&e.resultingClientId){keys.set(e.resultingClientId,key);keys.delete(k)}
 if(!key){const client=await clients.get(e.clientId);client?.postMessage('key');for(let i=0;i<40&&!key;i++){await new Promise(r=>setTimeout(r,50));key=keys.get(e.clientId)}}
 if(!key)return new Response('',{status:403})
 const raw=await rawFile(name)
 let data
 try{data=await dec(raw,key)}catch{return new Response('',{status:401})}
 const type={html:'text/html;charset=utf-8',js:'text/javascript;charset=utf-8',mp3:'audio/mpeg',wav:'audio/wav',jpg:'image/jpeg',webp:'image/webp'}[name.split('.').pop()]||'application/octet-stream'
 const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
 const headers={'Content-Type':type,'Cache-Control':'no-store'}
 const m=e.request.headers.get('Range')?.match(/bytes=(\d+)-(\d*)/)
 if(m){const a=await new Response(stream).arrayBuffer(),start=+m[1],end=Math.min(a.byteLength-1,m[2]?+m[2]:a.byteLength-1)
 if(start>end)return new Response(null,{status:416})
 return new Response(a.slice(start,end+1),{status:206,headers:{...headers,'Content-Range':'bytes '+start+'-'+end+'/'+a.byteLength,'Accept-Ranges':'bytes','Content-Length':end-start+1}})}
 return new Response(stream,{headers})
}
self.onfetch=e=>{
 const req=e.request
 if(!req.url.startsWith(self.registration.scope))return
 const file=decodeURIComponent(req.url.split('?')[0].slice(self.registration.scope.length))||'index.html'
 if(Object.hasOwn(files,file))e.respondWith(serve(e,file))
 else if(shell.includes(file))e.respondWith((async()=>{
 const cache=await caches.open(bucket)
 try{const r=await fetch(req,{cache:'no-cache'});if(r.ok)return r}catch{}
 return await cache.match(here(file))||Response.error()
 })())
}









