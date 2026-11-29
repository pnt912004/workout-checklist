// Service worker: mở nhanh và chạy lại được khi mất mạng sau lần tải đầu tiên.
const CACHE='checklist-12w-v1';
const CORE=['./','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const CDN_HOSTS=['www.gstatic.com','fonts.googleapis.com','fonts.gstatic.com'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);

  // Trang chính: ưu tiên bản mới từ mạng, mất mạng thì dùng bản đã lưu.
  if(req.mode==='navigate'){
    e.respondWith(
      fetch(req).then(res=>{const copy=res.clone();caches.open(CACHE).then(c=>c.put('./',copy));return res;})
        .catch(()=>caches.match('./').then(r=>r||caches.match(req)))
    );
    return;
  }

  // Tệp cùng nguồn, thư viện Firebase và font: dùng bản đã lưu, cập nhật ngầm.
  // Không đụng tới Firestore, đăng nhập Google hay Google Calendar API.
  const cacheable=url.origin===location.origin||
    (url.hostname==='www.gstatic.com'&&url.pathname.startsWith('/firebasejs/'))||
    url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com';
  if(!cacheable)return;
  e.respondWith(caches.match(req).then(cached=>{
    const net=fetch(req).then(res=>{
      if(res.ok||res.type==='opaque'){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));}
      return res;
    }).catch(()=>cached);
    return cached||net;
  }));
});
