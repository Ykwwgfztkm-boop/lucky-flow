/* ============================================================================
 * Lucky Flow · 幸运封面 — js/haptics.js
 * window.LuckyHaptics：细腻的震动 / 触觉反馈（与音效同帧触发）
 *
 * 两条实现路径（按设备能力自动选择）：
 * 1) Android / 支持 Vibration API 的浏览器：
 *    navigator.vibrate 的精细短震 —— 按钮轻点、转轮过卡刻度、落定双脉冲、
 *    入托盘、吸附、错误提示等全部按毫秒级图案触发。
 * 2) iPhone（iOS Safari / 主屏幕 App）：
 *    系统不提供 Vibration API；利用 iOS 17.4+ 原生 switch 控件的轻触感：
 *    在主要按钮上叠一层透明 <label for="lfHapticSwitch">，真实手指点按时由
 *    系统给一下很轻的触觉（iOS 26.5+ 只允许真实点按触发，脚本无法伪造）。
 *    落定 / 转轮过卡这类动画中途的震动在 iPhone 网页端无法触发（系统限制）。
 *
 * 所有调用都记入内部日志（最多 80 条），方便手机自检与自动化测试。
 * 经典脚本 IIFE，无依赖，永不抛错。
 * ========================================================================== */
(function (root) {
  'use strict';

  var win = (typeof window !== 'undefined')
    ? window
    : (root || (typeof globalThis !== 'undefined' ? globalThis : {}));

  var STORAGE_KEY = 'luckyflow.haptics';
  var MAX_LOG = 80;
  var TICK_MIN_GAP_MS = 30;

  /* 需要“点一下就有轻触觉”的控件（只挂在按钮/可点卡片上，不拦截输入与拖拽） */
  var TAP_SELECTOR = [
    '#btnDraw', '#btnSound', '#btnLibrary', '#btnTilt',
    '#segCount button', '#toggleNoRepeat', '#btnClearTray', '.tray-chip',
    '#btnSheetClose', '#btnSheetAdd', '#btnRestoreSamples', '#toggleSolid', '#addTile',
    '#btnEmptyAdd', '#btnEmptyRestore', '#btnOnboardDismiss',
    '#btnSheetEmptyAdd', '#btnSheetEmptyRestore',
    '[data-testid="sheet-empty-add"]', '[data-testid="sheet-empty-restore"]'
  ].join(', ');

  var stateTouched = false;
  var enabled = readEnabled();
  var log = [];
  var lastTickAt = -1e9;
  var mode = detectMode();
  var iosSwitch = null;
  var observer = null;
  var attachQueued = false;

  /* ------------------------------------------------------------
     Small helpers
     ------------------------------------------------------------ */
  function num(v, d) {
    return (typeof v === 'number' && isFinite(v)) ? v : d;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function nowMs() {
    try {
      if (win.performance && typeof win.performance.now === 'function') {
        return win.performance.now();
      }
    } catch (e) { /* noop */ }
    return Date.now();
  }

  function isIOS() {
    try {
      var ua = (win.navigator && win.navigator.userAgent) || '';
      if (/iphone|ipad|ipod/i.test(ua)) return true;
      return win.navigator && win.navigator.platform === 'MacIntel' && win.navigator.maxTouchPoints > 1;
    } catch (e) { return false; }
  }

  function detectMode() {
    try {
      if (win.navigator && typeof win.navigator.vibrate === 'function') return 'vibrate';
    } catch (e) { /* noop */ }
    try {
      if (isIOS() && win.document) return 'ios-switch';
    } catch (e) { /* noop */ }
    return 'none';
  }

  function readEnabled() {
    try {
      var ls = win.localStorage;
      if (!ls) return true;
      return ls.getItem(STORAGE_KEY) !== '0';
    } catch (e) { return true; }
  }

  function persistEnabled(on) {
    try {
      if (win.localStorage) win.localStorage.setItem(STORAGE_KEY, on ? '1' : '0');
    } catch (e) { /* noop */ }
  }

  function pushLog(name, pattern, fired, extra) {
    try {
      var entry = { t: Math.round(nowMs()), name: String(name), pattern: pattern, fired: !!fired };
      if (extra) entry.note = String(extra);
      log.push(entry);
      if (log.length > MAX_LOG) log.splice(0, log.length - MAX_LOG);
    } catch (e) { /* noop */ }
  }

  function getLog() {
    try {
      return log.map(function (e) {
        return { t: e.t, name: e.name, pattern: e.pattern, fired: e.fired, note: e.note };
      });
    } catch (e) { return []; }
  }

  /* ------------------------------------------------------------
     iOS native switch + transparent label overlays
     ------------------------------------------------------------ */
  function ensureIosSwitch() {
    if (iosSwitch) return iosSwitch;
    try {
      var doc = win.document;
      if (!doc || !doc.body) return null;
      var existing = doc.getElementById('lfHapticSwitch');
      if (existing) { iosSwitch = existing; return existing; }
      var input = doc.createElement('input');
      input.type = 'checkbox';
      input.id = 'lfHapticSwitch';
      input.className = 'lf-haptic-switch';
      input.setAttribute('switch', '');
      input.setAttribute('tabindex', '-1');
      input.setAttribute('aria-hidden', 'true');
      input.setAttribute('autocomplete', 'off');
      doc.body.appendChild(input);
      iosSwitch = input;
      return input;
    } catch (e) {
      return null;
    }
  }

  function attachTapHaptic(el) {
    if (mode !== 'ios-switch') return false;
    try {
      if (!el || el.nodeType !== 1) return false;
      if (el.id === 'lfHapticSwitch') return false;
      if (el.dataset && el.dataset.hasHaptic === '1') return false;
      if (el.querySelector && el.querySelector(':scope > .haptic-overlay')) return false;
      var doc = win.document;
      if (!doc || !doc.body) return false;
      ensureIosSwitch();
      var label = doc.createElement('label');
      label.className = 'haptic-overlay';
      label.setAttribute('for', 'lfHapticSwitch');
      label.setAttribute('aria-hidden', 'true');
      /* 真实手指点按 label → 系统给一下轻触觉 → click 冒泡到按钮触发原动作 */
      label.addEventListener('click', function () { pushLog('ios-tap', 0, true); });
      el.classList.add('has-haptic');
      el.appendChild(label);
      el.dataset.hasHaptic = '1';
      return true;
    } catch (e) {
      return false;
    }
  }

  function attachAllTapHaptics() {
    if (mode !== 'ios-switch') return;
    try {
      var doc = win.document;
      if (!doc) return;
      var list = doc.querySelectorAll(TAP_SELECTOR);
      for (var i = 0; i < list.length; i++) attachTapHaptic(list[i]);
    } catch (e) { /* noop */ }
  }

  function scheduleAttachAll() {
    if (mode !== 'ios-switch' || attachQueued) return;
    attachQueued = true;
    try {
      win.setTimeout(function () {
        attachQueued = false;
        attachAllTapHaptics();
      }, 60);
    } catch (e) { attachQueued = false; }
  }

  function startObserver() {
    if (mode !== 'ios-switch' || observer) return;
    try {
      var doc = win.document;
      if (!doc || typeof win.MutationObserver !== 'function' || !doc.body) return;
      observer = new win.MutationObserver(function (mutations) {
        var hasAdded = false;
        for (var i = 0; i < mutations.length; i++) {
          if (mutations[i].addedNodes && mutations[i].addedNodes.length) { hasAdded = true; break; }
        }
        if (hasAdded) scheduleAttachAll();
      });
      observer.observe(doc.body, { childList: true, subtree: true });
    } catch (e) { /* noop */ }
  }

  /* ------------------------------------------------------------
     Core fire (Android / Vibration API)
     ------------------------------------------------------------ */
  function canFire() {
    if (!enabled) return false;
    try {
      if (win.document && win.document.hidden) return false;
    } catch (e) { /* noop */ }
    if (mode === 'vibrate') {
      try {
        var ua = win.navigator && win.navigator.userActivation;
        if (ua && ua.hasBeenActive === false) return false;
      } catch (e) { /* noop */ }
    }
    return mode === 'vibrate';
  }

  function fire(name, pattern) {
    var ok = false;
    if (canFire()) {
      try { ok = !!win.navigator.vibrate(pattern); } catch (e) { ok = false; }
    }
    pushLog(name, pattern, ok, mode === 'ios-switch' ? 'ios-anim-skip' : null);
    return ok;
  }

  /* ------------------------------------------------------------
     Public gestures (tiny & soft; ms)
     ------------------------------------------------------------ */
  function tap() {
    return fire('tap', 6);
  }

  function select() {
    return fire('select', 5);
  }

  function nav() {
    return fire('nav', 5);
  }

  function toggle(on) {
    return fire('toggle', on ? 9 : 7);
  }

  function spinStart() {
    lastTickAt = -1e9;
    return fire('spinStart', 11);
  }

  /* 快速转轮 / 倾斜 / 拖拽经过每张卡：短促刻度，随强度略增，至少间隔 30ms */
  function tick(intensity) {
    var now = nowMs();
    if (now - lastTickAt < TICK_MIN_GAP_MS) return false;
    lastTickAt = now;
    var i = clamp(num(intensity, 0.5), 0, 1);
    var ms = Math.round(4 + i * 4); // 4–8ms
    return fire('tick', ms);
  }

  /* 落定：轻—停—稍实的双脉冲，像机械卡位到位 */
  function land(pickIndex) {
    var j = clamp(Math.floor(num(pickIndex, 0)), 0, 12);
    var pattern = j > 0 ? [10, 24, 14] : [12, 30, 18];
    return fire('land', pattern);
  }

  /* 放进底部托盘：更轻的一下 */
  function collect() {
    return fire('collect', 6);
  }

  /* 拖拽 / 倾斜 / 滚轮吸附到位：随力度 6–10ms */
  function snap(strength) {
    var s = clamp(num(strength, 0.5), 0, 1);
    return fire('snap', Math.round(6 + s * 4));
  }

  /* 错误：两下轻点提示 */
  function error() {
    return fire('error', [12, 45, 12]);
  }

  function stop() {
    try {
      if (mode === 'vibrate' && win.navigator && typeof win.navigator.vibrate === 'function') {
        win.navigator.vibrate(0);
      }
    } catch (e) { /* noop */ }
  }

  /* ------------------------------------------------------------
     Settings & diagnostics
     ------------------------------------------------------------ */
  function setEnabled(on) {
    stateTouched = true;
    enabled = !!on;
    if (!enabled) stop();
    persistEnabled(enabled);
    pushLog('setEnabled', enabled, false);
    return enabled;
  }

  function isEnabled() {
    if (!stateTouched) enabled = readEnabled();
    return !!enabled;
  }

  function init() {
    mode = detectMode();
    try { var ls = win.localStorage; } catch (e) {}
    if (mode === 'ios-switch') {
      ensureIosSwitch();
      attachAllTapHaptics();
      startObserver();
      /* 应用启动后动态渲染的按钮（如结果条缩略图）稍后再补挂一次 */
      try { win.setTimeout(attachAllTapHaptics, 600); } catch (e) { /* noop */ }
    }
    pushLog('init', mode, false);
  }

  function getDiagnostics() {
    var d = {
      mode: detectMode(),
      enabled: isEnabled(),
      hasVibrate: false,
      hasSwitchInput: !!iosSwitch,
      overlayCount: 0,
      standalone: false,
      userActivation: null,
      isIOS: isIOS(),
      logTail: []
    };
    try { d.hasVibrate = !!(win.navigator && typeof win.navigator.vibrate === 'function'); } catch (e) {}
    try { if (win.document) d.overlayCount = win.document.querySelectorAll('.haptic-overlay').length; } catch (e) {}
    try { d.standalone = !!(win.matchMedia && win.matchMedia('(display-mode: standalone)').matches) || win.navigator.standalone === true; } catch (e) {}
    try {
      var ua = win.navigator && win.navigator.userActivation;
      if (ua) d.userActivation = { active: !!ua.isActive, hasBeenActive: !!ua.hasBeenActive };
    } catch (e) {}
    try { d.logTail = getLog().slice(-12); } catch (e) {}
    return d;
  }

  var api = {
    init: init,
    isSupported: function () { return detectMode() !== 'none'; },
    getMode: function () { return detectMode(); },
    isEnabled: isEnabled,
    setEnabled: setEnabled,
    attachTapHaptic: attachTapHaptic,
    tap: tap,
    select: select,
    nav: nav,
    toggle: toggle,
    spinStart: spinStart,
    tick: tick,
    land: land,
    collect: collect,
    snap: snap,
    error: error,
    stop: stop,
    getLog: getLog,
    getDiagnostics: getDiagnostics
  };

  try { win.LuckyHaptics = api; } catch (e) { /* noop */ }
})(typeof window !== 'undefined' ? window : this);
