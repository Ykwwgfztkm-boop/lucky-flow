/* Lucky Flow · 幸运封面 — 手机版（PWA）增强
 * 1) 注册 Service Worker，让已安装到主屏幕的 App 可以离线打开。
 * 2) 在 iPhone Safari（未安装状态）首次访问时，轻轻提示一次「添加到主屏幕」。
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
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* 静默降级 */ });
    });
  }

  /* ---------- 2. 添加到主屏幕提示（仅 iPhone/iPad Safari，未安装时显示一次） ---------- */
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
    return /safari/i.test(ua) && !/crios|fxios|edgios|opios|chrome|android/i.test(ua);
  }

  function readDismissed() {
    try { return localStorage.getItem(INSTALL_HINT_KEY) === '1'; } catch (e) { return false; }
  }

  function writeDismissed() {
    try { localStorage.setItem(INSTALL_HINT_KEY, '1'); } catch (e) { /* noop */ }
  }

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
    text.textContent = '想当成 App 用？点底部的分享按钮，再选「添加到主屏幕」';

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

    /* 等主界面稳定一点再出现，不打扰首屏的封面入场；
       如果首次引导气泡还在屏幕上，先等它被关掉再出现，避免两条提示挤在一起。 */
    function tryReveal() {
      var onboarding = document.getElementById('onboarding');
      var onboardingVisible = !!(onboarding && !onboarding.hidden && onboarding.getAttribute('aria-hidden') !== 'true');
      if (!onboardingVisible) { reveal(); return; }
      var observer = new MutationObserver(function () {
        if (!onboarding || onboarding.hidden) {
          observer.disconnect();
          window.setTimeout(reveal, 450);
        }
      });
      try {
        observer.observe(onboarding, { attributes: true, attributeFilter: ['hidden', 'class', 'aria-hidden'] });
      } catch (e) {
        window.setTimeout(reveal, 1200);
        return;
      }
      /* 最多等 12 秒，之后无论如何都提示一次 */
      window.setTimeout(function () {
        observer.disconnect();
        if (!readDismissed()) reveal();
      }, 12000);
    }

    window.setTimeout(tryReveal, 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildInstallHint);
  } else {
    buildInstallHint();
  }
})();
