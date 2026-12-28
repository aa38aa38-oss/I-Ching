// 離線快取：安裝到手機主畫面後，沒有網路也能卜卦。
// 修改任何檔案後，把 VERSION 加一，手機才會抓到新版。
const VERSION = "yi-v19";
// 圖卡插畫比較大，看過的才存起來；改版時不會清掉。重畫圖片時把這個名稱加一。
const CARD_CACHE = "yi-cards-1";
const FILES = [
  "./", "index.html", "css/style.css", "manifest.webmanifest",
  "js/data/hexagrams.js", "js/data/basics.js", "js/data/plain.js", "js/data/questions.js", "js/data/topics.js", "js/data/cards.js", "js/data/changes.js", "js/changes.js", "js/data/course.js", "js/course.js", "js/data/exam.js", "js/data/names.js", "js/exam.js", "js/core.js",
  "js/methods/index.js", "js/methods/coins.js", "js/app.js",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png",
  "img/bg.webp", "img/coin-front.webp", "img/coin-back.webp",
  "fonts/LXGWWenKaiTC-Regular.woff", "fonts/LXGWWenKaiTC-Bold.woff"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== CARD_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 先用網路抓最新版，失敗（離線）時才用快取。
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (e.request.url.includes("/img/cards/")) {
    e.respondWith(
      caches.open(CARD_CACHE).then(c => c.match(e.request).then(hit => hit ||
        fetch(e.request).then(res => {
          if (res.ok) c.put(e.request, res.clone());
          return res;
        })))
    );
    return;
  }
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
