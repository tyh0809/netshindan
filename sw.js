/* ネットエラー診断ツール — Service Worker
   更新したら CACHE の日付部分を必ず変えてください（Cloudflareのキャッシュ対策） */
const CACHE = "net-error-v2026-08-31-01";

const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){ return c.addAll(ASSETS); })
      .then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        if(k !== CACHE){ return caches.delete(k); }
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(e){
  const req = e.request;
  if(req.method !== "GET"){ return; }

  const url = new URL(req.url);
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";

  /* フォントはキャッシュ優先。初回だけ通信し、以降はオフラインでも表示できる */
  if(isFont){
    e.respondWith(
      caches.match(req).then(function(hit){
        if(hit){ return hit; }
        return fetch(req).then(function(res){
          const copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
          return res;
        }).catch(function(){ return hit; });
      })
    );
    return;
  }

  if(url.origin !== self.location.origin){ return; }

  /* 本体はネット優先。つながらなければキャッシュから返す */
  e.respondWith(
    fetch(req).then(function(res){
      const copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(req, copy); });
      return res;
    }).catch(function(){
      return caches.match(req).then(function(hit){
        return hit || caches.match("./index.html");
      });
    })
  );
});
