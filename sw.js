/* Offline-Unterstützung: Online wird immer die aktuelle Version geladen (und gespeichert),
   offline kommt sie aus dem Zwischenspeicher. Neue Dateien hier eintragen und CACHE hochzählen. */
const CACHE='bjt-v7';
const FILES=['./','index.html','styles.css','engine.js','texte.js','ui.js','count.js','manifest.webmanifest',
 'icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png','fonts/rubik-latin.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const same=new URL(req.url).origin===location.origin;
 e.respondWith(
  fetch(same?new Request(req.url,{cache:'no-cache'}):req)
   .then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(CACHE).then(c=>c.put(req,cp))}return res})
   .catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||(req.mode==='navigate'?caches.match('index.html'):Response.error())))
 );
});
