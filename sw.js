/* Offline-Unterstützung: Online wird immer die aktuelle Version geladen (und gespeichert),
   offline (oder wenn das Netz länger als 4 s hängt) kommt sie aus dem Zwischenspeicher.
   Neue Dateien hier eintragen und CACHE hochzählen. */
const CACHE='bjt-v8';
const FILES=['./','index.html','styles.css','engine.js','texte.js','ui.js','count.js','lern.js','worker.js','manifest.webmanifest',
 'icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png','fonts/rubik-latin.woff2'];
/* beim Installieren am HTTP-Cache vorbei laden, damit keine alte Datei in den neuen Speicher rutscht */
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const same=new URL(req.url).origin===location.origin;
 const net=fetch(same?new Request(req.url,{cache:'no-cache'}):req)
  .then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(CACHE).then(c=>c.put(req,cp))}return res});
 const cached=()=>caches.match(req,{ignoreSearch:true}).then(r=>r||(req.mode==='navigate'?caches.match('index.html'):undefined));
 /* Netz zuerst; hängt es (schwaches Netz), nach 4 s die gespeicherte Version – sonst weiter aufs Netz warten */
 e.respondWith(new Promise(resolve=>{
  let done=false;const fin=r=>{if(!done&&r){done=true;resolve(r)}};
  const t=setTimeout(()=>cached().then(fin),4000);
  net.then(r=>{clearTimeout(t);fin(r)}).catch(()=>{clearTimeout(t);cached().then(r=>{if(r)fin(r);else if(!done){done=true;resolve(Response.error())}})});
 }));
});
