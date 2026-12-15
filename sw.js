/* Studio Guide : cache de l'application, sans intervention dans les appels API. */
const VERSION='studio-aurora-v3.0-mobile';
const CORE=[
 './studio-guide.html',
 './studio-guide.css',
 './studio-aurora.css',
 './studio-guide.js',
 './studio-guide-bridge.js',
 './studio.html',
 './studio.css',
 './studio.js',
 './studio-voice.js',
 './studio-cinema.js',
 './studio-mobile.js',
 './studio-mobile.css',
 './studio-mobile.webmanifest',
 './icons/favicon-32.png',
 './icons/icon-192.png'
];
// Ressources secondaires : récupérées et mises en cache à la première utilisation.
// Leur absence ne peut plus empêcher l'installation du parcours guidé.
const OPTIONAL=[
 './','./index.html','./assets/app.css','./assets/fonts.css',
 './manifest.webmanifest','./icons/icon-512.png','./icons/icon-maskable-512.png',
 './vendor/jspdf.umd.min.js','./vendor/pptxgen.bundle.js','./vendor/html2canvas.min.js',
 './fonts/inter-latin-400-normal.woff2',
 './fonts/inter-latin-700-normal.woff2',
 './fonts/inter-latin-ext-400-normal.woff2',
 './fonts/inter-latin-ext-700-normal.woff2',
 './fonts/playfair-display-latin-500-normal.woff2',
 './fonts/playfair-display-latin-700-normal.woff2'
];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(VERSION).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  await caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('studio-executif-')&&k!==VERSION).map(k=>caches.delete(k))));
  await self.clients.claim();
  // Ressources de confort : un échec individuel n'empêche pas l'activation.
  const cache=await caches.open(VERSION);
  await Promise.allSettled(OPTIONAL.map(url=>cache.add(url)));
 })());
});
async function onlineFirst(request){
 const cache=await caches.open(VERSION);
 try{
  const response=await fetch(request);
  if(response.ok)await cache.put(request,response.clone()).catch(()=>{});
  return response;
 }catch{
  return await cache.match(request,{ignoreSearch:true})||Response.error();
 }
}
async function cacheFirst(request){
 const cache=await caches.open(VERSION);
 const cached=await cache.match(request);
 if(cached)return cached;
 try{
  const response=await fetch(request);
  if(response.ok)await cache.put(request,response.clone()).catch(()=>{});
  return response;
 }catch{return Response.error()}
}
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 const path=url.pathname.toLowerCase();
 const updateImportant=req.mode==='navigate'||/\.(?:js|css|html|webmanifest)$/.test(path);
 event.respondWith(updateImportant?onlineFirst(req):cacheFirst(req));
});
