/* ============================================================================
 * Lucky Flow · 幸运封面  ·  js/app.js
 * 交互引擎：轮播几何、单 rAF 循环、状态机、抽取转轮、落定庆祝、拖拽物理、
 * 键盘/指针/滚轮、图片库面板、拖放、偏好、持久化、无障碍与 QA 钩子。
 * 经典脚本（IIFE，无模块、无外部依赖）。依赖 window.LuckyLibrary / window.LuckyAudio。
 * 契约来源：docs/DESIGN.md（唯一事实来源）。
 * ========================================================================== */
(function () {
  'use strict';

  var VERSION = '1.0';

  /* ==========================================================================
   * 1. 文案全集（DESIGN.md §8.2，逐字一致；禁止改动任何标点）
   * ========================================================================== */
  var COPY = {
    brand: { en: 'Lucky Flow', zh: '幸运封面', aria: 'Lucky Flow 幸运封面' },
    loading: { label: '正在打开你的图片库', ready: '图片库已就绪，共 {n} 张照片', empty: '图片库是空的，点「添加照片」或把照片拖进窗口' },

    header: {
      library: '图片库',
      libraryAria: '打开图片库，当前 {n} 张照片',
      libraryCountMax: '99+',
      soundOn: '音效',
      soundOff: '静音',
      soundAria: '音效',
      tilt: '体感',
      tiltAria: '体感翻看'
    },

    stage: { aria: '幸运封面轮播，共 {n} 张照片' },

    dock: {
      segmentGroup: '抽几张',
      seg: { 1: '1 张', 3: '3 张', 5: '5 张' },
      segAria: '抽 {n} 张',
      norepeat: '不重复',
      norepeatAria: '本轮不重复抽取',
      norepeatToast: '已开启不重复，这一轮抽过的会跳过',
      drawIdle: '抽取',
      drawSpinning: '抽取中',
      drawAriaIdle: '抽取 {C} 张封面',
      drawAriaSpinning: '正在抽取第 {k} 张，共 {K} 张，点击或按 Esc 可跳到结果',
      drawAriaDisabled: '没有可抽的图片，请先添加图片'
    },

    skipHint: { single: '点一下，直接看结果', multi: '点一下，跳过剩下的' },

    tray: {
      label: '本轮抽到',
      aria: '本轮抽到的封面，共 {m} 张',
      itemAria: '第 {k} 张抽中的封面，点击放回中间',
      clear: '清空',
      clearAria: '清空本轮抽到的封面',
      undoAria: '撤销清空，恢复本轮结果',
      folded: '本轮共 {m} 张'
    },

    hint: {
      desktop: ['← → 翻看', '空格 抽取', '拖动 旋转', '点击 跳过'],
      compact: ['← → 翻看', '空格 抽取'],
      mobile: '左右滑动翻看',
      mobileTilt: '左右倾斜手机翻看'
    },

    onboarding: {
      tagline: 'Let luck choose the cover.',
      title: '把下一张封面，交给运气',
      body: '左右拖动翻看照片，点「抽取」让它停在中间。',
      dismiss: '知道了',
      dismissAria: '关闭新手提示'
    },

    sheet: {
      title: '图片库',
      closeAria: '关闭图片库',
      subtitleUser: '共 {N} 张，示例 {s} 张，你添加的 {u} 张。都只存在这台电脑上，不会上传。',
      subtitleSamples: '共 {N} 张示例照片。都只存在这台电脑上，不会上传。',
      subtitleZero: '还没有照片。添加几张，或者恢复示例图片。',
      add: '添加照片',
      addAria: '添加照片，可一次选择多张',
      addProcessing: '正在处理 {k}/{total}',
      addTile: '添加照片',
      addTileSub: '点这里选照片，或直接拖进来',
      addTileAria: '添加照片，可一次选择多张，也可以把照片拖进窗口',
      countDesktop: '共 {N} 张（示例 {s}，我的 {u}）',
      countMobile: '共 {N} 张',
      groupSamples: '示例照片',
      groupMine: '我的照片',
      sampleTag: '示例',
      itemAriaSample: '第 {i} 张照片，示例，点击放到中间',
      itemAriaUser: '第 {i} 张照片，你添加的，点击放到中间',
      removeAria: '移除第 {i} 张照片',
      restore: '恢复示例图片（{k}）',
      restoreAria: '恢复 {k} 张被移除的示例图片',
      hintMany: '照片有点多，慢慢挑。',
      emptyTitle: '图片库是空的',
      emptyBody: '点「添加照片」，或者把照片从桌面拖进窗口。',
      emptyRestore: '恢复示例图片',
      solid: '减弱透明效果'
    },

    empty: {
      title: '还没有照片',
      body: '先放几张照片进来，再让运气帮你挑一张。',
      add: '添加照片',
      restore: '恢复示例图片（{k}）',
      dragHint: '也可以把照片直接拖进窗口'
    },

    drop: {
      title: '松手，把照片放进图片库',
      body: 'JPG、PNG、WebP、GIF、AVIF、HEIC 都可以，一次放多张也行'
    },

    toast: {
      addedOne: '已添加 1 张照片',
      addedN: '已添加 {n} 张照片',
      addedMixed: '已添加 {n} 张，{m} 张没有加进来',
      addedLimit: '已添加 {n} 张，最多能放 300 张',
      duplicateOne: '这张照片已经在图片库里了',
      duplicateN: '有 {m} 张照片已经在图片库里了，没有重复添加',
      notImage: '有 {m} 个文件不是图片，没有添加',
      heic: '有 {m} 张照片这个浏览器打不开，可以先用「预览」导出成 JPG 再试',
      unreadable: '有 {m} 张照片读不出来，换一张试试',
      tooBig: '有 {m} 张照片超过 50 MB，没有添加',
      storageFull: '这台电脑的浏览器存储满了，新照片没保存上。先移除几张旧照片再试',
      storageFullPartial: '已保存 {added} 张，后面的没保存上：浏览器存储满了',
      storageUnavailable: '浏览器没开放本地存储，这次添加的照片关掉页面后会消失',
      limitFull: '最多能放 300 张，先移除一些再添加吧',
      removed: '已移除这张照片',
      removedSample: '已移除这张示例照片',
      cleared: '已清空本轮结果',
      restored: '已恢复 {k} 张示例图片',
      resetExhausted: '这一轮都抽过啦，已重新开始',
      resetPartial: '剩下的不够抽 {effective} 张，已重新开始这一轮',
      clamp: '只有 {N} 张图片，这次抽 {N} 张',
      addBusy: '上一批还在处理，稍等一下',
      bootTimeout: '加载有点慢，先显示空图片库',
      bootError: '图片没加载出来，先试着恢复示例图片吧。',
      drawEmpty: '图片库是空的，先添加照片吧',
      drawNone: '图片都被移走了，先去图片库加几张吧',
      tiltOn: '体感翻看已开启，左右倾斜手机',
      tiltOff: '体感翻看已关闭',
      tiltDenied: '没有获得体感权限，可在系统设置里允许「动作与方向访问」后再试',
      tiltNoSensor: '没有检测到陀螺仪，试试左右滑动翻看',
      tiltUnsupported: '这台设备不支持体感翻看，试试左右滑动翻看',
      undo: '撤销',
      undoRemoveAria: '撤销移除',
      undoClearAria: '撤销清空'
    },

    live: {
      center: '现在居中：第 {i} 张，共 {n} 张',
      drawStartSingle: '正在抽 1 张',
      drawStartMulti: '正在抽 {K} 张，第 1 张',
      landedSingle: '抽到第 {i} 张，已放进结果（共 {m} 张）',
      landedMulti: '抽到第 {i} 张，已放进结果（{k}/{K}）',
      drawDone: '抽完了，共抽到 {K} 张',
      skipped: '已跳过，抽到第 {i} 张，共 {K} 张',
      restoredPhoto: '已恢复第 {i} 张照片',
      restoredSamples: '已恢复 {k} 张示例图片',
      sheetOpen: '已打开图片库，共 {n} 张照片',
      sheetClose: '已关闭图片库',
      putBack: '已放回中间：第 {i} 张，共 {n} 张',
      processing: '正在处理 {total} 张照片',
      removedLive: '已移除第 {i} 张照片，可以撤销',
      trayRestored: '已恢复本轮结果'
    }
  };

  /* ==========================================================================
   * 2. 常量与纯函数
   * ========================================================================== */
  var H = 4;                 // 9 槽池：k = -4..+4
  var POOL_SIZE = 9;
  var PHOTO_LIMIT_FALLBACK = 300;

  var IDLE_DELAY_FIRST = 2600;
  var IDLE_DELAY = 3200;
  var IDLE_DELAY_AFTER_DRAW = 4200;
  var IDLE_DELAY_AFTER_USER = 3200;
  var AUTO_DUR = 1.0;        // 自动推进 1000ms

  var DR = 0.997;
  var PROJECTION = DR / (1000 * (1 - DR));  // 0.33233... 卡 / (卡/秒)
  var PROJECTION_CAP = 4.65;
  var SNAP_RADIUS = 5;
  var SNAP_VEL_FAST = 0.6;

  var GEO_BASE = {
    desktop: { gK: 0.585, c: 0.03, thetaMax: 88, lambda: 0.45, zStep: 62, W: 3.5, P: 1100 },
    mobile: { gK: 0.38, c: 0.045, thetaMax: 84, lambda: 0.42, zStep: 52, W: 2.5, P: 900 }
  };

  // 转轮档位（DESIGN §6.4）
  var PROFILES = {
    first: { tA: 0.62, tD: 1.50, tCmax: 1.15, V0: 14.0, Vmax: 28, T0: 12 },
    sub: { tA: 0.52, tD: 1.20, tCmax: 1.00, V0: 12.5, Vmax: 28, T0: 9 }
  };

  // 多抽时间表（DESIGN §6.6）
  var T_NORMAL = {
    sheenStart: 40, sheenDur: 520,
    haloOutAt: 280,
    collectAt: 180, flyDur: 360, flyEnd: 540,
    finishAt: 560, cleanupAt: 620
  };
  // 减弱动态 / 原位脉冲时间表（DESIGN §6.5）
  var T_REDUCED = {
    fadeOut: 160, fadeIn: 200,
    haloOutAt: 240, landedOutAt: 240,
    collectAt: 180, finishAt: 480, cleanupAt: 520
  };

  var TOAST_DUR = { success: 2600, info: 2600, error: 4200, undo: 6000 };
  var TOAST_OUT_MS = 180;
  var TOAST_OUT_REDUCED_MS = 140;

  var ONBOARD_KEY = 'luckyflow.onboard.v1';
  var SETTINGS_KEY = 'luckyflow.settings.v1';
  var SOLID_KEY = 'luckyflow.solid.v1';
  var SOUND_KEY = 'luckyflow.sound';

  var mod = function (a, n) { return ((a % n) + n) % n; };
  var wrapDelta = function (x, n) { return mod(x + n / 2, n) - n / 2; };
  var clamp = function (v, lo, hi) { return Math.min(Math.max(v, lo), hi); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smoothstep = function (a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  var round3 = function (v) { return Math.round(v * 1000) / 1000; };
  var round4 = function (v) { return Math.round(v * 10000) / 10000; };

  // 模板填充：{name}
  function fill(tpl, vars) {
    return String(tpl).replace(/\{(\w+)\}/g, function (m, k) {
      return vars && Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m;
    });
  }

  // cubic-bezier 求值器（与 CSS timing-function 等价，支持 y 过冲）
  function cubicBezier(x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    function sampleX(t) { return ((ax * t + bx) * t + cx) * t; }
    function sampleY(t) { return ((ay * t + by) * t + cy) * t; }
    function sampleDX(t) { return (3 * ax * t + 2 * bx) * t + cx; }
    function solveX(x) {
      var t = x, i, dx, d;
      for (i = 0; i < 8; i++) {
        var xv = sampleX(t) - x;
        if (Math.abs(xv) < 1e-6) return t;
        d = sampleDX(t);
        if (Math.abs(d) < 1e-6) break;
        t -= xv / d;
      }
      var lo = 0, hi = 1;
      t = x;
      for (i = 0; i < 20; i++) {
        var v = sampleX(t);
        if (Math.abs(v - x) < 1e-6) return t;
        if (x > v) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
      return t;
    }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      return sampleY(solveX(x));
    };
  }

  var EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
  var EASE_SWIFT = cubicBezier(0.22, 1, 0.36, 1);
  var EASE_IN_OUT = cubicBezier(0.77, 0, 0.175, 1);
  var EASE_HOVER = cubicBezier(0.25, 0.1, 0.25, 1);
  var EASE_SPRING = cubicBezier(0.34, 1.56, 0.64, 1);

  // 落定回弹解析式（DESIGN §6.6）
  function landingBounce(t) {
    if (t >= 0.62) return 1;
    return 1 + 0.179 * Math.exp(-7.68 * t) * Math.sin(11.66 * t);
  }

  // 吸附弹簧解析式（DESIGN §6.7）
  function springPosAt(sp, t) {
    if (sp.zeta >= 0.999) {
      return Math.exp(-sp.omega0 * t) * (sp.x0 + (sp.v0 + sp.omega0 * sp.x0) * t);
    }
    var e = Math.exp(-sp.sigma * t);
    return e * (sp.x0 * Math.cos(sp.omegaD * t) + ((sp.v0 + sp.sigma * sp.x0) / sp.omegaD) * Math.sin(sp.omegaD * t));
  }
  function springVelAt(sp, t) {
    var h = 1e-4;
    if (sp.zeta >= 0.999) {
      // 解析导数，避免临界阻尼数值噪声
      var e = Math.exp(-sp.omega0 * t);
      var b = sp.v0 + sp.omega0 * sp.x0;
      return e * (b - sp.omega0 * (sp.x0 + b * t));
    }
    return (springPosAt(sp, t + h) - springPosAt(sp, t - h)) / (2 * h);
  }

  function hapticsCall(method) {
    var h = window.LuckyHaptics;
    if (!h || typeof h[method] !== 'function') return undefined;
    var args = Array.prototype.slice.call(arguments, 1);
    try { return h[method].apply(h, args); } catch (e) { return undefined; }
  }

  /* 声音事件 → 震动事件的统一映射：同一帧触发，画面 / 声音 / 触觉同步 */
  function hapticsForAudio(method, args) {
    var h = window.LuckyHaptics;
    if (!h) return;
    if (method === 'startSpin') { if (h.spinStart) h.spinStart(); return; }
    if (method === 'tick') { if (h.tick) h.tick(args[0]); return; }
    if (method === 'land') {
      var lo = (args[0] && typeof args[0] === 'object') ? args[0] : {};
      if (h.land) h.land(lo.pickIndex || 0);
      return;
    }
    if (method === 'collect') { if (h.collect) h.collect(args[0]); return; }
    if (method === 'error') { if (h.error) h.error(); return; }
    if (method === 'ui') {
      var kind = args[0];
      var opts = (args[1] && typeof args[1] === 'object') ? args[1] : {};
      if (kind === 'tap') { if (h.tap) h.tap(); }
      else if (kind === 'nav') { if (h.nav) h.nav(); }
      else if (kind === 'snap') { if (h.snap) h.snap(opts.strength); }
      else if (kind === 'segment') { if (h.select) h.select(); }
      else if (kind === 'toggle') { if (h.toggle) h.toggle(!!opts.on); }
      else if (kind === 'remove') { if (h.tap) h.tap(); }
      else if (kind === 'clear') { if (h.select) h.select(); }
      else if (kind === 'sheetOpen' || kind === 'sheetClose') { if (h.tap) h.tap(); }
      /* toast / idleTick 不震动，避免打扰 */
    }
  }

  // 播放声音广播（全程 try/catch，LuckyAudio 缺失或异常不影响视觉）；同时转发触觉反馈
  function audioCall(method) {
    var a = window.LuckyAudio;
    var args = Array.prototype.slice.call(arguments, 1);
    var res;
    if (a && typeof a[method] === 'function') {
      try { res = a[method].apply(a, args); } catch (e) { res = undefined; }
    }
    try { hapticsForAudio(method, args); } catch (e) { /* noop */ }
    return res;
  }
  function unlockAudio() { audioCall('unlock'); }

  /* ==========================================================================
   * 3. DOM 引用
   * ========================================================================== */
  var dom = {};
  function $(id) { return document.getElementById(id); }
  function byTestId(tid) { return document.querySelector('[data-testid="' + tid + '"]'); }

  function cacheDom() {
    var d = dom;
    d.html = document.documentElement;
    d.body = document.body;
    d.app = $('app');
    d.ambient = $('ambient');
    d.ambientLayers = d.ambient ? Array.prototype.slice.call(d.ambient.querySelectorAll('.ambient__layer')) : [];
    d.ambientGlow = d.ambient ? d.ambient.querySelector('.ambient__glow') : null;
    d.header = $('header');
    d.brand = $('brand');
    d.headerActions = $('headerActions');
    d.btnLibrary = $('btnLibrary');
    d.libraryCount = $('libraryCount');
    d.btnSound = $('btnSound');
    d.btnTilt = $('btnTilt');
    // 若 index 使用 label-on / label-off 两段式（CSS 按 aria-pressed 切换），则不要改写文字。
    d.soundLabel = null;
    if (d.btnSound && !d.btnSound.querySelector('.pill-btn__label-on') && !d.btnSound.querySelector('.pill-btn__label-off')) {
      var sCand = d.btnSound.querySelector('.pill-btn__label') || d.btnSound.querySelector('[data-label-on]');
      if (sCand && !sCand.children.length) d.soundLabel = sCand;
      else {
        var sCands = d.btnSound.querySelectorAll('span');
        for (var si = 0; si < sCands.length; si++) {
          var stxt = (sCands[si].textContent || '').trim();
          if (!sCands[si].children.length && (stxt === COPY.header.soundOn || stxt === COPY.header.soundOff)) { d.soundLabel = sCands[si]; break; }
        }
      }
    }
    d.stage = $('stage');
    d.loader = $('loader');
    d.carousel = $('carousel');
    d.halo = $('halo');
    d.emptyState = $('emptyState');
    d.btnEmptyAdd = $('btnEmptyAdd') || byTestId('empty-add');
    d.btnEmptyRestore = $('btnEmptyRestore') || byTestId('empty-restore');
    d.skipHint = $('skipHint');
    d.flyLayer = $('flyLayer');
    d.trayDock = $('trayDock');
    d.trayTitle = $('trayTitle');
    d.trayList = $('trayList');
    d.btnClearTray = $('btnClearTray');
    d.dock = $('dock');
    d.segCount = $('segCount');
    d.segButtons = d.segCount ? Array.prototype.slice.call(d.segCount.querySelectorAll('button[data-count]')) : [];
    d.toggleNoRepeat = $('toggleNoRepeat');
    d.btnDraw = $('btnDraw');
    d.drawLabel = d.btnDraw ? d.btnDraw.querySelector('.draw-btn__label') : null;
    d.drawProgress = d.btnDraw ? d.btnDraw.querySelector('.draw-btn__progress') : null;
    d.hintBar = $('hintBar');
    d.onboarding = $('onboarding');
    d.btnOnboardDismiss = $('btnOnboardDismiss') || byTestId('onboarding-dismiss');
    d.sheetLibrary = $('sheetLibrary');
    d.sheetScrim = $('sheetScrim');
    d.sheetPanel = $('sheetPanel');
    d.sheetTitle = $('sheetTitle');
    d.sheetSubtitle = $('sheetSubtitle');
    d.btnSheetClose = $('btnSheetClose');
    d.btnSheetAdd = $('btnSheetAdd');
    d.sheetAddLabel = d.btnSheetAdd ? pickLabelEl(d.btnSheetAdd) : null;
    d.sheetCount = $('sheetCount');
    d.btnRestoreSamples = $('btnRestoreSamples');
    d.sheetBody = $('sheetBody');
    d.sheetHintMany = $('sheetHintMany');
    d.photoGrid = $('photoGrid');
    d.sheetEmpty = $('sheetEmpty');
    d.btnSheetEmptyAdd = d.sheetEmpty ? (d.sheetEmpty.querySelector('[data-testid="sheet-empty-add"]') || $('btnSheetEmptyAdd')) : null;
    d.btnSheetEmptyRestore = d.sheetEmpty ? (d.sheetEmpty.querySelector('[data-testid="sheet-empty-restore"]') || $('btnSheetEmptyRestore')) : null;
    d.toggleSolid = $('toggleSolid');
    d.addInput = $('addPhotosInput');
    d.toastRegion = $('toastRegion');
    d.toast = $('toast');
    d.dropOverlay = $('dropOverlay');
    d.dropTitle = $('dropTitle');
    d.a11yStatus = $('a11yStatus');
    d.a11yAlert = $('a11yAlert');

    // toast 内部元素容错（契约要求常驻单实例）
    if (d.toast) {
      d.toastMsg = d.toast.querySelector('.toast__msg');
      if (!d.toastMsg) {
        d.toastMsg = document.createElement('span');
        d.toastMsg.className = 'toast__msg';
        d.toast.appendChild(d.toastMsg);
      }
      d.toastAction = $('toastAction') || byTestId('toast-action');
      if (!d.toastAction) {
        d.toastAction = document.createElement('button');
        d.toastAction.type = 'button';
        d.toastAction.id = 'toastAction';
        d.toastAction.className = 'toast__action';
        d.toastAction.setAttribute('data-testid', 'toast-action');
        d.toastAction.hidden = true;
        d.toast.appendChild(d.toastAction);
      }
    }
  }

  function pickLabelEl(btn) {
    if (!btn) return null;
    return btn.querySelector('.btn__label, .btn-label, .pill-btn__label, [data-label]') ||
      Array.prototype.slice.call(btn.children).reverse().find(function (c) {
        return c.tagName === 'SPAN' && !c.classList.contains('icon');
      }) || null;
  }

  /* ==========================================================================
   * 4. 运行时状态
   * ========================================================================== */
  var state = {
    state: 'boot',           // boot | idle | autoAdvance | dragging | settling | spinning | landing | collecting
    photos: [],              // 当前合并列表（示例在前，用户在后）
    hiddenSampleIds: [],
    pos: 0,
    count: 1,                // 用户选择 1 | 3 | 5
    noRepeat: true,
    soundOn: true,
    sheetOpen: false,
    dropActive: false,
    processing: false,
    facing: 'desktop',
    reducedMotion: false,
    solid: false,
    contrast: false,
    lite: false
  };

  var pos = 0;                // 浮点，单位「卡片」；照片 idx 在中心时 pos ≡ idx (mod N)

  var geo = { S: 340, gK: 0.585, c: 0.03, thetaMax: 88, lambda: 0.45, zStep: 62, W: 3.5, P: 1100 };
  var pitchPx = 198.9;

  var slots = [];            // 9 个池化卡槽
  var tray = [];             // 本轮抽到（照片 id，按抽中顺序）
  var ambientIndex = -1;
  var ambientPhotoId = null;
  var ambientLayer = 0;      // 0 = a, 1 = b
  var ambientClear = null;   // { layer, at }
  var ambientSrcApplied = ''; // 当前已应用的环境图来源（用于判断后台主色是否已升级）

  // 时钟（只在 rAF 可见时推进；切后台自动暂停）
  var clock = 0;             // ms，所有计划/计时都用它
  var rafId = 0;
  var running = false;
  var lastRafNow = 0;

  var frameSpeed = 0;        // 本帧带符号速度（卡/秒）
  var speedBand = 0;         // 舞台速度光带当前不透明度
  var speedBandWritten = -1;

  // 运动状态对象
  var autoAdvance = null;    // { from, to, t, dur, ticked }
  var spring = null;         // { from, to, v0, x0, omega0, zeta, omegaD, sigma, t, source, strength, reducedSnap }
  var spin = null;           // 见 startPickNormal / startPickReduced
  var landing = null;        // { tMs, j, index, photoId, token, reduced, pulse, skipped, phase, ... }
  var draw = null;           // { C, K, effective, picks, j, done, skipped, cancelled, startedAt }
  var wheel = { active: false, lastEventAt: 0, samples: [] };

  /* 体感翻看（手机左右倾斜）：滚动速度与倾斜角度成正比。
   * dead 死区；maxAngle 达到最大速度的角度；maxSpeed 卡片/秒；smooth 低通平滑；stopDelay 停止倾斜后多久吸附 */
  var TILT = { dead: 3, maxAngle: 28, maxSpeed: 6, smooth: 0.22, stopDelay: 180 };
  var tiltSupported = (typeof window !== 'undefined') && ('DeviceOrientationEvent' in window);
  var tilt = {
    enabled: false,
    hasBaseline: false,
    baseline: 0,
    raw: 0,
    angle: 0,
    seen: false,
    moving: false,
    stopAt: Infinity,
    lastEventAt: 0,
    probeTimer: 0,
    permission: 'unknown'
  };
  var drag = null;           // 指针拖拽状态
  var lastDragEndPerf = -1e9;
  var hoveredEls = [];
  var idleNextAt = Infinity;
  var idleDelay = IDLE_DELAY;
  var idleWasPaused = false;
  var lastLandAt = -1e9;
  var drawsThisSession = 0;
  var landingToken = 0;

  var deferred = { openSheet: false, goTo: null, browse: 0 };
  var cleanupQueue = [];     // { at, fn }
  var pendingQueue = [];     // { at, fn }
  var chipAnims = [];        // 托盘 chip 入场动画
  var tileAnims = [];        // 照片磁贴入场动画
  var clearAnims = [];       // 清空托盘时 chip 淡出
  var bounce = null;         // { mediaEl, t }
  var collectAnim = null;    // 飞入托盘 clone
  var hintAnim = null;       // skip hint 视觉状态
  var toastCur = null;       // 当前 toast 状态
  var toastHover = false;
  var toastFocus = false;
  var toastPausedAt = 0;
  var sheetHideAt = Infinity;
  var dropHideAt = Infinity;
  var scrimDown = false;
  var onboardSeen = false;
  var onboardShown = false;
  var onboardAt = Infinity;
  var onboardVisible = false;
  var pendingRemovals = {};
  var centerAnnounceAt = Infinity;
  var centerAnnounceText = '';
  var liveTokens = { status: 0, alert: 0, text: { status: '', alert: '' }, time: { status: -1e9, alert: -1e9 } };
  var events = {};
  var rng = defaultRng();
  var reducedOverride = null;
  var liteOverride = null;
  var litePerf = false;
  var hwLite = false;
  var liteWindow = [];
  var liteLowStreak = 0;
  var solidPref = false;
  var systemSolid = false;
  var mq = {};
  var knownPhotoIds = new Set();
  var progressUI = null;     // { done, total }
  var lastPointerType = 'mouse';
  var lastPointerX = null;
  var lastPointerY = null;
  var centerN = -1;
  var lastCenterRound = NaN;
  var booted = false;
  var sheenRaf = 0;
  var sheenPending = null;
  var sheenLastEl = null;

  function defaultRng() {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      return function () {
        var a = new Uint32Array(1);
        window.crypto.getRandomValues(a);
        return a[0] / 4294967296;
      };
    }
    return Math.random;
  }

  function setState(next) {
    var from = state.state;
    if (from === next) return;
    state.state = next;
    if (dom.body) {
      dom.body.dataset.state = next;
      dom.body.classList.toggle('is-spinning', next === 'spinning');
      dom.body.classList.toggle('is-dragging', next === 'dragging');
    }
    if (dom.stage) dom.stage.classList.toggle('is-dragging', next === 'dragging');
    emit('statechange', { from: from, to: next });
  }

  /* ---- 事件总线（QA） ---- */
  function emit(name, payload) {
    var set = events[name];
    if (!set) return;
    set.forEach(function (cb) {
      try { cb(payload); } catch (e) { /* 订阅者异常不影响引擎 */ }
    });
  }

  /* ==========================================================================
   * 5. 偏好：减弱动态 / 减弱透明 / 增强对比 / is-lite
   * ========================================================================== */
  function initMedia() {
    mq.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.transparency = window.matchMedia('(prefers-reduced-transparency: reduce)');
    mq.contrast = window.matchMedia('(prefers-contrast: more)');
    mq.slow = window.matchMedia('(update: slow)');
    mq.fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    mq.desktop = window.matchMedia('(min-width: 900px)');

    var listen = function (m, fn) {
      if (!m) return;
      if (typeof m.addEventListener === 'function') m.addEventListener('change', fn);
      else if (typeof m.addListener === 'function') m.addListener(fn);
    };
    listen(mq.motion, function () { applyReducedMotion(); });
    listen(mq.transparency, function () { syncSolid(); });
    listen(mq.contrast, function () { syncContrast(); });
    listen(mq.slow, function () { computeHwLite(); applyLite(); });
    listen(mq.desktop, function () { scheduleResize(); });
  }

  function computeHwLite() {
    var hc = navigator.hardwareConcurrency;
    var dm = navigator.deviceMemory;
    hwLite = (typeof hc === 'number' && hc > 0 && hc <= 4) ||
      (typeof dm === 'number' && dm <= 2) ||
      !!(mq.slow && mq.slow.matches);
  }

  function applyReducedMotion() {
    var next = reducedOverride !== null ? reducedOverride : !!(mq.motion && mq.motion.matches);
    var prev = state.reducedMotion;
    state.reducedMotion = next;
    if (dom.html) dom.html.dataset.reducedMotion = String(next);
    if (prev === next) return;
    if (next) {
      // 开启：停止自动轮播；转轮立即跳过；吸附直接到位
      if (autoAdvance) { autoAdvance = null; pos = Math.round(pos); setState('idle'); if (!state.sheetOpen && photosLen()) syncAmbientAtSettle(); }
      if (state.state === 'spinning') skipSpin();
      if (spring && state.state === 'settling') {
        var sp = spring; spring = null; pos = sp.to; setState('idle'); idleNextAt = clock + IDLE_DELAY_AFTER_USER; syncAmbientAtSettle();
      }
      idleNextAt = Infinity;
    } else if (state.state === 'idle' && photosLen() >= 2 && !state.sheetOpen) {
      idleNextAt = clock + IDLE_DELAY_AFTER_USER; idleDelay = IDLE_DELAY_AFTER_USER; idleWasPaused = false;
    }
    renderPool();
    syncCenterCard(true);
  }

  function readSolidPref() {
    try { return window.localStorage.getItem(SOLID_KEY) === '1'; } catch (e) { return false; }
  }
  function writeSolidPref(v) {
    try { window.localStorage.setItem(SOLID_KEY, v ? '1' : '0'); } catch (e) { /* 静默降级 */ }
  }
  function syncSolid() {
    systemSolid = !!(mq.transparency && mq.transparency.matches);
    if (solidPref === undefined) solidPref = readSolidPref();
    var next = systemSolid || solidPref;
    state.solid = next;
    if (dom.html) dom.html.dataset.solid = String(next);
    syncSolidToggle();
  }
  function syncSolidToggle() {
    var t = dom.toggleSolid;
    if (!t) return;
    var checked = systemSolid ? true : solidPref;
    t.setAttribute('aria-checked', String(checked));
    t.dataset.state = checked ? 'on' : 'off';
    t.disabled = !!systemSolid;
    if (systemSolid) t.setAttribute('aria-disabled', 'true');
    else t.removeAttribute('aria-disabled');
  }
  function onSolidToggleClick() {
    if (systemSolid) return;
    solidPref = !solidPref;
    writeSolidPref(solidPref);
    state.solid = systemSolid || solidPref;
    if (dom.html) dom.html.dataset.solid = String(state.solid);
    syncSolidToggle();
    audioCall('ui', 'toggle', { on: state.solid });
    renderPool();
  }

  function syncContrast() {
    state.contrast = !!(mq.contrast && mq.contrast.matches);
    if (dom.html) dom.html.dataset.contrast = state.contrast ? 'more' : 'normal';
  }

  function applyLite() {
    var next = liteOverride !== null ? liteOverride : (hwLite || litePerf);
    var changed = state.lite !== next;
    state.lite = next;
    if (dom.html) dom.html.classList.toggle('is-lite', next);
    if (changed) { renderPool(); syncCenterCard(true); }
  }

  function syncPreferences() {
    solidPref = readSolidPref();
    state.reducedMotion = reducedOverride !== null ? reducedOverride : !!(mq.motion && mq.motion.matches);
    if (dom.html) dom.html.dataset.reducedMotion = String(state.reducedMotion);
    computeHwLite();
    systemSolid = !!(mq.transparency && mq.transparency.matches);
    state.solid = systemSolid || solidPref;
    if (dom.html) dom.html.dataset.solid = String(state.solid);
    state.contrast = !!(mq.contrast && mq.contrast.matches);
    if (dom.html) dom.html.dataset.contrast = state.contrast ? 'more' : 'normal';
    state.lite = liteOverride !== null ? liteOverride : (hwLite || litePerf);
    if (dom.html) dom.html.classList.toggle('is-lite', state.lite);
    syncSolidToggle();
  }

  function trackLitePerf(dtMs) {
    if (state.state !== 'spinning' && state.state !== 'dragging') {
      liteLowStreak = 0;
      if (liteWindow.length) liteWindow = [];
      return;
    }
    liteWindow.push(dtMs);
    if (liteWindow.length > 45) liteWindow.shift();
    if (!litePerf && liteWindow.length === 45) {
      var sum = 0;
      for (var i = 0; i < liteWindow.length; i++) sum += liteWindow[i];
      if (sum / 45 > 24) { litePerf = true; liteWindow = []; liteLowStreak = 0; applyLite(); return; }
    }
    if (litePerf) {
      if (dtMs < 18) { liteLowStreak++; if (liteLowStreak >= 180) { litePerf = false; liteLowStreak = 0; liteWindow = []; applyLite(); } }
      else liteLowStreak = 0;
    }
  }

  /* ==========================================================================
   * 6. 屏幕阅读器播报与 Toast
   * ========================================================================== */
  function writeLive(which, text) {
    var el = which === 'alert' ? dom.a11yAlert : dom.a11yStatus;
    if (!el || !text) return;
    var lastT = liveTokens.time[which];
    if (liveTokens.text[which] === text && clock - lastT < 1000) return;
    liveTokens.text[which] = text;
    liveTokens.time[which] = clock;
    var tok = ++liveTokens[which];
    el.textContent = '';
    requestAnimationFrame(function () {
      if (liveTokens[which] === tok) el.textContent = text;
    });
  }
  function announce(text) { writeLive('status', text); }
  function alertLive(text) { writeLive('alert', text); }

  function ensureToastAction() {
    if (dom.toastAction) return dom.toastAction;
    if (!dom.toast) return null;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'toastAction'; b.className = 'toast__action toast-action';
    b.setAttribute('data-testid', 'toast-action'); b.hidden = true;
    dom.toast.appendChild(b);
    dom.toastAction = b;
    return b;
  }

  function showToast(opts) {
    if (!dom.toast) return;
    var variant = opts.variant || 'info';
    var duration = opts.duration || TOAST_DUR[variant] || 2600;
    // 新 toast 替换旧 toast：旧撤销快照立即失效
    if (toastCur) {
      toastCur.snapshot = null;
      toastCur.action = null;
    }
    var id = (toastCur && toastCur.id ? toastCur.id : 0) + 1;
    var action = opts.action || null;
    var act = ensureToastAction();
    if (dom.toastMsg) dom.toastMsg.textContent = opts.text;
    dom.toast.dataset.variant = variant;
    dom.toast.dataset.toastId = String(id);
    dom.toast.dataset.visible = 'true';
    dom.toast.hidden = false;
    if (dom.toastRegion) dom.toastRegion.classList.remove('toast-region--empty');
    dom.toast.classList.remove('toast--out');
    dom.toast.classList.remove('toast--in');
    // 强制重排以重播进入动画
    void dom.toast.offsetWidth;
    dom.toast.classList.add('toast--in');
    if (dom.toast.style) dom.toast.style.visibility = 'visible';
    if (act) {
      if (action) {
        act.textContent = COPY.toast.undo;
        act.setAttribute('aria-label', action.aria || COPY.toast.undo);
        act.dataset.action = action.type || '';
        act.hidden = false;
        act.disabled = false;
      } else {
        act.hidden = true;
        act.removeAttribute('data-action');
      }
    }
    toastCur = {
      id: id, variant: variant, text: opts.text,
      expiresAt: clock + duration,
      exiting: false, exitAt: 0, exitDur: TOAST_OUT_MS,
      action: action, snapshot: opts.snapshot || null,
      live: opts.live || null
    };
    toastPausedAt = 0;
    toastHover = false;
    toastFocus = (act && !act.hidden && document.activeElement === act);
    if (variant === 'error') {
      alertLive(opts.text);
      audioCall('error');
      if (dom.toastRegion) dom.toastRegion.dataset.variant = 'error';
    } else if (variant === 'info' || variant === 'success') {
      audioCall('ui', 'toast');
    }
    if (opts.live) announce(opts.live);
    emit('toast', { text: opts.text, variant: variant });
  }

  function hideToast(silent) {
    if (!toastCur) return;
    if (toastCur.exiting) return;
    toastCur.exiting = true;
    var reduced = state.reducedMotion;
    toastCur.exitDur = reduced ? TOAST_OUT_REDUCED_MS : TOAST_OUT_MS;
    toastCur.exitAt = clock + toastCur.exitDur;
    if (dom.toast) {
      dom.toast.dataset.visible = 'false';
      dom.toast.classList.remove('toast--in');
      dom.toast.classList.add('toast--out');
    }
    // 退出即丢弃撤销快照（防止过期后再点）
    var snapAction = toastCur.action;
    toastCur.action = null;
    toastCur.snapshot = null;
    if (snapAction && toastCur.onDiscard) { try { toastCur.onDiscard(); } catch (e) { /* noop */ } }
    if (silent) finishToastExit();
  }

  function finishToastExit() {
    if (!toastCur) return;
    if (dom.toast) {
      dom.toast.classList.remove('toast--out', 'toast--in');
      dom.toast.style.visibility = 'hidden';
      dom.toast.dataset.visible = 'false';
    }
    if (dom.toastAction) {
      dom.toastAction.hidden = true;
      dom.toastAction.removeAttribute('data-action');
    }
    toastCur = null;
    toastPausedAt = 0;
    toastHover = false;
    toastFocus = false;
  }

  function tickToast() {
    if (!toastCur) return;
    if (toastCur.exiting) {
      if (clock >= toastCur.exitAt) finishToastExit();
      return;
    }
    var paused = toastHover || toastFocus || (dom.toast && dom.toast.contains(document.activeElement));
    if (paused) {
      if (!toastPausedAt) toastPausedAt = clock;
      return;
    }
    if (toastPausedAt) {
      toastCur.expiresAt += clock - toastPausedAt;
      toastPausedAt = 0;
    }
    if (clock >= toastCur.expiresAt) hideToast();
  }

  function tryCloseToastWithAction() {
    if (!toastCur || toastCur.exiting) return false;
    if (!toastCur.action) return false;
    hideToast();
    return true;
  }

  function onToastActionClick() {
    if (!toastCur || !toastCur.action) return;
    var action = toastCur.action;
    var snapshot = toastCur.snapshot;
    if (dom.toastAction) dom.toastAction.disabled = true;
    hideToast();
    if (typeof action.run === 'function') {
      try { action.run(snapshot); } catch (e) { /* noop */ }
    }
  }

  /* ==========================================================================
   * 7. 几何与 9 槽池化卡片（DESIGN §5）
   * ========================================================================== */
  var lastCenterIdx = -1;

  function photosLen() { return state.photos.length; }
  function photoById(id) {
    for (var i = 0; i < state.photos.length; i++) if (state.photos[i].id === id) return state.photos[i];
    return null;
  }
  function photoIndex(id) {
    for (var i = 0; i < state.photos.length; i++) if (state.photos[i].id === id) return i;
    return -1;
  }

  function ensurePool() {
    if (!dom.carousel) return;
    var existing = dom.carousel.querySelectorAll('.cf-card');
    if (existing.length === POOL_SIZE && slots.length === POOL_SIZE) return;
    dom.carousel.textContent = '';
    slots = [];
    for (var slot = 0; slot < POOL_SIZE; slot++) {
      var el = document.createElement('article');
      el.className = 'cf-card';
      el.dataset.slot = String(slot);
      el.dataset.visible = '0';
      el.dataset.center = 'false';
      el.dataset.near = 'false';
      el.setAttribute('data-testid', 'carousel-card');
      el.setAttribute('aria-hidden', 'true');

      var media = document.createElement('div');
      media.className = 'cf-card__media';
      var img = document.createElement('img');
      img.className = 'cf-card__img';
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      var gloss = document.createElement('div');
      gloss.className = 'cf-card__gloss';
      gloss.setAttribute('aria-hidden', 'true');
      var sheen = document.createElement('div');
      sheen.className = 'cf-card__sheen';
      sheen.setAttribute('aria-hidden', 'true');
      media.appendChild(img);
      media.appendChild(gloss);
      media.appendChild(sheen);

      var refl = document.createElement('div');
      refl.className = 'cf-card__reflection';
      refl.setAttribute('aria-hidden', 'true');
      var reflImg = document.createElement('img');
      reflImg.alt = '';
      reflImg.draggable = false;
      refl.appendChild(reflImg);

      el.appendChild(media);
      el.appendChild(refl);
      dom.carousel.appendChild(el);

      slots.push({
        slot: slot, el: el, mediaEl: media, imgEl: img, sheenEl: sheen, reflEl: refl, reflImgEl: reflImg,
        idx: -1, photoId: null, _z: NaN, _vis: '', _dv: '', _op: '', _tf: '', _fl: '', _dc: '', _dn: '', _blurring: false,
        rec: { slot: slot, photoId: null, visible: false, center: false, d: 0, x: 0, rot: 0, scale: 1, z: 0, opacity: 0, zIndex: 0 }
      });
    }
  }

  function computeFallbackS() {
    var w = window.innerWidth || 1440;
    var h = window.innerHeight || 900;
    if (state.facing === 'desktop') return clamp(Math.min(23.6 * w / 100, 38 * h / 100), 220, 340);
    return w < 360 ? Math.min(64 * w / 100, 248) : Math.min(68 * w / 100, 300);
  }

  function measureGeo() {
    state.facing = (mq.desktop && mq.desktop.matches) ? 'desktop' : 'mobile';
    var b = GEO_BASE[state.facing];
    var S = 0;
    if (slots.length && dom.carousel && !dom.carousel.hidden) {
      try { S = parseFloat(window.getComputedStyle(slots[0].el).width); } catch (e) { S = 0; }
    }
    if (!(S > 0) || !isFinite(S)) S = computeFallbackS();
    geo = { S: S, gK: b.gK, c: b.c, thetaMax: b.thetaMax, lambda: b.lambda, zStep: b.zStep, W: b.W, P: b.P };
    pitchPx = geo.gK * geo.S;
  }

  function updateHintMode() {
    if (!dom.hintBar) return;
    var w = window.innerWidth || 1440;
    dom.hintBar.dataset.mode = w < 900 ? 'mobile' : (w >= 1280 ? 'desktop' : 'compact');
  }

  function bindSlot(card, idx) {
    var photo = state.photos[idx];
    if (!photo) return;
    var src = photo.thumbSrc || photo.src;
    if (card.photoId === photo.id && card.idx === idx) return;
    card.idx = idx;
    card.photoId = photo.id;
    try { card.imgEl.src = src; } catch (e) { /* noop */ }
    try { card.reflImgEl.src = src; } catch (e) { /* noop */ }
    card.imgEl.alt = '';
    card.reflImgEl.alt = '';
    card.el.dataset.photoId = photo.id;
    card.el.dataset.index = String(idx);
  }

  function hideCardEl(card) {
    var el = card.el;
    if (card._vis !== 'hidden') { card._vis = 'hidden'; el.style.visibility = 'hidden'; }
    if (card._dv !== '0') { card._dv = '0'; el.dataset.visible = '0'; }
    if (card._dc !== 'false') { card._dc = 'false'; el.dataset.center = 'false'; }
    if (card._dn !== 'false') { card._dn = 'false'; el.dataset.near = 'false'; }
    if (card._op !== '0') { card._op = '0'; el.style.opacity = '0'; }
    if (card._blurring) { card._blurring = false; el.classList.remove('is-blurring'); }
  }

  // 每张卡的变换：d 的纯函数（DESIGN §5.3）
  function placeCard(card, d, baseBlur) {
    var u = Math.abs(d);
    var sgn = d < 0 ? -1 : d > 0 ? 1 : 0;
    var g = geo.gK * geo.S;
    // 注意：d > 0 为左侧邻卡（R2）。左侧 x 为负、rotateY 为正（外缘朝前、内缘后收）；
    // 因此 x 取 -sgn，使左卡落在屏幕左侧且左邻 rotateY = +48.4°。
    var x = -sgn * g * (u - geo.c * u * u);
    var rot = sgn * geo.thetaMax * (1 - Math.pow(geo.lambda, u));
    var scale = 1 - 0.15 * Math.pow(u, 0.9);
    var z = -geo.zStep * u;
    var opacity = Math.min(1, Math.max(0.55, 1 - 0.10 * u - 0.06 * Math.max(0, u - 1)));
    var bright = Math.min(1, Math.max(0.55, 1 - 0.28 * Math.min(u, 2.5)));
    var edge = 1 - smoothstep(geo.W - 0.45, geo.W, u);
    var el = card.el;

    if (edge <= 0.001) {
      card.rec = { slot: card.slot, photoId: card.photoId || null, visible: false, center: false, d: d, x: x, rot: rot, scale: scale, z: z, opacity: 0, zIndex: 0 };
      hideCardEl(card);
      return;
    }

    var cardBlur = baseBlur * (1 - 0.35 * Math.min(1, u / 2));
    if (!(state.reducedMotion)) { /* 保持公式结果 */ } else { cardBlur = 0; }
    var zi = Math.floor(100 - 10 * u) - (d < 0 ? 1 : 0);

    if (card._vis !== 'visible') { card._vis = 'visible'; el.style.visibility = 'visible'; }
    if (card._dv !== '1') { card._dv = '1'; el.dataset.visible = '1'; }
    if (card._z !== zi) { card._z = zi; el.style.zIndex = String(zi); }

    var opStr = (opacity * edge).toFixed(3);
    if (card._op !== opStr) { card._op = opStr; el.style.opacity = opStr; }

    var tStr = 'translate3d(' + x.toFixed(2) + 'px,0,' + z.toFixed(2) + 'px) rotateY(' + rot.toFixed(2) + 'deg) scale(' + scale.toFixed(4) + ')' +
      (baseBlur > 0.05 ? ' scaleX(' + (1 + 0.022 * baseBlur).toFixed(4) + ')' : '');
    if (card._tf !== tStr) { card._tf = tStr; el.style.transform = tStr; }

    var fStr = 'brightness(' + bright.toFixed(3) + ')' + (cardBlur > 0.1 ? ' blur(' + cardBlur.toFixed(2) + 'px)' : '');
    if (card._fl !== fStr) { card._fl = fStr; el.style.filter = fStr; }

    var center = u < 0.5 ? 'true' : 'false';
    if (card._dc !== center) { card._dc = center; el.dataset.center = center; }
    var near = (u >= 0.5 && u < 1.5) ? 'true' : 'false';
    if (card._dn !== near) { card._dn = near; el.dataset.near = near; }

    var blurring = cardBlur > 0.1;
    if (card._blurring !== blurring) { card._blurring = blurring; el.classList.toggle('is-blurring', blurring); }

    card.rec = { slot: card.slot, photoId: card.photoId || null, visible: true, center: center === 'true', d: d, x: x, rot: rot, scale: scale, z: z, opacity: opacity * edge, zIndex: zi };
  }

  function computeBaseBlur() {
    if (state.reducedMotion) return 0;
    if (state.state === 'spinning' && spin && !spin.reduced) {
      var v = Math.abs(frameSpeed);
      var cap = spin.skipped ? 7.5 : 6.0;
      return clamp((v - 2.5) * 0.42, 0, cap) * (state.lite ? 0.55 : 1);
    }
    if (state.state === 'dragging') {
      var vd = Math.abs(frameSpeed);
      return vd > 6 ? clamp((vd - 6) * 0.35, 0, 2.5) * (state.lite ? 0.55 : 1) : 0;
    }
    return 0;
  }

  // 每帧把 pos 写进 9 个槽（不读布局）
  // 真环：虚拟位置 v = base + k 固定绑定到槽 mod(v, 9)；d = pos - v 不绕回，
  // 槽在 base 递增时平滑延续（回收只发生在舞台外，|d| ≥ W 被边缘淡出隐藏）。
  function renderPool() {
    if (!slots.length) return;
    var N = state.photos.length;
    var base = Math.round(pos);
    var liteHalf = state.lite ? (state.facing === 'desktop' ? 3 : 2) : H;
    var baseBlur = computeBaseBlur();

    for (var k = -H; k <= H; k++) {
      var v = base + k;
      var card = slots[mod(v, POOL_SIZE)];
      if (N === 0 || Math.abs(k) > liteHalf || (N === 1 && k !== 0)) {
        card.rec = { slot: card.slot, photoId: card.photoId || null, visible: false, center: false, d: 0, x: 0, rot: 0, scale: 1, z: 0, opacity: 0, zIndex: 0 };
        hideCardEl(card);
        continue;
      }
      var idx = mod(v, N);
      var photo = state.photos[idx];
      if (!photo) { hideCardEl(card); continue; }
      if (card.idx !== idx || card.photoId !== photo.id) bindSlot(card, idx);
      var d = pos - v;
      placeCard(card, d, baseBlur);
    }
    syncCenterCard(state.state === 'spinning');
  }

  // 中心卡 data-testid 迁移（唯一 data-testid="center-card"）
  function syncCenterCard(force) {
    var N = state.photos.length;
    var i, c;
    if (N === 0) {
      for (i = 0; i < slots.length; i++) {
        c = slots[i];
        if (c.el.dataset.testid !== 'carousel-card') c.el.dataset.testid = 'carousel-card';
        if (c.el.dataset.center !== 'false') { c.el.dataset.center = 'false'; c._dc = 'false'; }
      }
      lastCenterRound = NaN; centerN = -1; lastCenterIdx = -1;
      return;
    }
    var spinning = state.state === 'spinning';
    if (spinning) {
      // 环形池中槽会随虚拟位置轮转：center-card 始终指向当前最接近中心的可见槽（仍保证唯一）
      var cand = null, best = Infinity;
      for (i = 0; i < slots.length; i++) {
        c = slots[i];
        if (c.el.dataset.visible === '1' && c.rec) {
          var ad = Math.abs(c.rec.d);
          if (ad < best) { best = ad; cand = c; }
        }
      }
      for (i = 0; i < slots.length; i++) {
        c = slots[i];
        var tid = (c === cand) ? 'center-card' : 'carousel-card';
        if (c.el.dataset.testid !== tid) c.el.dataset.testid = tid;
      }
      return;
    }
    var r = Math.round(pos);
    var expectIdx = mod(r, N);
    if (!force && r === lastCenterRound && centerN === N && lastCenterIdx === expectIdx) return;

    var pick = null, pickD = Infinity;
    for (i = 0; i < slots.length; i++) {
      c = slots[i];
      if (c.el.dataset.visible !== '1' || !c.rec) continue;
      var dAbs = Math.abs(c.rec.d);
      if (c.idx === expectIdx && dAbs < 0.5) { pick = c; pickD = -1; break; }
      if (dAbs < 0.5 && dAbs < pickD) { pickD = dAbs; pick = c; }
    }
    if (!pick) {
      for (i = 0; i < slots.length; i++) {
        c = slots[i];
        if (c.el.dataset.visible !== '1' || !c.rec) continue;
        var dd = Math.abs(c.rec.d);
        if (dd < pickD) { pickD = dd; pick = c; }
      }
    }
    for (i = 0; i < slots.length; i++) {
      c = slots[i];
      c.el.dataset.testid = (c === pick) ? 'center-card' : 'carousel-card';
    }
    if (pick) { pick.el.dataset.center = 'true'; pick._dc = 'true'; }
    lastCenterRound = r; centerN = N; lastCenterIdx = expectIdx;
  }

  function layoutPool() {
    renderPool();
    syncCenterCard(true);
  }

  function visibleSlotForIndex(idx) {
    // 小图库（N < 池宽）时同一 idx 可能在环上出现多次：取最接近中心的那个槽
    var i, c, best = null, bestD = Infinity;
    for (i = 0; i < slots.length; i++) {
      c = slots[i];
      if (c.el.dataset.visible === '1' && c.rec && c.idx === idx) {
        var ad = Math.abs(c.rec.d);
        if (ad < bestD) { bestD = ad; best = c; }
      }
    }
    if (best) return best;
    return centerSlot();
  }

  function centerSlot() {
    var i, c, best = null, bestD = Infinity;
    for (i = 0; i < slots.length; i++) {
      c = slots[i];
      if (c.el.dataset.visible === '1' && c.rec) {
        var ad = Math.abs(c.rec.d);
        if (ad < bestD) { bestD = ad; best = c; }
      }
    }
    return best;
  }

  /* ==========================================================================
   * 8. 环境背景（只在落定时同步）
   * ========================================================================== */
  function cssUrl(src) {
    return String(src).replace(/\\/g, '\\\\').replace(/"/g, '%22').replace(/\)/g, '%29').replace(/\n/g, '');
  }

  function resetAmbient() {
    var layers = dom.ambientLayers;
    for (var i = 0; i < layers.length; i++) {
      layers[i].classList.remove('is-active');
      layers[i].style.backgroundImage = '';
    }
    ambientIndex = -1; ambientPhotoId = null; ambientClear = null; ambientLayer = 0; ambientSrcApplied = '';
    if (dom.html) {
      dom.html.style.setProperty('--photo-rgb', '255 190 110');
      dom.html.style.setProperty('--photo-accent', '#FFC66D');
      dom.html.style.setProperty('--photo-ambient', '#FFC66D');
    }
  }

  function setAmbient(photo, idx, immediate) {
    if (!dom.html) return;
    if (!photo) { resetAmbient(); return; }
    /* 示例照片启动时先用占位元数据；落定时若后台已解码出真实主色，就换用最新值 */
    if (photo.isSample && window.LuckyLibrary && typeof window.LuckyLibrary.getById === 'function') {
      try {
        var fresh = window.LuckyLibrary.getById(photo.id);
        if (fresh && fresh.ambient && fresh.accent) photo = fresh;
      } catch (_) { /* ignore */ }
    }
    var rgb = (typeof photo.rgb === 'string' && photo.rgb) ? photo.rgb : '255 190 110';
    var accent = photo.accent || '#FFC66D';
    dom.html.style.setProperty('--photo-rgb', rgb);
    dom.html.style.setProperty('--photo-accent', accent);
    // 环境辉光走可过渡的自定义属性（CSS @property 注册 + transition，跨照片平滑淡化）
    dom.html.style.setProperty('--photo-ambient', accent);
    ambientIndex = idx;
    ambientPhotoId = photo.id;
    var layers = dom.ambientLayers;
    if (layers.length < 2) return;
    var ambientSrc = photo.ambient || photo.src || '';
    ambientSrcApplied = ambientSrc;
    var bg = 'url("' + cssUrl(ambientSrc) + '")';
    if (immediate) {
      layers[0].style.backgroundImage = bg;
      layers[1].classList.remove('is-active');
      layers[1].style.backgroundImage = '';
      layers[0].classList.add('is-active');
      ambientLayer = 0;
      ambientClear = null;
      return;
    }
    var next = ambientLayer === 0 ? 1 : 0;
    var old = ambientLayer;
    layers[next].style.backgroundImage = bg;
    // 强制使新层以 opacity 0 起始（若此前无背景）
    layers[next].classList.add('is-active');
    layers[old].classList.remove('is-active');
    ambientLayer = next;
    ambientClear = { layer: old, at: clock + 950 };
  }

  function syncAmbientAtSettle() {
    var N = state.photos.length;
    if (!N) return;
    var st = state.state;
    if (st === 'spinning' || st === 'dragging' || st === 'settling' || st === 'autoAdvance') return;
    var idx = mod(Math.round(pos), N);
    var photo = state.photos[idx];
    if (!photo) return;
    if (idx === ambientIndex && photo.id === ambientPhotoId) {
      /* 当前环境光如果还是启动占位值（ambient === src），而后台已算好真实主色，则补一次切换；
         已经应用过真实环境图就跳过，避免同一张重复淡入。 */
      var resolved = photo;
      if (photo.isSample && window.LuckyLibrary && typeof window.LuckyLibrary.getById === 'function') {
        try {
          var upgraded = window.LuckyLibrary.getById(photo.id);
          if (upgraded && upgraded.ambient && upgraded.accent) resolved = upgraded;
        } catch (_) { /* ignore */ }
      }
      var resolvedAmbient = resolved.ambient || resolved.src || '';
      if (resolvedAmbient === ambientSrcApplied) return;
    }
    setAmbient(photo, idx, false);
  }

  function tickAmbient() {
    if (ambientClear && clock >= ambientClear.at) {
      var layers = dom.ambientLayers;
      if (layers[ambientClear.layer] && ambientLayer !== ambientClear.layer) {
        layers[ambientClear.layer].style.backgroundImage = '';
      }
      ambientClear = null;
    }
  }

  /* ==========================================================================
   * 9. 托盘（结果栏）与 chips
   * ========================================================================== */
  function updateTrayAria() {
    if (!dom.trayDock) return;
    var m = tray.length;
    var ghost = !!(dom.trayList && dom.trayList.querySelector('.tray-chip--ghost'));
    // CSS 用 [data-count="0"] 隐藏托盘；幽灵占位期间至少保留 1，避免飞行途中托盘消失
    dom.trayDock.dataset.count = String(m > 0 ? m : (ghost ? 1 : 0));
    if (dom.trayDock.dataset.empty !== 'true') {
      dom.trayDock.setAttribute('aria-label', fill(COPY.tray.aria, { m: m }));
    }
  }

  function showTray() {
    if (!dom.trayDock) return;
    dom.trayDock.removeAttribute('hidden');
    dom.trayDock.dataset.empty = 'false';
    dom.trayDock.setAttribute('aria-hidden', 'false');
    updateTrayAria();
    syncOnboardTrayPosition();
  }

  function hideTrayNow() {
    if (!dom.trayDock) return;
    dom.trayDock.dataset.empty = 'true';
    dom.trayDock.dataset.count = '0';
    dom.trayDock.setAttribute('aria-hidden', 'true');
    dom.trayDock.setAttribute('aria-label', fill(COPY.tray.aria, { m: 0 }));
    syncOnboardTrayPosition();
  }

  function makeTrayChip(photo, order) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tray-chip';
    btn.setAttribute('data-testid', 'tray-item');
    btn.dataset.photoId = photo.id;
    btn.dataset.order = String(order);
    btn.setAttribute('aria-label', fill(COPY.tray.itemAria, { k: order }));
    var img = document.createElement('img');
    img.src = photo.thumbSrc || photo.src;
    img.alt = '';
    img.draggable = false;
    img.decoding = 'async';
    btn.appendChild(img);
    var badge = document.createElement('span');
    badge.className = 'tray-chip__badge tray-chip__index tray-chip__order';
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = String(order);
    btn.appendChild(badge);
    return btn;
  }

  function cancelChipAnims() {
    chipAnims.forEach(function (a) { a.cancelled = true; });
    chipAnims = [];
  }
  function cancelClearAnims() {
    clearAnims.forEach(function (a) { a.cancelled = true; });
    clearAnims = [];
  }

  // 重建全部 chips（清空撤销、折叠 +n、托盘项同步）
  function buildTrayChips(animate, opts) {
    if (!dom.trayList) return;
    opts = opts || {};
    cancelChipAnims();
    var ghost = dom.trayList.querySelector('.tray-chip--ghost');
    Array.prototype.slice.call(dom.trayList.children).forEach(function (el) {
      if (el !== ghost) el.remove();
    });
    var n = tray.length;
    var fold = n > 30 ? n - 29 : 0;
    var start = fold;
    var frag = document.createDocumentFragment();
    var list = [];
    if (fold > 0) {
      var more = document.createElement('span');
      more.className = 'tray-chip tray-chip--more tray-chip--count';
      more.setAttribute('aria-hidden', 'true');
      more.textContent = '+' + fold;
      more.title = fill(COPY.tray.folded, { m: n });
      frag.appendChild(more);
      list.push({ el: more, fromScale: 1 });
    }
    for (var i = start; i < n; i++) {
      var photo = photoById(tray[i]);
      if (!photo) continue;
      var order = i + 1;
      var chip = makeTrayChip(photo, order);
      frag.appendChild(chip);
      list.push({ el: chip, fromScale: 0.6 });
    }
    if (ghost) dom.trayList.insertBefore(frag, ghost); else dom.trayList.appendChild(frag);
    if (animate) {
      var stagger = opts.stagger || 0;
      var dur = opts.dur || (state.reducedMotion ? 0.16 : 0.36);
      var fromScale = state.reducedMotion ? (opts.reducedFromScale || 0.94) : (opts.fromScale || 0.6);
      var ease = state.reducedMotion ? EASE_OUT : EASE_SPRING;
      list.forEach(function (item, k) {
        item.el.style.opacity = '0';
        chipAnims.push({ el: item.el, t: 0, delay: k * stagger, dur: dur, fromScale: fromScale, toScale: 1, fromOp: 0, toOp: 1, ease: ease });
      });
    }
    updateTrayAria();
  }

  function appendTrayChip(photoId, opts) {
    opts = opts || {};
    tray.push(photoId);
    if (tray.length > 30) {
      buildTrayChips(false);
      return null;
    }
    var photo = photoById(photoId);
    if (!photo || !dom.trayList) { updateTrayAria(); return null; }
    var order = tray.length;
    var chip = makeTrayChip(photo, order);
    var ghost = dom.trayList.querySelector('.tray-chip--ghost');
    if (ghost) dom.trayList.insertBefore(chip, ghost); else dom.trayList.appendChild(chip);
    var reduced = state.reducedMotion || opts.reduced;
    chip.style.opacity = '0';
    chipAnims.push({
      el: chip, t: 0, delay: opts.delay || 0,
      dur: reduced ? 0.16 : (opts.dur || 0.36),
      fromScale: reduced ? 0.94 : (opts.fromScale !== undefined ? opts.fromScale : 0.6),
      toScale: 1, fromOp: 0, toOp: 1,
      ease: reduced ? EASE_OUT : (opts.ease || EASE_SPRING),
      scrollEnd: true
    });
    if (opts.ring !== false && !reduced) chip.classList.add('tray-chip--enter');
    updateTrayAria();
    return chip;
  }

  function tickChipAnims(dt) {
    if (!chipAnims.length) return;
    for (var i = chipAnims.length - 1; i >= 0; i--) {
      var a = chipAnims[i];
      if (a.cancelled) { chipAnims.splice(i, 1); continue; }
      a.t += dt;
      if (a.t < a.delay) continue;
      var x = clamp((a.t - a.delay) / a.dur, 0, 1);
      var p = a.ease(x);
      var op = clamp(p, 0, 1);
      var sc = lerp(a.fromScale, a.toScale, p);
      if (a.el.isConnected) {
        a.el.style.opacity = op.toFixed(3);
        a.el.style.transform = 'scale(' + sc.toFixed(4) + ')';
      }
      if (x >= 1) {
        if (a.el.isConnected) {
          a.el.style.opacity = '';
          a.el.style.transform = '';
          a.el.classList.remove('tray-chip--enter');
          // 入场缩放期间 scrollWidth 偏小，滚动会被夹短；动画结束后再贴到末尾
          if (a.scrollEnd && dom.trayList) {
            var trayChips = dom.trayList.querySelectorAll('.tray-chip:not(.tray-chip--ghost)');
            if (trayChips.length && trayChips[trayChips.length - 1] === a.el) scrollTrayToEnd();
          }
        }
        chipAnims.splice(i, 1);
      }
    }
  }

  function tickClearAnims(dt) {
    if (!clearAnims.length) return;
    for (var i = clearAnims.length - 1; i >= 0; i--) {
      var a = clearAnims[i];
      if (a.cancelled) { clearAnims.splice(i, 1); continue; }
      a.t += dt;
      if (a.t < a.delay) continue;
      var x = clamp((a.t - a.delay) / a.dur, 0, 1);
      var e = EASE_HOVER(x);
      if (a.el.isConnected) {
        a.el.style.opacity = (1 - e).toFixed(3);
        a.el.style.transform = 'scale(' + (1 - 0.06 * e).toFixed(4) + ')';
      }
      if (x >= 1) {
        a.el.remove();
        clearAnims.splice(i, 1);
      }
    }
    if (!clearAnims.length && tray.length === 0) {
      var ghost = dom.trayList && dom.trayList.querySelector('.tray-chip--ghost');
      if (!ghost) hideTrayNow();
    }
  }

  // 清空 + 撤销（DESIGN §6.6）
  function doClearTray() {
    if (!tray.length) return;
    var snapshot = tray.slice();
    var chips = dom.trayList ? Array.prototype.slice.call(dom.trayList.querySelectorAll('.tray-chip:not(.tray-chip--ghost)')) : [];
    cancelChipAnims();
    cancelClearAnims();
    chips.forEach(function (el) {
      el.style.opacity = '1';
      el.style.transform = '';
      el.classList.remove('tray-chip--enter');
    });
    tray = [];
    audioCall('ui', 'clear');
    updateTrayAria();
    if (state.state === 'idle') { scheduleIdleAfterUser(); idleWasPaused = false; }
    if (!chips.length) {
      hideTrayNow();
    } else {
      chips.forEach(function (el, idx) {
        var rev = chips.length - 1 - idx;
        clearAnims.push({ el: el, t: 0, delay: rev * 0.025, dur: state.reducedMotion ? 0.1 : 0.14 });
      });
    }
    showToast({
      text: COPY.toast.cleared,
      variant: 'undo',
      action: { type: 'undo-clear', aria: COPY.toast.undoClearAria, run: undoClearSnapshot },
      snapshot: snapshot
    });
  }

  function undoClearSnapshot(snapshot) {
    cancelClearAnims();
    cancelChipAnims();
    if (!Array.isArray(snapshot)) return;
    var merged = snapshot.slice();
    tray.forEach(function (id) { if (merged.indexOf(id) < 0) merged.push(id); });
    tray = merged.filter(function (id) { return !!photoById(id); });
    if (!tray.length) { hideTrayNow(); return; }
    showTray();
    buildTrayChips(true, { stagger: state.reducedMotion ? 0 : 0.035, dur: state.reducedMotion ? 0.16 : 0.26, fromScale: 0.6, reducedFromScale: 1 });
    announce(COPY.live.trayRestored);
    if (state.state === 'idle') { scheduleIdleAfterUser(); idleWasPaused = false; }
  }

  // 图库变化时：删除已不存在的托盘项
  function syncTrayWithLibrary() {
    if (!dom.trayList) return;
    var valid = {};
    state.photos.forEach(function (p) { valid[p.id] = true; });
    var changed = false;
    var next = [];
    tray.forEach(function (id) { if (valid[id]) next.push(id); else changed = true; });
    tray = next;
    if (changed) {
      var ghost = dom.trayList.querySelector('.tray-chip--ghost');
      Array.prototype.slice.call(dom.trayList.children).forEach(function (el) {
        if (el !== ghost && el.dataset.photoId && !valid[el.dataset.photoId]) el.remove();
      });
      if (tray.length) buildTrayChips(false);
    }
    updateTrayAria();
    var hasGhost = !!dom.trayList.querySelector('.tray-chip--ghost');
    if (!tray.length && !hasGhost) hideTrayNow();
  }

  function onTrayChipClick(photoId) {
    var idx = photoIndex(photoId);
    if (idx < 0) return;
    if (state.sheetOpen) return;
    if (state.state === 'spinning' || state.state === 'landing' || state.state === 'collecting') return;
    if (state.state === 'dragging') return;
    var delta = wrapDelta(pos - idx, state.photos.length);
    if (Math.abs(delta) < 0.01) {
      bounceCenterTap();
      audioCall('ui', 'tap');
      scheduleIdleAfterUser();
      return;
    }
    clearWheel();
    if (state.state === 'autoAdvance') { autoAdvance = null; pos = Math.round(pos); setState('idle'); }
    startSpringToIndex(idx, { response: 0.42, damping: 0.86, source: 'tray' });
    audioCall('ui', 'tap');
    scheduleIdleAfterUser();
  }

  /* ==========================================================================
   * 10. 图标、定时队列、文本辅助
   * ========================================================================== */
  var ICON_PATHS = {
    plus: ['M12 5v14', 'M5 12h14'],
    xmark: ['M6 6l12 12', 'M18 6L6 18']
  };
  function makeIcon(name, size, strokeW) {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', String(strokeW || 1.75));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var paths = ICON_PATHS[name] || [];
    for (var i = 0; i < paths.length; i++) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', paths[i]);
      svg.appendChild(p);
    }
    return svg;
  }

  function setBtnText(btn, text) {
    if (!btn) return;
    var label = btn.querySelector('.btn__label, .btn-label, .pill-btn__label, [data-label]') ||
      Array.prototype.slice.call(btn.children).reverse().find(function (c) {
        return c.tagName === 'SPAN' && !c.classList.contains('icon');
      });
    if (label) { label.textContent = text; return; }
    for (var i = 0; i < btn.childNodes.length; i++) {
      var n = btn.childNodes[i];
      if (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim()) { n.nodeValue = text; return; }
    }
    if (!btn.querySelector('svg')) { btn.textContent = text; return; }
    btn.appendChild(document.createTextNode(text));
  }

  function scheduleAt(at, fn) { pendingQueue.push({ at: at, fn: fn }); }
  function tickScheduled() {
    if (!pendingQueue.length) return;
    for (var i = 0; i < pendingQueue.length;) {
      if (clock >= pendingQueue[i].at) {
        var item = pendingQueue.splice(i, 1)[0];
        try { item.fn(); } catch (e) { /* 不影响主循环 */ }
      } else i++;
    }
  }
  function tickCleanupQueue() {
    if (!cleanupQueue.length) return;
    for (var i = 0; i < cleanupQueue.length;) {
      if (clock >= cleanupQueue[i].at) {
        var item = cleanupQueue.splice(i, 1)[0];
        try { item.fn(); } catch (e) { /* noop */ }
      } else i++;
    }
  }

  /* ==========================================================================
   * 11. 计数 UI 与图片库 Sheet
   * ========================================================================== */
  var sheetLastFocus = null;
  var pendingGridFocusIndex = null;

  function currentHiddenIds() {
    var lib = window.LuckyLibrary;
    try {
      if (lib && typeof lib.getHiddenSampleIds === 'function') {
        var h = lib.getHiddenSampleIds();
        if (Array.isArray(h)) return h;
      }
    } catch (e) { /* noop */ }
    return Array.isArray(state.hiddenSampleIds) ? state.hiddenSampleIds : [];
  }

  function photoCounts() {
    var s = 0, u = 0, i;
    for (i = 0; i < state.photos.length; i++) { if (state.photos[i].isSample) s++; else u++; }
    return { N: state.photos.length, s: s, u: u, hidden: currentHiddenIds().length };
  }

  function updateCountsUI() {
    var c = photoCounts();
    var N = c.N;
    if (dom.libraryCount) {
      dom.libraryCount.textContent = N > 99 ? COPY.header.libraryCountMax : String(N);
      dom.libraryCount.dataset.count = String(N);
    }
    if (dom.btnLibrary) {
      dom.btnLibrary.setAttribute('aria-label', fill(COPY.header.libraryAria, { n: N }));
      dom.btnLibrary.setAttribute('aria-expanded', state.sheetOpen ? 'true' : 'false');
    }
    if (dom.stage) {
      dom.stage.setAttribute('aria-label', fill(COPY.stage.aria, { n: N }));
      dom.stage.dataset.count = String(N);
    }
    if (dom.body) dom.body.dataset.empty = N === 0 ? 'true' : 'false';
    if (dom.btnEmptyRestore) {
      if (c.hidden > 0) {
        dom.btnEmptyRestore.hidden = false;
        setBtnText(dom.btnEmptyRestore, fill(COPY.empty.restore, { k: c.hidden }));
        dom.btnEmptyRestore.setAttribute('aria-label', fill(COPY.sheet.restoreAria, { k: c.hidden }));
      } else {
        dom.btnEmptyRestore.hidden = true;
        dom.btnEmptyRestore.removeAttribute('aria-label');
      }
    }
    if (dom.btnSheetEmptyRestore) {
      dom.btnSheetEmptyRestore.hidden = c.hidden === 0;
      if (c.hidden > 0) dom.btnSheetEmptyRestore.setAttribute('aria-label', fill(COPY.sheet.restoreAria, { k: c.hidden }));
    }
    updateTrayAria();
  }

  var inertAriaSnap = null;
  function setMainInert(on) {
    var els = [dom.header, dom.stage, dom.trayDock, dom.dock, dom.hintBar, dom.onboarding];
    if (on && !inertAriaSnap) {
      inertAriaSnap = [];
      for (var si = 0; si < els.length; si++) {
        var se = els[si];
        inertAriaSnap.push(se ? { el: se, has: se.hasAttribute('aria-hidden'), val: se.getAttribute('aria-hidden') } : null);
      }
    }
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el) continue;
      if ('inert' in el) el.inert = !!on;
      if (on) el.setAttribute('aria-hidden', 'true');
    }
    if (on) return;
    // 退出 inert：逐个恢复进入前的 aria-hidden（保留 #hintBar 的常驻 aria-hidden="true"）
    if (inertAriaSnap) {
      for (var k = 0; k < els.length; k++) {
        var e2 = els[k];
        if (!e2) continue;
        var snap = inertAriaSnap[k];
        if (snap && snap.el === e2) {
          if (snap.has) e2.setAttribute('aria-hidden', snap.val);
          else e2.removeAttribute('aria-hidden');
        } else {
          e2.removeAttribute('aria-hidden');
        }
      }
      inertAriaSnap = null;
    } else {
      for (var j = 0; j < els.length; j++) {
        if (!els[j]) continue;
        if (els[j] === dom.hintBar) els[j].setAttribute('aria-hidden', 'true');
        else els[j].removeAttribute('aria-hidden');
      }
    }
    // 空托盘始终保持 aria-hidden="true"（Sheet 打开期间托盘内容可能变化）
    if (dom.trayDock) {
      var ghostInTray = !!(dom.trayList && dom.trayList.querySelector('.tray-chip--ghost'));
      var emptyTray = dom.trayDock.dataset.empty === 'true' || (tray.length === 0 && !ghostInTray);
      dom.trayDock.setAttribute('aria-hidden', emptyTray ? 'true' : 'false');
    }
  }

  function openLibrary() {
    if (state.sheetOpen) return;
    if (state.state === 'dragging') return;
    deferred.drawAfterSnap = null;
    if (state.state === 'boot') { deferred.openSheet = true; return; }
    if (state.state === 'spinning') { deferred.openSheet = true; skipSpin(); return; }
    if (state.state === 'landing' || state.state === 'collecting') {
      deferred.openSheet = true;
      if (draw) cancelRemainingPicks(landing ? landing.j : draw.j);
      return;
    }
    if (state.state === 'settling' && spring) {
      var to = spring.to; spring = null; pos = to; setState('idle');
      scheduleIdleAfterUser();
      syncAmbientAtSettle(); layoutPool();
    }
    if (state.state === 'autoAdvance') {
      autoAdvance = null; pos = Math.round(pos); setState('idle');
      syncAmbientAtSettle(); layoutPool();
    }
    clearWheel();
    if (state.state === 'idle' && Math.abs(pos - Math.round(pos)) > 1e-4) {
      pos = Math.round(pos);
      layoutPool();
      syncAmbientAtSettle();
    }
    openSheetNow();
  }

  function openSheetNow() {
    if (state.sheetOpen || !dom.sheetLibrary) return;
    sheetLastFocus = (document.activeElement && document.activeElement !== document.body) ? document.activeElement : null;
    sheetHideAt = Infinity;
    state.sheetOpen = true;
    if (dom.body) dom.body.dataset.sheetOpen = 'true';
    if (dom.btnLibrary) dom.btnLibrary.setAttribute('aria-expanded', 'true');
    dom.sheetLibrary.hidden = false;
    if (dom.sheetScrim) dom.sheetScrim.hidden = false;
    renderSheet();
    void dom.sheetLibrary.offsetWidth;
    dom.sheetLibrary.classList.add('is-open');
    setMainInert(true);
    audioCall('ui', 'sheetOpen');
    announce(fill(COPY.live.sheetOpen, { n: state.photos.length }));
    emit('sheetopen', {});
    idleNextAt = Infinity;
    requestAnimationFrame(function () {
      if (!state.sheetOpen) return;
      if (dom.btnSheetClose && typeof dom.btnSheetClose.focus === 'function') {
        try { dom.btnSheetClose.focus({ preventScroll: true }); } catch (e) { dom.btnSheetClose.focus(); }
      }
    });
  }

  function closeSheet() {
    if (!state.sheetOpen) return;
    state.sheetOpen = false;
    if (dom.btnLibrary) dom.btnLibrary.setAttribute('aria-expanded', 'false');
    if (dom.body) dom.body.dataset.sheetOpen = 'false';
    if (dom.sheetLibrary) dom.sheetLibrary.classList.remove('is-open');
    setMainInert(false);
    sheetHideAt = clock + (state.reducedMotion ? 160 : 260);
    audioCall('ui', 'sheetClose');
    announce(COPY.live.sheetClose);
    emit('sheetclose', {});
    if (state.state === 'idle' && state.photos.length >= 2 && !state.reducedMotion) {
      idleNextAt = clock + IDLE_DELAY_AFTER_USER; idleDelay = IDLE_DELAY_AFTER_USER; idleWasPaused = false;
    }
    var target = sheetLastFocus;
    sheetLastFocus = null;
    requestAnimationFrame(function () {
      if (state.sheetOpen) return;
      var el = (target && target !== document.body && document.contains(target) && !target.closest('[hidden]')) ? target : dom.btnLibrary;
      if (el && typeof el.focus === 'function') {
        try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
      }
    });
  }

  function tickSheet() {
    if (sheetHideAt !== Infinity && clock >= sheetHideAt) {
      if (!state.sheetOpen && dom.sheetLibrary) {
        dom.sheetLibrary.hidden = true;
        if (dom.sheetScrim) dom.sheetScrim.hidden = true;
        dom.sheetLibrary.classList.remove('is-open');
      }
      sheetHideAt = Infinity;
    }
  }

  function onScrimPointerDown(e) {
    scrimDown = (e.target === dom.sheetScrim);
  }
  function onScrimClick(e) {
    if (scrimDown && e.target === dom.sheetScrim) closeSheet();
    scrimDown = false;
  }

  function getOrCreateAddTile() {
    var tile = $('addTile') || byTestId('add-tile');
    if (!tile) {
      tile = document.createElement('button');
      tile.type = 'button';
      tile.id = 'addTile';
      tile.className = 'add-tile';
      tile.setAttribute('data-testid', 'add-tile');
    }
    if (!tile.id) tile.id = 'addTile';
    if (!tile.classList.contains('add-tile')) tile.classList.add('add-tile');
    if (!tile.getAttribute('aria-label')) tile.setAttribute('aria-label', COPY.sheet.addTileAria);
    if (!tile.children.length) {
      var plus = document.createElement('span');
      plus.className = 'add-tile__plus add-tile__icon';
      plus.setAttribute('aria-hidden', 'true');
      plus.appendChild(makeIcon('plus', 18, 1.75));
      var label = document.createElement('span');
      label.className = 'add-tile__label add-tile__title';
      label.textContent = COPY.sheet.addTile;
      var sub = document.createElement('span');
      sub.className = 'add-tile__sub add-tile__hint';
      sub.textContent = COPY.sheet.addTileSub;
      tile.appendChild(plus); tile.appendChild(label); tile.appendChild(sub);
    }
    return tile;
  }

  function renderSheet() {
    var c = photoCounts();
    var N = c.N, s = c.s, u = c.u, hid = c.hidden;
    if (dom.sheetTitle) dom.sheetTitle.textContent = COPY.sheet.title;
    if (dom.sheetSubtitle) {
      dom.sheetSubtitle.textContent = N === 0 ? COPY.sheet.subtitleZero :
        (u > 0 ? fill(COPY.sheet.subtitleUser, { N: N, s: s, u: u }) : fill(COPY.sheet.subtitleSamples, { N: N }));
    }
    if (dom.sheetCount) {
      dom.sheetCount.textContent = state.facing === 'mobile'
        ? fill(COPY.sheet.countMobile, { N: N })
        : fill(COPY.sheet.countDesktop, { N: N, s: s, u: u });
    }
    if (dom.btnRestoreSamples) {
      if (hid > 0) {
        dom.btnRestoreSamples.hidden = false;
        setBtnText(dom.btnRestoreSamples, fill(COPY.sheet.restore, { k: hid }));
        dom.btnRestoreSamples.setAttribute('aria-label', fill(COPY.sheet.restoreAria, { k: hid }));
      } else {
        dom.btnRestoreSamples.hidden = true;
        dom.btnRestoreSamples.removeAttribute('aria-label');
      }
    }
    if (dom.sheetHintMany) dom.sheetHintMany.hidden = !(N > 50);
    if (dom.sheetEmpty) dom.sheetEmpty.hidden = N !== 0;
    if (dom.photoGrid) dom.photoGrid.hidden = N === 0;
    if (dom.btnSheetEmptyAdd) setBtnText(dom.btnSheetEmptyAdd, COPY.sheet.add);
    if (dom.btnSheetEmptyRestore) {
      dom.btnSheetEmptyRestore.hidden = hid === 0;
      setBtnText(dom.btnSheetEmptyRestore, COPY.sheet.emptyRestore);
      if (hid > 0) dom.btnSheetEmptyRestore.setAttribute('aria-label', fill(COPY.sheet.restoreAria, { k: hid }));
    }
    if (dom.toggleSolid) {
      dom.toggleSolid.setAttribute('aria-label', COPY.sheet.solid);
      syncSolidToggle();
    }
    renderPhotoGrid();
    syncProcessingUI();
  }

  function renderPhotoGrid() {
    var grid = dom.photoGrid;
    if (!grid) return;
    var N = state.photos.length;
    var tile = getOrCreateAddTile();
    if (N === 0) {
      Array.prototype.slice.call(grid.children).forEach(function (ch) { if (ch !== tile) ch.remove(); });
      grid.dataset.count = '0';
      knownPhotoIds = new Set();
      tileAnims = [];
      return;
    }
    var bodyEl = dom.sheetBody;
    var scrollTop = bodyEl ? bodyEl.scrollTop : 0;
    Array.prototype.slice.call(grid.children).forEach(function (ch) { if (ch !== tile) ch.remove(); });
    tile.removeAttribute('hidden');
    if (tile.parentNode !== grid) grid.insertBefore(tile, grid.firstChild);
    grid.dataset.count = String(N);

    var samples = [], users = [];
    for (var i = 0; i < state.photos.length; i++) {
      (state.photos[i].isSample ? samples : users).push({ photo: state.photos[i], index: i });
    }

    var frag = document.createDocumentFragment();
    var newUserAnims = [];
    var knownBefore = knownPhotoIds;

    function addGroupHeader(title, count) {
      var h = document.createElement('div');
      h.className = 'photo-group-title photo-group__title photo-group group-title sheet-group-title sheet__group-title';
      h.setAttribute('role', 'presentation');
      h.style.gridColumn = '1 / -1';
      var t = document.createElement('span');
      t.className = 'photo-group-title__text';
      t.textContent = title;
      var cnt = document.createElement('span');
      cnt.className = 'photo-group-title__count';
      cnt.textContent = String(count);
      h.appendChild(t); h.appendChild(cnt);
      frag.appendChild(h);
    }

    function addPhotoItem(photo, index) {
      var item = document.createElement('div');
      item.className = 'photo-item';
      item.setAttribute('role', 'listitem');
      item.setAttribute('data-testid', 'photo-item');
      item.dataset.photoId = photo.id;
      item.dataset.source = photo.isSample ? 'sample' : 'user';
      item.dataset.index = String(index);
      var i1 = index + 1;
      var hit = document.createElement('button');
      hit.type = 'button';
      hit.className = 'photo-item__hit';
      hit.setAttribute('data-testid', 'photo-hit');
      hit.dataset.photoId = photo.id;
      hit.dataset.action = 'center';
      hit.setAttribute('aria-label', fill(photo.isSample ? COPY.sheet.itemAriaSample : COPY.sheet.itemAriaUser, { i: i1 }));
      var img = document.createElement('img');
      img.src = photo.thumbSrc || photo.src;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.draggable = false;
      hit.appendChild(img);
      item.appendChild(hit);
      if (photo.isSample) {
        var tag = document.createElement('span');
        tag.className = 'photo-item__tag';
        tag.setAttribute('aria-hidden', 'true');
        tag.textContent = COPY.sheet.sampleTag;
        item.appendChild(tag);
      }
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'photo-item__remove';
      rm.setAttribute('data-testid', 'photo-remove');
      rm.dataset.photoId = photo.id;
      rm.dataset.action = 'remove';
      rm.setAttribute('aria-label', fill(COPY.sheet.removeAria, { i: i1 }));
      rm.appendChild(makeIcon('xmark', 14, 2.1));
      item.appendChild(rm);
      frag.appendChild(item);
      if (!photo.isSample && !knownBefore.has(photo.id) && !state.reducedMotion && newUserAnims.length < 8) {
        newUserAnims.push(item);
      }
      return item;
    }

    if (samples.length) {
      addGroupHeader(COPY.sheet.groupSamples, samples.length);
      for (var a = 0; a < samples.length; a++) addPhotoItem(samples[a].photo, samples[a].index);
    }
    if (users.length) {
      addGroupHeader(COPY.sheet.groupMine, users.length);
      for (var b = 0; b < users.length; b++) addPhotoItem(users[b].photo, users[b].index);
    }
    grid.appendChild(frag);

    var nowKnown = new Set();
    for (var c2 = 0; c2 < state.photos.length; c2++) nowKnown.add(state.photos[c2].id);
    knownPhotoIds = nowKnown;

    tileAnims = [];
    newUserAnims.forEach(function (el, k) {
      el.style.opacity = '0';
      el.style.transform = 'scale(0.94)';
      tileAnims.push({ el: el, t: 0, delay: k * 0.035, dur: 0.26 });
    });

    if (bodyEl && scrollTop > 0) bodyEl.scrollTop = scrollTop;

    // 删除后焦点留在网格内（键盘流程）
    if (pendingGridFocusIndex !== null) {
      var idx = pendingGridFocusIndex;
      pendingGridFocusIndex = null;
      var hits = grid.querySelectorAll('.photo-item__hit');
      var target = hits.length ? hits[Math.min(idx, hits.length - 1)] : null;
      if (!target && tile) target = tile;
      if (target && typeof target.focus === 'function') {
        try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
      }
    }
  }

  function tickTileAnims(dt) {
    if (!tileAnims.length) return;
    for (var i = tileAnims.length - 1; i >= 0; i--) {
      var a = tileAnims[i];
      a.t += dt;
      if (a.t < a.delay) continue;
      var x = clamp((a.t - a.delay) / a.dur, 0, 1);
      var p = EASE_OUT(x);
      if (a.el.isConnected) {
        a.el.style.opacity = String(clamp(p, 0, 1));
        a.el.style.transform = 'scale(' + (0.94 + 0.06 * p).toFixed(4) + ')';
      }
      if (x >= 1) {
        if (a.el.isConnected) { a.el.style.opacity = ''; a.el.style.transform = ''; }
        tileAnims.splice(i, 1);
      }
    }
  }

  function openFilePicker() {
    if (!dom.addInput) return;
    try {
      dom.addInput.value = '';
      dom.addInput.click();
    } catch (e) { /* noop */ }
  }

  function onGridClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var rm = t.closest('.photo-item__remove');
    if (rm) { e.preventDefault(); requestRemovePhoto(rm.dataset.photoId); return; }
    var hit = t.closest('.photo-item__hit');
    if (hit) { e.preventDefault(); onPhotoHit(hit.dataset.photoId); return; }
    var tile = t.closest('.add-tile, #addTile');
    if (tile) { e.preventDefault(); openFilePicker(); return; }
  }

  function findPhotoItemEl(id) {
    if (!dom.photoGrid) return null;
    var els = dom.photoGrid.querySelectorAll('.photo-item');
    for (var i = 0; i < els.length; i++) if (els[i].dataset.photoId === id) return els[i];
    return null;
  }

  function requestRemovePhoto(photoId) {
    if (!photoId || pendingRemovals[photoId]) return;
    var idx = photoIndex(photoId);
    if (idx < 0) return;
    var photo = state.photos[idx];
    pendingRemovals[photoId] = true;
    audioCall('ui', 'remove');
    pendingGridFocusIndex = idx;
    var itemEl = findPhotoItemEl(photoId);
    if (itemEl && !state.reducedMotion) {
      itemEl.style.transition = 'transform 140ms cubic-bezier(0.25,0.1,0.25,1), opacity 140ms cubic-bezier(0.25,0.1,0.25,1)';
      itemEl.style.pointerEvents = 'none';
      void itemEl.offsetWidth;
      itemEl.style.transform = 'scale(0.92)';
      itemEl.style.opacity = '0';
      var rm = itemEl.querySelector('.photo-item__remove');
      if (rm) rm.disabled = true;
      scheduleAt(clock + 140, function () { performRemovePhoto(photoId, photo, idx); });
    } else {
      performRemovePhoto(photoId, photo, idx);
    }
  }

  function performRemovePhoto(photoId, photo, idx) {
    var lib = window.LuckyLibrary;
    var prevTray = tray.slice();
    var p = null;
    if (lib && typeof lib.remove === 'function') {
      try { p = lib.remove(photoId); } catch (e) { p = null; }
    }
    Promise.resolve(p).then(function (snap) {
      delete pendingRemovals[photoId];
      if (!snap) { refreshPhotosFromLibrary('remove'); return; }
      snap.prevTray = prevTray;
      if (!lib || typeof lib.onChange !== 'function') refreshPhotosFromLibrary('remove');
      var isSample = (snap.source === 'sample') || !!(photo && photo.isSample);
      showToast({
        text: isSample ? COPY.toast.removedSample : COPY.toast.removed,
        variant: 'undo',
        action: { type: 'undo-remove', aria: COPY.toast.undoRemoveAria, run: undoRemoveSnapshot },
        snapshot: snap,
        live: fill(COPY.live.removedLive, { i: idx + 1 })
      });
    }).catch(function () {
      delete pendingRemovals[photoId];
      refreshPhotosFromLibrary('remove');
    });
  }

  function undoRemoveSnapshot(snapshot) {
    if (!snapshot || !snapshot.photo) return;
    var lib = window.LuckyLibrary;
    var p = (lib && typeof lib.undoRemove === 'function') ? lib.undoRemove(snapshot) : false;
    Promise.resolve(p).then(function (ok) {
      if (!ok) { refreshPhotosFromLibrary('undo'); return; }
      if (lib && typeof lib.getAll === 'function') {
        try {
          var list = lib.getAll();
          if (Array.isArray(list)) { state.photos = list; updateCountsUI(); }
        } catch (e) { /* noop */ }
      }
      if (Array.isArray(snapshot.prevTray)) {
        var valid = {};
        state.photos.forEach(function (ph) { valid[ph.id] = true; });
        var restored = snapshot.prevTray.filter(function (id) { return valid[id]; });
        var same = restored.length === tray.length && restored.every(function (id, i) { return id === tray[i]; });
        if (!same) {
          tray = restored;
          cancelClearAnims();
          if (tray.length) {
            showTray();
            buildTrayChips(true, { stagger: state.reducedMotion ? 0 : 0.03, dur: state.reducedMotion ? 0.16 : 0.24, fromScale: 0.7, reducedFromScale: 1 });
          } else hideTrayNow();
        }
      }
      var idx = photoIndex(snapshot.photo.id);
      if (idx < 0) idx = Number(snapshot.index) || 0;
      announce(fill(COPY.live.restoredPhoto, { i: idx + 1 }));
      if (state.sheetOpen) renderSheet();
    });
  }

  function onPhotoHit(photoId) {
    var idx = photoIndex(photoId);
    closeSheet();
    if (idx < 0) return;
    var N = state.photos.length;
    if (N < 2) {
      putBackInPlace(idx, N);
      return;
    }
    if (state.state === 'spinning') {
      deferred.goTo = { index: idx, opts: { source: 'sheet', putBack: true } };
      skipSpin();
      return;
    }
    if (state.state === 'landing' || state.state === 'collecting') {
      deferred.goTo = { index: idx, opts: { source: 'sheet', putBack: true } };
      return;
    }
    clearWheel();
    if (state.state === 'autoAdvance') { autoAdvance = null; pos = Math.round(pos); setState('idle'); }
    startSpringToIndex(idx, { response: 0.42, damping: 0.86, source: 'sheet' });
    scheduleIdleAfterUser();
  }

  function putBackInPlace(idx, N) {
    announce(fill(COPY.live.putBack, { i: idx + 1, n: N }));
    bounceCenterTap();
    audioCall('ui', 'tap');
  }

  function doRestoreSamples() {
    var lib = window.LuckyLibrary;
    if (!lib || typeof lib.restoreSamples !== 'function') return;
    Promise.resolve(lib.restoreSamples()).then(function (k) {
      k = Number(k) || 0;
      if (k <= 0) return;
      var text = fill(COPY.toast.restored, { k: k });
      showToast({ text: text, variant: 'success' });
      if (state.sheetOpen) renderSheet();
      if (state.state === 'idle') {
        scheduleIdleAfterUser(); idleWasPaused = false;
      }
    }).catch(function () { /* noop */ });
  }

  /* ==========================================================================
   * 12. 添加照片：文件选择、处理进度、导入 Toast 合并（DESIGN §8.2 / §8.3）
   * ========================================================================== */
  function syncProcessingUI() {
    var tile = $('addTile') || byTestId('add-tile');
    if (!state.processing || !progressUI) {
      if (dom.btnSheetAdd) {
        dom.btnSheetAdd.disabled = false;
        dom.btnSheetAdd.dataset.state = 'idle';
        dom.btnSheetAdd.removeAttribute('aria-busy');
        setBtnText(dom.btnSheetAdd, COPY.sheet.add);
        dom.btnSheetAdd.setAttribute('aria-label', COPY.sheet.addAria);
      }
      if (tile) {
        tile.classList.remove('is-processing');
        tile.removeAttribute('aria-busy');
        var sub0 = tile.querySelector('.add-tile__sub');
        if (sub0 && sub0.dataset.orig) { sub0.textContent = sub0.dataset.orig; delete sub0.dataset.orig; }
      }
      return;
    }
    var total = progressUI.total || 0;
    var done = progressUI.done || 0;
    var k = total > 0 ? clamp(done > 0 ? done : 1, 1, total) : 0;
    if (dom.btnSheetAdd) {
      dom.btnSheetAdd.disabled = true;
      dom.btnSheetAdd.dataset.state = 'processing';
      dom.btnSheetAdd.setAttribute('aria-busy', 'true');
      setBtnText(dom.btnSheetAdd, fill(COPY.sheet.addProcessing, { k: k, total: total }));
    }
    if (tile) {
      tile.classList.add('is-processing');
      tile.setAttribute('aria-busy', 'true');
      if (state.reducedMotion) {
        var sub = tile.querySelector('.add-tile__sub');
        if (sub && !sub.dataset.orig) { sub.dataset.orig = sub.textContent; sub.textContent = '处理中'; }
      }
    }
  }

  function endProcessing() {
    state.processing = false;
    progressUI = null;
    if (dom.body) dom.body.dataset.processing = 'false';
    syncProcessingUI();
  }

  function onLibProgress(p) {
    if (!p) return;
    progressUI = { done: Number(p.done) || 0, total: Number(p.total) || 0 };
    if (state.processing) syncProcessingUI();
  }

  function chooseImportToast(res, lib) {
    var e = res.errors || {};
    var added = Number(res.added) || 0;
    var notImage = Number(e.notImage) || 0;
    var tooBig = Number(e.tooBig) || 0;
    var dup = Number(e.duplicate) || 0;
    var heic = Number(e.heic) || 0;
    var unread = Number(e.unreadable) || 0;
    var limitCut = Number(e.limitCut) || 0;
    var storageFull = Number(e.storageFull) || 0;

    if (storageFull > 0) {
      return { text: added > 0 ? fill(COPY.toast.storageFullPartial, { added: added }) : COPY.toast.storageFull, variant: 'error' };
    }
    if (added > 0 && limitCut > 0) {
      return { text: fill(COPY.toast.addedLimit, { n: added }), variant: 'info' };
    }
    var m = notImage + tooBig + dup + heic + unread;
    if (added > 0 && m > 0) {
      return { text: fill(COPY.toast.addedMixed, { n: added, m: m }), variant: 'info' };
    }
    if (added > 0) {
      var mem = false;
      try { mem = !!(lib && typeof lib.storageMode === 'function' && lib.storageMode() === 'memory'); } catch (err) { mem = false; }
      if (mem) return { text: COPY.toast.storageUnavailable, variant: 'error' };
      return { text: added === 1 ? COPY.toast.addedOne : fill(COPY.toast.addedN, { n: added }), variant: 'success' };
    }
    if (heic > 0) return { text: fill(COPY.toast.heic, { m: heic }), variant: 'error' };
    if (unread > 0) return { text: fill(COPY.toast.unreadable, { m: unread }), variant: 'error' };
    if (tooBig > 0) return { text: fill(COPY.toast.tooBig, { m: tooBig }), variant: 'error' };
    if (notImage > 0) return { text: fill(COPY.toast.notImage, { m: notImage }), variant: 'error' };
    if (dup > 0) return { text: dup === 1 ? COPY.toast.duplicateOne : fill(COPY.toast.duplicateN, { m: dup }), variant: 'info' };
    if (limitCut > 0) return { text: COPY.toast.limitFull, variant: 'info' };
    return null;
  }

  function handleAddFiles(files) {
    var arr = files ? Array.prototype.slice.call(files) : [];
    if (!arr.length) return;
    if (state.state === 'boot') {
      showToast({ text: COPY.toast.addBusy, variant: 'info' });
      return;
    }
    var lib = window.LuckyLibrary;
    if (!lib || typeof lib.addFiles !== 'function') return;
    if (state.processing || (typeof lib.isProcessing === 'function' && lib.isProcessing())) {
      showToast({ text: COPY.toast.addBusy, variant: 'info' });
      return;
    }
    hideDropOverlayNow();
    dragDepth = 0;
    state.processing = true;
    if (dom.body) dom.body.dataset.processing = 'true';
    progressUI = { done: 0, total: arr.length };
    syncProcessingUI();
    announce(fill(COPY.live.processing, { total: arr.length }));
    var p;
    try { p = lib.addFiles(arr); } catch (e) { p = Promise.reject(e); }
    Promise.resolve(p).then(function (res) {
      res = res || { added: 0, skipped: 0, errors: {} };
      if (res.errors && res.errors.busy) {
        endProcessing();
        showToast({ text: COPY.toast.addBusy, variant: 'info' });
        return;
      }
      var added = Number(res.added) || 0;
      emit('import', { added: added, skipped: Number(res.skipped) || 0 });
      endProcessing();
      refreshPhotosFromLibrary('add');
      var t = chooseImportToast(res, lib);
      if (t) showToast(t);
    }).catch(function () {
      endProcessing();
      refreshPhotosFromLibrary('add');
    });
  }

  function onAddInputChange() {
    if (!dom.addInput) return;
    var files = dom.addInput.files ? Array.prototype.slice.call(dom.addInput.files) : [];
    dom.addInput.value = '';
    if (!files.length) return;
    handleAddFiles(files);
  }

  /* ---- 拖放（window 级，深度计数） ---- */
  var dragDepth = 0;
  function isFileDrag(e) {
    var dt = e.dataTransfer;
    if (!dt) return false;
    var types = dt.types;
    if (!types) return false;
    for (var i = 0; i < types.length; i++) {
      if (types[i] === 'Files' || types[i] === 'application/x-moz-file') return true;
    }
    return false;
  }
  function showDropOverlay() {
    if (!dom.dropOverlay) return;
    state.dropActive = true;
    if (dom.body) dom.body.dataset.dropActive = 'true';
    dropHideAt = Infinity;
    dom.dropOverlay.hidden = false;
    dom.dropOverlay.dataset.active = 'true';
    dom.dropOverlay.setAttribute('aria-hidden', 'true');
    dom.dropOverlay.classList.add('is-visible');
  }
  function hideDropOverlayNow() {
    if (!dom.dropOverlay) return;
    state.dropActive = false;
    if (dom.body) dom.body.dataset.dropActive = 'false';
    dom.dropOverlay.hidden = true;
    dom.dropOverlay.dataset.active = 'false';
    dom.dropOverlay.classList.remove('is-visible');
    dropHideAt = Infinity;
  }
  function hideDropOverlay() {
    if (!dom.dropOverlay) return;
    state.dropActive = false;
    if (dom.body) dom.body.dataset.dropActive = 'false';
    dom.dropOverlay.dataset.active = 'false';
    dom.dropOverlay.classList.remove('is-visible');
    if (state.reducedMotion) { hideDropOverlayNow(); return; }
    dropHideAt = clock + 180;
  }
  function tickDropHide() {
    if (dropHideAt !== Infinity && clock >= dropHideAt) {
      if (dom.dropOverlay) {
        dom.dropOverlay.hidden = true;
        dom.dropOverlay.dataset.active = 'false';
        dom.dropOverlay.classList.remove('is-visible');
      }
      dropHideAt = Infinity;
    }
  }

  function onWindowDragEnter(e) {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    if (state.state === 'boot') return; // 启动中不显示拖放层，也不写库
    dragDepth++;
    if (dragDepth === 1) showDropOverlay();
  }
  function onWindowDragOver(e) {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    if (state.state === 'boot') return;
    try { if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'; } catch (err) { /* noop */ }
  }
  function onWindowDragLeave() {
    if (dragDepth <= 0) return;
    dragDepth--;
    if (dragDepth <= 0) {
      dragDepth = 0;
      hideDropOverlay();
    }
  }
  function onWindowDrop(e) {
    var dt = e.dataTransfer;
    var files = (dt && dt.files) ? Array.prototype.slice.call(dt.files) : [];
    var wasFiles = isFileDrag(e);
    if (!wasFiles && !files.length) return;
    e.preventDefault();
    dragDepth = 0;
    hideDropOverlayNow();
    if (!files.length) return; // 文件夹 / 空拖放：忽略
    handleAddFiles(files);
  }

  /* ---- Onboarding（P1） ---- */
  function syncOnboardTrayPosition() {
    var has = tray.length > 0;
    if (dom.onboarding) dom.onboarding.dataset.tray = has ? 'true' : 'false';
    if (dom.body) dom.body.dataset.tray = has ? 'true' : 'false';
  }
  function readOnboardSeen() {
    try { return window.localStorage.getItem(ONBOARD_KEY) === '1'; } catch (e) { return false; }
  }
  function writeOnboardSeen() {
    try { window.localStorage.setItem(ONBOARD_KEY, '1'); } catch (e) { /* noop */ }
    onboardSeen = true;
  }
  function scheduleOnboarding() {
    if (onboardSeen || onboardShown || !dom.onboarding) return;
    if (state.photos.length < 1) return;
    onboardAt = clock + 900;
  }
  function showOnboarding() {
    if (!dom.onboarding || onboardSeen || onboardShown) return;
    if (state.sheetOpen) { onboardAt = clock + 900; return; }
    onboardShown = true;
    onboardVisible = true;
    onboardAt = Infinity;
    dom.onboarding.hidden = false;
    syncOnboardTrayPosition();
    requestAnimationFrame(function () {
      if (!onboardVisible || !dom.onboarding) return;
      dom.onboarding.classList.add('is-visible');
      dom.onboarding.dataset.visible = 'true';
    });
  }
  function hideOnboarding() {
    if (!dom.onboarding) return;
    onboardVisible = false;
    onboardAt = Infinity;
    dom.onboarding.classList.remove('is-visible');
    dom.onboarding.dataset.visible = 'false';
    dom.onboarding.hidden = true;
  }
  function dismissOnboarding() {
    onboardAt = Infinity;
    if (onboardSeen && !onboardVisible) return;
    writeOnboardSeen();
    if (onboardVisible) hideOnboarding();
  }
  function tickOnboarding() {
    if (onboardAt !== Infinity && clock >= onboardAt) showOnboarding();
  }

  /* ==========================================================================
   * 13. 抽取引擎：按钮状态、计划、转轮、跳过、落定、多抽时间表
   * ========================================================================== */
  deferred.drawAfterSnap = null;
  var drawStartAnnounceAt = Infinity;
  var drawStartText = '';
  var drawSessionId = 0;

  function clearWheel() {
    wheel.active = false;
    wheel.samples = [];
  }

  function syncDrawButton() {
    var b = dom.btnDraw;
    if (!b) return;
    var st = state.state;
    var activeDraw = (st === 'spinning' || st === 'landing' || st === 'collecting') && !!draw;
    var labelText, mode, stateAttr, ariaDisabled, ariaLabel, progressText = null, progressVisible = false;
    if (activeDraw) {
      var j = (st === 'landing' || st === 'collecting') && landing ? landing.j : draw.j;
      var k = Math.min(draw.K, Math.max(0, j) + 1);
      mode = st;
      stateAttr = 'spinning';
      ariaDisabled = 'true';
      labelText = COPY.dock.drawSpinning;
      ariaLabel = fill(COPY.dock.drawAriaSpinning, { k: k, K: draw.K });
      progressText = k + '/' + draw.K;
      progressVisible = draw.K > 1;
      b.dataset.progress = progressText;
    } else if (!state.photos.length) {
      mode = 'disabled';
      stateAttr = 'disabled';
      ariaDisabled = 'true';
      labelText = COPY.dock.drawIdle;
      ariaLabel = COPY.dock.drawAriaDisabled;
      b.removeAttribute('data-progress');
    } else {
      mode = 'idle';
      stateAttr = 'idle';
      ariaDisabled = 'false';
      labelText = COPY.dock.drawIdle;
      ariaLabel = fill(COPY.dock.drawAriaIdle, { C: state.count });
      b.removeAttribute('data-progress');
    }
    b.dataset.state = stateAttr;
    b.dataset.mode = mode;
    b.setAttribute('aria-disabled', ariaDisabled);
    b.setAttribute('aria-label', ariaLabel);
    if (dom.drawProgress) {
      if (progressVisible) {
        dom.drawProgress.hidden = false;
        dom.drawProgress.textContent = progressText;
      } else {
        dom.drawProgress.hidden = true;
        dom.drawProgress.textContent = '';
      }
    }
    if (dom.drawLabel && dom.drawLabel.textContent !== labelText) {
      dom.drawLabel.textContent = labelText;
      if (typeof dom.drawLabel.animate === 'function') {
        try {
          if (state.reducedMotion) {
            dom.drawLabel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' });
          } else {
            dom.drawLabel.animate([{ opacity: 0, filter: 'blur(3px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: 180, delay: 60, easing: 'cubic-bezier(0.23,1,0.32,1)' });
          }
        } catch (e) { /* noop */ }
      }
    }
  }

  function syncLockControls() {
    var locked = state.state === 'spinning' || state.state === 'landing' || state.state === 'collecting';
    if (dom.segCount) dom.segCount.dataset.locked = locked ? 'true' : 'false';
    for (var i = 0; i < dom.segButtons.length; i++) {
      if (locked) dom.segButtons[i].setAttribute('aria-disabled', 'true');
      else dom.segButtons[i].removeAttribute('aria-disabled');
    }
    if (dom.toggleNoRepeat) {
      if (locked) dom.toggleNoRepeat.setAttribute('aria-disabled', 'true');
      else dom.toggleNoRepeat.removeAttribute('aria-disabled');
    }
  }

  /* ---- #skipHint：rAF 驱动的进入/退出（DESIGN §6.8） ---- */
  function desiredHintMode() {
    if (state.state !== 'spinning' || !spin || spin.skipped || spin.reduced) return null;
    if (spin.t < 0.35) return null;
    var remaining = draw ? Math.max(0, draw.picks.length - spin.j) : 1;
    return remaining > 1 ? 'multi' : 'single';
  }
  function hintCopy(mode) { return mode === 'multi' ? COPY.skipHint.multi : COPY.skipHint.single; }
  function clearSkipHintNow() {
    if (dom.skipHint) {
      dom.skipHint.hidden = true;
      dom.skipHint.style.opacity = '';
      dom.skipHint.style.transform = '';
      dom.skipHint.dataset.visible = 'false';
    }
    hintAnim = null;
  }
  function tickSkipHint(dt) {
    var el = dom.skipHint;
    if (!el) return;
    var want = desiredHintMode();
    if (want) {
      if (!hintAnim || hintAnim.phase === 'hidden') {
        hintAnim = { phase: 'in', t: 0, mode: want, from: 0 };
        el.hidden = false;
        el.dataset.mode = want;
        el.dataset.visible = 'true';
        el.textContent = hintCopy(want);
        el.style.opacity = '0';
        el.style.transform = state.reducedMotion ? 'none' : 'translateY(6px)';
      } else if (hintAnim.phase === 'out') {
        hintAnim = { phase: 'in', t: 0, mode: want, from: parseFloat(el.style.opacity) || 0 };
        el.dataset.mode = want;
        el.textContent = hintCopy(want);
      } else if (hintAnim.mode !== want) {
        hintAnim.mode = want;
        el.dataset.mode = want;
        el.textContent = hintCopy(want);
      }
    } else if (hintAnim && (hintAnim.phase === 'in' || hintAnim.phase === 'showing')) {
      hintAnim = { phase: 'out', t: 0, mode: hintAnim.mode, from: parseFloat(el.style.opacity) || 1 };
    }
    if (!hintAnim) return;
    var a = hintAnim;
    if (a.phase === 'in') {
      a.t += dt;
      var x = clamp(a.t / 0.18, 0, 1);
      var e = EASE_OUT(x);
      el.style.opacity = lerp(a.from, 1, e).toFixed(3);
      el.style.transform = state.reducedMotion ? 'none' : 'translateY(' + (6 * (1 - e)).toFixed(2) + 'px)';
      if (x >= 1) {
        el.style.opacity = '';
        el.style.transform = '';
        a.phase = 'showing';
      }
    } else if (a.phase === 'out') {
      a.t += dt;
      var xo = clamp(a.t / 0.12, 0, 1);
      var eo = EASE_HOVER(xo);
      el.style.opacity = lerp(a.from, 0, eo).toFixed(3);
      el.style.transform = state.reducedMotion ? 'none' : 'translateY(' + (4 * eo).toFixed(2) + 'px)';
      if (xo >= 1) {
        el.hidden = true;
        el.style.opacity = '';
        el.style.transform = '';
        el.dataset.visible = 'false';
        hintAnim = null;
      }
    }
  }

  /* ---- 抽取决策（DESIGN §6.3） ---- */
  function planDraw(overrideCount) {
    var N = state.photos.length;
    if (!N) return null;
    var C = (overrideCount !== null && overrideCount !== undefined) ? overrideCount : state.count;
    var effective = C, notices = [], resetTray = false;
    if (N < C) { effective = N; notices.push('clamp'); }
    var pool = state.photos.map(function (p) { return p.id; });
    if (state.noRepeat) {
      var picked = {};
      tray.forEach(function (id) { picked[id] = true; });
      var remaining = pool.filter(function (id) { return !picked[id]; });
      if (remaining.length < effective && N >= effective) {
        notices.push(remaining.length === 0 ? 'reset-exhausted' : 'reset-partial');
        resetTray = true;
        pool = state.photos.map(function (p) { return p.id; });
      } else {
        pool = remaining;
      }
    }
    var picks = [];
    var arr = pool.slice();
    for (var i = 0; i < effective && arr.length; i++) {
      var r = Number(rng());
      if (!isFinite(r)) r = 0;
      var idx = Math.floor(clamp(r, 0, 0.999999999) * arr.length);
      picks.push(arr.splice(idx, 1)[0]);
    }
    return { picks: picks, notices: notices, resetTray: resetTray, effective: effective };
  }

  function clearTrayForReset() {
    cancelChipAnims();
    cancelClearAnims();
    var chips = dom.trayList ? Array.prototype.slice.call(dom.trayList.querySelectorAll('.tray-chip:not(.tray-chip--ghost)')) : [];
    tray = [];
    updateTrayAria();
    chips.forEach(function (el, idx) {
      var rev = chips.length - 1 - idx;
      clearAnims.push({ el: el, t: 0, delay: rev * 0.025, dur: 0.14 });
    });
    if (!chips.length) hideTrayNow();
  }

  function requestDraw(overrideCount) {
    if (state.sheetOpen) return;
    var N = state.photos.length;
    if (N === 0) {
      showToast({ text: COPY.toast.drawEmpty, variant: 'error' });
      return;
    }
    var st = state.state;
    if (st === 'spinning' || st === 'landing' || st === 'collecting') return;
    if (st === 'dragging') {
      // 先以速度 0 落定再抽（中断矩阵）
      deferred.drawAfterSnap = { has: overrideCount !== undefined && overrideCount !== null, count: overrideCount };
      releaseDrag(0);
      return;
    }
    unlockAudio();
    clearWheel();
    deferred.browse = 0;
    deferred.goTo = null;
    centerAnnounceAt = Infinity;
    var plan = planDraw(overrideCount);
    if (!plan || !plan.picks.length) return;
    var C = (overrideCount !== null && overrideCount !== undefined) ? overrideCount : state.count;
    if (plan.resetTray) {
      clearTrayForReset();
      var kind = plan.notices.indexOf('reset-exhausted') >= 0 ? 'exhausted' : 'partial';
      emit('roundreset', { kind: kind });
      showToast({
        text: kind === 'exhausted' ? COPY.toast.resetExhausted : fill(COPY.toast.resetPartial, { effective: plan.effective }),
        variant: 'info'
      });
    } else if (plan.notices.indexOf('clamp') >= 0) {
      showToast({ text: fill(COPY.toast.clamp, { N: N }), variant: 'info' });
    }
    dismissOnboarding();
    drawsThisSession += 1;
    drawSessionId += 1;
    draw = {
      C: C, K: plan.picks.length, effective: plan.effective,
      picks: plan.picks.slice(), j: 0, done: 0,
      skipped: false, cancelled: false, startedAt: clock
    };
    if (draw.K > 1) {
      drawStartAnnounceAt = Infinity;
      announce(fill(COPY.live.drawStartMulti, { K: draw.K }));
    } else {
      drawStartAnnounceAt = clock + 150;
      drawStartText = COPY.live.drawStartSingle;
    }
    startPick(0);
  }

  // 目标照片缺失时的相邻候选：避开本轮已抽的 picks 与（noRepeat 时的）托盘，避免重复抽取
  function pickFallbackIndex(startIdx, pickedBefore) {
    var N = state.photos.length;
    if (!N) return -1;
    var blocked = {};
    if (draw) {
      var n = pickedBefore ? Math.min(pickedBefore, draw.picks.length) : 0;
      for (var i = 0; i < n; i++) blocked[draw.picks[i]] = true;
    }
    if (state.noRepeat) {
      for (var t = 0; t < tray.length; t++) blocked[tray[t]] = true;
    }
    var base = clamp(startIdx || 0, 0, N - 1);
    var off, r, l;
    for (off = 0; off < N; off++) {
      r = base + off;
      if (r < N && !blocked[state.photos[r].id]) return r;
    }
    for (off = 1; off <= base; off++) {
      l = base - off;
      if (!blocked[state.photos[l].id]) return l;
    }
    return -1;
  }

  function startPick(j) {
    clearWheel();
    var N = state.photos.length;
    if (!draw) return;
    deferred.drawAfterSnap = null;
    if (!N) { abortSpinForEmpty(); return; }
    if (j >= draw.picks.length) { finishDrawEarly(); return; }
    draw.j = j;
    var prefer = spin ? spin.target : mod(Math.round(pos), N);
    var targetIdx = photoIndex(draw.picks[j]);
    if (targetIdx < 0) {
      if (j > 0) {
        // 未来的 pick 目标已被移除：绝不回落到已抽照片，保留已完成部分提前收尾
        draw.picks = draw.picks.slice(0, j);
        draw.cancelled = true;
        draw.skipped = true;
        drawStartAnnounceAt = Infinity;
        finishDrawEarly();
        return;
      }
      // 还没抽到任何一张：落到相邻现存照片（避开托盘已有项）
      targetIdx = pickFallbackIndex(prefer, 0);
      if (targetIdx < 0) targetIdx = clamp(prefer, 0, N - 1);
    }
    if (draw.picks[j] !== state.photos[targetIdx].id) {
      // 目标已不存在：落到相邻现存照片，取消剩余 picks
      draw.picks[j] = state.photos[targetIdx].id;
      draw.picks = draw.picks.slice(0, j + 1);
      draw.cancelled = true;
    }
    var useReduced = state.reducedMotion || N === 1;
    var pulse = (N === 1) && !state.reducedMotion;
    if (useReduced) startPickPulse(j, targetIdx, pulse);
    else startPickNormal(j, targetIdx);
    syncDrawButton();
    syncLockControls();
  }

  function pickIsFirst(j) {
    if (j !== 0) return false;
    if (drawsThisSession <= 1) return true;
    return (clock - lastLandAt) > 8000;
  }

  function startPickNormal(j, targetIdx) {
    var N = state.photos.length;
    var first = pickIsFirst(j);
    var pf = first ? PROFILES.first : PROFILES.sub;
    var c = Math.round(pos);
    var T = pf.T0 + mod(targetIdx - c - pf.T0, N);
    var startPos = pos;
    var totalTravel = T - (pos - c);
    var A = (2 / 3) * pf.tA + (1 / 4) * pf.tD;
    var Cmax = A + pf.tCmax;
    var V = clamp(pf.V0, totalTravel / Cmax, totalTravel / A);
    if (V > pf.Vmax) V = pf.Vmax;
    var dA = V * (2 / 3) * pf.tA;
    var dD = V * (1 / 4) * pf.tD;
    var tC = (totalTravel - dA - dD) / V;
    if (!(tC > 0)) tC = 0;
    var D = pf.tA + tC + pf.tD;
    spin = {
      mode: 'normal', j: j, target: targetIdx, N: N, first: first, profile: pf,
      tA: pf.tA, tC: tC, tD: pf.tD, D: D, V: V, T: T,
      startPos: startPos, totalTravel: totalTravel, endPos: c + T,
      t: 0, elapsed: 0, speed: 0, pos: startPos, progress: 0, phase: 'accel',
      skipped: false, skip: null, lastFloor: Math.floor(startPos), lastTickAt: -1e9,
      whooshStopped: false, reduced: false, pulse: false, t0: clock
    };
    autoAdvance = null;
    if (spring) spring = null;
    setState('spinning');
    pos = startPos;
    frameSpeed = 0;
    audioCall('startSpin', { tA: pf.tA, gain: j === 0 ? 1 : 0.8 });
    emit('spinstart', { j: j, target: targetIdx, T: T, D: D, V: V, first: first });
    syncCenterCard(true);
  }

  // 只清理 spin 上的「旧中心淡出」动画；落定后的「新中心淡入」单独存在 landing 上（clearReducedFadeIn）
  function clearReducedFade() {
    if (!spin) return;
    if (spin.fadeAnim) { try { spin.fadeAnim.cancel(); } catch (e) { /* noop */ } spin.fadeAnim = null; }
    if (spin.fadeCard) { try { spin.fadeCard.mediaEl.style.opacity = ''; } catch (e) { /* noop */ } spin.fadeCard = null; }
  }

  function clearReducedFadeIn(L) {
    if (!L) return;
    if (L.fadeInAnim) { try { L.fadeInAnim.cancel(); } catch (e) { /* noop */ } L.fadeInAnim = null; }
    if (L.fadeInCard) { try { L.fadeInCard.mediaEl.style.opacity = ''; } catch (e) { /* noop */ } L.fadeInCard = null; }
  }

  function startReducedFadeIn(L, cs, durationMs) {
    if (!L || !cs) return;
    clearReducedFadeIn(L);
    try {
      if (typeof cs.mediaEl.animate === 'function' && durationMs > 0) {
        cs.mediaEl.style.opacity = '0';
        L.fadeInAnim = cs.mediaEl.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: durationMs,
          easing: 'cubic-bezier(0.23,1,0.32,1)',
          fill: 'forwards'
        });
        L.fadeInCard = cs;
      } else {
        cs.mediaEl.style.opacity = '';
      }
    } catch (e) { try { cs.mediaEl.style.opacity = ''; } catch (e2) { /* noop */ } }
  }

  function clearLandingFadeIn() {
    if (landing) clearReducedFadeIn(landing);
  }

  function startPickPulse(j, targetIdx, pulse) {
    var N = state.photos.length;
    var first = pickIsFirst(j);
    var base = Math.round(pos);
    var endPos = base + wrapDelta(targetIdx - base, N);
    spin = {
      mode: 'pulse', j: j, target: targetIdx, N: N, first: first, profile: null,
      tA: 0, tC: 0, tD: 0, D: 0.64, V: 0, T: 0,
      startPos: pos, totalTravel: endPos - pos, endPos: endPos,
      t: 0, elapsed: 0, speed: 0, pos: pos, progress: 0, phase: 'reduced',
      skipped: false, skip: null, lastFloor: 0, lastTickAt: -1e9, whooshStopped: true,
      reduced: true, pulse: !!pulse, t0: clock, fadeDur: T_REDUCED.fadeOut / 1000, fadeAnim: null, fadeCard: null
    };
    autoAdvance = null;
    if (spring) spring = null;
    setState('spinning');
    pos = spin.startPos;
    frameSpeed = 0;
    emit('spinstart', { j: j, target: targetIdx, T: 0, D: 0.64, V: 0, first: first });
    var cs = centerSlot();
    if (cs) {
      spin.fadeCard = cs;
      try {
        if (typeof cs.mediaEl.animate === 'function') {
          spin.fadeAnim = cs.mediaEl.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: T_REDUCED.fadeOut,
            easing: 'cubic-bezier(0.25,0.1,0.25,1)',
            fill: 'forwards'
          });
        } else {
          cs.mediaEl.style.opacity = '0';
        }
      } catch (e) { /* noop */ }
    }
    syncCenterCard(true);
  }

  function tickSpin(dt) {
    var sp = spin;
    if (!sp) return;
    if (sp.reduced) {
      sp.t += dt;
      sp.elapsed += dt;
      sp.pos = pos;
      sp.speed = 0;
      sp.progress = clamp(sp.t / sp.fadeDur, 0, 1);
      sp.phase = 'reduced';
      frameSpeed = 0;
      if (sp.t >= sp.fadeDur) {
        clearReducedFade();
        pos = sp.endPos;
        land();
      }
      return;
    }
    sp.elapsed += dt;
    if (sp.skipped && sp.skip) {
      var sk = sp.skip;
      sk.t += dt;
      sp.t += dt;
      var x = clamp(sk.t / sk.dur, 0, 1);
      var e = 1 - Math.pow(1 - x, 3);
      pos = sk.from + (sk.to - sk.from) * e;
      sp.speed = (sk.to - sk.from) * 3 * Math.pow(1 - x, 2) / sk.dur;
      sp.pos = pos;
      sp.progress = clamp((pos - sp.startPos) / sp.totalTravel, 0, 1);
      sp.phase = 'skip';
      frameSpeed = sp.speed;
      if (x >= 1) {
        pos = sp.endPos;
        sp.speed = 0;
        frameSpeed = 0;
        land();
      }
      return;
    }
    sp.t += dt;
    var t = sp.t;
    var s, v;
    if (t < sp.tA) {
      var u = t / sp.tA;
      s = sp.V * sp.tA * (u * u - u * u * u / 3);
      v = sp.V * (1 - (1 - u) * (1 - u));
    } else if (t < sp.tA + sp.tC) {
      var tau = t - sp.tA;
      s = sp.V * (2 / 3) * sp.tA + sp.V * tau;
      v = sp.V;
    } else {
      var xd = clamp((t - sp.tA - sp.tC) / sp.tD, 0, 1);
      s = sp.V * (2 / 3) * sp.tA + sp.V * sp.tC + sp.V * sp.tD / 4 * (1 - Math.pow(1 - xd, 4));
      v = sp.V * Math.pow(1 - xd, 3);
    }
    var sClamped = Math.min(s, sp.totalTravel);
    pos = sp.startPos + sClamped;
    sp.pos = pos;
    sp.speed = v;
    sp.progress = sp.totalTravel > 0 ? sClamped / sp.totalTravel : 1;
    sp.phase = t < sp.tA ? 'accel' : (t < sp.tA + sp.tC ? 'cruise' : 'decel');
    frameSpeed = v;
    var landed = t >= sp.D;
    if (!landed) {
      if (sp.phase === 'decel') {
        if (!sp.whooshStopped) {
          sp.whooshStopped = true;
          audioCall('stopSpin', { dur: 420 });
        }
      } else {
        audioCall('updateSpin', clamp(sp.speed / 18, 0, 1));
      }
      var fl = Math.floor(sp.pos);
      if (fl !== sp.lastFloor) {
        sp.lastFloor = fl;
        var minGap = state.lite ? 36 : 28;
        if (sp.speed >= 1.2 && (clock - sp.lastTickAt) >= minGap) {
          sp.lastTickAt = clock;
          audioCall('tick', clamp(sp.speed / 18, 0, 1), {
            speed: sp.speed,
            strong: sp.speed >= sp.profile.V0 * 0.9,
            frac: sp.pos - Math.floor(sp.pos)
          });
        }
      }
    }
    if (landed) {
      pos = sp.endPos;
      sp.speed = 0;
      frameSpeed = 0;
      sp.progress = 1;
      land();
    }
  }

  function skipSpin() {
    var sp = spin;
    if (!sp || sp.skipped) return;
    if (state.state !== 'spinning') return;
    if (sp.reduced) {
      sp.skipped = true;
      if (draw) { draw.skipped = true; draw.picks = draw.picks.slice(0, draw.j + 1); }
      drawStartAnnounceAt = Infinity;
      clearReducedFade();
      pos = sp.endPos;
      land();
      return;
    }
    if (sp.t >= sp.D - 0.06) return;
    sp.skipped = true;
    var remaining = Math.max(0, sp.totalTravel - (pos - sp.startPos));
    var fin = clamp(remaining / (sp.V * 2.6), 0.12, 0.20);
    sp.skip = { t: 0, from: pos, to: pos + remaining, dur: fin };
    sp.whooshStopped = true;
    if (draw) {
      draw.skipped = true;
      draw.picks = draw.picks.slice(0, draw.j + 1);
    }
    drawStartAnnounceAt = Infinity;
    audioCall('stopSpin', { dur: 140, gain: 0.7 });
  }

  /* ---- 落定（同帧：DOM → 状态 → 音频；DESIGN §6.6） ---- */
  function land() {
    var sp = spin;
    if (!sp) return;
    var j = sp.j;
    var skipped = !!sp.skipped;
    var reduced = !!sp.reduced;
    var pulse = !!sp.pulse;
    var elapsed = sp.elapsed;
    var oldTarget = sp.target;
    var endPos = sp.endPos;
    spin = null;
    pos = endPos;
    frameSpeed = 0;
    var N = state.photos.length;
    if (!N) { abortSpinForEmpty(); return; }
    var idx = mod(Math.round(endPos), N);
    var photo = state.photos[idx];
    if (!photo) { abortSpinForEmpty(); return; }
    if (draw) {
      if (photoIndex(draw.picks[j]) !== idx) {
        // 图库变化导致目标偏移：接受当前整数位置为落定结果
        draw.picks[j] = photo.id;
      }
    }
    lastLandAt = clock;
    var token = ++landingToken;
    landing = {
      token: token, tMs: 0, j: j, index: idx, photoId: photo.id,
      reduced: reduced, pulse: pulse, skipped: skipped,
      phase: 'landing', haloOut: false, sheenStarted: false, collected: false, finished: false,
      centerCard: null, fadeInAnim: null, fadeInCard: null
    };
    setState('landing');
    if (dom.stage) dom.stage.dataset.halo = 'on';
    renderPool();
    syncCenterCard(true);
    var cs = visibleSlotForIndex(idx);
    if (!cs) cs = centerSlot();
    landing.centerCard = cs;
    if (cs) {
      cs.el.classList.add('is-landed');
      cs.el.dataset.landed = 'true';
    }
    // 减弱动态（含 N=1 原位脉冲）：新中心 .cf-card__media opacity 0→1（200ms --ease-out）
    if (reduced && cs) startReducedFadeIn(landing, cs, T_REDUCED.fadeIn);
    // 纯减弱动态：琥珀描边 data-landed 约 240ms 后移除（CSS 只读该属性）
    if (reduced && !pulse && cs) {
      var landedRef = cs;
      var landedToken = token;
      scheduleAt(clock + T_REDUCED.landedOutAt, function () {
        if (landing && landing.token === landedToken) {
          // 同一次落定：清理当前中心槽（图库重排后槽可能已换）
          if (landing.centerCard && landing.centerCard.el.dataset.landed) delete landing.centerCard.el.dataset.landed;
          if (landedRef !== landing.centerCard && landedRef.el.dataset.landed) delete landedRef.el.dataset.landed;
          return;
        }
        if (landing && landing.token > landedToken && landing.centerCard === landedRef) return;
        if (landedRef.el.dataset.landed) delete landedRef.el.dataset.landed;
      });
    }
    syncDrawButton();
    setAmbient(photo, idx, false);
    audioCall('land', { hue: (typeof photo.hue === 'number' ? photo.hue : 30), pickIndex: j });
    emit('land', { j: j, index: idx });
    emit('spinend', { j: j, target: oldTarget, skipped: skipped, duration: elapsed });
    // 回弹（reduced 下关闭；N=1 原位脉冲在正常动效下保留）
    if (!state.reducedMotion && cs) {
      if (bounce && bounce.mediaEl && bounce.mediaEl !== cs.mediaEl) {
        try { bounce.mediaEl.style.transform = ''; } catch (e) { /* noop */ }
      }
      bounce = { mediaEl: cs.mediaEl, t: 0 };
    } else {
      bounce = null;
    }
    var cleanupMs = reduced ? T_REDUCED.cleanupAt : T_NORMAL.cleanupAt;
    if (pulse && !state.reducedMotion) cleanupMs = T_NORMAL.cleanupAt;
    var csRef = cs;
    var snapToken = token;
    scheduleAt(clock + cleanupMs, function () { finishLandingVisuals(snapToken, csRef); });
  }

  function finishLandingVisuals(token, csRef) {
    var refs = [];
    if (csRef) refs.push(csRef);
    if (landing && landing.token === token && landing.centerCard && landing.centerCard !== csRef) refs.push(landing.centerCard);
    for (var i = 0; i < refs.length; i++) {
      var c = refs[i];
      c.el.classList.remove('is-landed');
      delete c.el.dataset.landed;
      if (c.sheenEl) c.sheenEl.style.transform = '';
      c.mediaEl.style.transform = '';
      if (bounce && bounce.mediaEl === c.mediaEl) {
        bounce.mediaEl.style.transform = '';
        bounce = null;
      }
    }
    if (!landing || landing.token <= token) {
      if (dom.stage) dom.stage.removeAttribute('data-halo');
    }
  }

  function cleanupLandingImmediate() {
    clearLandingFadeIn();
    if (dom.stage) dom.stage.removeAttribute('data-halo');
    if (bounce) {
      try { bounce.mediaEl.style.transform = ''; } catch (e) { /* noop */ }
      bounce = null;
    }
    for (var i = 0; i < slots.length; i++) {
      var c = slots[i];
      c.el.classList.remove('is-landed');
      delete c.el.dataset.landed;
      if (c.sheenEl) c.sheenEl.style.transform = '';
      c.mediaEl.style.transform = '';
    }
  }

  function clearCollectAnim() {
    if (collectAnim) {
      try { if (collectAnim.clone && collectAnim.clone.parentNode) collectAnim.clone.remove(); } catch (e) { /* noop */ }
      try { if (collectAnim.ghost && collectAnim.ghost.parentNode) collectAnim.ghost.remove(); } catch (e) { /* noop */ }
      collectAnim = null;
    }
    if (dom.trayList) {
      var g = dom.trayList.querySelector('.tray-chip--ghost');
      if (g && (!landing || landing.finished)) g.remove();
    }
  }

  function tickBounce(dt) {
    if (!bounce) return;
    bounce.t += dt;
    if (bounce.t >= 0.62) {
      try { bounce.mediaEl.style.transform = ''; } catch (e) { /* noop */ }
      bounce = null;
      return;
    }
    var s = landingBounce(bounce.t);
    try { bounce.mediaEl.style.transform = 'scale(' + s.toFixed(4) + ')'; } catch (e) { /* noop */ }
  }

  function scrollTrayToEnd() {
    if (!dom.trayList) return;
    try {
      dom.trayList.scrollTo({ left: dom.trayList.scrollWidth, behavior: state.reducedMotion ? 'auto' : 'smooth' });
    } catch (e) {
      dom.trayList.scrollLeft = dom.trayList.scrollWidth;
    }
  }

  // 托盘从空态进入时带有 translateY(12px) 的入场位移：此刻量到的 ghostRect 含当前偏移，
  // 飞入 clone 的终点需扣掉该偏移（托盘最终 transform → 0），首张 chip 才不会跳 12px。
  function trayEnterOffsetY() {
    if (!dom.trayDock) return 0;
    try {
      var tr = window.getComputedStyle(dom.trayDock).transform;
      if (!tr || tr === 'none') return 0;
      var m = tr.match(/^matrix(3d)?\(([^)]+)\)$/);
      if (!m) return 0;
      var parts = m[2].split(',');
      var v = parseFloat(m[1] === '3d' ? parts[13] : parts[5]);
      return isFinite(v) ? v : 0;
    } catch (e) { return 0; }
  }

  function announcePutBack() {
    var N = state.photos.length;
    if (!N) return;
    centerAnnounceAt = Infinity;
    var idx = mod(Math.round(pos), N);
    announce(fill(COPY.live.putBack, { i: idx + 1, n: N }));
  }

  function announceLanded(L, photo) {
    var N = state.photos.length;
    var i = photo ? photoIndex(photo.id) : -1;
    if (i < 0) i = L.index;
    i += 1;
    if (L.skipped) {
      announce(fill(COPY.live.skipped, { i: i, K: draw ? draw.K : 1 }));
      return;
    }
    var K = draw ? draw.K : 1;
    if (K <= 1) {
      announce(fill(COPY.live.landedSingle, { i: i, m: tray.length }));
    } else {
      announce(fill(COPY.live.landedMulti, { i: i, k: L.j + 1, K: K }));
    }
  }

  function insertCollectedChip(L, photo, opts) {
    opts = opts || {};
    var directReduced = !!opts.directReduced;
    var wasEmpty = tray.length === 0 && !(dom.trayList && dom.trayList.querySelector('.tray-chip--ghost'));
    if (wasEmpty) showTray();
    appendTrayChip(L.photoId, {
      reduced: directReduced,
      fromScale: directReduced ? 0.94 : (opts.fromScale !== undefined ? opts.fromScale : 0.6),
      dur: directReduced ? 0.16 : (opts.dur || 0.36),
      ease: directReduced ? EASE_OUT : EASE_SPRING,
      ring: !directReduced
    });
    if (dom.trayList) {
      var g = dom.trayList.querySelector('.tray-chip--ghost');
      if (g) g.remove();
    }
    scrollTrayToEnd();
    audioCall('collect', L.j);
    emit('collect', { j: L.j, index: L.index });
    if (draw) draw.done = Math.max(draw.done, L.j + 1);
    announceLanded(L, photo);
  }

  function startCollect(L) {
    L.collected = true;
    L.phase = 'collecting';
    if (state.state === 'landing') setState('collecting');
    syncDrawButton();
    var photo = photoById(L.photoId);
    if (!photo || L.noCollect) {
      clearCollectAnim();
      if (dom.trayList) {
        var g = dom.trayList.querySelector('.tray-chip--ghost');
        if (g) g.remove();
      }
      if (!tray.length) hideTrayNow(); else updateTrayAria();
      return;
    }
    var direct = L.reduced || L.pulse || state.reducedMotion || !dom.flyLayer || !dom.trayList;
    if (direct) {
      insertCollectedChip(L, photo, { directReduced: state.reducedMotion, fromScale: 0.94, dur: state.reducedMotion ? 0.16 : 0.36 });
      return;
    }
    // 正常动效：幽灵占位 + clone 飞行
    var wasEmpty = tray.length === 0 && !dom.trayList.querySelector('.tray-chip--ghost');
    if (wasEmpty) showTray();
    var ghost = document.createElement('div');
    ghost.className = 'tray-chip tray-chip--ghost tray-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    dom.trayList.appendChild(ghost);
    updateTrayAria();
    try {
      if (dom.trayList.scrollWidth > dom.trayList.clientWidth + 2) dom.trayList.scrollLeft = dom.trayList.scrollWidth;
    } catch (e) { /* noop */ }
    var cardSlot = L.centerCard || centerSlot();
    var cardEl = cardSlot ? cardSlot.el : null;
    var cardRect = cardEl ? cardEl.getBoundingClientRect() : null;
    var ghostRect = ghost.getBoundingClientRect();
    if (!cardRect || cardRect.width <= 0 || !ghostRect || ghostRect.width <= 0) {
      ghost.remove();
      insertCollectedChip(L, photo, { fromScale: 0.85, dur: 0.30 });
      return;
    }
    scrollTrayToEnd();
    var trayDy = trayEnterOffsetY();
    var clone = document.createElement('img');
    clone.className = 'fly-clone';
    clone.src = photo.thumbSrc || photo.src;
    clone.alt = '';
    clone.draggable = false;
    clone.style.position = 'absolute';
    clone.style.left = '0';
    clone.style.top = '0';
    clone.style.width = cardRect.width + 'px';
    clone.style.height = cardRect.height + 'px';
    clone.style.objectFit = 'cover';
    clone.style.transformOrigin = '0 0';
    clone.style.pointerEvents = 'none';
    clone.style.willChange = 'transform, opacity, border-radius';
    dom.flyLayer.appendChild(clone);
    collectAnim = {
      landingToken: L.token, clone: clone, ghost: ghost,
      startX: cardRect.left, startY: cardRect.top,
      w: cardRect.width, h: cardRect.height,
      endCX: ghostRect.left + ghostRect.width / 2,
      endCY: ghostRect.top + ghostRect.height / 2 - trayDy,
      scaleEnd: 0.20, r0: state.facing === 'desktop' ? 30 : 24, r1: 10,
      j: L.j, photoId: L.photoId, index: L.index
    };
    applyCollectFrame(L);
  }

  function applyCollectFrame(L) {
    if (!collectAnim) return;
    var a = collectAnim;
    var x = clamp((L.tMs - T_NORMAL.collectAt) / T_NORMAL.flyDur, 0, 1);
    var p = EASE_SWIFT(x);
    var s = lerp(1, a.scaleEnd, p);
    var endX = a.endCX - a.w * a.scaleEnd / 2;
    var endY = a.endCY - a.h * a.scaleEnd / 2;
    var px = lerp(a.startX, endX, p);
    var py = lerp(a.startY, endY, p);
    a.clone.style.transform = 'translate3d(' + px.toFixed(2) + 'px,' + py.toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';
    a.clone.style.borderRadius = lerp(a.r0, a.r1, p).toFixed(1) + 'px';
    a.clone.style.opacity = lerp(1, 0.9, p).toFixed(3);
  }

  function finishCollectAnim(L) {
    var a = collectAnim;
    if (!a) return;
    collectAnim = null;
    var photo = photoById(a.photoId);
    try { a.clone.remove(); } catch (e) { /* noop */ }
    try { a.ghost.remove(); } catch (e) { /* noop */ }
    if (!photo) {
      if (!tray.length) hideTrayNow(); else updateTrayAria();
      return;
    }
    var wasEmpty = tray.length === 0;
    if (wasEmpty) showTray();
    appendTrayChip(a.photoId, { dur: 0.36, ease: EASE_SPRING, fromScale: 0.6, ring: true });
    scrollTrayToEnd();
    audioCall('collect', a.j);
    emit('collect', { j: a.j, index: a.index });
    if (draw) draw.done = Math.max(draw.done, a.j + 1);
    announceLanded(L, photo);
  }

  function tickLanding(dt) {
    var L = landing;
    if (!L) return;
    L.tMs += dt * 1000;
    var t = L.tMs;
    var cs = L.centerCard;
    var TT = L.reduced ? T_REDUCED : T_NORMAL;
    if (!L.reduced) {
      if (t >= TT.sheenStart) {
        if (!L.sheenStarted) L.sheenStarted = true;
        if (cs && cs.sheenEl) {
          var x = clamp((t - TT.sheenStart) / TT.sheenDur, 0, 1);
          var p = EASE_SWIFT(x);
          cs.sheenEl.style.transform = 'translateX(' + lerp(-130, 130, p).toFixed(2) + '%)';
        }
      }
    }
    // 光环淡出：正常与 N=1 原位脉冲 280ms；纯减弱动态 240ms（须在 520ms 清理前淡完）
    var haloOutAt = (L.reduced && !L.pulse) ? T_REDUCED.haloOutAt : T_NORMAL.haloOutAt;
    if (t >= haloOutAt && !L.haloOut) {
      L.haloOut = true;
      if (dom.stage) dom.stage.dataset.halo = 'out';
    }
    if (!L.collected && t >= TT.collectAt) {
      startCollect(L);
    }
    if (collectAnim && collectAnim.landingToken === L.token) {
      applyCollectFrame(L);
      if (t >= TT.collectAt + T_NORMAL.flyDur) {
        finishCollectAnim(L);
      }
    }
    if (!L.finished && t >= TT.finishAt) {
      L.finished = true;
      finishPick(L);
    }
  }

  function countPicksInTray(ids) {
    var n = 0;
    for (var i = 0; i < ids.length; i++) {
      if (photoById(ids[i]) && tray.indexOf(ids[i]) >= 0) n++;
    }
    return n;
  }

  // 本轮已真正进入托盘、且仍在图库里的 picks（照片被移除/托盘被清空后不虚报）
  function completedPicksFromTray(count) {
    var out = [];
    if (!draw) return out;
    var n = Math.min(count, draw.picks.length);
    for (var i = 0; i < n; i++) {
      var id = draw.picks[i];
      if (!photoById(id)) continue;
      if (tray.indexOf(id) < 0) continue;
      out.push(id);
    }
    return out;
  }

  // 取消当前 pick 之后的剩余 picks（保留已落定/已收尾的 j+1 个）
  function cancelRemainingPicks(j) {
    if (!draw) return;
    if (draw.picks.length <= j + 1) return;
    draw.skipped = true;
    draw.picks = draw.picks.slice(0, j + 1);
  }

  function finishPick(L) {
    var j = L.j;
    var now = clock;
    clearReducedFadeIn(L);
    landing = null;
    if (collectAnim) {
      // 理论上已在 +540 完成；容错
      var a = collectAnim;
      a.clone.remove(); a.ghost.remove(); collectAnim = null;
    }
    // 有延迟打开 Sheet / 跳图请求：不再起下一张，当前 pick 收尾后立即执行
    if (draw && (deferred.openSheet || deferred.goTo)) {
      cancelRemainingPicks(j);
    }
    if (draw && !draw.skipped && !draw.cancelled && (j + 1) < draw.K && (j + 1) < draw.picks.length) {
      draw.j = j + 1;
      startPick(j + 1);
      return;
    }
    var completedPicks = draw ? completedPicksFromTray(j + 1) : [];
    var totalMs = draw ? (now - draw.startedAt) : 0;
    var Kplanned = draw ? draw.K : 1;
    var skipped = !!(draw && (draw.skipped || draw.cancelled));
    finishDraw(completedPicks, totalMs, Kplanned, skipped);
  }

  function finishDrawEarly() {
    clearLandingFadeIn();
    var completed = draw ? completedPicksFromTray(draw.j) : [];
    var totalMs = draw ? (clock - draw.startedAt) : 0;
    var K = draw ? draw.K : 1;
    var skipped = !!(draw && (draw.skipped || draw.cancelled));
    draw = null;
    landing = null;
    deferred.drawAfterSnap = null;
    clearCollectAnim();
    setState('idle');
    idleNextAt = (state.reducedMotion || state.photos.length < 2 || state.sheetOpen) ? Infinity : clock + IDLE_DELAY_AFTER_DRAW;
    idleDelay = IDLE_DELAY_AFTER_DRAW;
    idleWasPaused = false;
    syncAmbientAtSettle();
    layoutPool();
    syncDrawButton();
    syncLockControls();
    emit('drawcomplete', { picks: completed, totalMs: totalMs });
    if (!skipped && K > 1 && completed.length > 0) {
      var session = drawSessionId;
      var picksRef = completed.slice();
      scheduleAt(clock + 300, function () {
        if (drawSessionId !== session || state.state !== 'idle') return;
        var liveCount = countPicksInTray(picksRef);
        if (liveCount > 0) announce(fill(COPY.live.drawDone, { K: liveCount }));
      });
    }
    flushDeferred();
  }

  function finishDraw(completedPicks, totalMs, K, skipped) {
    clearLandingFadeIn();
    draw = null;
    landing = null;
    deferred.drawAfterSnap = null;
    drawStartAnnounceAt = Infinity;
    setState('idle');
    idleNextAt = (state.reducedMotion || state.photos.length < 2 || state.sheetOpen) ? Infinity : clock + IDLE_DELAY_AFTER_DRAW;
    idleDelay = IDLE_DELAY_AFTER_DRAW;
    idleWasPaused = false;
    syncAmbientAtSettle();
    layoutPool();
    syncDrawButton();
    syncLockControls();
    emit('drawcomplete', { picks: completedPicks, totalMs: totalMs });
    var realCount = completedPicks.length;
    if (!skipped && K > 1 && realCount > 0) {
      var session = drawSessionId;
      var picksRef = completedPicks.slice();
      scheduleAt(clock + 300, function () {
        if (drawSessionId !== session || state.state !== 'idle') return;
        // 播报时再核对一次：300ms 延迟内被移除/清掉的照片不计入「共 N 张」
        var liveCount = countPicksInTray(picksRef);
        if (liveCount > 0) announce(fill(COPY.live.drawDone, { K: liveCount }));
      });
    }
    flushDeferred();
  }

  function flushDeferred() {
    var d = deferred;
    var open = d.openSheet;
    var go = d.goTo;
    var br = d.browse;
    d.openSheet = false;
    d.goTo = null;
    d.browse = 0;
    d.drawAfterSnap = null;
    if (open) { openLibrary(); return; }
    if (go) { applyGoTo(go.index, go.opts || {}); return; }
    if (br) { browseBy(br); }
  }

  /* ---- 强制收尾（QA） ---- */
  function forceSettle() {
    var st = state.state;
    if (st === 'idle' || st === 'boot') return;
    var now = clock;
    var wasDrawPhase = false;
    if (st === 'spinning' && spin) {
      wasDrawPhase = true;
      var sp = spin;
      if (draw) { draw.picks = draw.picks.slice(0, draw.j + 1); draw.cancelled = true; }
      drawStartAnnounceAt = Infinity;
      if (sp.reduced) {
        sp.skipped = true;
        clearReducedFade();
        pos = sp.endPos;
        land();
      } else {
        sp.skipped = true;
        sp.skip = null;
        sp.whooshStopped = true;
        pos = sp.endPos;
        audioCall('stopSpin', { dur: 140, gain: 0.7 });
        land();
      }
    }
    if (state.state === 'landing' || state.state === 'collecting') {
      wasDrawPhase = true;
      var L = landing;
      if (!L) {
        landing = null;
        setState('idle');
        syncDrawButton(); syncLockControls();
        return;
      }
      if (!L.collected) {
        L.collected = true;
        L.phase = 'collecting';
        if (state.state === 'landing') setState('collecting');
        if (collectAnim) {
          var ca = collectAnim;
          collectAnim = null;
          try { ca.clone.remove(); ca.ghost.remove(); } catch (e) { /* noop */ }
        }
        var photo = photoById(L.photoId);
        if (photo && !L.noCollect) insertCollectedChip(L, photo, { fromScale: 0.82, dur: 0.22 });
        if (dom.trayList) {
          var g = dom.trayList.querySelector('.tray-chip--ghost');
          if (g) g.remove();
        }
      } else if (collectAnim) {
        finishCollectAnim(L);
      }
      L.finished = true;
      var completed = draw ? completedPicksFromTray(L.j + 1) : [];
      var totalMs = draw ? (now - draw.startedAt) : 0;
      var K = draw ? draw.K : 1;
      var skipped = !!(draw && (draw.skipped || draw.cancelled || (L.j + 1) < draw.K));
      cleanupLandingImmediate();
      finishDraw(completed, totalMs, K, skipped);
      return;
    }
    if (state.state === 'settling' && spring) {
      var to = spring.to;
      var spObj = spring;
      spring = null;
      pos = to;
      setState('idle');
      scheduleIdleAfterUser();
      syncAmbientAtSettle();
      layoutPool();
      emit('settle', { index: state.photos.length ? mod(Math.round(pos), state.photos.length) : -1 });
      if (spObj.source === 'drag' || spObj.source === 'wheel') audioCall('ui', 'snap', { strength: spObj.strength || 0 });
      if (spObj.putBack || spObj.source === 'sheet') announcePutBack(); else debounceCenterAnnounce();
      flushDeferred();
      return;
    }
    if (state.state === 'autoAdvance' && autoAdvance) {
      pos = autoAdvance.to;
      autoAdvance = null;
      setState('idle');
      scheduleIdleAfterUser();
      syncAmbientAtSettle();
      layoutPool();
      emit('settle', { index: mod(Math.round(pos), state.photos.length), auto: true });
      flushDeferred();
      return;
    }
    if (state.state === 'dragging') {
      cancelDragSilently();
      pos = Math.round(pos);
      setState('idle');
      scheduleIdleAfterUser();
      syncAmbientAtSettle();
      layoutPool();
      emit('settle', { index: state.photos.length ? mod(Math.round(pos), state.photos.length) : -1 });
      flushDeferred();
    }
    if (wasDrawPhase) cleanupLandingImmediate();
  }

  function abortSpinForEmpty() {
    clearReducedFade();
    clearLandingFadeIn();
    spin = null;
    landing = null;
    draw = null;
    deferred.drawAfterSnap = null;
    autoAdvance = null;
    spring = null;
    frameSpeed = 0;
    clearCollectAnim();
    clearSkipHintNow();
    drawStartAnnounceAt = Infinity;
    drawSessionId += 1;
    enterEmptyState();
    showToast({ text: COPY.toast.drawNone, variant: 'error' });
  }

  /* ==========================================================================
   * 14. 吸附弹簧、键盘/点击/芯片导航、滚轮结算
   * ========================================================================== */
  function debounceCenterAnnounce() {
    if (!state.photos.length) return;
    var idx = mod(Math.round(pos), state.photos.length);
    centerAnnounceText = fill(COPY.live.center, { i: idx + 1, n: state.photos.length });
    centerAnnounceAt = clock + 250;
  }
  function tickCenterAnnounce() {
    if (centerAnnounceAt !== Infinity && clock >= centerAnnounceAt) {
      centerAnnounceAt = Infinity;
      if (centerAnnounceText) announce(centerAnnounceText);
    }
  }

  function startSpring(opts) {
    var from = opts.from !== undefined ? opts.from : pos;
    var to = opts.to;
    var v0 = opts.v0 || 0;
    var response = opts.response || 0.38;
    var damping = opts.damping !== undefined ? opts.damping : 1.0;
    var source = opts.source || 'drag';
    var strength = opts.strength !== undefined ? opts.strength : 0;
    var putBack = !!opts.putBack;
    var reduced = state.reducedMotion;

    // 已在目标且几乎静止：直接完成（临界阻尼无过冲）
    if (Math.abs(from - to) < 1e-4 && Math.abs(v0) < 0.05) {
      spring = null;
      pos = to;
      setState('idle');
      scheduleIdleAfterUser();
      idleWasPaused = false;
      if (source === 'drag' || source === 'wheel') audioCall('ui', 'snap', { strength: strength });
      syncAmbientAtSettle();
      layoutPool();
      emit('settle', { index: state.photos.length ? mod(Math.round(pos), state.photos.length) : -1 });
      if (putBack || source === 'sheet') announcePutBack(); else if (source !== 'auto') debounceCenterAnnounce();
      if (deferred.drawAfterSnap) {
        var dd = deferred.drawAfterSnap;
        deferred.drawAfterSnap = null;
        requestDraw(dd.has ? dd.count : undefined);
        return;
      }
      return;
    }
    if (reduced && source !== 'drag' && source !== 'wheel') {
      // 减弱动态：点邻卡 / 芯片 / goTo 直接到位
      jumpTo(to, source, putBack);
      return;
    }
    var omega0 = 2 * Math.PI / response;
    var zeta = damping;
    var omegaD = zeta < 0.999 ? omega0 * Math.sqrt(1 - zeta * zeta) : 0;
    var sp = {
      from: from, to: to, v0: v0, x0: from - to,
      omega0: omega0, zeta: zeta, omegaD: omegaD, sigma: zeta * omega0,
      t: 0, source: source, strength: strength, putBack: putBack,
      reducedSnap: reduced ? { dur: 0.12 } : null
    };
    spring = sp;
    setState('settling');
  }

  function finishSpringIdle(sp) {
    setState('idle');
    scheduleIdleAfterUser();
    idleWasPaused = false;
    if (sp.source === 'drag' || sp.source === 'wheel') audioCall('ui', 'snap', { strength: sp.strength || 0 });
    syncAmbientAtSettle();
    layoutPool();
    var N = state.photos.length;
    emit('settle', { index: N ? mod(Math.round(pos), N) : -1 });
    if (sp.putBack || sp.source === 'sheet') announcePutBack(); else debounceCenterAnnounce();
    if (deferred.drawAfterSnap) {
      var dd = deferred.drawAfterSnap;
      deferred.drawAfterSnap = null;
      requestDraw(dd.has ? dd.count : undefined);
      return;
    }
    flushDeferred();
  }

  function tickSpring(dt) {
    var sp = spring;
    if (!sp) return;
    sp.t += dt;
    if (sp.reducedSnap) {
      var x = clamp(sp.t / sp.reducedSnap.dur, 0, 1);
      var e = EASE_OUT(x);
      pos = sp.from + (sp.to - sp.from) * e;
      frameSpeed = 0;
      if (x >= 1) {
        pos = sp.to;
        spring = null;
        finishSpringIdle(sp);
      }
      return;
    }
    var off = springPosAt(sp, sp.t);
    var vel = springVelAt(sp, sp.t);
    pos = sp.to + off;
    frameSpeed = 0;
    if ((Math.abs(off) < 0.002 && Math.abs(vel) < 0.02) || sp.t > 0.9) {
      pos = sp.to;
      spring = null;
      finishSpringIdle(sp);
    }
  }

  function jumpTo(target, source, putBack) {
    autoAdvance = null;
    if (spring) spring = null;
    clearWheel();
    pos = target;
    setState('idle');
    scheduleIdleAfterUser();
    idleWasPaused = false;
    syncAmbientAtSettle();
    layoutPool();
    emit('settle', { index: state.photos.length ? mod(Math.round(pos), state.photos.length) : -1 });
    if (putBack || source === 'sheet') announcePutBack(); else debounceCenterAnnounce();
    flushDeferred();
  }

  function startSpringToIndex(idx, opts) {
    opts = opts || {};
    var N = state.photos.length;
    if (!N) return false;
    var target = pos - wrapDelta(pos - idx, N);
    if (state.reducedMotion) {
      jumpTo(target, opts.source || 'tap', !!opts.putBack);
      return true;
    }
    var v0 = 0;
    if (spring && state.state === 'settling') {
      try { v0 = springVelAt(spring, spring.t); } catch (e) { v0 = 0; }
    }
    startSpring({
      from: pos, to: target, v0: v0,
      response: opts.response || 0.42,
      damping: opts.damping !== undefined ? opts.damping : 0.86,
      source: opts.source || 'tap',
      putBack: !!opts.putBack
    });
    return true;
  }

  function releaseToSnap(vCards, source) {
    var N = state.photos.length;
    source = source || 'drag';
    vCards = Number(vCards) || 0;
    if (!N) { deferred.drawAfterSnap = null; setState('idle'); return; }
    if (N < 2) {
      spring = null;
      pos = Math.round(pos);
      setState('idle');
      idleNextAt = Infinity;
      syncAmbientAtSettle();
      layoutPool();
      if (deferred.drawAfterSnap) {
        var ddN = deferred.drawAfterSnap;
        deferred.drawAfterSnap = null;
        requestDraw(ddN.has ? ddN.count : undefined);
      }
      return;
    }
    var startPos = pos;
    if (state.reducedMotion) {
      // 减弱动态：忽略投影，直接吸到 round(pos + 0.3 * vCards)，120ms 内到位
      var tRed = Math.round(pos + 0.3 * vCards);
      var strengthR = clamp(Math.abs(tRed - startPos) / 2, 0, 1);
      startSpring({ from: startPos, to: tRed, v0: 0, response: 0.38, damping: 1.0, source: source, strength: strengthR });
      return;
    }
    var proj = clamp((vCards / 1000) * (DR / (1 - DR)), -PROJECTION_CAP, PROJECTION_CAP);
    var base = Math.round(pos);
    var target = clamp(Math.round(pos + proj), base - SNAP_RADIUS, base + SNAP_RADIUS);
    var zeta = Math.abs(vCards) > SNAP_VEL_FAST ? 0.78 : 1.0;
    var strength = clamp(Math.abs(target - startPos) / 2, 0, 1);
    startSpring({ from: startPos, to: target, v0: vCards, response: 0.38, damping: zeta, source: source, strength: strength });
  }

  function browseBy(dir) {
    if (state.sheetOpen || state.dropActive) return;
    var N = state.photos.length;
    if (N < 2) return;
    if (state.state === 'spinning') {
      deferred.browse = dir;
      skipSpin();
      return;
    }
    if (state.state === 'landing' || state.state === 'collecting') {
      // 打断矩阵：landing / collecting 期间 ←/→ 忽略（不排队）
      return;
    }
    if (state.state === 'dragging') return;
    clearWheel();
    centerAnnounceAt = Infinity;
    if (state.state === 'autoAdvance') {
      // 不先吸附到 Math.round(pos)：从当前 pos 平滑弹到 round(pos)+dir，避免半格跳变
      autoAdvance = null;
      setState('idle');
    }
    var base = Math.round(pos);
    var target = base + dir;
    if (state.reducedMotion) {
      jumpTo(target, 'nav', false);
      audioCall('ui', 'nav', { dir: dir });
      scheduleIdleAfterUser();
      return;
    }
    var v0 = 0;
    if (spring && state.state === 'settling') {
      try { v0 = springVelAt(spring, spring.t); } catch (e) { v0 = 0; }
    }
    startSpring({ from: pos, to: target, v0: v0, response: 0.34, damping: 0.86, source: 'nav' });
    audioCall('ui', 'nav', { dir: dir });
    idleNextAt = clock + IDLE_DELAY_AFTER_USER;
    idleDelay = IDLE_DELAY_AFTER_USER;
    idleWasPaused = false;
  }

  function applyGoTo(index, opts) {
    opts = opts || {};
    var N = state.photos.length;
    if (!N) return;
    var idx = mod(Math.round(Number(index) || 0), N);
    if (opts.instant) {
      autoAdvance = null;
      if (spring) spring = null;
      clearWheel();
      if (drag) cancelDragSilently();
      if (spin) { clearReducedFade(); spin = null; }
      if (landing) clearReducedFadeIn(landing);
      if (state.state === 'spinning' || state.state === 'landing' || state.state === 'collecting') {
        landing = null; draw = null;
        clearCollectAnim();
        cleanupLandingImmediate();
        syncDrawButton(); syncLockControls();
      }
      deferred.openSheet = false;
      deferred.goTo = null;
      deferred.browse = 0;
      deferred.drawAfterSnap = null;
      drawStartAnnounceAt = Infinity;
      pos = idx;
      setState('idle');
      scheduleIdleAfterUser();
      idleWasPaused = false;
      syncAmbientAtSettle();
      layoutPool();
      emit('settle', { index: idx });
      debounceCenterAnnounce();
      return;
    }
    if (state.state === 'spinning') {
      deferred.goTo = { index: idx, opts: opts };
      skipSpin();
      return;
    }
    if (state.state === 'landing' || state.state === 'collecting') {
      deferred.goTo = { index: idx, opts: opts };
      return;
    }
    if (state.state === 'dragging') cancelDragSilently();
    clearWheel();
    if (state.state === 'autoAdvance') {
      autoAdvance = null;
      pos = Math.round(pos);
      setState('idle');
    }
    startSpringToIndex(idx, { response: 0.42, damping: 0.86, source: opts.source || 'goto', putBack: !!opts.putBack });
    scheduleIdleAfterUser();
  }

  function bounceCenterTap() {
    var cs = centerSlot();
    if (!cs || state.reducedMotion) return;
    var m = cs.mediaEl;
    if (typeof m.animate === 'function') {
      try {
        m.animate([{ transform: 'scale(0.985)' }, { transform: 'scale(1)' }], { duration: 200, easing: 'cubic-bezier(0.23,1,0.32,1)' });
      } catch (e) { /* noop */ }
    }
  }

  /* ==========================================================================
   * 15. 空闲自动轮播、滚轮结算
   * ========================================================================== */
  // 用户操作后重置空闲计时；不满足自动轮播条件时保持 Infinity 不变量
  function scheduleIdleAfterUser() {
    idleNextAt = (state.reducedMotion || state.photos.length < 2 || state.sheetOpen) ? Infinity : clock + IDLE_DELAY_AFTER_USER;
    idleDelay = IDLE_DELAY_AFTER_USER;
  }

  function isIdlePaused() {
    if (state.state !== 'idle') return true;
    if (hoveredEls.length > 0) return true; // 仅指针悬停在可见卡片上（chrome 悬停走 idleNextAt 推迟）
    // 仅键盘可见焦点（:focus-visible）暂停；鼠标点击按钮留下的焦点不暂停
    var ae = document.activeElement;
    var fv = false;
    try { fv = !!(ae && ae.matches && ae.matches(':focus-visible')); } catch (e) { fv = false; }
    if (fv && ae && ((dom.stage && dom.stage.contains(ae)) || (dom.dock && dom.dock.contains(ae)))) return true;
    if (state.sheetOpen) return true;
    if (tilt.enabled) return true; /* 体感翻看开启时由倾斜控制，自动轮播暂停 */
    if (document.hidden) return true;
    if (state.photos.length < 2) return true;
    if (state.reducedMotion) return true;
    if (state.dropActive || state.processing) return true;
    return false;
  }

  // 焦点进出 #stage / #dock 时重新计时：暂停解除后不会因为旧 idleNextAt 已过期而立刻推进
  function rearmIdleOnFocusChange() {
    if (state.state !== 'idle') return;
    if (state.sheetOpen || state.reducedMotion || state.photos.length < 2) return;
    if (idleNextAt === Infinity) return;
    idleNextAt = clock + (idleDelay || IDLE_DELAY_AFTER_USER);
    idleWasPaused = false;
  }

  function tickIdle() {
    if (state.state !== 'idle') return;
    if (wheel.active) return;
    if (idleNextAt === Infinity) return;
    if (isIdlePaused()) { idleWasPaused = true; return; }
    if (idleWasPaused) {
      idleWasPaused = false;
      idleNextAt = clock + idleDelay;
    }
    if (clock >= idleNextAt && state.photos.length >= 2 && !state.reducedMotion) {
      var from = Math.round(pos);
      pos = from;
      autoAdvance = { from: from, to: from + 1, t: 0, dur: AUTO_DUR, ticked: false };
      idleNextAt = Infinity;
      setState('autoAdvance');
    }
  }

  function tickAuto(dt) {
    if (state.state !== 'autoAdvance' || !autoAdvance) return;
    autoAdvance.t += dt;
    var x = clamp(autoAdvance.t / autoAdvance.dur, 0, 1);
    var e = EASE_IN_OUT(x);
    pos = autoAdvance.from + (autoAdvance.to - autoAdvance.from) * e;
    frameSpeed = 0;
    if (!autoAdvance.ticked && autoAdvance.t >= 0.5) {
      autoAdvance.ticked = true;
      audioCall('ui', 'idleTick');
    }
    if (x >= 1) {
      pos = autoAdvance.to;
      autoAdvance = null;
      setState('idle');
      idleNextAt = clock + IDLE_DELAY;
      idleDelay = IDLE_DELAY;
      idleWasPaused = false;
      syncAmbientAtSettle();
      layoutPool();
      emit('settle', { index: state.photos.length ? mod(Math.round(pos), state.photos.length) : -1, auto: true });
    }
  }

  function tickWheel() {
    if (!wheel.active) return;
    if (state.state !== 'idle') { clearWheel(); return; }
    if (clock - wheel.lastEventAt < 140) return;
    wheel.active = false;
    var v = 0;
    var s = wheel.samples;
    if (s.length >= 2) {
      var first = s[0], lastS = s[s.length - 1];
      var dt = (lastS.t - first.t) / 1000;
      if (dt > 0.004) v = clamp((lastS.pos - first.pos) / dt, -14, 14);
    }
    wheel.samples = [];
    releaseToSnap(v, 'wheel');
  }

  /* ==========================================================================
   * 15.5 体感翻看（手机左右倾斜 → 轮播滚动，速度与倾斜角度成正比）
   * ========================================================================== */
  function syncTiltButton() {
    if (dom.btnTilt) {
      dom.btnTilt.setAttribute('aria-pressed', tilt.enabled ? 'true' : 'false');
      dom.btnTilt.dataset.state = tilt.enabled ? 'on' : 'off';
    }
    if (dom.body) dom.body.dataset.tilt = tilt.enabled ? 'on' : 'off';
    try {
      var mobileHintText = dom.hintBar ? dom.hintBar.querySelector('.hint-bar__item--mobile span') : null;
      if (mobileHintText) mobileHintText.textContent = tilt.enabled ? COPY.hint.mobileTilt : COPY.hint.mobile;
    } catch (e) { /* noop */ }
  }

  function onDeviceOrientation(e) {
    if (!tilt.enabled || !e) return;
    if (typeof e.gamma !== 'number' || !isFinite(e.gamma)) return;
    var orient = 0;
    try {
      orient = (window.screen && window.screen.orientation && typeof window.screen.orientation.angle === 'number')
        ? window.screen.orientation.angle : (window.orientation || 0);
    } catch (err) { orient = 0; }
    var raw = e.gamma;
    if (orient === 90 || orient === -270) {
      raw = (typeof e.beta === 'number' && isFinite(e.beta)) ? -e.beta : e.gamma;
    } else if (orient === -90 || orient === 270) {
      raw = (typeof e.beta === 'number' && isFinite(e.beta)) ? e.beta : e.gamma;
    }
    /* 横屏时界面由「请竖屏使用」接管，不允许体感滚动 */
    if (orient === 90 || orient === -90 || orient === 270 || orient === -270) raw = 0;
    tilt.seen = true;
    tilt.lastEventAt = Date.now();
    if (!tilt.hasBaseline) {
      tilt.baseline = raw;
      tilt.hasBaseline = true;
      tilt.raw = 0;
      tilt.angle = 0;
      return;
    }
    var rel = raw - tilt.baseline;
    if (rel > 90) rel = 90;
    else if (rel < -90) rel = -90;
    tilt.raw = rel;
    tilt.angle += (rel - tilt.angle) * TILT.smooth;
  }

  /* 倾斜角度 → 滚动速度（卡片/秒）：过死区后线性，超过最大角度封顶 */
  function tiltVelocity() {
    if (!tilt.enabled) return 0;
    if (state.sheetOpen || state.dropActive || document.hidden) return 0;
    if (state.photos.length < 2) return 0;
    var a = tilt.angle;
    var abs = Math.abs(a);
    if (abs <= TILT.dead) return 0;
    var norm = clamp((abs - TILT.dead) / (TILT.maxAngle - TILT.dead), 0, 1);
    return (a > 0 ? 1 : -1) * norm * TILT.maxSpeed;
  }

  function tickTilt(dt) {
    if (!tilt.enabled) return;
    if (state.state !== 'idle' || wheel.active) return;
    if (state.sheetOpen || state.dropActive || document.hidden) return;
    if (state.photos.length < 2) return;
    var v = tiltVelocity();
    if (Math.abs(v) > 0.02) {
      var prevNearest = Math.round(pos);
      pos += v * dt;
      if (Math.round(pos) !== prevNearest) hapticsCall('tick', 0.4); /* 倾斜经过每张卡时极轻的“哒”一下 */
      frameSpeed = v;
      tilt.moving = true;
      tilt.stopAt = Infinity;
      centerAnnounceAt = Infinity; /* 倾斜滚动过程中不播报中间卡，落定后再播 */
    } else if (tilt.moving) {
      if (tilt.stopAt === Infinity) tilt.stopAt = clock + TILT.stopDelay;
      if (clock >= tilt.stopAt) {
        tilt.moving = false;
        tilt.stopAt = Infinity;
        if (Math.abs(pos - Math.round(pos)) > 0.0005) {
          /* 停下来后像松手一样吸附到最近的整数卡（带一点回弹） */
          releaseToSnap(0, 'tilt');
        } else {
          pos = Math.round(pos);
          syncAmbientAtSettle();
          debounceCenterAnnounce();
        }
      }
    }
  }

  function enableTilt() {
    if (!tiltSupported) {
      showToast({ text: COPY.toast.tiltUnsupported, variant: 'error' });
      return false;
    }
    if (tilt.enabled) return true;
    tilt.enabled = true;
    tilt.hasBaseline = false;
    tilt.baseline = 0;
    tilt.raw = 0;
    tilt.angle = 0;
    tilt.seen = false;
    tilt.moving = false;
    tilt.stopAt = Infinity;
    tilt.permission = 'granted';
    window.addEventListener('deviceorientation', onDeviceOrientation, true);
    syncTiltButton();
    clearWheel();
    if (state.state === 'autoAdvance') {
      autoAdvance = null;
      pos = Math.round(pos);
      setState('idle');
      layoutPool();
      syncAmbientAtSettle();
    }
    idleNextAt = Infinity;
    showToast({ text: COPY.toast.tiltOn, variant: 'info' });
    if (tilt.probeTimer) clearTimeout(tilt.probeTimer);
    /* 有些设备/浏览器没有陀螺仪：1.6 秒收不到有效事件就自动关掉并提示 */
    tilt.probeTimer = setTimeout(function () {
      tilt.probeTimer = 0;
      if (tilt.enabled && !tilt.seen) {
        disableTilt(false);
        showToast({ text: COPY.toast.tiltNoSensor, variant: 'error' });
      }
    }, 1600);
    return true;
  }

  function disableTilt(showNotice) {
    if (!tilt.enabled) return;
    tilt.enabled = false;
    tilt.moving = false;
    tilt.stopAt = Infinity;
    if (tilt.probeTimer) { clearTimeout(tilt.probeTimer); tilt.probeTimer = 0; }
    window.removeEventListener('deviceorientation', onDeviceOrientation, true);
    syncTiltButton();
    if (state.state === 'idle') {
      if (Math.abs(pos - Math.round(pos)) > 0.0005) {
        pos = Math.round(pos);
        layoutPool();
        syncAmbientAtSettle();
        debounceCenterAnnounce();
      }
      scheduleIdleAfterUser();
    }
    if (showNotice) showToast({ text: COPY.toast.tiltOff, variant: 'info' });
  }

  function requestTiltToggle() {
    unlockAudio();
    if (tilt.enabled) { disableTilt(true); return; }
    if (!tiltSupported) {
      showToast({ text: COPY.toast.tiltUnsupported, variant: 'error' });
      return;
    }
    var DOE = window.DeviceOrientationEvent;
    var finish = function (ok) {
      if (ok) { enableTilt(); return; }
      tilt.permission = 'denied';
      showToast({ text: COPY.toast.tiltDenied, variant: 'error' });
    };
    /* iOS 13+ Safari / 主屏幕 App：必须在用户点击手势里申请权限 */
    if (DOE && typeof DOE.requestPermission === 'function') {
      var p;
      try { p = DOE.requestPermission(); } catch (e) { finish(false); return; }
      if (p && typeof p.then === 'function') {
        p.then(function (res) { finish(res === 'granted'); }).catch(function () { finish(false); });
      } else {
        finish(p === 'granted');
      }
    } else {
      enableTilt();
    }
  }

  /* ==========================================================================
   * 16. 图库变化响应、空态进出、resize
   * ========================================================================== */
  function enterEmptyState() {
    clearReducedFade();
    clearLandingFadeIn();
    spin = null;
    landing = null;
    draw = null;
    autoAdvance = null;
    spring = null;
    frameSpeed = 0;
    clearCollectAnim();
    clearSkipHintNow();
    cleanupLandingImmediate();
    clearWheel();
    if (drag) cancelDragSilently();
    drawStartAnnounceAt = Infinity;
    drawSessionId += 1;
    cancelChipAnims();
    cancelClearAnims();
    if (dom.trayList) {
      Array.prototype.slice.call(dom.trayList.children).forEach(function (el) { el.remove(); });
    }
    tray = [];
    hideTrayNow();
    if (dom.carousel) dom.carousel.hidden = true;
    if (dom.emptyState) dom.emptyState.hidden = false;
    if (dom.loader) dom.loader.hidden = true;
    if (dom.body) dom.body.dataset.empty = 'true';
    for (var i = 0; i < slots.length; i++) {
      var c = slots[i];
      hideCardEl(c);
      c.idx = -1;
      c.photoId = null;
      c.rec = { slot: c.slot, photoId: null, visible: false, center: false, d: 0, x: 0, rot: 0, scale: 1, z: 0, opacity: 0, zIndex: 0 };
      c.el.removeAttribute('data-photo-id');
      c.el.removeAttribute('data-index');
    }
    syncCenterCard(true);
    resetAmbient();
    hideOnboarding();
    onboardAt = Infinity;
    setState('idle');
    idleNextAt = Infinity;
    deferred.openSheet = false;
    deferred.goTo = null;
    deferred.browse = 0;
    deferred.drawAfterSnap = null;
    updateCountsUI();
    syncDrawButton();
    syncLockControls();
    if (state.sheetOpen) renderSheet();
  }

  function leaveEmptyState() {
    if (dom.emptyState) dom.emptyState.hidden = true;
    if (dom.carousel) dom.carousel.hidden = false;
    if (dom.body) dom.body.dataset.empty = 'false';
    measureGeo();
    pos = 0;
    setState('idle');
    scheduleIdleAfterUser();
    idleWasPaused = false;
    layoutPool();
    syncDrawButton();
    syncLockControls();
    syncAmbientAtSettle();
    scheduleOnboarding();
  }

  // 拖拽 / 按下未移动期间图库重排：保持 drag.startPos 与 pos 的指针映射，并更新点击目标
  function reanchorDragForLibrary(prevPos, N) {
    if (!drag) return;
    drag.startPos += pos - prevPos;
    if (drag.downPhotoId) {
      var di = photoIndex(drag.downPhotoId);
      if (di >= 0) {
        drag.downIdx = di;
        drag.downD = wrapDelta(pos - di, N);
      } else {
        drag.downIdx = -1;
        drag.downD = 0;
        drag.downPhotoId = null;
      }
    } else if (drag.downIdx >= 0) {
      drag.downIdx = clamp(drag.downIdx, 0, N - 1);
    }
  }

  // 落定 / 收集期间图库重排：重新锚定 pos，并让 data-landed / 减弱淡入 / 中心槽引用跟随重绑后的槽
  function reanchorLandingAfterLibraryChange(N) {
    var L = landing;
    if (!L || !N) return;
    var oldIdx = L.index;
    var oldCard = L.centerCard;
    var oldLandedClass = !!(oldCard && oldCard.el.classList.contains('is-landed'));
    var oldLandedAttr = !!(oldCard && oldCard.el.dataset.landed === 'true');
    var oldBounceActive = !!(bounce && oldCard && bounce.mediaEl === oldCard.mediaEl);
    var newIdx = photoIndex(L.photoId);
    var photo = null;
    var missing = newIdx < 0;

    if (missing) {
      // 落定的照片被移除：落到相邻现存照片并取消剩余 picks
      var avail = pickFallbackIndex(oldIdx, L.j);
      var canLandAdjacent = avail >= 0;
      newIdx = canLandAdjacent ? avail : clamp(oldIdx, 0, N - 1);
      photo = state.photos[newIdx];
      if (!photo) return;
      if (L.collected) {
        // 已开始收集 / 已入托盘：chip 已随图库同步移除；只做视觉对齐，不再重复收集
        L.noCollect = true;
        if (collectAnim && collectAnim.landingToken === L.token) {
          clearCollectAnim();
          if (dom.trayList) {
            var g = dom.trayList.querySelector('.tray-chip--ghost');
            if (g) g.remove();
          }
          if (!tray.length) hideTrayNow(); else updateTrayAria();
        }
        if (draw) {
          draw.picks = draw.picks.slice(0, L.j);
          draw.cancelled = true;
        }
      } else if (!canLandAdjacent) {
        // 现存照片都已被本轮抽过：不再重复收集，取消当前与剩余 picks
        L.noCollect = true;
        if (draw) {
          draw.picks = draw.picks.slice(0, L.j);
          draw.cancelled = true;
        }
      } else if (draw) {
        draw.picks[L.j] = photo.id;
        draw.picks = draw.picks.slice(0, L.j + 1);
        draw.cancelled = true;
      }
      L.photoId = photo.id;
    } else {
      photo = state.photos[newIdx];
      if (!photo) return;
    }

    // pos 可能带有整数圈数（endPos = idx + k·N），按新 N 取最接近旧 pos 的同余整数
    var newPos = newIdx + Math.round((pos - newIdx) / N) * N;
    L.index = newIdx;
    pos = newPos;
    layoutPool();
    var newCard = visibleSlotForIndex(newIdx) || centerSlot();
    L.centerCard = newCard;
    if (newCard && newCard !== oldCard) {
      if (oldCard) {
        oldCard.el.classList.remove('is-landed');
        delete oldCard.el.dataset.landed;
        if (oldCard.sheenEl) oldCard.sheenEl.style.transform = '';
        try { oldCard.mediaEl.style.transform = ''; } catch (e) { /* noop */ }
        if (bounce && bounce.mediaEl === oldCard.mediaEl) bounce = null;
      }
      clearReducedFadeIn(L);
      newCard.el.classList.remove('is-landed');
      delete newCard.el.dataset.landed;
      if (newCard.sheenEl) newCard.sheenEl.style.transform = '';
      try { newCard.mediaEl.style.transform = ''; } catch (e2) { /* noop */ }
      if (oldLandedClass) newCard.el.classList.add('is-landed');
      if (oldLandedAttr) newCard.el.dataset.landed = 'true';
      if (L.reduced) startReducedFadeIn(L, newCard, Math.max(0, T_REDUCED.fadeIn - L.tMs));
      if (!state.reducedMotion && oldBounceActive) {
        bounce = { mediaEl: newCard.mediaEl, t: Math.min(0.619, L.tMs / 1000) };
      }
    }
    if (photo) {
      if (ambientPhotoId === photo.id) ambientIndex = newIdx;
      else setAmbient(photo, newIdx, false);
    }
  }

  function retargetSpin(targetIdx, N) {
    var sp = spin;
    if (!sp) return;
    sp.N = N;
    sp.target = targetIdx;
    if (sp.reduced) {
      var base0 = Math.round(sp.startPos);
      sp.endPos = base0 + wrapDelta(targetIdx - base0, N);
      sp.totalTravel = sp.endPos - sp.startPos;
      return;
    }
    var pf = sp.profile;
    var c = Math.round(sp.startPos);
    var T = pf.T0 + mod(targetIdx - c - pf.T0, N);
    var sNow = pos - sp.startPos;
    var totalTravel = T - (sp.startPos - c);
    var guard = 0;
    while (totalTravel < sNow + 0.6 && guard < 12) { T += N; totalTravel = T - (sp.startPos - c); guard++; }
    var A = (2 / 3) * pf.tA + (1 / 4) * pf.tD;
    var Cmax = A + pf.tCmax;
    var V = clamp(pf.V0, totalTravel / Cmax, totalTravel / A);
    if (V > pf.Vmax) V = pf.Vmax;
    var dA = V * (2 / 3) * pf.tA;
    var dD = V * (1 / 4) * pf.tD;
    var tC = Math.max(0, (totalTravel - dA - dD) / V);
    sp.T = T;
    sp.totalTravel = totalTravel;
    sp.endPos = c + T;
    sp.V = V;
    sp.tC = tC;
    sp.D = pf.tA + tC + pf.tD;
    if (sp.skipped && sp.skip) {
      sp.skip.from = pos;
      sp.skip.to = sp.endPos;
    }
  }

  function idleAutoAfterLibrary(N) {
    if (state.state !== 'idle') return;
    if (state.reducedMotion || N < 2 || state.sheetOpen) {
      if (idleNextAt !== Infinity) idleNextAt = Infinity;
      return;
    }
    if (idleNextAt === Infinity) {
      idleNextAt = clock + IDLE_DELAY_AFTER_USER;
      idleDelay = IDLE_DELAY_AFTER_USER;
      idleWasPaused = false;
    }
  }

  function refreshPhotosFromLibrary(type) {
    var lib = window.LuckyLibrary;
    var list = null;
    try { if (lib && typeof lib.getAll === 'function') list = lib.getAll(); } catch (e) { list = null; }
    if (!Array.isArray(list)) list = state.photos;
    state.photos = list;
    state.hiddenSampleIds = currentHiddenIds();
    syncTrayWithLibrary();
    updateCountsUI();
    if (state.state === 'boot') return list;
    if (state.sheetOpen) renderSheet();
    return list;
  }

  function onLibraryChange(info) {
    var prevPhotos = state.photos;
    var prevN = prevPhotos.length;
    var prevPos = pos;
    var prevBase = Math.round(prevPos);
    var prevCenterId = prevN ? prevPhotos[mod(prevBase, prevN)].id : null;

    var lib = window.LuckyLibrary;
    var list = null;
    if (info && Array.isArray(info.photos)) list = info.photos;
    else { try { if (lib && typeof lib.getAll === 'function') list = lib.getAll(); } catch (e) { list = null; } }
    if (!Array.isArray(list)) list = state.photos;

    state.photos = list;
    state.hiddenSampleIds = currentHiddenIds();
    var N = list.length;
    syncTrayWithLibrary();
    updateCountsUI();

    if (state.state === 'boot') {
      if (state.sheetOpen) renderSheet();
      return;
    }
    var st = state.state;
    var isActiveDraw = (st === 'spinning' || st === 'landing' || st === 'collecting');

    if (isActiveDraw) {
      if (N === 0) {
        abortSpinForEmpty();
        return;
      }
      if (st === 'spinning' && spin) {
        var wantId = draw ? draw.picks[draw.j] : null;
        var wantIdx = wantId ? photoIndex(wantId) : -1;
        if (wantIdx < 0) {
          var newIdx = clamp(spin.target, 0, N - 1);
          if (draw) {
            draw.picks[draw.j] = list[newIdx].id;
            draw.picks = draw.picks.slice(0, draw.j + 1);
            draw.cancelled = true;
          }
          retargetSpin(newIdx, N);
        } else if (wantIdx !== spin.target || spin.N !== N || mod(spin.endPos, N) !== wantIdx) {
          // 列表长度变化也会改变 endPos 的模结果，必须按新 N 重算落点
          retargetSpin(wantIdx, N);
        }
      } else if (st === 'landing' || st === 'collecting') {
        reanchorLandingAfterLibraryChange(N);
      }
      if (state.sheetOpen) renderSheet();
      return;
    }

    if (N === 0) {
      enterEmptyState();
      return;
    }
    if (prevN === 0) {
      leaveEmptyState();
      if (state.sheetOpen) renderSheet();
      return;
    }
    if (st === 'dragging') {
      // 拖拽中：把中心照片与小数偏移重新锚定到新列表，保留正在拖的这张
      if (prevN > 0) {
        var dragCenterIdx = photoIndex(prevCenterId);
        if (dragCenterIdx >= 0) {
          // 保留小数偏移，并按新 N 取最接近旧 pos 的同余整数基准（兼容多圈拖拽）
          var dragBase = dragCenterIdx + Math.round((prevBase - dragCenterIdx) / N) * N;
          pos = dragBase + (prevPos - prevBase);
        } else {
          pos = clamp(prevBase, 0, N - 1);
        }
        reanchorDragForLibrary(prevPos, N);
      }
      layoutPool();
      syncDrawButton();
      if (state.sheetOpen) renderSheet();
      return;
    }
    var motionCancelled = (st === 'settling' || st === 'autoAdvance');
    if (motionCancelled) {
      autoAdvance = null;
      spring = null;
      setState('idle');
      scheduleIdleAfterUser();
    }
    var newIdx = photoIndex(prevCenterId);
    if (newIdx >= 0) {
      // 取消 settling / autoAdvance 时只保留中心整数（不泄漏半格）；拖拽与闲时滚轮保留小数
      pos = motionCancelled ? newIdx : (newIdx + (prevPos - prevBase));
    } else {
      pos = clamp(prevBase, 0, N - 1);
    }
    if (drag) reanchorDragForLibrary(prevPos, N);
    if (state.state === 'idle') {
      syncAmbientAtSettle();
      idleAutoAfterLibrary(N);
    }
    layoutPool();
    syncCenterCard(true);
    syncDrawButton();
    syncLockControls();
    if (state.sheetOpen) renderSheet();
  }

  /* ---- resize（防抖 100ms） ---- */
  var resizeTimer = 0;
  function scheduleResize() {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      resizeTimer = 0;
      if (booted) applyResize();
    }, 100);
  }

  function applyResize() {
    var wasFacing = state.facing;
    measureGeo();
    updateHintMode();
    if (state.state === 'autoAdvance' && autoAdvance) {
      autoAdvance = null;
      pos = Math.round(pos);
      setState('idle');
      idleNextAt = clock + IDLE_DELAY;
      idleDelay = IDLE_DELAY;
      layoutPool();
      syncAmbientAtSettle();
    } else if (state.state === 'idle' && !drag) {
      pos = Math.round(pos);
      layoutPool();
      syncAmbientAtSettle();
    } else {
      renderPool();
    }
    if (wasFacing !== state.facing) syncCenterCard(true);
    if (state.sheetOpen) renderSheet();
  }

  /* ==========================================================================
   * 17. 设置、控件交互与键盘映射
   * ========================================================================== */
  function loadSettings() {
    try {
      var raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && (o.count === 1 || o.count === 3 || o.count === 5)) state.count = o.count;
        if (o && typeof o.noRepeat === 'boolean') state.noRepeat = o.noRepeat;
      }
    } catch (e) { /* 静默降级 */ }
  }
  function saveSettings() {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ count: state.count, noRepeat: state.noRepeat }));
    } catch (e) { /* 静默降级 */ }
  }

  function syncSoundUI() {
    var on = !!state.soundOn;
    if (dom.btnSound) {
      dom.btnSound.setAttribute('aria-pressed', on ? 'true' : 'false');
      dom.btnSound.dataset.state = on ? 'on' : 'off';
      if (dom.soundLabel && !dom.soundLabel.children.length) dom.soundLabel.textContent = on ? COPY.header.soundOn : COPY.header.soundOff;
    }
    if (dom.body) dom.body.dataset.sound = on ? 'on' : 'off';
  }

  function setSoundEnabled(on, persist) {
    on = !!on;
    audioCall('setEnabled', on);
    if (persist !== false) {
      try { window.localStorage.setItem(SOUND_KEY, on ? '1' : '0'); } catch (e) { /* noop */ }
    }
    state.soundOn = on;
    syncSoundUI();
    return on;
  }

  function toggleSound() {
    var a = window.LuckyAudio;
    var next;
    if (a && typeof a.toggle === 'function') {
      try { next = !!a.toggle(); } catch (e) { next = !state.soundOn; audioCall('setEnabled', next); }
    } else {
      next = !state.soundOn;
    }
    try { window.localStorage.setItem(SOUND_KEY, next ? '1' : '0'); } catch (e) { /* noop */ }
    state.soundOn = next;
    syncSoundUI();
    /* 打开音效时立刻给一声确认音，方便在手机上马上确认声音正常；关闭时也给一下轻震动 */
    if (next) audioCall('ui', 'toggle', { on: true });
    else hapticsCall('toggle', false);
    return next;
  }

  function lockedDraw() {
    var s = state.state;
    return s === 'spinning' || s === 'landing' || s === 'collecting';
  }

  function syncCountUI() {
    if (dom.body) dom.body.dataset.count = String(state.count);
    if (dom.segCount) dom.segCount.dataset.value = String(state.count);
    for (var i = 0; i < dom.segButtons.length; i++) {
      var b = dom.segButtons[i];
      var checked = Number(b.dataset.count) === state.count;
      b.setAttribute('aria-checked', checked ? 'true' : 'false');
      b.tabIndex = checked ? 0 : -1;
    }
  }

  function setDrawCount(n, opts) {
    n = Number(n);
    if (n !== 1 && n !== 3 && n !== 5) return false;
    if (lockedDraw()) return false;
    var changed = state.count !== n;
    state.count = n;
    syncCountUI();
    saveSettings();
    if (changed && opts && opts.user) audioCall('ui', 'segment');
    syncDrawButton();
    return true;
  }

  function syncNoRepeatUI() {
    if (dom.body) dom.body.dataset.norepeat = state.noRepeat ? 'true' : 'false';
    if (dom.toggleNoRepeat) {
      dom.toggleNoRepeat.setAttribute('aria-checked', state.noRepeat ? 'true' : 'false');
      dom.toggleNoRepeat.dataset.state = state.noRepeat ? 'on' : 'off';
    }
  }

  function setNoRepeat(on, opts) {
    on = !!on;
    if (lockedDraw()) return false;
    var prev = state.noRepeat;
    state.noRepeat = on;
    syncNoRepeatUI();
    saveSettings();
    if (prev !== on) {
      if (opts && opts.user) audioCall('ui', 'toggle', { on: on });
      if (on && tray.length > 0) {
        showToast({ text: COPY.dock.norepeatToast, variant: 'info' });
      }
    }
    return true;
  }

  function onDrawClick(e) {
    if (e) e.preventDefault();
    unlockAudio();
    if (state.state === 'spinning') { skipSpin(); return; }
    if (state.state === 'landing' || state.state === 'collecting') return;
    requestDraw();
  }

  function onSegClick(e) {
    var btn = e.target && e.target.closest ? e.target.closest('button[data-count]') : null;
    if (!btn) return;
    e.preventDefault();
    if (lockedDraw()) return;
    setDrawCount(Number(btn.dataset.count), { user: true });
  }

  function onSegKeyDown(e) {
    var key = e.key;
    if (key !== 'ArrowLeft' && key !== 'ArrowRight') return;
    e.preventDefault();
    e.stopPropagation();
    if (lockedDraw()) return;
    var order = [1, 3, 5];
    var idx = order.indexOf(state.count);
    if (idx < 0) idx = 0;
    var nextIdx = mod(idx + (key === 'ArrowRight' ? 1 : -1), order.length);
    var next = order[nextIdx];
    if (setDrawCount(next, { user: true })) {
      var targetBtn = dom.segButtons.find(function (b) { return Number(b.dataset.count) === next; });
      if (targetBtn) {
        try { targetBtn.focus({ preventScroll: true }); } catch (err) { targetBtn.focus(); }
      }
    }
  }

  function onToggleNoRepeatClick(e) {
    if (e) e.preventDefault();
    if (lockedDraw()) return;
    setNoRepeat(!state.noRepeat, { user: true });
  }

  function onTrayListClick(e) {
    var chip = e.target && e.target.closest ? e.target.closest('.tray-chip[data-photo-id]') : null;
    if (!chip) return;
    e.preventDefault();
    onTrayChipClick(chip.dataset.photoId);
  }

  function isEditable(t) {
    if (!t || !t.tagName) return false;
    var tag = t.tagName.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
    return !!t.isContentEditable;
  }

  function getSheetFocusables() {
    var list = [];
    if (dom.sheetPanel) {
      var nodes = dom.sheetPanel.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"]), input, select, textarea');
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        if (el.disabled) continue;
        if (el.hidden || (el.closest && el.closest('[hidden]'))) continue;
        if (el.getAttribute('aria-hidden') === 'true') continue;
        var cs = null;
        try { cs = window.getComputedStyle(el); } catch (e) { cs = null; }
        if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) continue;
        var rects = null;
        try { rects = el.getClientRects(); } catch (e2) { rects = null; }
        if (rects && rects.length === 0) continue;
        if (list.indexOf(el) < 0) list.push(el);
      }
    }
    if (dom.toastAction && !dom.toastAction.hidden && !dom.toastAction.disabled && dom.toast && dom.toast.dataset.visible === 'true') {
      var cs2 = null;
      try { cs2 = window.getComputedStyle(dom.toastAction); } catch (e3) { cs2 = null; }
      if (!cs2 || (cs2.display !== 'none' && cs2.visibility !== 'hidden')) list.push(dom.toastAction);
    }
    return list;
  }

  function trapSheetTab(e) {
    var list = getSheetFocusables();
    if (!list.length) {
      e.preventDefault();
      if (dom.btnSheetClose) dom.btnSheetClose.focus();
      return;
    }
    var first = list[0];
    var last = list[list.length - 1];
    var active = document.activeElement;
    var idx = list.indexOf(active);
    if (e.shiftKey) {
      if (idx <= 0) { e.preventDefault(); last.focus(); }
    } else {
      if (idx === -1 || idx === list.length - 1) { e.preventDefault(); first.focus(); }
    }
  }

  function onKeyDown(e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (isEditable(e.target)) return;
    var key = e.key;
    if (state.sheetOpen) {
      if (key === 'Escape') {
        e.preventDefault();
        if (!tryCloseToastWithAction()) closeSheet();
        return;
      }
      if (key === 'Tab') { trapSheetTab(e); return; }
      if (key === 'm' || key === 'M') { e.preventDefault(); toggleSound(); }
      return;
    }
    if (key === 'Escape') {
      if (tryCloseToastWithAction()) { e.preventDefault(); return; }
      if (state.state === 'spinning') { e.preventDefault(); skipSpin(); }
      return;
    }
    if (key === 'm' || key === 'M') { e.preventDefault(); toggleSound(); return; }
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      if (e.target && e.target.closest && e.target.closest('#segCount')) return;
      e.preventDefault();
      browseBy(key === 'ArrowLeft' ? -1 : 1);
      return;
    }
    var interactive = e.target && e.target.closest && e.target.closest('button, [role="switch"], [role="radio"], a[href], input, select, textarea, [role="button"]');
    if (key === ' ' || key === 'Spacebar' || key === 'Enter') {
      if (interactive) return;
      e.preventDefault();
      if (state.state === 'idle' || state.state === 'autoAdvance' || state.state === 'settling') requestDraw();
      else if (state.state === 'spinning') skipSpin();
      return;
    }
    if (key === '1' || key === '3' || key === '5') {
      if (state.state !== 'idle') return;
      e.preventDefault();
      setDrawCount(Number(key), { user: true });
      return;
    }
  }

  /* ==========================================================================
   * 18. 指针拖拽、点击、滚轮、悬停、玻璃高光与页面生命周期
   * ========================================================================== */
  function nowPerf() { return performance.now(); }

  function addHover(el) { if (el && hoveredEls.indexOf(el) < 0) hoveredEls.push(el); }
  function removeHover(el) {
    var i = hoveredEls.indexOf(el);
    if (i >= 0) hoveredEls.splice(i, 1);
  }
  function isVisibleCardEl(t) {
    return !!(t && t.closest && t.closest('.cf-card[data-visible="1"]'));
  }
  // chrome（header / dock / trayDock）悬停：不永久暂停；进入或移动都把下一次推进推迟 3.2s
  function bumpIdleOnChromeHover() {
    if (state.state !== 'idle') return;
    if (idleNextAt === Infinity) return;
    var t = clock + IDLE_DELAY_AFTER_USER;
    if (idleNextAt < t) idleNextAt = t;
    idleDelay = IDLE_DELAY_AFTER_USER;
    idleWasPaused = false;
  }
  function onChromePointer(e) {
    if (e && e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    lastPointerType = (e && e.pointerType) || 'mouse';
    bumpIdleOnChromeHover();
  }
  // 卡片悬停：#stage 委托；只有可见卡片命中才暂停（卡片不可见时 pointer-events:none）
  function onStageHoverOver(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (isVisibleCardEl(e.target)) addHover(dom.stage);
    else removeHover(dom.stage);
  }
  function onStageHoverOut(e) {
    var rel = e.relatedTarget;
    if (!rel || !isVisibleCardEl(rel)) removeHover(dom.stage);
  }
  function onStageHoverLeave() {
    removeHover(dom.stage);
  }
  // 用最后一次已知鼠标坐标重建卡片悬停（切后台回来 / 窗口重新聚焦 / 拖拽结束）
  function refreshHoverFromLastPointer() {
    if (lastPointerX === null || lastPointerY === null) return;
    if (typeof document.elementFromPoint !== 'function') return;
    var el = null;
    try { el = document.elementFromPoint(lastPointerX, lastPointerY); } catch (e) { el = null; }
    if (isVisibleCardEl(el)) addHover(dom.stage);
    else removeHover(dom.stage);
  }

  function velocityFromSamples(samples, now) {
    if (!samples || samples.length < 2) return 0;
    var win = [];
    var i;
    for (i = 0; i < samples.length; i++) if (now - samples[i].t <= 100) win.push(samples[i]);
    if (win.length < 2) {
      win = [];
      for (i = 0; i < samples.length; i++) if (now - samples[i].t <= 170) win.push(samples[i]);
    }
    if (win.length < 2) return 0;
    var first = win[0], lastS = win[win.length - 1];
    var dt = (lastS.t - first.t) / 1000;
    if (dt < 0.004) return 0;
    var vPx = clamp((lastS.x - first.x) / dt, -4000, 4000);
    return clamp(-vPx / pitchPx, -20, 20);
  }

  function dragVelocityNow() {
    if (!drag || !drag.moved) return 0;
    return velocityFromSamples(drag.samples, nowPerf());
  }

  function restoreIdleAfterTap() {
    if (state.state !== 'idle') return;
    var N = state.photos.length;
    if (N >= 2 && Math.abs(pos - Math.round(pos)) > 0.002) {
      // 从被取消的自动推进 / 弹簧中途松手：吸附回最近整数，位置平滑
      startSpring({ from: pos, to: Math.round(pos), v0: 0, response: 0.38, damping: 1.0, source: 'tap' });
      scheduleIdleAfterUser();
      idleWasPaused = false;
      return;
    }
    scheduleIdleAfterUser();
    idleWasPaused = false;
  }

  function cancelDragCandidate() {
    if (!drag) return;
    var d = drag;
    drag = null;
    deferred.drawAfterSnap = null;
    try { dom.stage.releasePointerCapture(d.pointerId); } catch (err) { /* noop */ }
    if (d.pointerType !== 'mouse') removeHover(dom.stage);
    restoreIdleAfterTap();
  }

  function cancelDragSilently() {
    if (!drag) return;
    var d = drag;
    drag = null;
    deferred.drawAfterSnap = null;
    try { dom.stage.releasePointerCapture(d.pointerId); } catch (err) { /* noop */ }
    if (d.pointerType !== 'mouse') removeHover(dom.stage);
  }

  function releaseDrag(vCards) {
    if (!drag) return;
    var d = drag;
    drag = null;
    try { dom.stage.releasePointerCapture(d.pointerId); } catch (err) { /* noop */ }
    if (d.pointerType !== 'mouse') removeHover(dom.stage);
    if (!d.moved) {
      restoreIdleAfterTap();
      if (deferred.drawAfterSnap) {
        var dd = deferred.drawAfterSnap;
        deferred.drawAfterSnap = null;
        requestDraw(dd.has ? dd.count : undefined);
      }
      return;
    }
    lastDragEndPerf = nowPerf();
    releaseToSnap(Number(vCards) || 0, 'drag');
  }

  function handleTap(d, e) {
    var dt = nowPerf() - d.startedAt;
    var N = state.photos.length;
    if (!N) return;
    if (dt >= 600) { restoreIdleAfterTap(); return; }
    var idx = d.downIdx;
    if (idx < 0) { restoreIdleAfterTap(); return; }
    if (idx >= N) idx = mod(idx, N);
    // 用按下时该槽的虚拟距离 d 定位到被点的这一份卡（小图库环上同一 idx 可能出现多次），
    // 而不是按 idx 的最近绕回副本
    var downD = (typeof d.downD === 'number' && isFinite(d.downD)) ? d.downD : wrapDelta(pos - idx, N);
    if (Math.abs(downD) > 0.5) {
      if (N < 2) { restoreIdleAfterTap(); return; }
      clearWheel();
      var targetPos = Math.round(pos - downD);
      if (state.reducedMotion) jumpTo(targetPos, 'tap', false);
      else startSpring({ from: pos, to: targetPos, v0: 0, response: 0.42, damping: 0.86, source: 'tap' });
      audioCall('ui', 'tap');
      scheduleIdleAfterUser();
      idleWasPaused = false;
    } else {
      // 中心卡：轻微回弹；若上一次运动被中途抓起导致 pos 非整数则先吸附
      if (N >= 2 && Math.abs(pos - Math.round(pos)) > 0.002) {
        startSpring({ from: pos, to: Math.round(pos), v0: 0, response: 0.38, damping: 1.0, source: 'tap' });
      } else {
        bounceCenterTap();
      }
      audioCall('ui', 'tap');
      scheduleIdleAfterUser();
      idleWasPaused = false;
    }
  }

  function onStagePointerDown(e) {
    if (!e.pointerType || e.pointerType === 'mouse') { lastPointerX = e.clientX; lastPointerY = e.clientY; }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (state.sheetOpen || state.dropActive) return;
    unlockAudio();
    if (state.state === 'spinning') {
      if (e.cancelable) e.preventDefault();
      skipSpin();
      return;
    }
    if (state.state === 'landing' || state.state === 'collecting') return;
    if (drag) return;
    var N = state.photos.length;
    if (!N) return;
    var t = e.target;
    if (t && t.closest && (t.closest('#emptyState') || t.closest('button, a, input, select, textarea, [role="button"]'))) return;
    // 取消自动 / 弹簧（保留当前 pos，抓起即清零速度）
    if (state.state === 'autoAdvance') { autoAdvance = null; setState('idle'); }
    if (state.state === 'settling') { spring = null; setState('idle'); }
    clearWheel();
    centerAnnounceAt = Infinity;
    idleNextAt = Infinity;
    var slotCard = null;
    var cardEl = t && t.closest ? t.closest('.cf-card') : null;
    if (cardEl) {
      for (var i = 0; i < slots.length; i++) {
        if (slots[i].el === cardEl) { slotCard = slots[i]; break; }
      }
    }
    var now = nowPerf();
    drag = {
      pointerId: e.pointerId,
      pointerType: e.pointerType || 'mouse',
      startX: e.clientX, startY: e.clientY,
      lastX: e.clientX, lastY: e.clientY,
      startPos: pos, startedAt: now, moved: false,
      samples: [{ t: now, x: e.clientX }],
      downIdx: slotCard ? slotCard.idx : -1,
      downPhotoId: slotCard ? slotCard.photoId : null,
      downD: (slotCard && slotCard.rec) ? slotCard.rec.d : 0
    };
    try { dom.stage.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
  }

  function onStagePointerMove(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    var dx = e.clientX - drag.startX;
    var dy = e.clientY - drag.startY;
    var adx = Math.abs(dx), ady = Math.abs(dy);
    var now = nowPerf();
    if (!drag.moved) {
      if (ady > 8 && ady > adx * 1.2) { cancelDragCandidate(); return; }
      var N = state.photos.length;
      if (N < 2) return; // 单张禁用拖动位移
      var start;
      if (drag.pointerType === 'mouse') start = adx >= 4 && adx >= ady;
      else start = adx >= 8 && adx > ady * 1.2;
      if (!start) return;
      drag.moved = true;
      drag.startedAt = now;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.samples = [{ t: now, x: e.clientX }];
      setState('dragging');
      idleNextAt = Infinity;
      dismissOnboarding();
      try { dom.stage.setPointerCapture(drag.pointerId); } catch (err) { /* noop */ }
    }
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.samples.push({ t: now, x: e.clientX });
    var cutoff = now - 100;
    while (drag.samples.length > 2 && drag.samples[1].t < cutoff) drag.samples.shift();
    var dragPrevNearest = Math.round(pos);
    pos = drag.startPos - (e.clientX - drag.startX) / pitchPx;
    if (Math.round(pos) !== dragPrevNearest) hapticsCall('tick', 0.35); /* 拖过每张卡时极轻的触觉刻度 */
    if (e.cancelable) e.preventDefault();
  }

  function onStagePointerUp(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    var d = drag;
    drag = null;
    try { dom.stage.releasePointerCapture(e.pointerId); } catch (err) { /* noop */ }
    if (!e.pointerType || e.pointerType === 'mouse') { lastPointerX = e.clientX; lastPointerY = e.clientY; }
    if (d.pointerType !== 'mouse') removeHover(dom.stage);
    if (!d.moved) {
      handleTap(d, e);
    } else {
      lastDragEndPerf = nowPerf();
      d.samples.push({ t: lastDragEndPerf, x: e.clientX });
      var v = velocityFromSamples(d.samples, lastDragEndPerf);
      releaseToSnap(v, 'drag');
    }
    // 指针捕获期间浏览器可能不派发边界事件：释放后按最后坐标校正卡片悬停
    if (d.pointerType === 'mouse') refreshHoverFromLastPointer();
  }

  function onStagePointerCancel(e) {
    if (!drag) return;
    if (e && e.pointerId !== undefined && e.pointerId !== drag.pointerId) return;
    var d = drag;
    drag = null;
    try { dom.stage.releasePointerCapture(d.pointerId); } catch (err) { /* noop */ }
    if (d.pointerType !== 'mouse') removeHover(dom.stage);
    if (!d.moved) {
      restoreIdleAfterTap();
    } else {
      lastDragEndPerf = nowPerf();
      releaseToSnap(0, 'drag');
    }
    if (d.pointerType === 'mouse') refreshHoverFromLastPointer();
  }

  function onStageClickCapture(e) {
    if (nowPerf() - lastDragEndPerf < 50) {
      e.stopPropagation();
      e.preventDefault();
    }
  }

  function onStageWheel(e) {
    if (state.sheetOpen || state.dropActive || state.processing) return;
    var N = state.photos.length;
    if (N < 2) return;
    var st = state.state;
    if (st === 'spinning' || st === 'landing' || st === 'collecting' || st === 'dragging' || st === 'settling') return;
    var dx = e.deltaX, dy = e.deltaY;
    var horizontal = false;
    if (Math.abs(dx) > Math.abs(dy)) horizontal = true;
    else if (e.shiftKey && dx === 0 && dy !== 0) { dx = dy; horizontal = true; }
    if (!horizontal || dx === 0) return;
    if (e.cancelable) e.preventDefault();
    if (st === 'autoAdvance') { autoAdvance = null; setState('idle'); }
    var factor = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? 400 : 1);
    dx = clamp(dx * factor, -240, 240);
    pos += dx / pitchPx;
    idleNextAt = Infinity;
    idleWasPaused = false;
    centerAnnounceAt = Infinity;
    wheel.active = true;
    wheel.lastEventAt = clock;
    wheel.samples.push({ t: clock, pos: pos });
    var cutoff = clock - 100;
    while (wheel.samples.length > 2 && wheel.samples[1].t < cutoff) wheel.samples.shift();
  }

  /* ---- 指针镜面高光（.glass，约 25 行；rAF 节流） ---- */
  function resetSheen(el) {
    if (!el) return;
    try { el.style.removeProperty('--mx'); el.style.removeProperty('--my'); } catch (e) { /* noop */ }
  }
  function onDocPointerMove(e) {
    if (!e.pointerType || e.pointerType === 'mouse') {
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    }
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (!(mq.fine && mq.fine.matches)) return;
    if (state.reducedMotion || state.solid) return;
    var t = e.target;
    var glass = t && t.closest ? t.closest('.glass') : null;
    if (glass !== sheenLastEl) {
      if (sheenLastEl) resetSheen(sheenLastEl);
      sheenLastEl = glass;
    }
    if (!glass) return;
    sheenPending = { el: glass, x: e.clientX, y: e.clientY };
    if (!sheenRaf) {
      sheenRaf = requestAnimationFrame(function () {
        sheenRaf = 0;
        var p = sheenPending;
        sheenPending = null;
        if (!p || !p.el) return;
        if (state.reducedMotion || state.solid) return;
        var r = p.el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        p.el.style.setProperty('--mx', ((p.x - r.left) / r.width * 100).toFixed(1) + '%');
        p.el.style.setProperty('--my', ((p.y - r.top) / r.height * 100).toFixed(1) + '%');
      });
    }
  }
  function onDocPointerOut(e) {
    if (!sheenLastEl) return;
    var rel = e.relatedTarget;
    if (rel && sheenLastEl.contains(rel)) return;
    resetSheen(sheenLastEl);
    sheenLastEl = null;
  }

  function onVisibilityChange() {
    if (document.hidden) {
      stopLoop();
      audioCall('stopAll');
      if (drag) {
        var d = drag;
        drag = null;
        if (d.moved) { lastDragEndPerf = nowPerf(); releaseToSnap(0, 'drag'); }
        else restoreIdleAfterTap();
      }
      dragDepth = 0;
      hideDropOverlayNow();
      hoveredEls = [];
    } else {
      lastRafNow = performance.now();
      refreshHoverFromLastPointer();
      if (state.state === 'idle' && !state.reducedMotion && state.photos.length >= 2 && !state.sheetOpen) {
        idleNextAt = clock + idleDelay;
        idleWasPaused = false;
      }
      startLoop();
    }
  }

  function onWindowBlur() {
    hoveredEls = [];
    dragDepth = 0;
    hideDropOverlay();
    if (drag) {
      if (drag.moved) releaseDrag(0);
      else cancelDragCandidate();
    }
  }

  function onWindowFocus() {
    if (document.hidden) return;
    refreshHoverFromLastPointer();
    if (state.state === 'idle' && !state.reducedMotion && state.photos.length >= 2 && !state.sheetOpen) {
      if (idleNextAt !== Infinity) {
        idleNextAt = clock + idleDelay;
        idleWasPaused = false;
      }
    }
  }

  /* ==========================================================================
   * 19. 唯一 rAF 循环（DESIGN §6.1）
   * ========================================================================== */
  function startLoop() {
    if (running) return;
    running = true;
    lastRafNow = performance.now();
    rafId = requestAnimationFrame(tick);
  }
  function stopLoop() {
    running = false;
    if (rafId) {
      try { cancelAnimationFrame(rafId); } catch (e) { /* noop */ }
      rafId = 0;
    }
  }
  function tick(rafNow) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    var dt = (rafNow - lastRafNow) / 1000;
    lastRafNow = rafNow;
    if (!(dt > 0)) dt = 0;
    if (dt > 0.05) dt = 0.05;
    clock += dt * 1000;
    tickFrame(dt);
  }

  function updateSpeedBand(dt) {
    if (!dom.stage) return;
    var st = state.state;
    var active = (st === 'spinning' || st === 'dragging') &&
      !state.lite && !state.solid && !state.contrast && !state.reducedMotion;
    var target = active ? clamp((Math.abs(frameSpeed) - 5) / 14, 0, 0.55) : 0;
    speedBand = target;
    if (Math.abs(speedBand - speedBandWritten) > 0.002) {
      speedBandWritten = speedBand;
      var v = speedBand.toFixed(3);
      dom.stage.style.setProperty('--speed-op', v);
      dom.stage.style.setProperty('--speed-opacity', v);
      dom.stage.style.setProperty('--speed-band-opacity', v);
      dom.stage.style.setProperty('--stage-speed-op', v);
      dom.stage.style.setProperty('--streak-opacity', v);
      dom.stage.style.setProperty('--speed', v);
      if (speedBand > 0) dom.stage.dataset.speedBand = v;
      else dom.stage.removeAttribute('data-speed-band');
    }
  }

  function tickFrame(dt) {
    var dtMs = dt * 1000;
    trackLitePerf(dtMs);

    tickScheduled();
    tickCleanupQueue();
    tickSheet();
    tickDropHide();
    tickOnboarding();
    tickAmbient();

    if (drawStartAnnounceAt !== Infinity && clock >= drawStartAnnounceAt) {
      drawStartAnnounceAt = Infinity;
      if (state.state === 'spinning' && spin && !spin.skipped) announce(drawStartText);
    }
    tickCenterAnnounce();

    frameSpeed = 0;
    var st = state.state;
    if (st === 'idle') {
      tickWheel();
      tickTilt(dt);
      tickIdle();
    } else if (st === 'autoAdvance') {
      tickAuto(dt);
    } else if (st === 'settling') {
      tickSpring(dt);
    } else if (st === 'spinning') {
      tickSpin(dt);
    } else if (st === 'landing' || st === 'collecting') {
      tickLanding(dt);
    } else if (st === 'dragging') {
      frameSpeed = dragVelocityNow();
    }

    tickBounce(dt);
    tickSkipHint(dt);
    tickChipAnims(dt);
    tickTileAnims(dt);
    tickClearAnims(dt);
    tickToast();

    renderPool();
    updateSpeedBand(dt);
  }

  /* ==========================================================================
   * 20. 事件绑定
   * ========================================================================== */
  function bindEvents() {
    document.addEventListener('pointerdown', function () { unlockAudio(); }, true);
    document.addEventListener('pointerup', function () { unlockAudio(); }, true);
    document.addEventListener('touchend', function () { unlockAudio(); }, { capture: true, passive: true });
    document.addEventListener('click', function () { unlockAudio(); }, true);
    document.addEventListener('keydown', function () { unlockAudio(); }, true);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointermove', onDocPointerMove, { passive: true });
    document.addEventListener('pointerout', onDocPointerOut, true);

    if (dom.btnLibrary) {
      dom.btnLibrary.addEventListener('click', function (e) { e.preventDefault(); unlockAudio(); openLibrary(); });
    }
    if (dom.btnSound) {
      dom.btnSound.addEventListener('click', function (e) { e.preventDefault(); unlockAudio(); toggleSound(); });
    }
    if (dom.btnTilt) {
      dom.btnTilt.addEventListener('click', function (e) { e.preventDefault(); requestTiltToggle(); });
    }

    if (dom.stage) {
      dom.stage.addEventListener('pointerdown', onStagePointerDown);
      dom.stage.addEventListener('pointermove', onStagePointerMove);
      dom.stage.addEventListener('pointerup', onStagePointerUp);
      dom.stage.addEventListener('pointercancel', onStagePointerCancel);
      dom.stage.addEventListener('lostpointercapture', onStagePointerCancel);
      dom.stage.addEventListener('wheel', onStageWheel, { passive: false });
      dom.stage.addEventListener('click', onStageClickCapture, true);
      dom.stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
      dom.stage.addEventListener('pointerup', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') removeHover(dom.stage);
      }, true);
      dom.stage.addEventListener('pointercancel', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') removeHover(dom.stage);
      }, true);
      // 可见卡片悬停委托（卡片不可见时 pointer-events:none）
      dom.stage.addEventListener('pointerover', onStageHoverOver);
      dom.stage.addEventListener('pointermove', onStageHoverOver);
      dom.stage.addEventListener('pointerout', onStageHoverOut);
      dom.stage.addEventListener('pointerleave', onStageHoverLeave);
    }
    // chrome 悬停不再放入 hoveredEls（避免永久暂停）：进入/移动只把自动推进推迟 3.2s
    var hoverTargets = [dom.header, dom.dock, dom.trayDock];
    for (var hi = 0; hi < hoverTargets.length; hi++) {
      var hel = hoverTargets[hi];
      if (!hel) continue;
      hel.addEventListener('pointerenter', onChromePointer);
      hel.addEventListener('pointerover', onChromePointer);
      hel.addEventListener('pointermove', onChromePointer, { passive: true });
    }
    // 键盘焦点进出 #stage / #dock：重新计时，解除暂停时不会立刻跳下一张
    var focusHosts = [dom.stage, dom.dock];
    for (var fi = 0; fi < focusHosts.length; fi++) {
      if (!focusHosts[fi]) continue;
      focusHosts[fi].addEventListener('focusin', rearmIdleOnFocusChange);
      focusHosts[fi].addEventListener('focusout', rearmIdleOnFocusChange);
    }

    if (dom.segCount) {
      dom.segCount.addEventListener('click', onSegClick);
      dom.segCount.addEventListener('keydown', onSegKeyDown);
    }
    if (dom.toggleNoRepeat) dom.toggleNoRepeat.addEventListener('click', onToggleNoRepeatClick);
    if (dom.btnDraw) dom.btnDraw.addEventListener('click', onDrawClick);
    if (dom.trayList) dom.trayList.addEventListener('click', onTrayListClick);
    if (dom.btnClearTray) {
      dom.btnClearTray.addEventListener('click', function (e) { e.preventDefault(); unlockAudio(); doClearTray(); });
    }

    if (dom.btnEmptyAdd) dom.btnEmptyAdd.addEventListener('click', function (e) { e.preventDefault(); openFilePicker(); });
    if (dom.btnEmptyRestore) dom.btnEmptyRestore.addEventListener('click', function (e) { e.preventDefault(); doRestoreSamples(); });
    if (dom.btnOnboardDismiss) dom.btnOnboardDismiss.addEventListener('click', function (e) { e.preventDefault(); dismissOnboarding(); });

    if (dom.sheetScrim) {
      dom.sheetScrim.addEventListener('pointerdown', onScrimPointerDown);
      dom.sheetScrim.addEventListener('click', onScrimClick);
    }
    if (dom.btnSheetClose) dom.btnSheetClose.addEventListener('click', function (e) { e.preventDefault(); closeSheet(); });
    if (dom.btnSheetAdd) {
      dom.btnSheetAdd.addEventListener('click', function (e) {
        e.preventDefault();
        if (state.processing) return;
        openFilePicker();
      });
    }
    if (dom.btnRestoreSamples) dom.btnRestoreSamples.addEventListener('click', function (e) { e.preventDefault(); doRestoreSamples(); });
    if (dom.btnSheetEmptyAdd) dom.btnSheetEmptyAdd.addEventListener('click', function (e) { e.preventDefault(); openFilePicker(); });
    if (dom.btnSheetEmptyRestore) dom.btnSheetEmptyRestore.addEventListener('click', function (e) { e.preventDefault(); doRestoreSamples(); });
    if (dom.photoGrid) dom.photoGrid.addEventListener('click', onGridClick);
    if (dom.toggleSolid) dom.toggleSolid.addEventListener('click', function (e) { e.preventDefault(); onSolidToggleClick(); });
    if (dom.addInput) dom.addInput.addEventListener('change', onAddInputChange);

    if (dom.toast) {
      dom.toast.addEventListener('pointerenter', function () { toastHover = true; });
      dom.toast.addEventListener('pointerleave', function () { toastHover = false; });
      dom.toast.addEventListener('focusin', function () { toastFocus = true; });
      dom.toast.addEventListener('focusout', function (e) {
        var rel = e.relatedTarget;
        toastFocus = !!(rel && dom.toast.contains(rel));
      });
    }
    if (dom.toastAction) {
      dom.toastAction.addEventListener('click', function (e) { e.preventDefault(); onToastActionClick(); });
    }

    window.addEventListener('dragenter', onWindowDragEnter);
    window.addEventListener('dragover', onWindowDragOver);
    window.addEventListener('dragleave', onWindowDragLeave);
    window.addEventListener('drop', onWindowDrop);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('focus', onWindowFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize', scheduleResize);
    window.addEventListener('orientationchange', scheduleResize);
    if (typeof ResizeObserver === 'function') {
      try { new ResizeObserver(scheduleResize).observe(document.documentElement); } catch (e) { /* noop */ }
    }
  }

  /* ==========================================================================
   * 21. 启动流程（DOMContentLoaded）
   * ========================================================================== */
  function finishBootReady() {
    var lib = window.LuckyLibrary;
    var list = [];
    try { if (lib && typeof lib.getAll === 'function') list = lib.getAll() || []; } catch (e) { list = []; }
    state.photos = Array.isArray(list) ? list : [];
    state.hiddenSampleIds = currentHiddenIds();
    if (dom.loader) dom.loader.hidden = true;
    updateCountsUI();
    if (state.photos.length > 0) {
      if (dom.carousel) dom.carousel.hidden = false;
      if (dom.emptyState) dom.emptyState.hidden = true;
      if (dom.body) dom.body.dataset.empty = 'false';
      measureGeo();
      pos = 0;
      setState('idle');
      layoutPool();
      syncAmbientAtSettle();
      // 首次自动推进：就绪后 2.6s（DESIGN §6.2 的 600ms 入场淡入由 CSS 承担）；减弱动态 / N=1 不轮播
      idleNextAt = (state.reducedMotion || state.photos.length < 2) ? Infinity : clock + IDLE_DELAY_FIRST;
      idleDelay = IDLE_DELAY;
      idleWasPaused = false;
      syncDrawButton();
      syncLockControls();
      scheduleOnboarding();
      announce(fill(COPY.loading.ready, { n: state.photos.length }));
    } else {
      var manifest = window.LUCKY_SAMPLES;
      var hid = currentHiddenIds();
      var bootError = (!manifest || !manifest.length || hid.length === 0);
      if (dom.carousel) dom.carousel.hidden = true;
      if (dom.emptyState) dom.emptyState.hidden = false;
      if (dom.body) dom.body.dataset.empty = 'true';
      setState('idle');
      idleNextAt = Infinity;
      syncCenterCard(true);
      resetAmbient();
      updateCountsUI();
      syncDrawButton();
      syncLockControls();
      announce(COPY.loading.empty);
      if (bootError) showToast({ text: COPY.toast.bootError, variant: 'error' });
    }
    if (state.sheetOpen) renderSheet();
    flushDeferred();
  }

  function finishBootTimeout() {
    if (dom.loader) dom.loader.hidden = true;
    state.photos = [];
    if (dom.carousel) dom.carousel.hidden = true;
    if (dom.emptyState) dom.emptyState.hidden = false;
    if (dom.body) dom.body.dataset.empty = 'true';
    setState('idle');
    idleNextAt = Infinity;
    if (dom.stage) dom.stage.removeAttribute('data-halo');
    resetAmbient();
    updateCountsUI();
    syncDrawButton();
    syncLockControls();
    announce(COPY.loading.empty);
    showToast({ text: COPY.toast.bootTimeout, variant: 'error' });
    flushDeferred();
  }

  function finishBootError() {
    if (dom.loader) dom.loader.hidden = true;
    state.photos = [];
    if (dom.carousel) dom.carousel.hidden = true;
    if (dom.emptyState) dom.emptyState.hidden = false;
    if (dom.body) dom.body.dataset.empty = 'true';
    setState('idle');
    idleNextAt = Infinity;
    resetAmbient();
    updateCountsUI();
    syncDrawButton();
    syncLockControls();
    announce(COPY.loading.empty);
    showToast({ text: COPY.toast.bootError, variant: 'error' });
    flushDeferred();
  }

  function handleLateReady(lib) {
    var lateList = [];
    try { if (lib && typeof lib.getAll === 'function') lateList = lib.getAll() || []; } catch (e) { lateList = []; }
    var prevLen = state.photos.length;
    state.photos = Array.isArray(lateList) ? lateList : [];
    state.hiddenSampleIds = currentHiddenIds();
    syncTrayWithLibrary();
    updateCountsUI();
    if (state.photos.length > 0) {
      if (dom.loader) dom.loader.hidden = true;
      if (prevLen === 0 || dom.carousel && dom.carousel.hidden) {
        // onChange 可能尚未把空态切回舞台
        if (dom.carousel && dom.carousel.hidden) leaveEmptyState(); else scheduleOnboarding();
      }
      announce(fill(COPY.loading.ready, { n: state.photos.length }));
    }
    if (state.sheetOpen) renderSheet();
  }

  function boot() {
    if (booted) return;
    cacheDom();
    initMedia();
    syncPreferences();
    loadSettings();
    if (dom.body) {
      dom.body.dataset.state = 'boot';
      dom.body.dataset.sheetOpen = 'false';
      dom.body.dataset.dropActive = 'false';
      dom.body.dataset.empty = 'true';
      dom.body.dataset.processing = 'false';
    }
    // 音频 / 触觉初始化 + 读取初始开关
    audioCall('init');
    hapticsCall('init');
    var a = window.LuckyAudio;
    var on = true;
    if (a && typeof a.isEnabled === 'function') {
      try { on = !!a.isEnabled(); } catch (e) { on = true; }
    }
    state.soundOn = on;
    syncSoundUI();

    // 池化卡片 + 几何
    ensurePool();
    measureGeo();
    updateHintMode();
    syncCountUI();
    syncNoRepeatUI();
    renderPool();
    syncCenterCard(true);
    syncDrawButton();
    syncLockControls();

    // 初始显隐
    if (dom.loader) dom.loader.hidden = false;
    if (dom.emptyState) dom.emptyState.hidden = true;
    if (dom.trayDock) {
      dom.trayDock.dataset.empty = 'true';
      dom.trayDock.dataset.count = '0';
      dom.trayDock.setAttribute('aria-hidden', 'true');
    }
    if (dom.skipHint) dom.skipHint.hidden = true;
    if (dom.sheetLibrary) dom.sheetLibrary.hidden = true;
    if (dom.dropOverlay) {
      dom.dropOverlay.hidden = true;
      dom.dropOverlay.dataset.active = 'false';
    }
    if (dom.toast) {
      dom.toast.dataset.visible = 'false';
      dom.toast.style.visibility = 'hidden';
    }
    if (dom.toastAction) dom.toastAction.hidden = true;
    onboardSeen = readOnboardSeen();
    onboardAt = Infinity;
    onboardVisible = false;

    bindEvents();
    updateCountsUI();
    announce(COPY.loading.label);

    booted = true;
    startLoop();

    var lib = window.LuckyLibrary;
    if (!lib || typeof lib.init !== 'function') {
      finishBootError();
      return;
    }
    try {
      if (typeof lib.onChange === 'function') lib.onChange(function (info) { onLibraryChange(info); });
      if (typeof lib.onProgress === 'function') lib.onProgress(function (p) { onLibProgress(p); });
    } catch (e) { /* noop */ }

    var settled = false;
    /* 首次联网加载（例如手机 4G 打开公网地址）需要下载内置照片，
       1200ms 太紧会在正常网络下误报「加载有点慢」；给足 12 秒，期间继续显示骨架屏。 */
    var timeoutId = setTimeout(function () {
      if (settled) return;
      settled = true;
      finishBootTimeout();
    }, 12000);

    var p;
    try { p = lib.init(); } catch (e) { p = Promise.reject(e); }
    Promise.resolve(p).then(function () {
      if (settled) { handleLateReady(lib); return; }
      settled = true;
      clearTimeout(timeoutId);
      finishBootReady();
    }).catch(function () {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      finishBootError();
    });
  }

  /* ==========================================================================
   * 22. window.__lucky（QA / 调试钩子，DESIGN §9.4）
   * ========================================================================== */
  function snapshotSpin() {
    if (!spin) return null;
    var sp = spin;
    var phase = sp.reduced ? 'reduced' : (sp.skipped ? 'skip' : sp.phase);
    var dur = sp.reduced ? sp.D : (sp.skipped && sp.skip ? sp.skip.dur : sp.D);
    return {
      phase: phase,
      t: round4(sp.t),
      duration: round4(dur),
      target: sp.target,
      progress: round4(sp.progress || 0),
      speed: round4(sp.speed || 0),
      travel: round4(sp.totalTravel || 0),
      skipped: !!sp.skipped
    };
  }

  function getState() {
    var N = state.photos.length;
    var idx = N ? mod(Math.round(pos), N) : -1;
    var picked = tray.slice();
    var canRepeat = !state.noRepeat || picked.length === 0 || (N - picked.length) >= Math.min(state.count, N);
    return {
      state: state.state,
      index: idx,
      pos: round4(pos),
      picked: picked,
      count: state.count,
      noRepeat: state.noRepeat,
      canRepeat: canRepeat,
      librarySize: N,
      autoRotatePaused: isIdlePaused(),
      reducedMotion: state.reducedMotion,
      solid: state.solid,
      contrast: state.contrast,
      lite: state.lite,
      sheetOpen: state.sheetOpen,
      dropActive: state.dropActive,
      processing: state.processing,
      soundOn: state.soundOn,
      tilt: {
        enabled: !!tilt.enabled,
        supported: !!tiltSupported,
        angle: Math.round(tilt.angle * 100) / 100,
        velocity: Math.round(tiltVelocity() * 1000) / 1000,
        seen: !!tilt.seen
      },
      spin: snapshotSpin(),
      draw: draw ? {
        count: draw.C,
        effective: draw.effective,
        done: draw.done,
        picks: draw.picks.slice(),
        j: draw.j,
        skipped: !!draw.skipped
      } : null,
      idleNextInMs: idleNextAt === Infinity ? null : Math.max(0, Math.round(idleNextAt - clock))
    };
  }

  function getAudioLog() {
    var a = window.LuckyAudio;
    if (a && typeof a.getAudioLog === 'function') {
      try {
        var log = a.getAudioLog();
        if (Array.isArray(log)) return log.slice(-200);
      } catch (e) { /* noop */ }
    }
    return [];
  }

  function getCardTransforms() {
    return slots.map(function (c) {
      var r = c.rec || {};
      return {
        slot: c.slot,
        photoId: r.photoId !== undefined ? r.photoId : null,
        visible: !!r.visible,
        center: !!r.center,
        d: r.d !== undefined ? r.d : 0,
        x: r.x !== undefined ? r.x : 0,
        rot: r.rot !== undefined ? r.rot : 0,
        scale: r.scale !== undefined ? r.scale : 1,
        z: r.z !== undefined ? r.z : 0,
        opacity: r.opacity !== undefined ? r.opacity : 0,
        zIndex: r.zIndex !== undefined ? r.zIndex : 0
      };
    });
  }

  window.__lucky = {
    version: VERSION,
    getState: getState,
    getAudioLog: getAudioLog,
    getCardTransforms: getCardTransforms,
    draw: function (n) {
      requestDraw(typeof n === 'number' ? n : undefined);
    },
    skipSpin: function () { skipSpin(); },
    forceSettle: function () { forceSettle(); },
    next: function () { browseBy(1); },
    prev: function () { browseBy(-1); },
    goTo: function (index, opts) { applyGoTo(index, opts || {}); },
    setDrawCount: function (n) { return setDrawCount(n, { user: false }); },
    setNoRepeat: function (on) { return setNoRepeat(on, { user: false }); },
    setSound: function (on) { return setSoundEnabled(!!on, true); },
    toggleSound: function () { return toggleSound(); },
    getAudioDiagnostics: function () {
      var a = window.LuckyAudio;
      if (a && typeof a.getDiagnostics === 'function') {
        try { return a.getDiagnostics(); } catch (e) { /* noop */ }
      }
      return null;
    },
    getHapticsDiagnostics: function () {
      var h = window.LuckyHaptics;
      if (h && typeof h.getDiagnostics === 'function') {
        try { return h.getDiagnostics(); } catch (e) { /* noop */ }
      }
      return null;
    },
    toggleTilt: function () { requestTiltToggle(); },
    setTiltEnabled: function (on) {
      if (on) enableTilt(); else disableTilt(false);
      return !!tilt.enabled;
    },
    openLibrary: function () { openLibrary(); },
    closeLibrary: function () { closeSheet(); },
    clearTray: function () { doClearTray(); },
    restoreSamples: function () { doRestoreSamples(); },
    setRandom: function (fn) {
      var old = rng;
      rng = typeof fn === 'function' ? fn : defaultRng();
      return old;
    },
    setReducedMotion: function (v) {
      reducedOverride = (v === null || v === undefined) ? null : !!v;
      applyReducedMotion();
      return state.reducedMotion;
    },
    setLite: function (v) {
      liteOverride = (v === null || v === undefined) ? null : !!v;
      applyLite();
      return state.lite;
    },
    on: function (event, cb) {
      if (typeof cb !== 'function') return function () {};
      if (!events[event]) events[event] = new Set();
      events[event].add(cb);
      return function () { if (events[event]) events[event].delete(cb); };
    },
    off: function (event, cb) {
      if (events[event] && cb) events[event].delete(cb);
    }
  };

  window.LuckyFlow = { Library: window.LuckyLibrary, Audio: window.LuckyAudio, App: { version: VERSION } };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
