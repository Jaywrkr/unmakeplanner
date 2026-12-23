// Unmake Contenido · service worker: la app abre sin conexión y los archivos ya vistos quedan guardados.
const V='unmake-v2';
const SHELL=['/','/manifest.webmanifest','/icons/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin&&(u.pathname.startsWith('/api')||u.pathname.endsWith('programa.json')))return; // la cola siempre fresca
  // página: red primero, caché si no hay conexión
  if(r.mode==='navigate'){const k=u.pathname;e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put(k,c));return res}).catch(()=>caches.match(k)));return}
  // la app misma: red primero, guardada si no hay conexión
  if(u.origin===location.origin&&/^\/(planner|reglas)\./.test(u.pathname)){e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r)));return}
  // archivos de media: caché primero (no cambian de nombre al regenerarse, así que se revalidan en segundo plano)
  if(u.origin===location.origin&&u.pathname.includes('/media/')){
    e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r);const net=fetch(r).then(res=>{if(res.ok&&res.status===200)c.put(r,res.clone());return res}).catch(()=>hit);return hit||net}));return}
  // fuentes y librerías: lo guardado primero y se actualiza en segundo plano
  if(/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com/.test(u.hostname)||u.origin===location.origin){
    e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r);const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}).catch(()=>hit);return hit||net}));}
});
