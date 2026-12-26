/* Lucky Flow · 幸运封面 — 手机版（PWA）增强
 * 1) 注册 Service Worker，让已安装到主屏幕的 App 可以离线打开；检测到新版本时自动刷新一次。
 * 2) 在 iPhone / iPad Safari（未安装状态）访问时，等首次引导结束后提示一次「添加到主屏幕」。
 * 3) 独立全屏模式（iOS 26.x/27 偶发 safe-area-top 为 0）时，给顶部留出状态栏高度兜底。
 * 经典脚本，无依赖，不修改主交互引擎的任何状态。
 */
(function () {
  'use strict';

  var INSTALL_HINT_KEY = 'luckyflow.installHint.v1';

  /* ---------- 1. Service Worker ---------- */
  var swSupported = 'serviceWorker' in navigator;
  var isSecure = location.protocol === 'https:' ||
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1';

  if (swSupported && isSecure) {
    var hadController = !!navigator.serviceWorker.controller;
    var reloadingForUpdate = false;
    /* 旧版本被新版本接管时刷新一次，避免「新 HTML 配旧 JS/CSS」；首次安装不刷新。 */
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || reloadingForUpdate) return;
      reloadingForUpdate = true;
      window.location.reload();
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* 静默降级 */ });
    });
  }

  /* ---------- 2. 基础环境判断 ---------- */
  function isStandalone() {
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
    } catch (e) { /* noop */ }
    return window.navigator.standalone === true;
  }

  function isIOS() {
    var ua = navigator.userAgent || '';
    if (/iphone|ipad|ipod/i.test(ua)) return true;
    /* iPadOS 13+ 的 Safari 默认伪装成 Mac */
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  }

  function isSafari() {
    var ua = navigator.userAgent || '';
    /* 真正的 iOS Safari 一定带 Version/x.x 与 Safari/ 两段；排除 App 内置浏览器（GSA、FB、微信等）。 */
    return /Version\/[\d.]+/i.test(ua) && /Safari\//i.test(ua) &&
      !/crios|fxios|edgios|opios|gsa\/|fban|fbav|instagram|line\/|micromessenger|chrome|android/i.test(ua);
  }

  function readDismissed() {
    try { return localStorage.getItem(INSTALL_HINT_KEY) === '1'; } catch (e) { return false; }
  }

  function writeDismissed() {
    try { localStorage.setItem(INSTALL_HINT_KEY, '1'); } catch (e) { /* noop */ }
  }

  /* ---------- 3. iOS 独立模式顶部安全区兜底 ----------
   * iOS 26.1 / 26.5.2 / 27 beta 曾有 standalone 下 env(safe-area-inset-top) 报 0 的问题，
   * 会让顶部胶囊贴到状态栏下面。这里实测一下：如果独立模式竖屏且读数为 0，就按 52px 处理。 */
  function applyStandaloneSafeAreaFallback() {
    if (!isStandalone() || !isIOS()) return;
    if (window.innerHeight < window.innerWidth) return; /* 只处理竖屏 */
    try {
      var probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:env(safe-area-inset-top,0px);' +
        'visibility:hidden;pointer-events:none;opacity:0;';
      (document.body || document.documentElement).appendChild(probe);
      var inset = probe.getBoundingClientRect().height || 0;
      if (probe.parentNode) probe.parentNode.removeChild(probe);
      if (inset < 10) document.documentElement.setAttribute('data-safe-fallback', 'true');
    } catch (e) { /* noop */ }
  }

  /* ---------- 4. 添加到主屏幕提示（仅 iPhone/iPad Safari，未安装时显示一次） ---------- */
  function buildInstallHint() {
    if (isStandalone() || !isIOS() || !isSafari() || readDismissed()) return;

    var hint = document.createElement('div');
    hint.className = 'install-hint';
    hint.setAttribute('role', 'note');
    hint.setAttribute('aria-label', '安装到主屏幕提示');

    var icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('class', 'install-hint__icon');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    icon.setAttribute('focusable', 'false');
    icon.innerHTML =
      '<path d="M12 3.5v10.5"/>' +
      '<path d="M8.2 7.2 12 3.5l3.8 3.7"/>' +
      '<path d="M7.5 11.2H6.2A1.7 1.7 0 0 0 4.5 12.9v5.4A1.7 1.7 0 0 0 6.2 20h11.6a1.7 1.7 0 0 0 1.7-1.7v-5.4a1.7 1.7 0 0 0-1.7-1.7h-1.3"/>';

    var text = document.createElement('p');
    text.className = 'install-hint__text';
    /* 不写死「底部」：iOS 26/27 默认紧凑布局里分享按钮收在菜单（•••）中；iPad 在顶部。
       弹窗里的「作为网页 App 打开」默认开启，保留它才是全屏 App。 */
    text.textContent = '想当成 App 用？点 Safari 的分享按钮（找不到就点菜单），选「添加到主屏幕」；弹窗里的「作为网页 App 打开」保持开启';

    var close = document.createElement('button');
    close.className = 'install-hint__close';
    close.type = 'button';
    close.setAttribute('aria-label', '关闭安装提示');
    close.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';

    function dismiss() {
      writeDismissed();
      hint.classList.remove('is-visible');
      window.setTimeout(function () {
        if (hint.parentNode) hint.parentNode.removeChild(hint);
      }, 260);
    }
    close.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      dismiss();
    });

    hint.appendChild(icon);
    hint.appendChild(text);
    hint.appendChild(close);
    var app = document.getElementById('app') || document.body;
    app.appendChild(hint);

    function reveal() {
      if (!document.body || readDismissed()) return;
      hint.classList.add('is-visible');
    }

    function onboardingShowing() {
      var o = document.getElementById('onboarding');
      if (!o || o.hidden || o.getAttribute('aria-hidden') === 'true') return false;
      try { if (window.getComputedStyle(o).display === 'none') return false; } catch (e) { /* noop */ }
      return true;
    }

    /* 等主界面真正就绪（boot 结束）。首次引导会在就绪约 900ms 后出现，所以多等 1.5 秒：
       - 引导气泡在屏幕上：等用户把它关掉再出现，避免两条提示挤在一起；
       - 已经看过引导（不会出现）：直接出现。 */
    function waitForBootThenHint() {
      var body = document.body;
      var st = body && body.dataset ? body.dataset.state : '';
      if (!body || !st || st === 'boot') {
        window.setTimeout(waitForBootThenHint, 300);
        return;
      }
      window.setTimeout(function checkOnboarding() {
        if (readDismissed()) return;
        if (!onboardingShowing()) { reveal(); return; }
        var onboarding = document.getElementById('onboarding');
        var settled = false;
        var observer = new MutationObserver(function () {
          if (settled) return;
          if (!onboarding || !onboardingShowing()) {
            settled = true;
            observer.disconnect();
            window.setTimeout(reveal, 500);
          }
        });
        try {
          observer.observe(onboarding, { attributes: true, attributeFilter: ['hidden', 'class', 'aria-hidden'] });
        } catch (e) {
          settled = true;
          return;
        }
        /* 兜底：用户一直没关引导，本次就不提示（不打扰），下次访问再说 */
        window.setTimeout(function () {
          settled = true;
          try { observer.disconnect(); } catch (e) { /* noop */ }
        }, 25000);
      }, 1500);
    }

    window.setTimeout(waitForBootThenHint, 900);
  }

  function boot() {
    applyStandaloneSafeAreaFallback();
    buildInstallHint();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
