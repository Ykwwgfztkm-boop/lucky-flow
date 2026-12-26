/* Lucky Flow · 图片库模块 (js/library.js)
 * Classic script IIFE. Exposes window.LuckyLibrary. No dependencies, no network, no ES modules.
 * Contract: DESIGN.md §5.6, §8.3, §8.4, §9.3.
 *
 * Responsibilities:
 *  - load/validate user photos from IndexedDB (db "luckyflow" v1, store "photos", keyPath "id")
 *    with graceful in-memory fallback when IDB is unavailable;
 *  - merge built-in samples (window.LUCKY_SAMPLES, filtered by localStorage "luckyflow.hiddenSamples")
 *    with user photos (createdAt descending);
 *  - decode/preload images and compute { ambient, rgb, accent, hue } with safe fallbacks;
 *  - accept dropped/selected files: type + size filter, fingerprint dedupe, decode, resize to
 *    max 1600 JPEG 0.86, content-hash dedupe, 300-photo quota, IDB persist with quota handling;
 *  - remove / undo removal / restore samples, and emit change + progress events.
 */
(function () {
  'use strict';

  /* ------------------------------ constants ------------------------------ */

  var DB_NAME = 'luckyflow';
  var DB_VERSION = 1;
  var STORE_NAME = 'photos';
  var HIDDEN_KEY = 'luckyflow.hiddenSamples';
  var DEFAULT_LIMIT = 300;
  var MAX_FILE_BYTES = 50 * 1024 * 1024;      // > 50 MB rejected as tooBig
  var DIRECT_MAX_BYTES = 900 * 1024;          // direct-store limit when <= 1600px
  var FALLBACK_MAX_BYTES = 12 * 1024 * 1024;  // fallback original when toBlob fails
  var MAX_EDGE = 1600;
  var JPEG_QUALITY = 0.86;
  var AMBIENT_SIZE = 64;
  var AMBIENT_QUALITY = 0.7;
  var BG_COLOR = '#0B0C10';
  var DEFAULT_ACCENT = '#FFC66D';
  var DEFAULT_RGB = '255 190 110';
  var DEFAULT_HUE = 30;
  var USER_PHOTO_NAME = '我的照片';
  var SAMPLE_FALLBACK_NAME = '示例照片';
  var OPEN_TIMEOUT_MS = 800;
  var IMAGE_TIMEOUT_MS = 6000;
  var INIT_CONCURRENCY = 6;
  var BASE36 = '0123456789abcdefghijklmnopqrstuvwxyz';

  var EXT_MIME = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    avif: 'image/avif',
    heic: 'image/heic',
    heif: 'image/heif'
  };

  var DIRECT_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);

  // Explicitly rejected types: SVG / BMP / TIFF / ICO / PDF / non-photo formats.
  var REJECT_MIMES = new Set([
    'image/svg+xml', 'image/bmp', 'image/x-ms-bmp', 'image/x-bmp', 'image/tiff', 'image/x-tiff',
    'image/x-icon', 'image/vnd.microsoft.icon', 'image/ico', 'image/cur', 'image/x-cursor',
    'application/pdf', 'application/postscript'
  ]);

  var REJECT_EXTS = new Set([
    'svg', 'svgz', 'bmp', 'dib', 'tif', 'tiff', 'ico', 'cur', 'pdf', 'ps', 'eps', 'ai',
    'mp4', 'm4v', 'mov', 'webm', 'avi', 'mkv', 'wmv', 'flv', '3gp', '3g2', 'ogv', 'mpeg', 'mpg',
    'mp3', 'wav', 'm4a', 'ogg', 'flac', 'aac',
    'zip', 'rar', '7z', 'tar', 'gz', 'txt', 'rtf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
    'json', 'js', 'mjs', 'css', 'html', 'htm', 'xml', 'md', 'csv', 'exe', 'dmg', 'bin', 'psd', 'sketch', 'fig'
  ]);

  /* ------------------------------- state --------------------------------- */

  var changeListeners = new Set();
  var progressListeners = new Set();

  var initPromise = null;

  var db = null;                   // IDBDatabase | null
  var mode = 'memory';             // 'idb' | 'memory'

  var manifest = [];               // validated samples, manifest order
  var manifestById = new Map();    // id -> sample entry
  var manifestIds = new Set();     // known sample ids
  var hiddenSet = new Set();       // hidden sample ids (localStorage backed)

  var sampleEntries = new Map();   // sample id -> { meta } (kept even while hidden)
  var userEntries = new Map();     // user id -> { record, url, meta }

  var fingerprints = new Set();    // existing user fingerprints
  var hashes = new Set();          // existing user content hashes

  var processing = false;          // one addFiles batch at a time
  var pendingSlots = 0;            // quota slots reserved across async writes (add/undo)
  var lastCreatedAt = 0;           // high-water mark for deterministic createdAt ordering

  /* ---------------------------- small helpers ---------------------------- */

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function clampByte(n) {
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(255, Math.round(n)));
  }

  function toNum(v) {
    var n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  function pad8(hex) {
    var s = String(hex);
    while (s.length < 8) s = '0' + s;
    return s;
  }

  function yieldToMain() {
    return new Promise(function (resolve) {
      setTimeout(resolve, 0);
    });
  }

  function randomBase36(len) {
    var out = '';
    try {
      if (typeof crypto !== 'undefined' && crypto && typeof crypto.getRandomValues === 'function') {
        var buf = new Uint8Array(len);
        crypto.getRandomValues(buf);
        for (var i = 0; i < len; i++) out += BASE36[buf[i] % 36];
        return out;
      }
    } catch (_) { /* fall through to Math.random */ }
    for (var j = 0; j < len; j++) out += BASE36[Math.floor(Math.random() * 36)];
    return out;
  }

  function reportListenerError(err) {
    try {
      if (typeof console !== 'undefined' && console && typeof console.error === 'function') {
        console.error('[LuckyLibrary] listener error', err);
      }
    } catch (_) { /* ignore */ }
  }

  function getLimit() {
    var v = Number(api.PHOTO_LIMIT);
    if (!Number.isFinite(v) || v < 0) return DEFAULT_LIMIT;
    return Math.floor(v);
  }

  function getExt(name) {
    var s = typeof name === 'string' ? name : '';
    var i = s.lastIndexOf('.');
    if (i < 0 || i === s.length - 1) return '';
    return s.slice(i + 1).toLowerCase();
  }

  /* --------------------------- hash (FNV-1a 64) --------------------------- */
  /* Two 32-bit halves; no crypto.subtle, works in non-secure contexts / file://. */

  function fnv1a64(bytes) {
    var hi = 0xcbf29ce4 >>> 0;
    var lo = 0x84222325 >>> 0;
    var P0 = 0x1b3;   // low 32 bits of the FNV-1a 64-bit prime 0x100000001b3
    var P1 = 0x100;   // high 32 bits
    for (var i = 0; i < bytes.length; i++) {
      lo = (lo ^ bytes[i]) >>> 0;
      var prod = lo * P0;                              // exact: < 2^41
      var newLo = prod >>> 0;
      var carry = Math.floor(prod / 4294967296);
      var cross = carry + lo * P1 + hi * P0;           // exact: < 2^42
      hi = cross >>> 0;
      lo = newLo;
    }
    return pad8(hi.toString(16)) + pad8(lo.toString(16));
  }

  async function readBlobBytes(blob) {
    if (blob && typeof blob.arrayBuffer === 'function') {
      var buf = await blob.arrayBuffer();
      return new Uint8Array(buf);
    }
    return await new Promise(function (resolve, reject) {
      try {
        var fr = new FileReader();
        fr.onload = function () { resolve(new Uint8Array(fr.result)); };
        fr.onerror = function () { reject(fr.error || new Error('blob read failed')); };
        fr.readAsArrayBuffer(blob);
      } catch (e) {
        reject(e);
      }
    });
  }

  async function hashBlob(blob) {
    try {
      var bytes = await readBlobBytes(blob);
      return fnv1a64(bytes);
    } catch (_) {
      return '';
    }
  }

  /* ----------------------------- color helpers ---------------------------- */

  function rgbToHsl(r, g, b) {
    r = r / 255; g = g / 255; b = b / 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var l = (max + min) / 2;
    var h = 0;
    var s = 0;
    var d = max - min;
    if (d > 1e-9) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    if (h < 0) h += 360;
    if (h >= 360) h -= 360;
    return { h: h, s: s, l: l };
  }

  function hueToRgb(p, q, t) {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = clamp(s, 0, 1);
    l = clamp(l, 0, 1);
    if (s === 0) {
      var v = clampByte(l * 255);
      return { r: v, g: v, b: v };
    }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    var hn = h / 360;
    return {
      r: clampByte(hueToRgb(p, q, hn + 1 / 3) * 255),
      g: clampByte(hueToRgb(p, q, hn) * 255),
      b: clampByte(hueToRgb(p, q, hn - 1 / 3) * 255)
    };
  }

  function hex2(n) {
    var s = clampByte(n).toString(16);
    return s.length < 2 ? '0' + s : s;
  }

  function rgbToHex(r, g, b) {
    return ('#' + hex2(r) + hex2(g) + hex2(b)).toUpperCase();
  }

  /* Hue (0-359) derived from an accent hex string. Falls back to DEFAULT_HUE. */
  function hueFromHex(hex) {
    try {
      var s = String(hex || '').trim();
      if (s.charAt(0) === '#') s = s.slice(1);
      if (s.length === 3) s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
      if (!/^[0-9a-fA-F]{6}$/.test(s)) return DEFAULT_HUE;
      var r = parseInt(s.slice(0, 2), 16);
      var g = parseInt(s.slice(2, 4), 16);
      var b = parseInt(s.slice(4, 6), 16);
      var hsl = rgbToHsl(r, g, b);
      if (!Number.isFinite(hsl.h)) return DEFAULT_HUE;
      var h = Math.round(hsl.h) % 360;
      return h < 0 ? h + 360 : h;
    } catch (_) {
      return DEFAULT_HUE;
    }
  }

  /*
   * Compute { ambient, rgb, accent, hue } from a drawable source (ImageBitmap / HTMLImageElement).
   * Center-crop to 64x64, average color -> rgb, push saturation/lightness into a readable range
   * for accent (hue preserved; neutral images fall back to brand amber), hue derived from accent.
   * Any canvas/pixel failure (e.g. tainted canvas under file://) -> warm amber fallback.
   */
  function computeMeta(source, srcW, srcH, fallbackSrc) {
    var fallback = {
      ambient: fallbackSrc,
      rgb: DEFAULT_RGB,
      accent: DEFAULT_ACCENT,
      hue: DEFAULT_HUE
    };
    try {
      if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') return fallback;
      var sw = toNum(srcW) || (source && toNum(source.width));
      var sh = toNum(srcH) || (source && toNum(source.height));
      if (!(sw > 0 && sh > 0)) return fallback;

      var size = AMBIENT_SIZE;
      var canvas = document.createElement('canvas');
      if (!canvas || typeof canvas.getContext !== 'function') return fallback;
      canvas.width = size;
      canvas.height = size;
      var ctx = null;
      try { ctx = canvas.getContext('2d', { willReadFrequently: true }); } catch (_) { ctx = null; }
      if (!ctx) { try { ctx = canvas.getContext('2d'); } catch (_) { ctx = null; } }
      if (!ctx) return fallback;

      var side = Math.min(sw, sh);
      var sx = (sw - side) / 2;
      var sy = (sh - side) / 2;
      ctx.fillStyle = BG_COLOR;
      ctx.fillRect(0, 0, size, size);
      try {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
      } catch (_) { /* non-fatal */ }
      ctx.drawImage(source, sx, sy, side, side, 0, 0, size, size);

      var data;
      try {
        data = ctx.getImageData(0, 0, size, size).data;
      } catch (_) {
        return fallback; // tainted canvas or read failure
      }

      var ambient = fallbackSrc;
      try {
        var url = canvas.toDataURL('image/jpeg', AMBIENT_QUALITY);
        if (typeof url === 'string' && url.indexOf('data:image/') === 0) ambient = url;
      } catch (_) {
        ambient = fallbackSrc;
      }

      var n = size * size;
      if (!data || data.length < n * 4) {
        return { ambient: ambient, rgb: DEFAULT_RGB, accent: DEFAULT_ACCENT, hue: DEFAULT_HUE };
      }

      var sr = 0, sg = 0, sb = 0;
      for (var i = 0; i < data.length; i += 4) {
        sr += data[i];
        sg += data[i + 1];
        sb += data[i + 2];
      }
      var ar = clampByte(sr / n);
      var ag = clampByte(sg / n);
      var ab = clampByte(sb / n);
      var rgb = ar + ' ' + ag + ' ' + ab;

      var hsl = rgbToHsl(ar, ag, ab);
      var accent = DEFAULT_ACCENT;
      // Neutral / near-black / near-white images keep the brand amber accent.
      if (hsl.s >= 0.06 && hsl.l > 0.02 && hsl.l < 0.98) {
        var s2 = clamp(hsl.s * 1.25 + 0.1, 0.55, 0.75);
        var l2 = clamp(hsl.l, 0.62, 0.72);
        var out = hslToRgb(hsl.h, s2, l2);
        accent = rgbToHex(out.r, out.g, out.b);
      }
      var hue = hueFromHex(accent);

      return { ambient: ambient, rgb: rgb, accent: accent, hue: hue };
    } catch (_) {
      return fallback;
    }
  }

  /* ----------------------------- image loading ---------------------------- */

  /* Load an image URL and decode it. Rejects on error, zero dimensions, or timeout. */
  function loadImageElement(src) {
    return new Promise(function (resolve, reject) {
      var img;
      try {
        img = new Image();
      } catch (_) {
        reject(new Error('Image unavailable'));
        return;
      }
      var finished = false;
      var timer = null;
      function done(ok) {
        if (finished) return;
        finished = true;
        if (timer !== null) { clearTimeout(timer); timer = null; }
        img.onload = null;
        img.onerror = null;
        if (ok) resolve(img);
        else reject(new Error('Image failed to load'));
      }
      try { img.decoding = 'async'; } catch (_) { /* ignore */ }
      try { img.style.imageOrientation = 'from-image'; } catch (_) { /* ignore */ }
      timer = setTimeout(function () { done(false); }, IMAGE_TIMEOUT_MS);
      img.onload = function () {
        var w = img.naturalWidth || img.width || 0;
        var h = img.naturalHeight || img.height || 0;
        if (!(w > 0 && h > 0)) { done(false); return; }
        if (typeof img.decode === 'function') {
          try {
            img.decode().then(function () { done(true); }, function () { done(false); });
          } catch (_) {
            done(true);
          }
        } else {
          done(true);
        }
      };
      img.onerror = function () { done(false); };
      try {
        img.src = src;
      } catch (_) {
        done(false);
      }
    });
  }

  /*
   * Decode a File/Blob into a drawable source.
   * Primary: createImageBitmap(file, { imageOrientation: 'from-image' }) (corrects EXIF).
   * Fallback: object URL + <img> + decode() (browser applies image-orientation: from-image).
   * Resolves { source, width, height, release() }, rejects when undecodable.
   */
  async function decodeFile(file) {
    if (typeof createImageBitmap === 'function') {
      try {
        var bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
        if (bmp && bmp.width > 0 && bmp.height > 0) {
          return {
            source: bmp,
            width: bmp.width,
            height: bmp.height,
            release: function () {
              try { if (typeof bmp.close === 'function') bmp.close(); } catch (_) { /* ignore */ }
            }
          };
        }
        try { if (bmp && typeof bmp.close === 'function') bmp.close(); } catch (_) { /* ignore */ }
      } catch (_) {
        /* fall through to Image fallback */
      }
    }
    var url = URL.createObjectURL(file);
    try {
      var img = await loadImageElement(url);
      var w = img.naturalWidth || img.width || 0;
      var h = img.naturalHeight || img.height || 0;
      if (!(w > 0 && h > 0)) throw new Error('Empty image');
      return {
        source: img,
        width: w,
        height: h,
        release: function () {
          try { img.src = ''; } catch (_) { /* ignore */ }
        }
      };
    } finally {
      try { URL.revokeObjectURL(url); } catch (_) { /* ignore */ }
    }
  }

  /* --------------------------- resize / encode ---------------------------- */

  function scaleDims(w, h, maxEdge) {
    var max = Math.max(w, h);
    if (!(max > 0)) return { w: 1, h: 1 };
    if (max <= maxEdge) return { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)) };
    var k = maxEdge / max;
    return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
  }

  function fillBackgroundAndDraw(ctx, source, sw, sh, dw, dh) {
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, dw, dh);
    try {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    } catch (_) { /* ignore */ }
    ctx.drawImage(source, 0, 0, sw, sh, 0, 0, dw, dh);
  }

  function htmlCanvasToJpeg(canvas) {
    return new Promise(function (resolve) {
      try {
        canvas.toBlob(function (blob) {
          resolve(blob && blob.size > 0 ? blob : null);
        }, 'image/jpeg', JPEG_QUALITY);
      } catch (_) {
        resolve(null);
      }
    });
  }

  /*
   * Re-encode a decoded source to JPEG 0.86 at dw x dh, flattening alpha onto #0B0C10.
   * Tries OffscreenCanvas first, then a detached <canvas>. Resolves Blob or null.
   */
  async function encodeResizedJpeg(source, sw, sh, dw, dh) {
    if (typeof OffscreenCanvas === 'function') {
      try {
        var oc = new OffscreenCanvas(dw, dh);
        if (oc && typeof oc.convertToBlob === 'function' && typeof oc.getContext === 'function') {
          var octx = oc.getContext('2d');
          if (octx) {
            fillBackgroundAndDraw(octx, source, sw, sh, dw, dh);
            var blob = null;
            try {
              blob = await oc.convertToBlob({ type: 'image/jpeg', quality: JPEG_QUALITY });
            } catch (_) {
              blob = null;
            }
            if (blob && blob.size > 0) return blob;
          }
        }
      } catch (_) {
        /* fall through to HTML canvas */
      }
    }
    try {
      if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') return null;
      var canvas = document.createElement('canvas');
      if (!canvas || typeof canvas.getContext !== 'function') return null;
      canvas.width = dw;
      canvas.height = dh;
      var ctx = canvas.getContext('2d');
      if (!ctx) return null;
      fillBackgroundAndDraw(ctx, source, sw, sh, dw, dh);
      var out = await htmlCanvasToJpeg(canvas);
      if (out && out.size > 0) return out;
    } catch (_) {
      /* ignore */
    }
    return null;
  }

  /* --------------------------- file classification ------------------------ */

  function classifyFile(file) {
    var ext = getExt(file && file.name);
    var mime = '';
    try {
      mime = String((file && file.type) || '').toLowerCase().split(';')[0].trim();
    } catch (_) {
      mime = '';
    }
    if (mime === 'image/jpg' || mime === 'image/pjpeg') mime = 'image/jpeg';
    else if (mime === 'image/x-png') mime = 'image/png';

    var isImage = false;
    if (!REJECT_MIMES.has(mime) && !REJECT_EXTS.has(ext)) {
      if (mime.indexOf('image/') === 0) isImage = true;
      else if (Object.prototype.hasOwnProperty.call(EXT_MIME, ext)) isImage = true;
    }

    var canonical = mime || EXT_MIME[ext] || '';
    var isHeic = ext === 'heic' || ext === 'heif' ||
      mime === 'image/heic' || mime === 'image/heif' ||
      mime === 'image/heic-sequence' || mime === 'image/heif-sequence';

    return { isImage: isImage, isHeic: isHeic, mime: canonical, ext: ext };
  }

  function fingerprintOf(file) {
    var name = typeof file.name === 'string' ? file.name : '';
    var size = Number.isFinite(file.size) ? file.size : 0;
    var lm = Number.isFinite(file.lastModified) ? file.lastModified : 0;
    return name + '|' + size + '|' + lm;
  }

  /* Plain Blob copy with a proper MIME so IDB / <img> never rely on sniffing. */
  function typedBlob(file, mime) {
    var type = mime || (file && file.type) || '';
    try {
      return new Blob([file], { type: type });
    } catch (_) {
      return file;
    }
  }

  function toFileArray(input) {
    var items = [];
    try {
      if (!input) return items;
      if (typeof input === 'object' && typeof input.name === 'string' && typeof input.size === 'number') {
        items = [input];
      } else if (typeof input.length === 'number') {
        items = Array.prototype.slice.call(input);
      } else if (typeof input[Symbol.iterator] === 'function') {
        items = Array.from(input);
      }
    } catch (_) {
      items = [];
    }
    return items.filter(function (f) {
      return f && typeof f === 'object' && typeof f.size === 'number' && typeof f.name === 'string';
    });
  }

  function emptyErrors() {
    return {
      notImage: 0,
      tooBig: 0,
      duplicate: 0,
      heic: 0,
      unreadable: 0,
      limitCut: 0,
      storageFull: 0,
      busy: 0
    };
  }

  function sumErrors(e) {
    return e.notImage + e.tooBig + e.duplicate + e.heic + e.unreadable + e.limitCut + e.storageFull + e.busy;
  }

  function makeResult(errors, added) {
    return {
      added: added,
      skipped: sumErrors(errors),
      errors: errors,
      limitCut: errors.limitCut
    };
  }

  /* ------------------------------ IDB layer ------------------------------- */

  function idbOpen() {
    return new Promise(function (resolve) {
      var done = false;
      var timer = null;
      function finish(result) {
        if (done) return;
        done = true;
        if (timer !== null) {
          clearTimeout(timer);
          timer = null;
        }
        resolve(result);
      }
      try {
        if (typeof indexedDB === 'undefined' || !indexedDB || typeof indexedDB.open !== 'function') {
          finish(null);
          return;
        }
        timer = setTimeout(function () { finish(null); }, OPEN_TIMEOUT_MS);
        var req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function () {
          try {
            var d = req.result;
            if (d && d.objectStoreNames && !d.objectStoreNames.contains(STORE_NAME)) {
              d.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
          } catch (_) { /* ignore */ }
        };
        req.onsuccess = function () {
          var d = req.result;
          if (done) {
            try { d.close(); } catch (_) { /* ignore */ }
            return;
          }
          var ok = false;
          try {
            ok = !!d && !!d.objectStoreNames && d.objectStoreNames.contains(STORE_NAME);
          } catch (_) {
            ok = false;
          }
          if (!ok) {
            try { d.close(); } catch (_) { /* ignore */ }
            finish(null);
            return;
          }
          try {
            d.onversionchange = function () {
              try { d.close(); } catch (_) { /* ignore */ }
              if (db === d) {
                db = null;
                mode = 'memory';
              }
            };
          } catch (_) { /* ignore */ }
          finish(d);
        };
        req.onerror = function () { finish(null); };
        req.onblocked = function () { finish(null); };
      } catch (_) {
        finish(null);
      }
    });
  }

  function idbReadAll(d) {
    return new Promise(function (resolve, reject) {
      try {
        var tx = d.transaction(STORE_NAME, 'readonly');
        var store = tx.objectStore(STORE_NAME);
        var results = [];
        var req = store.openCursor();
        var failed = false;
        req.onsuccess = function () {
          var cursor = req.result;
          if (!cursor) return;
          results.push({ key: cursor.key, value: cursor.value });
          try {
            cursor.continue();
          } catch (e) {
            failed = true;
            reject(e);
          }
        };
        req.onerror = function () {
          failed = true;
          reject(req.error || new Error('IDB read failed'));
        };
        tx.oncomplete = function () {
          if (!failed) resolve(results);
        };
        tx.onerror = function () {
          if (!failed) reject(tx.error || new Error('IDB read transaction failed'));
        };
        tx.onabort = function () {
          if (!failed) reject(tx.error || new Error('IDB read transaction aborted'));
        };
      } catch (e) {
        reject(e);
      }
    });
  }

  /* method: 'put' | 'delete'. Resolves on transaction completion; rejects on any error. */
  function idbWrite(d, method, value) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      function settle(ok, err) {
        if (settled) return;
        settled = true;
        if (ok) resolve();
        else reject(err || new Error('IDB write failed'));
      }
      try {
        var tx = d.transaction(STORE_NAME, 'readwrite');
        var reqErr = null;
        tx.oncomplete = function () { settle(true); };
        tx.onerror = function () { settle(false, tx.error || reqErr || new Error('IDB write failed')); };
        tx.onabort = function () { settle(false, tx.error || reqErr || new Error('AbortError')); };
        var store = tx.objectStore(STORE_NAME);
        var req = method === 'delete' ? store.delete(value) : store.put(value);
        req.onerror = function () { reqErr = req.error; };
      } catch (e) {
        settle(false, e);
      }
    });
  }

  /* --------------------------- localStorage hidden ------------------------ */

  function readHidden() {
    var arr = [];
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        var raw = localStorage.getItem(HIDDEN_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            arr = parsed.filter(function (x) { return typeof x === 'string' && x; });
          }
        }
      }
    } catch (_) {
      arr = [];
    }
    if (manifestIds.size) {
      arr = arr.filter(function (id) { return manifestIds.has(id); });
    }
    return arr;
  }

  function orderedHiddenIds() {
    var out = [];
    if (manifest.length) {
      for (var i = 0; i < manifest.length; i++) {
        if (hiddenSet.has(manifest[i].id)) out.push(manifest[i].id);
      }
      hiddenSet.forEach(function (id) {
        if (!manifestById.has(id)) out.push(id);
      });
    } else {
      hiddenSet.forEach(function (id) { out.push(id); });
    }
    return out;
  }

  function writeHidden() {
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        localStorage.setItem(HIDDEN_KEY, JSON.stringify(orderedHiddenIds()));
      }
    } catch (_) { /* storage unavailable: degrade silently */ }
  }

  /* ------------------------------ manifest -------------------------------- */

  function readManifest() {
    var raw = [];
    try {
      if (typeof window !== 'undefined' && Array.isArray(window.LUCKY_SAMPLES)) raw = window.LUCKY_SAMPLES;
    } catch (_) {
      raw = [];
    }
    var out = [];
    var seen = new Set();
    for (var i = 0; i < raw.length; i++) {
      var item = raw[i];
      if (!item || typeof item !== 'object') continue;
      var id = typeof item.id === 'string' ? item.id : '';
      var src = typeof item.src === 'string' ? item.src : '';
      if (!id || !src || seen.has(id)) continue;
      seen.add(id);
      out.push({
        id: id,
        src: src,
        title: typeof item.title === 'string' ? item.title : '',
        alt: typeof item.alt === 'string' ? item.alt : ''
      });
    }
    return out;
  }

  /* ----------------------------- record shape ----------------------------- */

  function normaliseRecord(rec) {
    var name = typeof rec.name === 'string' ? rec.name : '';
    var blob = rec.blob;
    var lastModified = Number.isFinite(rec.lastModified) ? rec.lastModified : 0;
    var size = Number.isFinite(rec.size) ? rec.size : (blob && Number.isFinite(blob.size) ? blob.size : 0);
    var width = Number.isFinite(rec.width) && rec.width > 0 ? rec.width : 0;
    var height = Number.isFinite(rec.height) && rec.height > 0 ? rec.height : 0;
    var fp = typeof rec.fingerprint === 'string' && rec.fingerprint ? rec.fingerprint : (name + '|' + size + '|' + lastModified);
    return {
      id: rec.id,
      name: name,
      blob: blob,
      createdAt: Number.isFinite(rec.createdAt) ? rec.createdAt : 0,
      size: size,
      lastModified: lastModified,
      width: width,
      height: height,
      fingerprint: fp,
      contentHash: typeof rec.contentHash === 'string' ? rec.contentHash : '',
      kind: 'user'
    };
  }

  function cloneRecord(rec) {
    return {
      id: rec.id,
      name: rec.name,
      blob: rec.blob,
      createdAt: rec.createdAt,
      size: rec.size,
      lastModified: rec.lastModified,
      width: rec.width,
      height: rec.height,
      fingerprint: rec.fingerprint,
      contentHash: rec.contentHash,
      kind: 'user'
    };
  }

  /* Deterministic suffix from content hash when available; random only as a fallback. */
  function makeUserId(createdAt, contentHash, usedIds) {
    var base = 'u_' + Math.max(0, Math.floor(toNum(createdAt))).toString(36) + '_';
    var seed = String(contentHash || '').toLowerCase().replace(/[^0-9a-z]/g, '');
    var suffix = seed ? seed.slice(0, 4) : randomBase36(4);
    var id = base + suffix;
    var take = 4;
    while (usedIds.has(id) && seed && take < seed.length) {
      take = Math.min(8, take + 2);
      id = base + seed.slice(0, take);
    }
    var guard = 0;
    while (usedIds.has(id) && guard < 50) {
      guard++;
      id = base + randomBase36(5);
    }
    return id;
  }

  /* ----------------------------- photo objects ---------------------------- */

  function samplePhoto(s, meta) {
    var p = {
      id: s.id,
      name: s.title || SAMPLE_FALLBACK_NAME,
      src: s.src,
      thumbSrc: s.src,
      ambient: meta.ambient,
      accent: meta.accent,
      rgb: meta.rgb,
      hue: meta.hue,
      isSample: true
    };
    if (s.title) p.title = s.title;
    if (s.alt) p.alt = s.alt;
    p.width = meta.width || 900;
    p.height = meta.height || 900;
    return p;
  }

  function userPhoto(entry) {
    var rec = entry.record;
    var meta = entry.meta;
    return {
      id: rec.id,
      name: USER_PHOTO_NAME,
      src: entry.url,
      thumbSrc: entry.url,
      ambient: meta.ambient || entry.url,
      accent: meta.accent || DEFAULT_ACCENT,
      rgb: meta.rgb || DEFAULT_RGB,
      hue: Number.isFinite(meta.hue) ? meta.hue : DEFAULT_HUE,
      isSample: false,
      width: meta.width || rec.width || 0,
      height: meta.height || rec.height || 0,
      createdAt: rec.createdAt
    };
  }

  function compareUserEntries(a, b) {
    var ca = Number.isFinite(a.record.createdAt) ? a.record.createdAt : 0;
    var cb = Number.isFinite(b.record.createdAt) ? b.record.createdAt : 0;
    if (cb !== ca) return cb - ca;
    var ia = String(a.record.id), ib = String(b.record.id);
    return ia < ib ? -1 : ia > ib ? 1 : 0;
  }

  function rebuildDedupeSets() {
    fingerprints = new Set();
    hashes = new Set();
    userEntries.forEach(function (entry) {
      var rec = entry.record;
      if (rec.fingerprint) fingerprints.add(rec.fingerprint);
      if (rec.contentHash) hashes.add(rec.contentHash);
    });
  }

  function visibleCount() {
    var count = 0;
    for (var i = 0; i < manifest.length; i++) {
      var id = manifest[i].id;
      if (!hiddenSet.has(id) && sampleEntries.has(id)) count++;
    }
    return count + userEntries.size + pendingSlots;
  }

  function findPhotoIndex(id) {
    var all = getAll();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === id) return i;
    }
    return -1;
  }

  /* ------------------------------ events ---------------------------------- */

  function emitChange(type) {
    var payload;
    try {
      payload = { type: type, photos: getAll(), hiddenSampleIds: getHiddenSampleIds() };
    } catch (_) {
      payload = { type: type, photos: [], hiddenSampleIds: [] };
    }
    var listeners = Array.from(changeListeners);
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](payload);
      } catch (err) {
        reportListenerError(err);
      }
    }
  }

  function emitProgress(done, total) {
    var payload = { done: done, total: total };
    var listeners = Array.from(progressListeners);
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](payload);
      } catch (err) {
        reportListenerError(err);
      }
    }
  }

  function onChange(cb) {
    if (typeof cb !== 'function') return function () {};
    changeListeners.add(cb);
    var active = true;
    return function () {
      if (!active) return;
      active = false;
      changeListeners.delete(cb);
    };
  }

  function onProgress(cb) {
    if (typeof cb !== 'function') return function () {};
    progressListeners.add(cb);
    var active = true;
    return function () {
      if (!active) return;
      active = false;
      progressListeners.delete(cb);
    };
  }

  /* ------------------------------ init ------------------------------------ */

  async function mapLimit(items, limit, fn) {
    var results = new Array(items.length);
    var next = 0;
    var count = Math.max(1, Math.min(limit, items.length));
    var workers = [];
    for (var w = 0; w < count; w++) {
      workers.push((async function () {
        for (;;) {
          var i = next++;
          if (i >= items.length) break;
          try {
            results[i] = await fn(items[i], i);
          } catch (_) {
            results[i] = undefined;
          }
        }
      })());
    }
    await Promise.all(workers);
    return results;
  }

  async function loadSampleMeta(s) {
    var img = await loadImageElement(s.src);
    var w = img.naturalWidth || img.width || 900;
    var h = img.naturalHeight || img.height || 900;
    var base = computeMeta(img, w, h, s.src);
    return {
      ambient: base.ambient,
      rgb: base.rgb,
      accent: base.accent,
      hue: base.hue,
      width: w,
      height: h
    };
  }

  /* 快速启动用的占位元数据：不等待网络图片，先把照片列表交给界面。
     真实的环境主色 / 平均色会在后台解码完成后写回 sampleEntries，
     app.js 在落定取景时会用 getById() 读到最新值。 */
  function fallbackSampleMeta(s) {
    return {
      ambient: s.src,
      rgb: '255 190 110',
      accent: '#FFC66D',
      hue: 30,
      width: 900,
      height: 900
    };
  }

  async function runInit() {
    try {
      manifest = readManifest();
      manifestById = new Map();
      manifestIds = new Set();
      for (var mi = 0; mi < manifest.length; mi++) {
        manifestById.set(manifest[mi].id, manifest[mi]);
        manifestIds.add(manifest[mi].id);
      }

      hiddenSet = new Set(readHidden());

      // 1. Open IndexedDB (graceful fallback to memory mode).
      var database = await idbOpen();
      if (database) {
        db = database;
        mode = 'idb';
      } else {
        db = null;
        mode = 'memory';
      }

      // 2. Load and validate user records.
      var rawRecords = [];
      if (db) {
        try {
          rawRecords = await idbReadAll(db);
        } catch (_) {
          rawRecords = [];
          try { db.close(); } catch (__) { /* ignore */ }
          db = null;
          mode = 'memory';
        }
      }

      var badIds = [];
      var validRecords = [];
      var seenIds = new Set();
      for (var ri = 0; ri < rawRecords.length; ri++) {
        var item = rawRecords[ri] || {};
        var value = item.value;
        var key = item.key;
        var good = !!(value && typeof value === 'object' &&
          typeof value.id === 'string' && value.id &&
          value.blob instanceof Blob && value.blob.size > 0);
        if (good && seenIds.has(value.id)) good = false;
        if (!good) {
          var delId = (typeof key === 'string' && key) ? key : (value && typeof value.id === 'string' ? value.id : null);
          if (delId !== null && delId !== undefined) badIds.push(delId);
          continue;
        }
        seenIds.add(value.id);
        validRecords.push(value);
      }
      if (db && badIds.length) {
        for (var bi = 0; bi < badIds.length; bi++) {
          try { await idbWrite(db, 'delete', badIds[bi]); } catch (_) { /* ignore */ }
        }
      }

      // 3. Decode user blobs, build blob URLs, compute metadata.
      var userResults = await mapLimit(validRecords, INIT_CONCURRENCY, async function (rec) {
        var url = '';
        try {
          url = URL.createObjectURL(rec.blob);
          var img = await loadImageElement(url);
          var w = img.naturalWidth || img.width || toNum(rec.width) || 1;
          var h = img.naturalHeight || img.height || toNum(rec.height) || 1;
          var base = computeMeta(img, w, h, url);
          return {
            ok: true,
            rec: rec,
            url: url,
            meta: { ambient: base.ambient, rgb: base.rgb, accent: base.accent, hue: base.hue, width: w, height: h }
          };
        } catch (_) {
          if (url) { try { URL.revokeObjectURL(url); } catch (__) { /* ignore */ } }
          return { ok: false, rec: rec };
        }
      });

      var badUserIds = [];
      var maxCreated = 0;
      for (var ui = 0; ui < userResults.length; ui++) {
        var ur = userResults[ui];
        if (!ur) continue;
        if (ur.ok) {
          var record = normaliseRecord(ur.rec);
          userEntries.set(record.id, { record: record, url: ur.url, meta: ur.meta });
          if (Number.isFinite(record.createdAt) && record.createdAt > maxCreated) maxCreated = record.createdAt;
        } else if (ur.rec && typeof ur.rec.id === 'string') {
          badUserIds.push(ur.rec.id);
        }
      }
      if (db && badUserIds.length) {
        for (var di = 0; di < badUserIds.length; di++) {
          try { await idbWrite(db, 'delete', badUserIds[di]); } catch (_) { /* ignore */ }
        }
      }
      rebuildDedupeSets();
      lastCreatedAt = maxCreated;

      // 4. Visible samples: register immediately with lightweight placeholder meta so the
      //    first screen renders without waiting for 20 network images to download/decode
      //    (important on mobile networks). Real color/ambient meta upgrades in background.
      var visibleSamples = manifest.filter(function (s) { return !hiddenSet.has(s.id); });
      for (var sfi = 0; sfi < visibleSamples.length; sfi++) {
        sampleEntries.set(visibleSamples[sfi].id, { meta: fallbackSampleMeta(visibleSamples[sfi]) });
      }
      if (visibleSamples.length) {
        upgradeSampleMetas(visibleSamples);
      }
    } catch (_) {
      // keep whatever partial state was built; boot must never break on library errors
    }
  }

  /* 后台补齐示例照片的真实主色 / 环境图；不阻塞 init。 */
  function upgradeSampleMetas(list) {
    mapLimit(list, INIT_CONCURRENCY, async function (s) {
      var t0 = Date.now();
      try {
        var meta = await loadSampleMeta(s);
        var entry = sampleEntries.get(s.id);
        if (entry) entry.meta = meta;
        return { id: s.id, ok: true };
      } catch (_) {
        return { id: s.id, ok: false, elapsed: Date.now() - t0 };
      }
    }).then(function (results) {
      // 文件确实缺失（快速失败）时移除；只是网络慢（等到超时）则保留占位元数据，不丢照片。
      var removed = false;
      for (var i = 0; i < results.length; i++) {
        var r = results[i];
        if (r && r.ok === false && (r.elapsed || 0) < 2500) {
          if (sampleEntries.has(r.id)) {
            sampleEntries.delete(r.id);
            removed = true;
          }
        }
      }
      if (removed) {
        try { emitChange('remove'); } catch (_) { /* ignore */ }
      }
    }).catch(function () { /* never break on upgrade */ });
  }

  /*
   * Idempotent boot: the first call opens storage, decodes photos, computes color data and
   * emits 'init' once; later or concurrent calls resolve with the current list.
   */
  var initDone = null;
  function init() {
    if (!initDone) {
      if (!initPromise) initPromise = runInit().catch(function () { /* never reject */ });
      initDone = initPromise.then(function () {
        emitChange('init');
        return getAll();
      });
    }
    return initDone.then(function () { return getAll(); });
  }

  /* ------------------------------ getters --------------------------------- */

  function getAll() {
    var photos = [];
    for (var i = 0; i < manifest.length; i++) {
      var s = manifest[i];
      if (hiddenSet.has(s.id)) continue;
      var entry = sampleEntries.get(s.id);
      if (!entry) continue;
      photos.push(samplePhoto(s, entry.meta));
    }
    if (userEntries.size) {
      var users = Array.from(userEntries.values());
      users.sort(compareUserEntries);
      for (var j = 0; j < users.length; j++) photos.push(userPhoto(users[j]));
    }
    return photos;
  }

  function getById(id) {
    if (typeof id !== 'string' || !id) return null;
    if (manifestIds.has(id)) {
      if (hiddenSet.has(id)) return null;
      var s = manifestById.get(id);
      var entry = sampleEntries.get(id);
      if (!s || !entry) return null;
      return samplePhoto(s, entry.meta);
    }
    var u = userEntries.get(id);
    return u ? userPhoto(u) : null;
  }

  function getHiddenSampleIds() {
    return orderedHiddenIds();
  }

  function isProcessing() {
    return processing;
  }

  function storageMode() {
    return mode;
  }

  /* ------------------------------ addFiles -------------------------------- */

  async function addFiles(fileList) {
    var items = toFileArray(fileList);

    if (processing) {
      var busyErrors = emptyErrors();
      busyErrors.busy = 1;
      return makeResult(busyErrors, 0);
    }
    if (!items.length) {
      return makeResult(emptyErrors(), 0);
    }

    var errors = emptyErrors();
    var added = 0;
    var stopped = false;
    var reported = 0;
    var total = items.length;
    var limit = getLimit();
    var usedIds = new Set(userEntries.keys());
    // Within a batch, earlier-selected files get larger createdAt so they sit on top.
    var batchBase = Math.max(Date.now(), lastCreatedAt + 1);
    var batchTop = batchBase + total;

    processing = true;
    try {
      emitProgress(0, total);
      reported = 0;

      for (var i = 0; i < total; i++) {
        var decoded = null;
        try {
          var file = items[i];
          var info = classifyFile(file);

          if (!info.isImage) {
            errors.notImage++;
          } else if (file.size > MAX_FILE_BYTES) {
            errors.tooBig++;
          } else {
            var fp = fingerprintOf(file);

            // 1. Fingerprint dedupe against user photos (do not read the file on hit).
            if (fingerprints.has(fp)) {
              errors.duplicate++;
            } else {
              // 2. Decode (orientation-corrected).
              try {
                decoded = await decodeFile(file);
              } catch (_) {
                decoded = null;
              }

              if (!decoded) {
                if (info.isHeic) errors.heic++;
                else errors.unreadable++;
              } else {
                var sw = decoded.width;
                var sh = decoded.height;
                var dims = scaleDims(sw, sh, MAX_EDGE);
                var outW = dims.w;
                var outH = dims.h;
                var finalBlob = null;

                // 3. Direct-store or resize/re-encode.
                var directOk = Math.max(sw, sh) <= MAX_EDGE &&
                  file.size <= DIRECT_MAX_BYTES &&
                  DIRECT_MIMES.has(info.mime);

                if (directOk) {
                  finalBlob = typedBlob(file, info.mime);
                  outW = sw;
                  outH = sh;
                } else {
                  var jpeg = await encodeResizedJpeg(decoded.source, sw, sh, outW, outH);
                  if (jpeg && jpeg.size > 0) {
                    finalBlob = jpeg;
                  } else if (file.size <= FALLBACK_MAX_BYTES) {
                    // toBlob null / threw: keep original if <= 12 MB.
                    finalBlob = typedBlob(file, info.mime);
                    outW = sw;
                    outH = sh;
                  } else {
                    errors.unreadable++;
                    finalBlob = null;
                  }
                }

                if (finalBlob && finalBlob.size > 0) {
                  // 4. Content hash dedupe against user photos (64-bit FNV-1a).
                  var contentHash = await hashBlob(finalBlob);
                  if (contentHash && hashes.has(contentHash)) {
                    errors.duplicate++;
                  } else if (limit - visibleCount() <= 0) {
                    // 5. Quota (300 total, samples included).
                    errors.limitCut++;
                  } else {
                    var createdAt = batchTop - i;
                    var id = makeUserId(createdAt, contentHash, usedIds);
                    var lm = Number.isFinite(file.lastModified) ? file.lastModified : 0;
                    var originalName = typeof file.name === 'string' ? file.name : '';
                    var record = {
                      id: id,
                      name: originalName,
                      blob: finalBlob,
                      createdAt: createdAt,
                      size: finalBlob.size,
                      lastModified: lm,
                      width: outW,
                      height: outH,
                      fingerprint: fp,
                      contentHash: contentHash,
                      kind: 'user'
                    };

                    var url = '';
                    var urlOk = false;
                    try {
                      url = URL.createObjectURL(finalBlob);
                      urlOk = true;
                    } catch (_) {
                      urlOk = false;
                    }

                    if (!urlOk) {
                      errors.unreadable++;
                    } else {
                      // Reserve the quota slot synchronously so concurrent restore/undo cannot overshoot 300.
                      pendingSlots++;
                      try {
                        var stored = true;
                        if (mode === 'idb' && db) {
                          try {
                            await idbWrite(db, 'put', record);
                          } catch (_) {
                            stored = false;
                          }
                        }
                        if (!stored) {
                          // QuotaExceeded / Abort / any write failure: stop further writes in this batch.
                          try { URL.revokeObjectURL(url); } catch (_) { /* ignore */ }
                          errors.storageFull++;
                          stopped = true;
                        } else {
                          // 6. Compute ambient / rgb / accent / hue from the same pixels, cache in memory.
                          var metaBase = computeMeta(decoded.source, sw, sh, url);
                          var meta = {
                            ambient: metaBase.ambient,
                            rgb: metaBase.rgb,
                            accent: metaBase.accent,
                            hue: metaBase.hue,
                            width: outW,
                            height: outH
                          };
                          userEntries.set(id, { record: record, url: url, meta: meta });
                          usedIds.add(id);
                          if (fp) fingerprints.add(fp);
                          if (contentHash) hashes.add(contentHash);
                          if (createdAt > lastCreatedAt) lastCreatedAt = createdAt;
                          added++;
                        }
                      } finally {
                        pendingSlots = Math.max(0, pendingSlots - 1);
                      }
                    }
                  }
                }
              }
            }
          }
        } catch (_) {
          // Unexpected per-file failure: count as unreadable and continue the batch.
          errors.unreadable++;
        } finally {
          if (decoded) {
            try { decoded.release(); } catch (_) { /* ignore */ }
          }
        }

        emitProgress(i + 1, total);
        reported = i + 1;

        if (stopped) {
          var left = total - (i + 1);
          if (left > 0) errors.storageFull += left;
          break;
        }
        if (i < total - 1) await yieldToMain();
      }
    } catch (_) {
      // Catastrophic guard: return counts gathered so far.
    } finally {
      processing = false;
    }

    if (reported < total) emitProgress(total, total);
    emitChange('add');
    return makeResult(errors, added);
  }

  /* ------------------------------- remove --------------------------------- */

  async function remove(id) {
    try {
      if (typeof id !== 'string' || !id) return null;

      if (manifestIds.has(id)) {
        var s = manifestById.get(id);
        var se = sampleEntries.get(id);
        if (!s || !se || hiddenSet.has(id)) return null;
        var sIndex = findPhotoIndex(id);
        var sPhoto = samplePhoto(s, se.meta);
        hiddenSet.add(id);
        writeHidden();
        var sSnap = { photo: sPhoto, index: sIndex, source: 'sample' };
        emitChange('remove');
        return sSnap;
      }

      var entry = userEntries.get(id);
      if (!entry) return null;
      var index = findPhotoIndex(id);
      var photo = userPhoto(entry);
      var recordCopy = cloneRecord(entry.record);

      userEntries.delete(id);
      rebuildDedupeSets();
      try { URL.revokeObjectURL(entry.url); } catch (_) { /* ignore */ }

      if (mode === 'idb' && db) {
        try { await idbWrite(db, 'delete', id); } catch (_) { /* keep UI consistent even if delete fails */ }
      }

      var snapshot = { photo: photo, index: index, source: 'user', record: recordCopy };
      emitChange('remove');
      return snapshot;
    } catch (_) {
      return null;
    }
  }

  /* ----------------------------- undoRemove ------------------------------- */

  async function undoRemove(snapshot) {
    try {
      if (!snapshot || typeof snapshot !== 'object') return false;
      var source = snapshot.source;
      var snapPhoto = snapshot.photo;
      var id = snapPhoto && typeof snapPhoto.id === 'string' ? snapPhoto.id :
        (snapshot.record && typeof snapshot.record.id === 'string' ? snapshot.record.id : '');
      if (!id) return false;

      if (source === 'sample') {
        if (!manifestById.has(id)) return false;
        if (!hiddenSet.has(id)) return false;
        if (visibleCount() >= getLimit()) return false;
        var se = sampleEntries.get(id);
        if (!se) {
          var s = manifestById.get(id);
          try {
            var meta = await loadSampleMeta(s);
            se = { meta: meta };
            sampleEntries.set(id, se);
          } catch (_) {
            return false;
          }
        }
        // Re-check after the async load.
        if (!hiddenSet.has(id)) return false;
        if (visibleCount() >= getLimit()) return false;
        hiddenSet.delete(id);
        writeHidden();
        emitChange('undo');
        return true;
      }

      if (source === 'user') {
        if (userEntries.has(id)) return false;
        var rec = snapshot.record;
        if (!rec || typeof rec !== 'object' || !(rec.blob instanceof Blob) || !(rec.blob.size > 0)) return false;
        if (visibleCount() >= getLimit()) return false;

        var record = normaliseRecord({
          id: id,
          name: rec.name,
          blob: rec.blob,
          createdAt: rec.createdAt,
          size: rec.size,
          lastModified: rec.lastModified,
          width: rec.width,
          height: rec.height,
          fingerprint: rec.fingerprint,
          contentHash: rec.contentHash,
          kind: 'user'
        });

        var url = '';
        try {
          url = URL.createObjectURL(record.blob);
        } catch (_) {
          return false;
        }

        // Reserve the quota slot across the async IDB write + decode.
        pendingSlots++;
        var restoredOk = false;
        try {
          if (mode === 'idb' && db) {
            try {
              await idbWrite(db, 'put', record);
            } catch (_) {
              try { URL.revokeObjectURL(url); } catch (__) { /* ignore */ }
              return false;
            }
          }

          // Another undo for the same snapshot may have won the race while writing.
          if (userEntries.has(id)) {
            try { URL.revokeObjectURL(url); } catch (_) { /* ignore */ }
            return false;
          }

          var meta;
          try {
            var img = await loadImageElement(url);
            var w = img.naturalWidth || img.width || record.width || 1;
            var h = img.naturalHeight || img.height || record.height || 1;
            var base = computeMeta(img, w, h, url);
            meta = { ambient: base.ambient, rgb: base.rgb, accent: base.accent, hue: base.hue, width: w, height: h };
          } catch (_) {
            meta = {
              ambient: url,
              rgb: DEFAULT_RGB,
              accent: DEFAULT_ACCENT,
              hue: DEFAULT_HUE,
              width: record.width || 0,
              height: record.height || 0
            };
          }

          // Another undo may have completed while decoding.
          if (userEntries.has(id)) {
            try { URL.revokeObjectURL(url); } catch (_) { /* ignore */ }
            return false;
          }

          userEntries.set(id, { record: record, url: url, meta: meta });
          rebuildDedupeSets();
          if (Number.isFinite(record.createdAt) && record.createdAt > lastCreatedAt) {
            lastCreatedAt = record.createdAt;
          }
          restoredOk = true;
        } finally {
          pendingSlots = Math.max(0, pendingSlots - 1);
        }

        if (restoredOk) {
          emitChange('undo');
          return true;
        }
        return false;
      }

      return false;
    } catch (_) {
      return false;
    }
  }

  /* ---------------------------- restoreSamples ---------------------------- */

  async function restoreSamples() {
    var restored = 0;
    try {
      if (!hiddenSet.size) return 0;
      var candidates = manifest.filter(function (s) { return hiddenSet.has(s.id); });
      if (!candidates.length) return 0;

      var limit = getLimit();
      var hiddenChanged = false;

      for (var i = 0; i < candidates.length; i++) {
        var s = candidates[i];
        if (!hiddenSet.has(s.id)) continue;
        if (visibleCount() >= limit) break;

        var entry = sampleEntries.get(s.id);
        if (!entry) {
          try {
            var meta = await loadSampleMeta(s);
            entry = { meta: meta };
            sampleEntries.set(s.id, entry);
          } catch (_) {
            // Missing file: drop from hidden so the restore list stays accurate; not counted.
            if (hiddenSet.has(s.id)) {
              hiddenSet.delete(s.id);
              hiddenChanged = true;
            }
            continue;
          }
        }

        // Re-check after the async load (quota may have filled, or undo may have restored it).
        if (!hiddenSet.has(s.id)) continue;
        if (visibleCount() >= limit) break;

        hiddenSet.delete(s.id);
        hiddenChanged = true;
        restored++;
      }

      if (hiddenChanged) {
        writeHidden();
        emitChange('restore');
      }
      return restored;
    } catch (_) {
      return restored;
    }
  }

  /* ------------------------------- API ------------------------------------ */

  var api = {
    init: init,
    getAll: getAll,
    getById: getById,
    addFiles: addFiles,
    remove: remove,
    undoRemove: undoRemove,
    restoreSamples: restoreSamples,
    getHiddenSampleIds: getHiddenSampleIds,
    onChange: onChange,
    onProgress: onProgress,
    isProcessing: isProcessing,
    storageMode: storageMode,
    PHOTO_LIMIT: DEFAULT_LIMIT
  };

  window.LuckyLibrary = api;
})();
