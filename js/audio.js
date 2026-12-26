/* ============================================================
   Lucky Flow · 幸运封面 / js/audio.js
   window.LuckyAudio: pure WebAudio synthesis, zero audio files.
   Classic script IIFE, no dependencies. Never throws; every
   public call is recorded in the internal log (max 200 entries)
   even while locked, muted or unsupported.
   Contract: docs/DESIGN.md §7.1 / §7.2.
   ============================================================ */
(function (root) {
  'use strict';

  var win = (typeof window !== 'undefined')
    ? window
    : (root || (typeof globalThis !== 'undefined' ? globalThis : {}));

  /* ------------------------------------------------------------
     Constants
     ------------------------------------------------------------ */
  var STORAGE_KEY = 'luckyflow.sound';
  var MAX_LOG = 200;
  var MASTER_ON = 1.0;
  var OUTPUT_LEVEL = 0.95;
  var NOISE_SECONDS = 1;
  var PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0];
  var TICK_PAN_AMOUNT = 0.18;
  var SILENCE = 0.00002;

  /* ------------------------------------------------------------
     Module state
     ------------------------------------------------------------ */
  var enabled = readEnabled();
  var stateTouched = false;
  var inited = false;
  var visBound = false;
  var pageshowBound = false;

  var log = [];
  var ctx = null;
  var master = null;
  var comp = null;
  var output = null;
  var noiseBuf = null;
  var hold = false;            // true between stopAll() and the next unlock()/visible
  var lastGestureAt = -1e9;    // 最近一次用户手势里调用 unlock() 的时间（用于刚解锁时的短窗口排音）
  var audioSessionTouched = false;
  var spin = null;             // active whoosh state (one per spin)
  var tickFlip = 1;            // alternates tick stereo pan ±0.18
  var activeSources = new Set();

  /* ------------------------------------------------------------
     Small utilities
     ------------------------------------------------------------ */
  function num(v, d) {
    return (typeof v === 'number' && isFinite(v)) ? v : d;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function r3(v) {
    return Math.round(v * 1000) / 1000;
  }

  function nowMs() {
    try {
      if (win.performance && typeof win.performance.now === 'function') {
        return win.performance.now();
      }
    } catch (e) {}
    return Date.now();
  }

  function clonePlain(v, depth) {
    depth = depth || 0;
    if (v == null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') {
      return v;
    }
    if (typeof v !== 'object' || depth > 3) return null;
    if (Array.isArray(v)) {
      var arr = [];
      for (var i = 0; i < v.length && i < 32; i++) arr.push(clonePlain(v[i], depth + 1));
      return arr;
    }
    var out = {};
    var keys;
    try { keys = Object.keys(v); } catch (e) { return null; }
    for (var k = 0; k < keys.length && k < 24; k++) {
      var key = keys[k];
      var val;
      try { val = v[key]; } catch (e2) { continue; }
      if (typeof val === 'function' || typeof val === 'symbol') continue;
      out[key] = clonePlain(val, depth + 1);
    }
    return out;
  }

  /* ------------------------------------------------------------
     Persistence (localStorage "luckyflow.sound": "1" | "0", default on)
     ------------------------------------------------------------ */
  function getStorage() {
    try {
      if (win.localStorage) return win.localStorage;
    } catch (e) {}
    return null;
  }

  function readEnabled() {
    try {
      var ls = getStorage();
      if (!ls) return true;
      var v = ls.getItem(STORAGE_KEY);
      return v !== '0';
    } catch (e) {
      return true;
    }
  }

  function persistEnabled(on) {
    try {
      var ls = getStorage();
      if (ls) ls.setItem(STORAGE_KEY, on ? '1' : '0');
    } catch (e) {}
  }

  /* ------------------------------------------------------------
     Audio log: [{ t, name, args, spinT }] max 200, oldest first
     ------------------------------------------------------------ */
  function pushLog(name, args) {
    try {
      var st = null;
      if (spin && ctx) {
        try {
          var d = ctx.currentTime - spin.t0;
          st = d >= 0 ? Math.round(d * 1000) / 1000 : 0;
        } catch (e) { st = null; }
      }
      var entry = {
        t: Math.round(nowMs()),
        name: String(name),
        args: args || {},
        spinT: st
      };
      var last = log[log.length - 1];
      // updateSpin() is called every rAF frame; coalesce consecutive calls so
      // the 200-entry ring never evicts discrete cues (startSpin/tick/land...).
      if (name === 'updateSpin' && last && last.name === 'updateSpin') {
        log[log.length - 1] = entry;
        return;
      }
      log.push(entry);
      if (log.length > MAX_LOG) log.splice(0, log.length - MAX_LOG);
    } catch (e) {}
  }

  function getAudioLog() {
    try {
      return log.map(function (e) {
        return { t: e.t, name: e.name, args: clonePlain(e.args, 0), spinT: e.spinT };
      });
    } catch (e) {
      return [];
    }
  }

  /* ------------------------------------------------------------
     AudioContext lifecycle + signal chain
     sources → per-cue gain → master (0.9) → DynamicsCompressor
     → outputGain (0.55) → destination
     ------------------------------------------------------------ */
  function getCtor() {
    try {
      return win.AudioContext || win.webkitAudioContext || null;
    } catch (e) {
      return null;
    }
  }

  function resetCtxRefs() {
    ctx = null;
    master = null;
    comp = null;
    output = null;
    noiseBuf = null;
    spin = null;
    try { activeSources.clear(); } catch (e) {}
  }

  function buildNoiseBuffer() {
    noiseBuf = null;
    try {
      var sr = Math.max(8000, num(ctx.sampleRate, 44100));
      var len = Math.max(1, Math.floor(sr * NOISE_SECONDS));
      var buf = ctx.createBuffer(1, len, sr);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      noiseBuf = buf;
    } catch (e) {
      noiseBuf = null;
    }
  }

  function buildGraph() {
    master = ctx.createGain();
    master.gain.value = enabled ? MASTER_ON : 0;
    comp = null;
    output = null;
    try {
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 12;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.15;
      output = ctx.createGain();
      output.gain.value = OUTPUT_LEVEL;
      master.connect(comp);
      comp.connect(output);
      output.connect(ctx.destination);
    } catch (e) {
      // Fallback: straight through the output gain if compressor is unavailable.
      try { if (master) master.disconnect(); } catch (e2) {}
      if (!output) {
        output = ctx.createGain();
        output.gain.value = OUTPUT_LEVEL;
      }
      master.connect(output);
      output.connect(ctx.destination);
    }
    buildNoiseBuffer();
  }

  /* iOS 音频会话（Safari 16.4+）：WebAudio 默认跟随静音拨片；设为 playback 后即使
     静音拨片打开也能出声（与视频/音乐 App 行为一致）。不支持的浏览器直接跳过。
     iOS 26.x 曾有 GPU 进程重启后音频会话卡在 ambient 的问题：先切到 ambient 再切回
     playback（cycle=true）可以强制刷新，用于 pageshow / 回到前台时恢复。 */
  function configureAudioSession(cycle) {
    try {
      var nav = win.navigator;
      if (!nav || !nav.audioSession) return false;
      var sess = nav.audioSession;
      if (cycle) {
        try { sess.type = 'ambient'; } catch (e1) { /* noop */ }
      }
      if (sess.type !== 'playback') sess.type = 'playback';
      audioSessionTouched = true;
      return true;
    } catch (e) {
      return false;
    }
  }

  function setSessionAmbient() {
    try {
      var nav = win.navigator;
      if (nav && nav.audioSession) nav.audioSession.type = 'ambient';
    } catch (e) { /* noop */ }
  }

  /* iOS 解锁 WebAudio 的关键一步：在用户手势里播放一个 1 帧的静音 buffer，
     让音频硬件真正被“打开”；之后 ctx.resume() 才会稳定生效。 */
  function primeAudio() {
    if (!ctx) return;
    try {
      var sr = Math.max(8000, num(ctx.sampleRate, 44100));
      var buf = ctx.createBuffer(1, 1, sr);
      var s = ctx.createBufferSource();
      s.buffer = buf;
      s.connect(ctx.destination);
      s.start(0);
    } catch (e) { /* noop */ }
  }

  function canPlay() {
    try {
      if (!ctx || !master || !enabled || hold) return false;
      if (ctx.state === 'running') return true;
      /* 刚在用户手势里解锁、resume() 还没完成的那几百毫秒里，允许先把声音排进冻结的时间线，
         等上下文一转到 running 就会按原定时间播放（尤其 iOS 上“点抽取”同一次点击的 whoosh）。 */
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        if (nowMs() - lastGestureAt < 700) {
          try {
            var p = ctx.resume();
            if (p && typeof p.catch === 'function') p.catch(function () {});
          } catch (e) { /* noop */ }
          return true;
        }
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  function rampMaster(target, dur) {
    if (!ctx || !master) return;
    try {
      var t = ctx.currentTime;
      var d = Math.max(0.005, num(dur, 0.08));
      var g = master.gain;
      if (typeof g.cancelAndHoldAtTime === 'function') {
        g.cancelAndHoldAtTime(t);
        g.linearRampToValueAtTime(target, t + d);
      } else {
        g.cancelScheduledValues(t);
        g.setValueAtTime(Math.max(0, num(g.value, target)), t);
        g.linearRampToValueAtTime(target, t + d);
      }
    } catch (e) {
      try { master.gain.value = target; } catch (e2) {}
    }
  }

  function applyEnabled(next, persist) {
    enabled = !!next;
    if (enabled) hold = false;
    if (persist) persistEnabled(enabled);
    if (ctx && master) {
      try { rampMaster(enabled ? MASTER_ON : 0, 0.08); } catch (e) {}
      if (enabled) {
        try {
          if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
            var p = ctx.resume();
            if (p && typeof p.catch === 'function') p.catch(function () {});
          }
        } catch (e2) {}
      }
    }
  }

  function restoreFromHold() {
    hold = false;
    configureAudioSession(true);
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        var p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }
    } catch (e) {}
    if (master) rampMaster(enabled ? MASTER_ON : 0, 0.03);
  }

  function initImpl() {
    if (!stateTouched) enabled = readEnabled();
    if (inited) return;
    inited = true;
    configureAudioSession();
    try {
      var doc = win.document;
      if (doc && typeof doc.addEventListener === 'function' && !visBound) {
        visBound = true;
        doc.addEventListener('visibilitychange', function () {
          try {
            if (doc.hidden) {
              if (!hold) doStopAll();
              setSessionAmbient();
            } else {
              restoreFromHold();
            }
          } catch (e) {}
        });
      }
      /* iOS 从后台/缓存恢复页面时，重新声明一次 playback 音频会话 */
      if (win && typeof win.addEventListener === 'function' && !pageshowBound) {
        pageshowBound = true;
        win.addEventListener('pageshow', function () {
          try { configureAudioSession(true); } catch (e) {}
        });
      }
    } catch (e) {}
  }

  function unlockImpl() {
    pushLog('unlock', {});
    var wasHold = hold;
    hold = false;
    lastGestureAt = nowMs();
    configureAudioSession();
    try {
      if (ctx && ctx.state === 'closed') resetCtxRefs();
      if (!ctx) {
        var Ctor = getCtor();
        if (!Ctor) return Promise.resolve(false);
        var created = null;
        try {
          created = new Ctor();
          ctx = created;
          buildGraph();
        } catch (e) {
          try { if (created && typeof created.close === 'function') created.close(); } catch (e2) {}
          resetCtxRefs();
          return Promise.resolve(false);
        }
      } else if (wasHold && master) {
        rampMaster(enabled ? MASTER_ON : 0, 0.03);
      }

      /* 在用户手势的同一个调用栈里先播一个静音 buffer（iOS Safari / 主屏幕 App 必需） */
      primeAudio();

      var p = null;
      try {
        if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
          p = ctx.resume();
        }
      } catch (e3) { p = null; }

      if (p && typeof p.then === 'function') {
        return Promise.resolve(p).then(function () {
          try {
            if (ctx && ctx.state === 'running') primeAudio();
            return !!(ctx && ctx.state === 'running');
          } catch (e4) { return false; }
        }, function () { return false; });
      }
      return Promise.resolve(!!ctx && ctx.state === 'running');
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  function getDiagnostics() {
    var d = {
      hasContext: !!ctx,
      state: null,
      sampleRate: null,
      enabled: !!enabled,
      hold: !!hold,
      master: null,
      output: null,
      audioSession: 'unsupported',
      audioSessionTouched: !!audioSessionTouched,
      userActivation: null,
      canPlay: false,
      lastLog: []
    };
    try { if (ctx) { d.state = ctx.state; d.sampleRate = ctx.sampleRate; } } catch (e) {}
    try { if (master) d.master = Math.round(master.gain.value * 1000) / 1000; } catch (e) {}
    try { if (output) d.output = Math.round(output.gain.value * 1000) / 1000; } catch (e) {}
    try { if (win.navigator && win.navigator.audioSession) d.audioSession = String(win.navigator.audioSession.type); } catch (e) {}
    try {
      var ua = win.navigator && win.navigator.userActivation;
      if (ua) d.userActivation = { active: !!ua.isActive, hasBeenActive: !!ua.hasBeenActive };
    } catch (e) {}
    try { d.canPlay = canPlay(); } catch (e) {}
    try { d.lastLog = getAudioLog().slice(-8); } catch (e) {}
    return d;
  }

  function doStopAll() {
    hold = true;
    try { if (spin) killWhoosh(0.03); } catch (e) {}
    if (ctx && master) {
      try { rampMaster(0, 0.04); } catch (e2) {}
    }
    try {
      var t = ctx ? ctx.currentTime : 0;
      activeSources.forEach(function (src) {
        try { src.stop(t + 0.045); } catch (e3) {}
      });
    } catch (e4) {}
  }

  /* ------------------------------------------------------------
     Node helpers
     ------------------------------------------------------------ */
  function newCue(onDone) {
    var nodes = [];
    var srcs = [];
    var endedSet = new Set();
    var ended = 0;

    function finish() {
      for (var i = 0; i < nodes.length; i++) {
        try { nodes[i].disconnect(); } catch (e) {}
      }
      nodes.length = 0;
      if (typeof onDone === 'function') {
        try { onDone(); } catch (e2) {}
      }
    }

    function markEnded(s) {
      if (endedSet.has(s)) return;
      endedSet.add(s);
      ended++;
      if (ended >= srcs.length) finish();
    }

    return {
      keep: function (n) { if (n) nodes.push(n); return n; },
      src: function (s) {
        if (!s) return s;
        srcs.push(s);
        activeSources.add(s);
        s.onended = function () {
          try { s.disconnect(); } catch (e) {}
          activeSources.delete(s);
          markEnded(s);
        };
        return s;
      },
      abort: function (s) {
        if (!s) return;
        activeSources.delete(s);
        try { s.onended = null; } catch (e) {}
        try { s.disconnect(); } catch (e2) {}
        markEnded(s);
      }
    };
  }

  function startSrc(cue, src, when, stopWhen, offset) {
    if (!src) return null;
    cue.src(src);
    try {
      if (offset && offset > 0) src.start(when, offset);
      else src.start(when);
    } catch (e) {
      cue.abort(src);
      return null;
    }
    if (stopWhen != null) {
      try { src.stop(stopWhen); } catch (e2) {}
    }
    return src;
  }

  function mkGain(c, value) {
    var g = ctx.createGain();
    if (value != null) g.gain.value = value;
    c.keep(g);
    return g;
  }

  function mkFilter(c, type, freq, q) {
    var f = ctx.createBiquadFilter();
    try { f.type = type; } catch (e) {}
    if (freq != null) f.frequency.value = freq;
    if (q != null) f.Q.value = q;
    c.keep(f);
    return f;
  }

  function mkPan(c, pan) {
    if (typeof ctx.createStereoPanner !== 'function') return null;
    try {
      var p = ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      c.keep(p);
      return p;
    } catch (e) {
      return null;
    }
  }

  function connectOut(c, node, pan) {
    if (typeof pan === 'number' && pan !== 0) {
      var p = mkPan(c, pan);
      if (p) {
        node.connect(p);
        p.connect(master);
        return;
      }
    }
    node.connect(master);
  }

  function osc(c, type, freq) {
    var o = ctx.createOscillator();
    try { o.type = type || 'sine'; } catch (e) {}
    o.frequency.value = freq;
    return o;
  }

  function noiseSrc(c, loop) {
    if (!noiseBuf) return null;
    try {
      var b = ctx.createBufferSource();
      b.buffer = noiseBuf;
      b.loop = !!loop;
      return b;
    } catch (e) {
      return null;
    }
  }

  function holdParam(param, t) {
    try {
      if (typeof param.cancelAndHoldAtTime === 'function') {
        param.cancelAndHoldAtTime(t);
        return;
      }
    } catch (e) {}
    try {
      param.cancelScheduledValues(t);
      param.setValueAtTime(Math.max(SILENCE, num(param.value, SILENCE)), t);
    } catch (e2) {}
  }

  function glide(param, target, t, dur) {
    try {
      holdParam(param, t);
      param.linearRampToValueAtTime(Math.max(SILENCE, target), t + Math.max(0.005, dur));
    } catch (e) {}
  }

  function fadeExp(param, t, dur) {
    var d = Math.max(0.01, dur);
    try {
      if (typeof param.cancelAndHoldAtTime === 'function') {
        param.cancelAndHoldAtTime(t);
        param.exponentialRampToValueAtTime(0.0001, t + d);
        return;
      }
    } catch (e) {}
    try {
      param.cancelScheduledValues(t);
      var cur = Math.max(0.0002, num(param.value, 0.0002));
      param.setValueAtTime(cur, t);
      param.exponentialRampToValueAtTime(0.0001, t + d);
    } catch (e2) {}
  }

  // percussive envelope: attack linear to peak, exponential decay to floor
  function expEnv(param, t0, peak, attack, decay, floor) {
    var p = Math.max(0.00005, peak);
    var min = Math.max(0.00002, p * (floor == null ? 0.001 : floor));
    try {
      param.setValueAtTime(0.00001, t0);
      param.linearRampToValueAtTime(p, t0 + attack);
      param.exponentialRampToValueAtTime(min, t0 + attack + decay);
    } catch (e) {}
    return t0 + attack + decay;
  }

  // tiny helper for single-oscillator blips
  function blip(freq, peak, attack, decay, type, pan) {
    var t0 = ctx.currentTime;
    var c = newCue();
    var o = osc(c, type || 'sine', freq);
    var g = mkGain(c, 0);
    o.connect(g);
    connectOut(c, g, pan || 0);
    expEnv(g.gain, t0, peak, attack, decay, 0.001);
    startSrc(c, o, t0, t0 + attack + decay + 0.03);
  }

  /* ------------------------------------------------------------
     Cue: tick (card crossing during spin)
     f = 1350 + 32*min(speed,24) + 40*frac, triangle + sine
     + 4ms noise click (highpass 2500), attack 2ms, decay 38ms,
     pan alternates ±0.18
     ------------------------------------------------------------ */
  function doTick(intensity, opts) {
    if (!canPlay()) return;
    var o = opts || {};
    var speed = clamp(num(o.speed, intensity * 18), 0, 200);
    var strong = !!o.strong;
    var frac = clamp(num(o.frac, 0), 0, 1);
    var pan;
    if (typeof o.pan === 'number') {
      pan = clamp(o.pan, -1, 1);
    } else {
      pan = tickFlip > 0 ? TICK_PAN_AMOUNT : -TICK_PAN_AMOUNT;
      tickFlip = -tickFlip;
    }

    var t0 = ctx.currentTime;
    var f = 1350 + 32 * Math.min(speed, 24) + 40 * frac;
    var peak = (0.065 + 0.006 * Math.min(speed, 20)) * (strong ? 1.25 : 1);

    var c = newCue();
    var env = mkGain(c, 0);
    var tri = osc(c, 'triangle', f);
    var sin = osc(c, 'sine', f);
    var gTri = mkGain(c, 0.65);
    var gSin = mkGain(c, 0.35);
    tri.connect(gTri);
    gTri.connect(env);
    sin.connect(gSin);
    gSin.connect(env);
    connectOut(c, env, pan);
    expEnv(env.gain, t0, peak, 0.002, 0.038, 0.001);
    startSrc(c, tri, t0, t0 + 0.075);
    startSrc(c, sin, t0, t0 + 0.075);

    var nz = noiseSrc(c);
    if (nz) {
      var hp = mkFilter(c, 'highpass', 2500, 0.7);
      var ng = mkGain(c, 0);
      nz.connect(hp);
      hp.connect(ng);
      connectOut(c, ng, pan);
      expEnv(ng.gain, t0, peak * 0.5, 0.0008, 0.004, 0.001);
      startSrc(c, nz, t0, t0 + 0.022, Math.random() * 0.5);
    }
  }

  /* ------------------------------------------------------------
     Cue: whoosh (spin) - one looping voice per spin
     noise → bandpass (280→2200Hz, Q 1.1) → env → bus
     sine sub (110→170Hz) → subGain → bus; bus = opts.gain (1 / 0.8)
     ------------------------------------------------------------ */
  function killWhoosh(fade) {
    var s = spin;
    if (!s) return;
    spin = null;
    if (!ctx) return;
    var now = 0;
    try { now = ctx.currentTime; } catch (e) { return; }
    var f = clamp(num(fade, 0.03), 0.01, 0.5);
    try { glide(s.bus.gain, 0.0001, now, f); } catch (e2) {}
    if (s.noiseEnv) fadeExp(s.noiseEnv.gain, now, f);
    if (s.subGain) fadeExp(s.subGain.gain, now, f);
    var endAt = now + f + 0.012;
    if (s.noiseSrc) { try { s.noiseSrc.stop(endAt); } catch (e3) {} }
    if (s.subOsc) { try { s.subOsc.stop(endAt); } catch (e4) {} }
  }

  function doSpinStart(opts) {
    var o = opts || {};
    if (spin) killWhoosh(0.02);
    if (!canPlay()) return;

    var t0 = ctx.currentTime;
    var tA = clamp(num(o.tA, 0.6), 0.05, 2.0);
    var gainScale = clamp(num(o.gain, 1), 0, 2);

    var c = newCue(function () {
      if (spin && spin.cue === c) spin = null;
    });

    var bus = mkGain(c, gainScale);
    bus.connect(master);

    var nz = noiseSrc(c, true);
    var nf = null;
    var ne = null;
    if (nz) {
      nf = mkFilter(c, 'bandpass', 280, 1.1);
      ne = mkGain(c, 0.00001);
      nz.connect(nf);
      nf.connect(ne);
      ne.connect(bus);
      try {
        nf.frequency.setValueAtTime(280, t0);
        nf.frequency.exponentialRampToValueAtTime(2200, t0 + tA);
        nf.Q.setValueAtTime(1.1, t0);
        ne.gain.setValueAtTime(0.00001, t0);
        ne.gain.linearRampToValueAtTime(0.10, t0 + tA * 0.35);
        ne.gain.linearRampToValueAtTime(0.03, t0 + tA);
      } catch (e) {}
      // Loop runs through cruise; safety stop is overridden by stopSpin/land.
      startSrc(c, nz, t0, t0 + 20, Math.random() * 0.5);
    }

    var sub = osc(c, 'sine', 110);
    var sg = mkGain(c, 0.00001);
    sub.connect(sg);
    sg.connect(bus);
    try {
      sub.frequency.setValueAtTime(110, t0);
      sub.frequency.exponentialRampToValueAtTime(170, t0 + tA);
      sg.gain.setValueAtTime(0.00001, t0);
      sg.gain.linearRampToValueAtTime(0.07, t0 + tA * 0.35);
      sg.gain.linearRampToValueAtTime(0.03, t0 + tA);
    } catch (e2) {}
    startSrc(c, sub, t0, t0 + 20);

    spin = {
      cue: c,
      bus: bus,
      noiseSrc: nz,
      noiseFilter: nf,
      noiseEnv: ne,
      subOsc: sub,
      subGain: sg,
      t0: t0,
      tA: tA,
      gain: gainScale,
      stopping: false
    };
  }

  function doSpinUpdate(intensity) {
    if (!canPlay() || !spin || spin.stopping) return;
    var now = ctx.currentTime;
    // During acceleration the scheduled 280→2200Hz sweep owns the voice.
    if (now - spin.t0 < spin.tA) return;
    var i = clamp(num(intensity, 0), 0, 1);
    var freq = 280 + (2200 - 280) * i;
    var nGain = 0.03 + 0.07 * i;
    var sGain = 0.03 + 0.02 * i;
    if (spin.noiseFilter) glide(spin.noiseFilter.frequency, freq, now, 0.06);
    if (spin.noiseEnv) glide(spin.noiseEnv.gain, nGain, now, 0.06);
    if (spin.subGain) glide(spin.subGain.gain, sGain, now, 0.08);
  }

  function doSpinStop(opts) {
    var o = opts || {};
    var durMs = clamp(num(o.dur, 420), 20, 3000);
    var stopGain = clamp(num(o.gain, 1), 0, 2);
    if (!spin) return;
    if (!canPlay()) {
      killWhoosh(0.02);
      return;
    }

    var s = spin;
    var dur = durMs / 1000;
    var isSkip = durMs <= 200;
    var now = ctx.currentTime;
    s.stopping = true;

    try { glide(s.bus.gain, s.gain * stopGain, now, 0.03); } catch (e) {}

    if (s.noiseFilter) {
      var f = s.noiseFilter.frequency;
      var fTarget = isSkip ? 320 : 260;
      var cur = 2200;
      try { cur = num(f.value, 2200); } catch (e2) {}
      var fStart = Math.max(fTarget + 1, Math.min(cur, isSkip ? 1500 : 1900));
      try {
        holdParam(f, now);
        f.setValueAtTime(fStart, now);
        f.exponentialRampToValueAtTime(fTarget, now + dur);
      } catch (e3) {}
      try {
        holdParam(s.noiseFilter.Q, now);
        s.noiseFilter.Q.linearRampToValueAtTime(1.3, now + Math.min(dur, 0.25));
      } catch (e4) {}
    }
    if (s.noiseEnv) fadeExp(s.noiseEnv.gain, now, dur);
    if (s.subGain) fadeExp(s.subGain.gain, now, dur * 0.85);
    if (s.subOsc) {
      try {
        holdParam(s.subOsc.frequency, now);
        s.subOsc.frequency.exponentialRampToValueAtTime(isSkip ? 95 : 105, now + dur);
      } catch (e5) {}
    }

    var endAt = now + dur + 0.03;
    if (s.noiseSrc) { try { s.noiseSrc.stop(endAt); } catch (e6) {} }
    if (s.subOsc) { try { s.subOsc.stop(endAt); } catch (e7) {} }

    if (isSkip) {
      // small click replaces the regular deceleration tail
      var c2 = newCue();
      var nz = noiseSrc(c2);
      var level = 0.05 * stopGain * s.gain;
      if (nz) {
        var hp = mkFilter(c2, 'highpass', 1800, 0.7);
        var g = mkGain(c2, 0);
        nz.connect(hp);
        hp.connect(g);
        connectOut(c2, g, 0);
        expEnv(g.gain, now, level, 0.001, 0.010, 0.001);
        startSrc(c2, nz, now, now + 0.03, Math.random() * 0.4);
      }
    }
  }

  /* ------------------------------------------------------------
     Cue: land chime
     C pentatonic by hue; pickIndex raises one pentatonic step
     (max +2 steps, wrapping up an octave); fifth +55ms; 2f shimmer;
     lowpass 5200Hz; attack 6ms; decay -60dB 620ms / 480ms; peak 0.14
     ------------------------------------------------------------ */
  function doLand(opts) {
    var o = opts || {};
    var hue = clamp(num(o.hue, 30), 0, 360);
    var pickIndex = Math.max(0, Math.floor(num(o.pickIndex, 0)));

    // natural landing, skip landing and reduced-motion landing all end the whoosh here
    if (spin) killWhoosh(0.06);
    if (!canPlay()) return;

    var t0 = ctx.currentTime;
    var baseIdx = Math.floor((((hue % 360) + 360) % 360) / 72) % 5;
    var step = Math.min(pickIndex, 2);
    var noteIdx = baseIdx + step;
    var octave = Math.floor(noteIdx / 5);
    var f = PENTATONIC[noteIdx % 5] * Math.pow(2, octave);

    var c = newCue();
    var lp = mkFilter(c, 'lowpass', 5200, 0.7);
    lp.connect(master);

    function voice(startT, freq, peak, attack, decay) {
      var v = osc(c, 'sine', freq);
      var g = mkGain(c, 0);
      v.connect(g);
      g.connect(lp);
      expEnv(g.gain, startT, peak, attack, decay, 0.001);
      startSrc(c, v, startT, startT + attack + decay + 0.03);
    }

    voice(t0, f, 0.19, 0.006, 0.62);              // note
    voice(t0 + 0.055, f * 1.5, 0.19, 0.006, 0.48); // perfect fifth, +55ms
    voice(t0, f * 2, 0.035, 0.006, 0.62);          // 2f shimmer
  }

  /* ------------------------------------------------------------
     Cue: collect (chip inserted into tray)
     sine 660→990Hz over 70ms, pitch × (1 + 0.06*j); attack 3ms,
     decay 90ms; gain 0.08; 3kHz bandpass noise burst 12ms
     ------------------------------------------------------------ */
  function doCollect(j) {
    if (!canPlay()) return;
    var jj = clamp(Math.floor(num(j, 0)), 0, 12);
    var t0 = ctx.currentTime;
    var pitch = 1 + 0.06 * jj;

    var c = newCue();
    var o = osc(c, 'sine', 660 * pitch);
    var g = mkGain(c, 0);
    o.connect(g);
    connectOut(c, g, 0);
    try {
      o.frequency.setValueAtTime(660 * pitch, t0);
      o.frequency.exponentialRampToValueAtTime(990 * pitch, t0 + 0.07);
      // attack 3ms → hold through the upward chirp → 90ms exponential decay
      g.gain.setValueAtTime(0.00001, t0);
      g.gain.linearRampToValueAtTime(0.105, t0 + 0.003);
      g.gain.setValueAtTime(0.105, t0 + 0.055);
      g.gain.exponentialRampToValueAtTime(0.00008, t0 + 0.145);
    } catch (e) {}
    startSrc(c, o, t0, t0 + 0.18);

    var nz = noiseSrc(c);
    if (nz) {
      var bp = mkFilter(c, 'bandpass', 3000, 1.4);
      var ng = mkGain(c, 0);
      nz.connect(bp);
      bp.connect(ng);
      connectOut(c, ng, 0);
      expEnv(ng.gain, t0, 0.055, 0.001, 0.012, 0.001);
      startSrc(c, nz, t0, t0 + 0.036, Math.random() * 0.5);
    }
  }

  /* ------------------------------------------------------------
     Cue: error - two sines 220Hz + 233Hz (beating), 70ms each,
     50ms gap; gentle, not a buzzer; gain 0.07
     ------------------------------------------------------------ */
  function doError() {
    if (!canPlay()) return;
    var t0 = ctx.currentTime;
    var c = newCue();
    var lp = mkFilter(c, 'lowpass', 950, 0.7);
    lp.connect(master);

    function pulse(t) {
      var o1 = osc(c, 'sine', 220);
      var o2 = osc(c, 'sine', 233);
      var g = mkGain(c, 0);
      o1.connect(g);
      o2.connect(g);
      g.connect(lp);
      try {
        g.gain.setValueAtTime(0.00001, t);
        g.gain.linearRampToValueAtTime(0.09, t + 0.008);
        g.gain.setValueAtTime(0.09, t + 0.054);
        g.gain.linearRampToValueAtTime(0.00001, t + 0.07);
      } catch (e) {}
      startSrc(c, o1, t, t + 0.10);
      startSrc(c, o2, t, t + 0.10);
    }

    pulse(t0);
    pulse(t0 + 0.12); // 70ms tone + 50ms gap
  }

  /* ------------------------------------------------------------
     Cue: ui variants
     ------------------------------------------------------------ */
  function uiTap() {
    var t0 = ctx.currentTime;
    var c = newCue();
    // 240Hz muted thump
    var o1 = osc(c, 'sine', 240);
    var g1 = mkGain(c, 0);
    o1.connect(g1);
    connectOut(c, g1, 0);
    expEnv(g1.gain, t0, 0.065, 0.002, 0.05, 0.001);
    startSrc(c, o1, t0, t0 + 0.085);
    // 900Hz short blip
    var o2 = osc(c, 'sine', 900);
    var g2 = mkGain(c, 0);
    o2.connect(g2);
    connectOut(c, g2, 0);
    expEnv(g2.gain, t0, 0.036, 0.0012, 0.022, 0.001);
    startSrc(c, o2, t0, t0 + 0.055);
  }

  function uiNav(dir) {
    var right = !(dir === -1 || dir === '-1' || dir === 'prev' || dir === 'left' || dir === 'l');
    blip(right ? 1100 : 980, 0.046, 0.001, 0.022);
  }

  function uiSnap(strength) {
    var s = clamp(num(strength, 0.5), 0, 1);
    var gain = 0.04 + 0.05 * s;
    var t0 = ctx.currentTime;
    var c = newCue();
    var o = osc(c, 'sine', 320);
    var g = mkGain(c, 0);
    o.connect(g);
    connectOut(c, g, 0);
    expEnv(g.gain, t0, gain, 0.002, 0.045, 0.001);
    startSrc(c, o, t0, t0 + 0.085);

    var nz = noiseSrc(c);
    if (nz) {
      var hp = mkFilter(c, 'highpass', 1600, 0.7);
      var ng = mkGain(c, 0);
      nz.connect(hp);
      hp.connect(ng);
      connectOut(c, ng, 0);
      expEnv(ng.gain, t0, gain * 0.5, 0.001, 0.006, 0.001);
      startSrc(c, nz, t0, t0 + 0.026, Math.random() * 0.5);
    }
  }

  function uiToggle(on) {
    var f0 = on ? 600 : 900;
    var f1 = on ? 900 : 600;
    var t0 = ctx.currentTime;
    var c = newCue();
    var o = osc(c, 'sine', f0);
    var g = mkGain(c, 0);
    o.connect(g);
    connectOut(c, g, 0);
    try {
      o.frequency.setValueAtTime(f0, t0);
      o.frequency.exponentialRampToValueAtTime(f1, t0 + 0.07);
      g.gain.setValueAtTime(0.00001, t0);
      g.gain.linearRampToValueAtTime(0.065, t0 + 0.002);
      g.gain.setValueAtTime(0.065, t0 + 0.05);
      g.gain.linearRampToValueAtTime(0.00001, t0 + 0.085);
    } catch (e) {}
    startSrc(c, o, t0, t0 + 0.11);
  }

  function uiRemove() {
    var t0 = ctx.currentTime;
    var c = newCue();
    var o = osc(c, 'sine', 700);
    var g = mkGain(c, 0);
    o.connect(g);
    connectOut(c, g, 0);
    try {
      o.frequency.setValueAtTime(700, t0);
      o.frequency.exponentialRampToValueAtTime(420, t0 + 0.08);
      g.gain.setValueAtTime(0.00001, t0);
      g.gain.linearRampToValueAtTime(0.05, t0 + 0.002);
      g.gain.setValueAtTime(0.05, t0 + 0.055);
      g.gain.linearRampToValueAtTime(0.00001, t0 + 0.095);
    } catch (e) {}
    startSrc(c, o, t0, t0 + 0.12);
  }

  function uiClear() {
    var t0 = ctx.currentTime;
    var c = newCue();
    var freqs = [800, 680, 560];
    for (var i = 0; i < freqs.length; i++) {
      var t = t0 + i * 0.025;
      var o = osc(c, 'sine', freqs[i]);
      var g = mkGain(c, 0);
      o.connect(g);
      connectOut(c, g, 0);
      expEnv(g.gain, t, 0.04, 0.0015, 0.038, 0.001);
      startSrc(c, o, t, t + 0.075);
    }
  }

  function uiSheet(open) {
    var dur = open ? 0.24 : 0.18;
    var peakNoise = open ? 0.03 : 0.025;
    var peakSine = open ? 0.02 : 0.016;
    var fFrom = open ? 400 : 1400;
    var fTo = open ? 1400 : 400;
    var sFrom = open ? 180 : 260;
    var sTo = open ? 260 : 180;
    var t0 = ctx.currentTime;
    var c = newCue();

    var nz = noiseSrc(c);
    if (nz) {
      var bp = mkFilter(c, 'bandpass', fFrom, 0.8);
      var ng = mkGain(c, 0);
      nz.connect(bp);
      bp.connect(ng);
      connectOut(c, ng, 0);
      try {
        bp.frequency.setValueAtTime(fFrom, t0);
        bp.frequency.exponentialRampToValueAtTime(fTo, t0 + dur);
        ng.gain.setValueAtTime(0.00001, t0);
        ng.gain.linearRampToValueAtTime(peakNoise, t0 + dur * 0.42);
        ng.gain.exponentialRampToValueAtTime(0.00002, t0 + dur);
      } catch (e) {}
      startSrc(c, nz, t0, t0 + dur + 0.04, Math.random() * 0.5);
    }

    var o = osc(c, 'sine', sFrom);
    var g = mkGain(c, 0);
    o.connect(g);
    connectOut(c, g, 0);
    try {
      o.frequency.setValueAtTime(sFrom, t0);
      o.frequency.exponentialRampToValueAtTime(sTo, t0 + dur);
      g.gain.setValueAtTime(0.00001, t0);
      g.gain.linearRampToValueAtTime(peakSine, t0 + dur * 0.4);
      g.gain.exponentialRampToValueAtTime(0.00002, t0 + dur);
    } catch (e2) {}
    startSrc(c, o, t0, t0 + dur + 0.04);
  }

  function doUi(kind, opts) {
    if (!canPlay()) return;
    var o = opts && typeof opts === 'object' ? opts : {};
    switch (kind) {
      case 'tap': uiTap(); break;
      case 'nav': uiNav(o.dir); break;
      case 'snap': uiSnap(o.strength); break;
      case 'segment': blip(1800, 0.04, 0.001, 0.018); break;
      case 'toggle': uiToggle(!!o.on); break;
      case 'remove': uiRemove(); break;
      case 'clear': uiClear(); break;
      case 'sheetOpen': uiSheet(true); break;
      case 'sheetClose': uiSheet(false); break;
      case 'toast': blip(740, 0.03, 0.002, 0.03); break;
      case 'idleTick': blip(900, 0.015, 0.002, 0.024); break;
      default: break;
    }
  }

  /* ------------------------------------------------------------
     Public wrappers (log every call, never throw)
     ------------------------------------------------------------ */
  function init() {
    pushLog('init', {});
    try { initImpl(); } catch (e) {}
  }

  function unlock() {
    try { return unlockImpl(); } catch (e) { return Promise.resolve(false); }
  }

  function setEnabled(on) {
    var next = !!on;
    stateTouched = true;
    try { applyEnabled(next, true); } catch (e) {}
    pushLog('setEnabled', { on: next });
    return next;
  }

  function isEnabled() {
    return !!enabled;
  }

  function toggle() {
    var next = !enabled;
    stateTouched = true;
    try { applyEnabled(next, true); } catch (e) {}
    pushLog('toggle', { on: next });
    return next;
  }

  function toggleClick(on) {
    var state = !!on;
    pushLog('ui', { kind: 'toggle', opts: { on: state } });
    try { doUi('toggle', { on: state }); } catch (e) {}
  }

  function ui(kind, opts) {
    var k = typeof kind === 'string' ? kind : (kind == null ? '' : String(kind));
    var o = opts && typeof opts === 'object' ? opts : {};
    var norm;
    if (k === 'toggle') {
      norm = { on: typeof opts === 'boolean' ? opts : !!o.on };
    } else if (k === 'nav') {
      var d = o.dir;
      var right = !(d === -1 || d === '-1' || d === 'prev' || d === 'left' || d === 'l');
      norm = { dir: right ? 1 : -1 };
    } else if (k === 'snap') {
      norm = { strength: clamp(num(o.strength, 0.5), 0, 1) };
    } else {
      norm = clonePlain(o, 0);
    }
    pushLog('ui', { kind: k, opts: norm });
    try { doUi(k, norm || o); } catch (e) {}
  }

  function tick(intensity, opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    var inten = clamp(num(intensity, 0), 0, 1);
    var speed = clamp(num(o.speed, inten * 18), 0, 200);
    var strong = !!o.strong;
    var frac = clamp(num(o.frac, 0), 0, 1);
    var args = { intensity: r3(inten), speed: r3(speed), strong: strong, frac: r3(frac) };
    if (typeof o.pan === 'number') args.pan = r3(clamp(o.pan, -1, 1));
    pushLog('tick', args);
    try { doTick(inten, o); } catch (e) {}
  }

  function startSpin(opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    var tA = clamp(num(o.tA, 0.6), 0.05, 2.0);
    var gain = clamp(num(o.gain, 1), 0, 2);
    pushLog('startSpin', { tA: r3(tA), gain: r3(gain) });
    try { doSpinStart({ tA: tA, gain: gain }); } catch (e) {}
  }

  function updateSpin(intensity) {
    var i = clamp(num(intensity, 0), 0, 1);
    pushLog('updateSpin', { intensity: r3(i) });
    try { doSpinUpdate(i); } catch (e) {}
  }

  function stopSpin(opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    var dur = clamp(num(o.dur, 420), 20, 3000);
    var gain = clamp(num(o.gain, 1), 0, 2);
    pushLog('stopSpin', { dur: Math.round(dur), gain: r3(gain) });
    try { doSpinStop({ dur: dur, gain: gain }); } catch (e) {}
  }

  function land(opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    var hue = clamp(num(o.hue, 30), 0, 360);
    var pickIndex = Math.max(0, Math.floor(num(o.pickIndex, 0)));
    pushLog('land', { hue: r3(hue), pickIndex: pickIndex });
    try { doLand({ hue: hue, pickIndex: pickIndex }); } catch (e) {}
  }

  function collect(j) {
    var raw = (j && typeof j === 'object') ? j.j : j;
    var jj = clamp(Math.floor(num(raw, 0)), 0, 12);
    pushLog('collect', { j: jj });
    try { doCollect(jj); } catch (e) {}
  }

  function error() {
    pushLog('error', {});
    try { doError(); } catch (e) {}
  }

  function stopAll() {
    pushLog('stopAll', {});
    try { doStopAll(); } catch (e) {}
  }

  /* ------------------------------------------------------------
     play(name, opts) - generic entry; unknown names are ignored
     ------------------------------------------------------------ */
  function dispatchPlay(name, opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    switch (name) {
      case 'tap':
      case 'segment':
      case 'remove':
      case 'clear':
      case 'toast':
      case 'idleTick':
        doUi(name, o);
        return;
      case 'nav':
        doUi('nav', { dir: o.dir });
        return;
      case 'snap':
        doUi('snap', { strength: o.strength });
        return;
      case 'toggle':
        doUi('toggle', { on: typeof opts === 'boolean' ? opts : !!o.on });
        return;
      case 'toggleClick':
        doUi('toggle', { on: typeof opts === 'boolean' ? opts : !!o.on });
        return;
      case 'ui': {
        var k = typeof opts === 'string' ? opts : (o.kind || '');
        if (typeof k === 'string' && k) doUi(k, o);
        return;
      }
      case 'tick':
        if (typeof opts === 'number') doTick(clamp(opts, 0, 1), {});
        else doTick(clamp(num(o.intensity, 0), 0, 1), o);
        return;
      case 'startSpin':
      case 'spin':
      case 'whooshUp':
        doSpinStart({ tA: o.tA, gain: o.gain });
        return;
      case 'whoosh':
        if (o.dir === 'down') doSpinStop(o);
        else doSpinStart(o);
        return;
      case 'updateSpin':
        doSpinUpdate(typeof opts === 'number' ? opts : o.intensity);
        return;
      case 'stopSpin':
      case 'whooshDown':
        doSpinStop(o);
        return;
      case 'land':
      case 'chime':
        doLand({ hue: o.hue, pickIndex: o.pickIndex });
        return;
      case 'collect':
        doCollect(typeof opts === 'number' ? opts : (o.j != null ? o.j : o.index));
        return;
      case 'error':
        doError();
        return;
      default:
        return;
    }
  }

  function play(name, opts) {
    var n = typeof name === 'string' ? name : (name == null ? '' : String(name));
    pushLog('play', { name: n, opts: clonePlain(opts == null ? null : opts, 0) });
    try { dispatchPlay(n, opts); } catch (e) {}
  }

  /* ------------------------------------------------------------
     Public API - window.LuckyAudio (DESIGN.md §7.1)
     ------------------------------------------------------------ */
  var api = {
    init: init,
    unlock: unlock,
    setEnabled: setEnabled,
    isEnabled: isEnabled,
    toggle: toggle,
    play: play,
    ui: ui,
    toggleClick: toggleClick,
    tick: tick,
    startSpin: startSpin,
    updateSpin: updateSpin,
    stopSpin: stopSpin,
    land: land,
    collect: collect,
    error: error,
    stopAll: stopAll,
    getAudioLog: getAudioLog,
    getDiagnostics: getDiagnostics
  };

  try {
    win.LuckyAudio = api;
  } catch (e) {}
})(typeof window !== 'undefined' ? window : this);
