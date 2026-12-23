/* Web staging only. Never share cache lookups or deletion with the production worker. */
'use strict';
const REVISION="9923a17f10c6a03b", PREFIX="melesat-web-c13-staging-patient-", CACHE=PREFIX+REVISION, SCOPE="/staging/pasien/", FILES=["/staging/pasien/","/staging/pasien/index.html","/staging/pasien/manifest.webmanifest","/staging/pasien/boot-ba5fcfed21f7ea89.js","/staging/pasien/app-d691797ac736814a.js","/staging/pasien/style.css","/staging/assets/icon-192.png","/staging/assets/icon-512.png","/staging/assets/logo-rsud-ntb.webp","/staging/assets/maskot-melesat.png"];
const allowed=new Set(FILES.map(p=>new URL(p,self.location.origin).href));
const valid = self.registration.scope===self.location.origin+SCOPE;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    if(!valid)throw Error('scope');
    const cache=await caches.open(CACHE);
    // reload rather than trust an old HTTP cache on install.
    await cache.addAll(FILES.map(p=>new Request(p,{cache:'reload',credentials:'omit'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  if(!valid)throw Error('scope');
  // Delete only this role's own caches, never another role or production.
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(!valid||req.method!=='GET'||url.origin!==self.location.origin)return;
  // Config always online. Never cache API, auth, arbitrary pages, tracking query URLs or production assets.
  if(url.pathname==='/staging/melesat-config.json'){
    event.respondWith(fetch(req,{cache:'no-store',redirect:'error'}));return;
  }
  if(url.search||!allowed.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(req);
      if(response.ok&&!response.redirected&&response.type==='basic')await cache.put(req,response.clone()).catch(()=>{});
      return response;
    }catch(error){
      const cached=await cache.match(req);
      if(cached)return cached;
      throw error;
    }
  })());
});
