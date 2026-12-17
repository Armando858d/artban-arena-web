importScripts('files.js')
self.oninstall=()=>self.skipWaiting()
self.onactivate=e=>e.waitUntil(self.clients.claim())
const keys=new Map(),loading=new Map()
self.onmessage=e=>{if(e.data.key){keys.set(e.data.ticket||e.source.id,e.data.key);e.ports[0]?.postMessage(true)}}
async function part(i){
 if(!loading.has(i))loading.set(i,(async()=>{const cache=await caches.open('arena43-v1'),url=new URL('p'+i+'.bin',location.href).href;let res=await cache.match(url);if(!res){res=await fetch(url);if(!res.ok)throw Error('Datos '+i);await cache.put(url,res.clone()).catch(()=>{})}return res.arrayBuffer()})().finally(()=>loading.delete(i)))
 return loading.get(i)
}
async function serve(e,name){
 let k=e.request.url.split('?')[1],key=keys.get(e.clientId)||keys.get(k);if(key&&e.resultingClientId){keys.set(e.resultingClientId,key);keys.delete(k)}
 if(!key){const client=await clients.get(e.clientId);client?.postMessage('key');for(let i=0;i<40&&!key;i++){await new Promise(r=>setTimeout(r,50));key=keys.get(e.clientId)}}
 if(!key)return new Response('',{status:403})
 const arr=await Promise.all(files[name].map(async([i,b,n])=>new Uint8Array(await part(i),b,n)))
 const raw=await new Blob(arr).arrayBuffer()
 let data
 try{data=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},key,raw.slice(12))}catch{return new Response('',{status:401})}
 const type={html:'text/html;charset=utf-8',js:'text/javascript;charset=utf-8',mp3:'audio/mpeg',wav:'audio/wav',jpg:'image/jpeg',webp:'image/webp'}[name.split('.').pop()]
 const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
 const headers={'Content-Type':type,'Cache-Control':'no-store'}
 const m=e.request.headers.get('Range')?.match(/bytes=(\d+)-(\d*)/)
 if(m){const a=await new Response(stream).arrayBuffer(),start=+m[1],end=Math.min(a.byteLength-1,m[2]?+m[2]:a.byteLength-1)
 return new Response(a.slice(start,end+1),{status:206,headers:{...headers,'Content-Range':'bytes '+start+'-'+end+'/'+a.byteLength,'Accept-Ranges':'bytes','Content-Length':end-start+1}})}
 return new Response(stream,{headers})
}
self.onfetch=e=>{const path=decodeURIComponent(e.request.url.split('?')[0].slice(self.registration.scope.length));if(Object.hasOwn(files,path))e.respondWith(serve(e,path))}

