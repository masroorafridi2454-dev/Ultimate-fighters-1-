// network first, cached copy when offline
const C='uf1-v14',S='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','cloud.js','online.js','manifest.json',S+'app-compat.js',S+'auth-compat.js',S+'firestore-compat.js'])).then(()=>skipWaiting())));
self.addEventListener('fetch',e=>{const u=e.request.url;if(e.request.method!='GET'||!(u.startsWith(location.origin)||u.startsWith(S)))return;
 e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(C).then(c=>c.put(e.request,k));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
