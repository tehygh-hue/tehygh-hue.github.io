/*!
 * KPF 서비스 워커 — 타로 덱 이미지 cache-first
 * 범위: /kpop-fortune/ 이하. 타로 이미지(/assets/tarot/)만 캐시하고 나머지는 그대로 통과시킵니다.
 * 이미지가 바뀌면 DECK_VERSION을 올려 새 캐시를 만드세요.
 */
var DECK_VERSION = 'kpf-tarot-v1';
var PREFIX = '/assets/tarot/';

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(DECK_VERSION).then(function (cache) {
      return cache.addAll(['assets/tarot/neon-v1/back.webp']).catch(function () { });
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('kpf-tarot-') === 0 && k !== DECK_VERSION; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(PREFIX) < 0) return;

  event.respondWith(
    caches.open(DECK_VERSION).then(function (cache) {
      return cache.match(req).then(function (hit) {
        if (hit) {
          /* 백그라운드 갱신 (stale-while-revalidate 느낌) */
          fetch(req).then(function (res) {
            if (res && res.ok) cache.put(req, res.clone());
          }).catch(function () { });
          return hit;
        }
        return fetch(req).then(function (res) {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        });
      });
    })
  );
});
