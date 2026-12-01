const C='kelime-8c7baa47ed';
const REQ=['./index.html'];
const OPT=['./manifest.json','./icon.svg','./icon-large.svg','./icon-192.png','./icon-512.png'];
const keyOf=u=>{const p=u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname;return u.origin+p};
const fresh=u=>new Request(u,{cache:'reload'});
const putOk=(k,x)=>{if(x&&x.ok&&x.status===200&&x.type==='basic'&&!x.redirected){const c=x.clone();return caches.open(C).then(ch=>ch.put(k,c)).catch(()=>{})}return Promise.resolve()};
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(REQ.map(fresh)).then(()=>Promise.all(OPT.map(u=>c.add(fresh(u)).catch(()=>{}))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('kelime-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||r.headers.has('range'))return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 const nav=r.mode==='navigate';const key=nav?u.origin+new URL('./index.html',self.registration.scope).pathname:keyOf(u);
 const fromCache=()=>caches.open(C).then(c=>c.match(key,{ignoreSearch:true}));
 const offline=()=>fromCache().then(m=>m||(nav?caches.open(C).then(c=>c.match('./index.html',{ignoreSearch:true})):undefined)).then(m=>m||new Response('',{status:504,statusText:'offline'}));
 if(u.pathname.endsWith('/feed.json')){const net=fetch(r).then(x=>{e.waitUntil(putOk(key,x));return x});e.waitUntil(net.catch(()=>{}));
  e.respondWith(Promise.race([net,new Promise(ok=>setTimeout(ok,4500))]).then(x=>x||fromCache().then(m=>m||net)).catch(offline));return}
 e.respondWith(fromCache().then(m=>{const net=fetch(nav?fresh(key):r).then(x=>{const w=putOk(key,x);if(!m)e.waitUntil(w);return w.then(()=>x)});if(m){e.waitUntil(net.catch(()=>{}));return m}return net.catch(offline)}))});
