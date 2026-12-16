// Cache : affichage immédiat, mise à jour en arrière-plan. La base Supabase n'est jamais interceptée.
const V="kms-v03", HOSTS=["cdn.jsdelivr.net","fonts.googleapis.com","fonts.gstatic.com"];
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=="GET"||u.pathname.endsWith("config.js")||!(u.origin===location.origin||HOSTS.includes(u.hostname)))return;
 e.respondWith(caches.open(V).then(async c=>{
  const hit=await c.match(e.request);
  const net=fetch(e.request).then(r=>{if(r.ok||r.type==="opaque")c.put(e.request,r.clone());return r});
  if(hit){e.waitUntil(net.catch(()=>{}));return hit}
  return net;
 }));
});
