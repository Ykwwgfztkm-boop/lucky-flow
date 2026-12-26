/* Lucky Flow · 幸运封面 — Service Worker（离线缓存）
 * 经典脚本，无依赖。修改本站任何静态资源后，请把 CACHE_VERSION 加一，
 * 已安装的 App 会在下次联网打开时自动更新。
 *
 * 更新策略：
 * - 预缓存 URL 带 ?lf=<版本号>，绕过浏览器 HTTP 缓存，保证新版本缓存里是最新文件；
 * - 读取缓存时使用 ignoreSearch: true，页面里正常的不带参数请求也能命中；
 * - 页面导航：联网优先（no-cache 向服务器确认），断网回退到缓存的 index.html；
 * - 其余同源静态资源：缓存优先，未命中再联网并顺手缓存。
 */
'use strict';

var CACHE_VERSION = 'lucky-flow-v10';

var BASE_PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/liquid-glass.css',
  './css/app.css',
  './js/library.js',
  './js/audio.js',
  './js/haptics.js',
  './js/app.js',
  './js/pwa.js',
  './assets/samples/manifest.js',
  './assets/samples/sample-01.jpg',
  './assets/samples/sample-02.jpg',
  './assets/samples/sample-03.jpg',
  './assets/samples/sample-04.jpg',
  './assets/samples/sample-05.jpg',
  './assets/samples/sample-06.jpg',
  './assets/samples/sample-07.jpg',
  './assets/samples/sample-08.jpg',
  './assets/samples/sample-09.jpg',
  './assets/samples/sample-10.jpg',
  './assets/samples/sample-11.jpg',
  './assets/samples/sample-12.jpg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon-180.png'
];

var PRECACHE = BASE_PRECACHE.map(function (url) {
  if (url === './' || url === './index.html') return url;
  return url + '?lf=' + CACHE_VERSION;
});

self.addEventListener('install', function (event) {
  event.waitUntil((async function () {
    var cache = await caches.open(CACHE_VERSION);
    /* 逐项预缓存（6 路并发 + 失败重试一次），任何单项失败都不会拖垮整个安装，
       失败项写入 __precache_failed.txt 方便诊断。 */
    var queue = PRECACHE.slice();
    var failed = [];
    async function worker() {
      while (queue.length) {
        var url = queue.shift();
        var ok = false;
        for (var attempt = 0; attempt < 2 && !ok; attempt++) {
          try {
            var res = await fetch(new Request(url, { cache: 'reload' }));
            if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : 'none'));
            await cache.put(url, res);
            ok = true;
          } catch (err) {
            if (attempt === 1) failed.push(url + ' :: ' + (err && err.message ? err.message : String(err)));
          }
        }
      }
    }
    var workers = [];
    for (var i = 0; i < 6; i++) workers.push(worker());
    await Promise.all(workers);
    if (failed.length) {
      try {
        await cache.put(new Request('./__precache_failed.txt'), new Response(failed.join('\n'), {
          headers: { 'content-type': 'text/plain; charset=utf-8' }
        }));
      } catch (e) { /* ignore */ }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key.indexOf('lucky-flow-') === 0 && key !== CACHE_VERSION) {
          return caches.delete(key);
        }
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  /* 页面导航：优先联网拿最新版，断网时回退到缓存的首页 */
  if (req.mode === 'navigate') {
    var net;
    try {
      net = fetch(req, { cache: 'no-cache' });
    } catch (e) {
      net = fetch(req);
    }
    event.respondWith(
      net.catch(function () {
        return fetch(req);
      }).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_VERSION).then(function (cache) {
            cache.put('./index.html', copy);
          });
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html', { ignoreSearch: true }).then(function (cached) {
          return cached || caches.match('./', { ignoreSearch: true });
        });
      })
    );
    return;
  }

  /* 其余同源静态资源：缓存优先，未命中再联网并顺手缓存 */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(req, { cache: 'no-cache' }).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE_VERSION).then(function (cache) {
            cache.put(req, copy);
          });
        }
        return res;
      });
    })
  );
});
