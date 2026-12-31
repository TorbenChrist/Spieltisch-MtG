/* Immer zuerst aus dem Netz (neue Versionen kommen sofort), der Speicher nur ohne Internet. Nur Programmdateien, nie Karten oder Decks. */
const LAGER='spieltisch-programm';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{
  const c=await caches.open(LAGER),html=await (await fetch('./index.html',{cache:'no-cache'})).text();
  const liste=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png',...[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1])];
  await Promise.all(liste.map(u=>c.add(new Request(u,{cache:'no-cache'})).catch(()=>{})));
})())});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(LAGER);
    try{
      const netz=fetch(r.url,{cache:'no-cache'});
      const a=await Promise.race([netz,new Promise((_,no)=>setTimeout(no,6000))]).catch(async x=>{const alt=await c.match(r,{ignoreSearch:true});if(alt)return alt;return netz});
      if(a.ok&&a.type==='basic')c.put(r.url.split('?')[0],a.clone()).catch(()=>{});
      return a;
    }catch(x){const alt=await c.match(r,{ignoreSearch:true});if(alt)return alt;throw x}
  })());
});
