/*!
 * KPF 서비스 워커 v2 — 타로 덱 cache-first + 앱 셸(오프라인 오늘의 카드)
 *
 * 전략
 *   /assets/tarot/      : cache-first + 백그라운드 갱신
 *   HTML 문서(내비게이션): network-first, 실패 시 캐시(오프라인) → 마지막으로 본 오늘 카드 표시
 *   같은 출처 정적 자산   : stale-while-revalidate
 *   그 외(외부 이미지·API) : 통과
 *
 * 이미지·자산이 바뀌면 VERSION을 올려 새 캐시를 만드세요.
 */
var VERSION = 'kpf-v25';
var DECK_CACHE = 'kpf-tarot-v4';
var SHELL_CACHE = 'kpf-shell-' + VERSION;
var PREFIX = '/assets/tarot/';

var PRECACHE = [
  './',
  'index.html',
  'fortune.html',
  'tarot.html',
  'tarot-pick.html',
  'birthday-match.html',
  'dex.html',
  'data/config.json',
  'data/i18n-meta.json',
  'i18n/ko.json',
  'i18n/en.json',
  'assets/css/app.css',
  'assets/js/core/config.js',
  'assets/js/core/gumroad.js',
  'assets/js/core/ads.js',
  'assets/js/engine/tarot-compose.js',
  'data/tarot-frames.json'
];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(DECK_CACHE).then(function (cache) {
      return cache.addAll(['assets/tarot/neon-v1/back.webp']).catch(function () { });
    }).then(function () {
      return caches.open(SHELL_CACHE).then(function (cache) {
        /* 없는 파일이 하나 있어도 설치가 실패하지 않도록 개별 add */
        return Promise.all(PRECACHE.map(function (u) {
          return cache.add(new Request(u, { cache: 'reload' })).catch(function () { });
        }));
      });
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return (k.indexOf('kpf-shell-') === 0 && k !== SHELL_CACHE) ||
          (k.indexOf('kpf-tarot-') === 0 && k !== DECK_CACHE);
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function networkFirst(req) {
  return fetch(req).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      caches.open(SHELL_CACHE).then(function (c) { c.put(req, copy); });
    }
    return res;
  }).catch(function () {
    return caches.match(req).then(function (hit) {
      return hit || caches.match('index.html') || caches.match('./');
    });
  });
}

function staleWhileRevalidate(req) {
  return caches.open(SHELL_CACHE).then(function (cache) {
    return cache.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    });
  });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  if (url.pathname.indexOf(PREFIX) >= 0) {
    event.respondWith(
      caches.open(DECK_CACHE).then(function (cache) {
        return cache.match(req).then(function (hit) {
          if (hit) {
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
    return;
  }

  if (req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0) {
    event.respondWith(networkFirst(req));
    return;
  }

  /* 약관·개인정보처리방침 문구는 i18n 사전이 우선하므로 사전은 항상 네트워크에서 먼저 받는다.
     (캐시 우선이면 배포 직후 한 번은 옛 문구가 보인다.) */
  if (url.pathname.indexOf('/i18n/') >= 0) {
    event.respondWith(networkFirst(req));
    return;
  }

  if (/\.(js|css|json|png|jpg|jpeg|webp|svg|woff2?)$/.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(req));
  }
});
