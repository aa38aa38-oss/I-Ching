// 離線快取：安裝到手機主畫面後，沒有網路也能卜卦。
// 修改任何檔案後，把 VERSION 加一，手機才會抓到新版。
const VERSION = "yi-v8";
const FILES = [
  "./", "index.html", "css/style.css", "manifest.webmanifest",
  "js/data/hexagrams.js", "js/data/basics.js", "js/data/plain.js", "js/data/questions.js", "js/core.js",
  "js/methods/index.js", "js/methods/coins.js", "js/methods/upcoming.js", "js/app.js",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png",
  "img/bg.webp", "img/coin-front.webp", "img/coin-back.webp", "img/coin-edge.webp",
  "fonts/LXGWWenKaiTC-Regular.woff", "fonts/LXGWWenKaiTC-Bold.woff"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 先用網路抓最新版，失敗（離線）時才用快取。
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
