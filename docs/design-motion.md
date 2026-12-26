# Lucky Flow「幸运封面」— Motion & Interaction Spec

Status: implementation-ready. Owner: motion / interaction engineer.
Audience: `js/app.js`, `js/audio.js`, `css/app.css`, `css/liquid-glass.css` implementers and QA.

All values in this document are final unless marked **[tunable]** (safe to adjust ±15% without changing structure).
Easing tokens are shared with `css/liquid-glass.css` — do not fork them.

```
--ease-out:      cubic-bezier(0.23, 1, 0.32, 1);      /* enter / release / settle */
--ease-in-out:   cubic-bezier(0.77, 0, 0.175, 1);     /* on-screen moves, idle advance */
--ease-drawer:   cubic-bezier(0.32, 0.72, 0, 1);      /* sheets / anchored panels in */
--ease-exit:     cubic-bezier(0.3, 0, 0.8, 0.15);     /* sheets out (accelerating) */
--ease-hover:    cubic-bezier(0.25, 0.1, 0.25, 1);    /* color / opacity / sheen */
--ease-swift:    cubic-bezier(0.22, 1, 0.36, 1);      /* fly clone, light sweep */
```

Timing tokens: `--t-press: 140ms`, `--t-ui: 180ms`, `--t-toast: 260ms`, `--t-sheet: 420ms`, `--t-sheet-out: 260ms`, `--t-ambient: 900ms`.

---

## 0. DOM contract & state machine

Every selector below is the contract between `app.js` (logic + motion), `liquid-glass.css` (materials), `app.css` (layout + motion classes). If an implementer renames one, they must rename it everywhere and in `window.__lucky`.

```html
<body data-state="boot" data-sheet-open="false" data-reduced-motion="false">
  <div id="app">
    <div id="ambient" aria-hidden="true">
      <div class="ambient__layer ambient__layer--a"></div>
      <div class="ambient__layer ambient__layer--b"></div>
      <div class="ambient__glow"></div>
    </div>
    <div id="grain" aria-hidden="true"></div>
    <div id="vignette" aria-hidden="true"></div>

    <header class="glass glass--pill header">
      <div id="brand">Lucky Flow <span class="brand__cn">幸运封面</span></div>
      <div class="header__actions">
        <button id="btnSound" class="glass-btn" aria-pressed="true" aria-label="音效"></button>
        <button id="btnLibrary" class="glass-btn" aria-haspopup="dialog" aria-controls="sheetLibrary"></button>
      </div>
    </header>

    <main id="stage" tabindex="0" role="application"
          aria-label="封面轮播，左右方向键浏览，空格或回车抽取">
      <div id="carousel"><!-- 9 pooled .cf-card, built by JS --></div>
      <div id="halo" aria-hidden="true"></div>
      <button id="btnPrev" class="glass-btn stage-arrow" aria-label="上一张"></button>
      <button id="btnNext" class="glass-btn stage-arrow" aria-label="下一张"></button>
    </main>

    <div id="flyLayer" aria-hidden="true"></div>

    <section id="trayDock" class="glass glass--tray" aria-label="抽取结果">
      <div id="trayHead">
        <span id="trayTitle">本轮结果</span>
        <span id="trayCount" aria-live="polite">0</span>
        <button id="btnClearTray" class="glass-btn glass-btn--sm">清空</button>
      </div>
      <div id="tray"><div id="trayList"></div></div>
    </section>

    <nav id="dock" class="glass glass--dock" aria-label="抽取控制">
      <div id="segCount" role="radiogroup" aria-label="抽取数量">
        <span class="seg-thumb" aria-hidden="true"></span>
        <button role="radio" data-count="1" aria-checked="true">1 张</button>
        <button role="radio" data-count="3" aria-checked="false">3 张</button>
        <button role="radio" data-count="5" aria-checked="false">5 张</button>
      </div>
      <div id="toggleNoRepeat" role="switch" aria-checked="true" tabindex="0">
        <span class="toggle__label">不重复</span><span class="toggle__track"><span class="toggle__knob"></span></span>
      </div>
      <button id="btnDraw" class="draw-btn">
        <span class="draw-btn__label">抽取</span>
        <span class="draw-btn__hint">轻点跳过</span>
      </button>
    </nav>

    <div id="sheetLibrary" role="dialog" aria-modal="true" aria-labelledby="sheetTitle" hidden>
      <div id="sheetScrim"></div>
      <div id="sheetPanel" class="glass glass--sheet">
        <header id="sheetHead"><h2 id="sheetTitle">图片库</h2>
          <button id="btnSheetClose" class="glass-btn glass-btn--sm" aria-label="关闭"></button></header>
        <div id="sheetBody"><!-- library.js renders: add button, sample grid, user grid --></div>
      </div>
    </div>

    <div id="toastRegion" role="status" aria-live="polite"></div>
    <div id="dropOverlay" aria-hidden="true"><div class="drop-overlay__card">松开即可加入图片库</div></div>
    <div id="srLive" class="sr-only" aria-live="polite"></div>
  </div>
</body>
```

Pooled card structure (built once by `app.js`, updated by index):

```html
<article class="cf-card" data-slot="0..8" aria-hidden="true">
  <div class="cf-card__media">
    <img class="cf-card__img" alt="" draggable="false" decoding="async">
    <div class="cf-card__gloss" aria-hidden="true"></div>
    <div class="cf-card__sheen" aria-hidden="true"></div>
  </div>
  <div class="cf-card__reflection" aria-hidden="true"><img draggable="false" alt=""></div>
</article>
```

Motion classes (toggled by `app.js`, styled by CSS):
`is-dragging` on `#stage`; `is-spinning` on `body` and `#btnDraw`; `is-landed` on the landed `.cf-card`; `is-lit` on `#btnDraw`; `is-lite` on `<html>`; `is-visible` on `#dropOverlay`; `is-open` on `#sheetLibrary`; `.tray-chip--enter` on a newly inserted chip; `.toast--in` / `.toast--out`.

`body[data-state]` values: `boot` → `idle` ⇄ `autoAdvance` → `dragging` → `settling` → (back to `idle`) ; `idle` → `spinning` → `landing` → `collecting` → (`spinning` if more picks, else `idle`). Sheet open is orthogonal (`data-sheet-open="true"`, pauses idle). Reduced-motion draw uses `spinning` with a `.is-reduced` flag so QA sees the same state names.

**Single rAF loop rule.** `app.js` owns exactly one `requestAnimationFrame` loop (`tick(now)`). It advances: idle timer → active tween (auto / drag-settle / spin / skip / landing bounce) → applies transforms to the 9 pooled cards → fires audio cues for that frame. CSS handles only discrete micro-interactions (button press, hover, toast, chip pop, toggle). Loop stops entirely on `document.hidden` and resumes with `dt` clamped to 50 ms.

---

## 1. Carousel model

### 1.1 State

```js
N          // photo count, from LuckyLibrary.getPhotos()
pos        // float, continuous position in "cards". Card i is centered when pos === i (mod N).
           // Advancing forward = pos increases. No bounds (infinite wrap).
facing     // 'desktop' | 'mobile' from matchMedia('(min-width: 900px)'); recomputed on resize
speed      // signed cards/sec, measured this frame = (pos - prevPos) / dt (for blur, ticks, glow)
```

Math helpers (copy verbatim):

```js
const mod = (a, n) => ((a % n) + n) % n;
const wrapDelta = (x, N) => mod(x + N / 2, N) - N / 2;   // result in [-N/2, N/2)
```

`d = wrapDelta(pos - idx, N)`: `d = 0` is center. `d > 0` means the card sits to the LEFT of center (about to leave); `d < 0` means the card sits to the RIGHT (about to enter). Forward advance moves cards from right to left.

### 1.2 Geometry tokens

| Token | Desktop (1440×900, ≥ 900 px wide) | Mobile (390×844, < 900 px wide) |
| --- | --- | --- |
| Card size `S` | `clamp(220px, min(23.6vw, 38vh), 340px)` → **340 px** at 1440×900 | `min(68vw, 300px)` → **265.2 px** at 390 |
| Base pitch `g` | `0.585 * S` → **198.9 px** | `0.38 * S` → **100.8 px** |
| Compression `c` | `0.03` | `0.045` |
| Max rotateY `θmax` | `88°` | `84°` |
| RotateY decay `λ` | `0.45` | `0.42` |
| Recede step `zStep` | `62 px` | `52 px` |
| Perspective `P` | `1100 px` (origin `50% 46%`) | `900 px` (origin `50% 44%`) |
| Visible half-window `W` | `3.5` (7 cards) | `2.5` (5 cards) |
| Pool size | `min(9, N)`, slot offsets `k = -4..+4` | same pool (9) so resize needs no rebuild |
| Reflection opacity | `0.30` | `0.22` |

On widths between 900 and 1100 px the desktop formula shrinks naturally via `vw`. Mobile at 390: `S = 265.2`, pitch `g = 100.8`.

### 1.3 Per-card transform (pure function of `d`)

Let `u = |d|`, `sgn = d < 0 ? -1 : 1` (0 when `d === 0`).

```
x(u)      = sgn * g * (u - c * u * u)                  // px, gentle compression: gaps 0.97g, 0.91g, 0.85g, 0.79g for |d|=1..4
rot(u)    = sgn * θmax * (1 - λ^u)                      // deg, sign(d); left card +, right card −
scale(u)  = 1 - 0.15 * u^0.9                            // 1, 0.85, 0.72, 0.61, 0.52
z(u)      = -zStep * u                                  // px, recede into screen
opacity(u)= clamp(1 - 0.10 * u - 0.06 * max(0, u - 1), 0.55, 1)
bright(u) = clamp(1 - 0.28 * min(u, 2.5), 0.55, 1)      // CSS filter brightness
zIndex(d) = Math.floor(100 - 10 * u) - (d < 0 ? 1 : 0)   // 100; left card 90 / right card 89, etc. (left wins ties)
```

Edge fade near the window boundary (so cards do not pop out):

```
edge(u)  = 1 - smoothstep(W - 0.45, W, u)              // smoothstep(a,b,t)=t*t*(3-2t) clamped
visible  = edge(u) > 0.001
finalOpacity = opacity(u) * edge(u) * (spinning ? 1 : 1)
```

Apply on `.cf-card` (the element itself — never on a parent, never via CSS variables):

```js
if (!visible) { el.style.visibility = 'hidden'; el.dataset.visible = '0'; return; }
el.style.visibility = 'visible'; el.dataset.visible = '1';
if (card._z !== zIndex(d)) { card._z = zIndex(d); el.style.zIndex = card._z; }
el.style.opacity = finalOpacity.toFixed(3);
el.style.transform =
  `translate3d(${x.toFixed(2)}px, 0px, ${z.toFixed(2)}px) ` +
  `rotateY(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
el.style.filter = `brightness(${bright.toFixed(3)})${blurPx > 0.05 ? ` blur(${blurPx.toFixed(2)}px)` : ''}`;
```

Note on rotateY sign: the left neighbour (`d > 0`) rotates positively, so its outer (left) edge comes forward and its inner edge tucks behind the center card; the right neighbour (`d < 0`) mirrors this. This, plus `translateZ(-zStep*u)` and `perspective`, produces the classic Cover Flow fan.

`transform-origin: 50% 50%` on `.cf-card`. `#carousel` is `position: absolute; inset: 0; transform-style: flat` (flat! depth comes from `perspective` on `#stage`, so `z-index` and `opacity` stack reliably across browsers). `#stage { perspective: P; perspective-origin: ... }`.

Verification numbers at 1440×900 (`S = 339.8`, `g = 198.81`; computed, not hand-rounded):

| d | x (px) | rotY | scale | z | opacity × edge | brightness | zIndex |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 0° | 1.000 | 0 | 1.000 | 1.000 | 100 |
| ±1 | ±192.8 | ±48.4° | 0.850 | −62 | 0.900 | 0.720 | 90 / 89 |
| ±2 | ±373.8 | ±70.2° | 0.720 | −124 | 0.740 | 0.550 | 80 / 79 |
| ±3 | ±542.7 | ±80.0° | 0.597 | −186 | 0.580 | 0.550 | 70 / 69 |
| ±4 | ±699.8 | ±84.4° | 0.478 | −248 | edge = 0 → hidden | 0.550 | 60 / 59 |

7 cards visible (`d = -3..+3`). The `d = ±3` cards (centers at ±543 px, projected half-width ≈ `0.5 * 339.8 * 0.597 * cos(80°) * perspective ≈ 110 px`) reach x ≈ ±653 px — fully inside 720 px, so the outer pair hangs cleanly at the edges. `d = ±4` centers sit at ±700 px and fade out via `edge` before becoming visible; they only exist as pool slots for continuity.

At 390×844 (`S = 265.2`, `g = 100.78`): `d=±1` → x = ±96.2 px, rotY ±48.7°, scale 0.85, z −52; `d=±2` → x = ±183.4 px, rotY ±69.2°, scale 0.72, z −104; `|d| ≥ 2.5` hidden (edge fade from 2.05 to 2.5). Center card spans −132.6..+132.6. The ±1 card's outer edge reaches ≈ 96 + 132.6*0.85*cos(48.7°)*≈0.94 ≈ 166 px (peeks ~33 px beside center); the ±2 card's outer edge reaches ≈ 183 + 132.6*0.72*cos(69.2°)*0.94 ≈ 215 px and its inner edge is hidden behind center → a ~60 px sliver on each side. 5 cards visible.

### 1.4 Pool mapping & recycling

```js
const H = 4; // 9 slots: k = -4..+4
function layoutPool() {
  const base = Math.round(pos);
  const used = new Set();
  for (let k = -H; k <= H; k++) {
    const slot = k + H;
    const idx = mod(base + k, N);
    const c = slotEls[slot];
    if (used.has(idx)) { c.el.style.visibility = 'hidden'; continue; } // N < 9 duplicates
    used.add(idx);
    if (c.idx !== idx) bindSlot(c, idx);   // swap img.src / reflection src from pre-decoded library entries
    placeCard(c, idx);                     // computes d, applies everything above
  }
}
```

- `bindSlot` sets `img.src = photo.thumbSrc || photo.src`, `reflection img.src = same`, `data-index`, `aria-label` (when card is center, the live region `#srLive` announces `已到第 n 张：${photo.name}` on settle only).
- Images are decoded once by `library.js` (`img.decode()`); swapping `src` between decoded bitmaps does not flash.
- Keep DOM as 9 cards regardless of `N`; when `N < 9` hide duplicate slots.

### 1.5 Reflection (iPod gloss floor)

No cross-browser box-reflect. Each card carries a mirrored `<img>` clone:

```css
.cf-card__media { position: relative; border-radius: var(--r-card, 28px); overflow: hidden;
                  transform: translateZ(0); /* own layer for bounce scale + sheen */ }
.cf-card__reflection {
  position: absolute; left: 0; right: 0; top: calc(100% + 10px);
  height: 42%; overflow: hidden; pointer-events: none;
  transform: scaleY(-1); transform-origin: 50% 50%;
  opacity: var(--refl-opacity, 0.30);
  filter: blur(1px) saturate(1.1);
  -webkit-mask-image: linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.35) 45%, transparent 82%);
          mask-image: linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.35) 45%, transparent 82%);
}
.cf-card__reflection img { width: 100%; height: auto; display: block; transform: translateY(-58%); border-radius: 28px; }
```

Because the reflection lives inside `.cf-card`, it inherits the card's opacity, 3D rotation and scale, so it fans with the card. The reflected image is translated up so the card's bottom edge meets the reflection's faded top. On `is-lite` or reduced transparency, set `--refl-opacity: 0` (reflection hidden).

`.cf-card` structure heights: reserve stage box height `S * 1.56` (desktop 530 px, mobile 414 px) centered in `#stage` via flex; the pool cards are absolutely positioned at `left: 50%; top: 50%; margin: -S/2 0 0 -S/2; width: S; height: S`.

### 1.6 Motion blur (spin only)

Computed each frame from `|speed|` (cards/sec, see §3.5) and applied to every card whose centre is near the viewport, plus a stage-level streak:

```js
const v = Math.abs(speed);
const spinBlur = state === 'spinning'
  ? clamp((v - 2.5) * 0.42, 0, 6.0) * (isLite ? 0.55 : 1)   // px
  : 0;
// per card: stretch along travel axis, strongest at center
el.style.transform = `translate3d(${x}px,0,${z}px) rotateY(${rot}deg) scale(${scale}) scaleX(${1 + 0.022 * spinBlur})`;
el.style.filter = `brightness(${bright})${spinBlur > 0.1 ? ` blur(${(spinBlur * (1 - 0.35 * Math.min(1, u / 2))).toFixed(2)}px)` : ''}`;
```

`#stage::after` (`.stage-streaks`) is a horizontal band of two soft translucent gradient streaks (top and bottom third of the card band, blended `screen`), opacity `clamp((v - 5) / 14, 0, 0.55)`, set via `opacity` (no transform). It fades to 0 over the first 140 ms of decel once `v < 5`. At peak `v = 16 cards/s` → blur ≈ 5.7 px at center, card passes every ~62 ms; at `v < 2.5` (last 300 ms of decel) blur is exactly 0 so the landing is crisp.

### 1.7 Ambient backdrop sync

`#ambient` holds two layers (A/B) and a glow. `app.js` keeps `ambientIndex` (the last SETTLED center index). Whenever the carousel settles (tween end, auto-advance end, land, or reduced pick) and `mod(round(pos), N) !== ambientIndex`:

1. Write the new photo's blurred image URL to the hidden layer as `background-image` (cover, centered) and set its accent `--accent`.
2. Toggle `.is-active`: incoming layer `opacity 0 → 1` over `--t-ambient` (900 ms) `cubic-bezier(0.4, 0, 0.2, 1)`; outgoing layer `opacity 1 → 0` same duration (crossfade, no dip). After 950 ms the old layer is marked idle.
3. `#ambient__glow` background uses `radial-gradient(60% 50% at 50% 42%, var(--accent) 0%, transparent 70%)`, opacity 0.55, transition `background-color 900ms ease` (or crossfade a second glow layer — do not animate background-image).

Never touch ambient during `spinning`, `dragging`, `settling` — the backdrop stays tied to the last settled card so it never strobes. Sample photos get their blurred ambient generated as a 64×64 canvas blur data URL at load (see `library.js` contract: each photo exposes `src`, `thumbSrc`, `ambient` (data URL), `accent` (hex), `name`).

---

## 2. Idle auto-rotate

Purpose: keeps the carousel alive, shows off the library, invites a drag. Calm, never showy.

| Constant | Value |
| --- | --- |
| `IDLE_DELAY_FIRST` | `2600 ms` after boot intro finishes (first advance) |
| `IDLE_DELAY` | `3200 ms` between advances (measured end-to-start) |
| `IDLE_DELAY_AFTER_DRAW` | `4200 ms` (let the user read the result) |
| `IDLE_DELAY_AFTER_USER` | `3200 ms` after drag settle / arrow key / sheet close |
| Advance duration | `1000 ms` |
| Advance easing | `--ease-in-out` = `cubic-bezier(0.77, 0, 0.175, 1)` |
| Advance distance | `+1` card (forward; next photo from the right comes to center) |
| Soft tick | once at t = 500 ms (peak speed ≈ 2.5 cards/s), 900 Hz, gain 0.015 (skip if sound off) |
| Ambient | crossfades at settle (§1.7) |

Decision: do NOT re-implement via CSS transition; reuse the rAF tween channel so it is interruptible from any position (§5.6).

Pause conditions — `isIdlePaused()` returns true if ANY:

1. `state !== 'idle'` (spin, landing, collecting, dragging, settling, or an advance in flight)
2. pointer is over `#stage`, `.header`, `#dock`, or `#trayDock` (`stageHover || chromeHover` from `pointerenter`/`pointerleave`; on touch devices these fire only during touch, which is fine)
3. focus is inside `#stage` or `#dock` (`:focus-visible` inside chrome — keyboard users do not get ambushed by a moving target)
4. `sheetOpen === true`
5. `document.hidden === true` (rAF stops anyway; on `visibilitychange` resume with `idleNextAt = now + IDLE_DELAY`)
6. `noPhotos` (empty library)
7. `reducedMotion === true` (idle rotation is motion for its own sake → disabled entirely)
8. `state === 'collecting'` or toast about reset is showing with action — not needed, covered by state.

Resumption rule: whenever a pause condition clears and the last advance did not just finish, set `idleNextAt = now + delay` (never fire an advance immediately on un-hover; that feels like a jump-scare). Track it in the loop:

```js
function tickIdle(now) {
  if (isIdlePaused()) { idleNextAt = Math.max(idleNextAt, now + 600); return; }
  if (now >= idleNextAt && N > 1 && state === 'idle') {
    startAutoAdvance();          // sets state='autoAdvance', tween pos -> round(pos)+1 over 1000ms
  }
}
```

On `startAutoAdvance` finish: `state = 'idle'`, `idleNextAt = now + IDLE_DELAY`, ambient crossfade, `#srLive` silent (auto changes are announced only on keyboard browse).

---

## 3. Draw timeline — the heart of the product

### 3.1 State machine (draw path)

```
idle ──press 抽取 / Space / Enter──▶ spinning (phase: accel → cruise → decel)
spinning ──t ≥ D (natural) or skip──▶ landing (t=0)  [chime, halo, bounce, light sweep]
landing ──+180ms (per pick)──▶ collecting (clone flies card → tray, 360ms)
collecting ──clone arrives (+540ms from landing)──▶ chip inserted
  ├─ more picks queued ──▶ spinning (subsequent profile) at landing+560ms
  └─ last pick ──▶ idle at landing+560ms (landing visual cleanup finishes at +620ms)
```

Timers that depend on wall-time (`landing + 560`) are checked inside the rAF loop against the landing timestamp — not `setTimeout` — so audio/visual/physics share one clock and skip/visibility changes cannot desync them.

### 3.2 Choosing targets (respect 不重复)

```js
function planPicks(k) {
  const N = photos.length;
  k = Math.min(k, N);                          // pool smaller than requested
  const picks = [];                            // array of photo indices, in spin order
  let resetAt = -1;                            // pick ordinal (0-based) at which the round auto-reset
  const traySet = new Set(noRepeat ? tray.map(t => t.index) : []);
  const chosen = new Set();
  for (let j = 0; j < k; j++) {
    let pool = photos.map((_, i) => i).filter(i => !chosen.has(i));
    if (noRepeat) pool = pool.filter(i => !traySet.has(i));
    if (pool.length === 0) {
      // Pool exhausted for this round: auto-reset, then continue picking from the full set
      if (resetAt === -1) resetAt = j;
      traySet.clear();
      pool = photos.map((_, i) => i).filter(i => !chosen.has(i));
      if (pool.length === 0) { chosen.clear(); pool = photos.map((_, i) => i); } // k > N already capped
    }
    const t = pool[Math.floor(rng() * pool.length)];
    chosen.add(t);
    picks.push(t);
  }
  return { picks, resetAt };
}
```

- `rng` defaults to `Math.random`; `__lucky.setRandom(fn)` replaces it for deterministic QA (return `[0,1)`).
- Round semantics: the "round" = the tray contents. When `resetAt === j` fires (before spin `j` starts): if `j === 0` clear the tray immediately before the first spin and show toast 「本轮已抽完，已自动重置」; if `j > 0`, clear the tray at the moment `landing(j-1) + 560 ms` just before the next spin and show the same toast. Re-picks inside a single draw action are always unique (even with 不重复 off).
- `noRepeat` off: pool excludes only indices already chosen inside this action (`chosen`), so the same photo can appear across separate draws.
- If `k < requested` (e.g. 2 photos, draw 5): run `k` spins and toast 「图片不足，本次抽取 2 张」 at draw start (info tone).
- When 不重复 is toggled ON while tray already holds photos: nothing is cleared; the next draw's eligible pool excludes tray indices. Toggling OFF: next draw ignores the tray.
- Clearing the tray manually (清空 button, or removing last chip) ends the round.
- `N === 1`: skip the spin entirely; run landing + collect directly with a 180 ms pre-dim (no travel). `N === 0`: draw disabled (see §6 empty state).

### 3.3 Travel distance (forward only)

```js
const c = mod(Math.round(pos), N);               // current center index (start from the settled integer)
const r = mod(target - c, N);                    // 0..N-1 forward offset
// Profile selection: first draw of the session, or after > 8 s without a draw → 'first'; otherwise 'long' is shortened to 'subsequent'
const T0 = isFirst ? P.first.T0 : P.sub.T0;      // 12 / 9
const T  = T0 + mod(target - c - T0, N);         // total cards travelled, T ≡ r (mod N), T in [T0, T0+N-1]
```

`T` is an integer, so `pos` ends on an exact integer and the target is exactly centered with zero drift. Because `T ≥ T0 ≥ dA + dD` always (see below), the target is never reached during accel, and the carousel always completes at least ~0.7 loops — even when `r = 0`.

### 3.4 Speed profile (fixed accel, adaptive cruise, fixed long decel)

Two profiles. "First" applies when `drawsThisSession === 0 || now - lastLandAt > 8000`. Every pick inside a multi-draw, and any draw within 8 s of the previous landing, uses "subsequent" (snappier).

| Constant | First | Subsequent |
| --- | --- | --- |
| `tA` accel duration | `620 ms` | `520 ms` |
| `tD` decel duration | `1500 ms` | `1200 ms` |
| `tCmax` max cruise | `1150 ms` | `1000 ms` |
| `V0` ideal peak speed | `14.0 cards/s` | `12.5 cards/s` |
| `Vmax` absolute peak cap | `28 cards/s` | `28 cards/s` |
| `T0` minimum travel | `12 cards` | `9 cards` |

```js
const A = (2 / 3) * tA + (1 / 4) * tD;           // cards per (cards/s) if there were no cruise
const C = A + tCmax;
const V = clamp(V0, T / C, T / A);               // cards/s — peak speed for this draw
const dA = V * (2 / 3) * tA;                     // accel distance
const dD = V * (1 / 4) * tD;                     // decel distance
const tC = (T - dA - dD) / V;                    // 0 .. tCmax
const D  = tA + tC + tD;                         // total spin duration (seconds)
```

- Velocity is continuous everywhere and hits 0 exactly at `t = D` with zero acceleration → no overshoot past the target. The "bounce" on landing is a separate scale spring (§4), never position overshoot.
- Shape:
  - Accel `τ = t - 0`, `u = clamp(τ / tA, 0, 1)`: `v(τ) = V * (1 - (1-u)^2)`, `s(τ) = V * tA * (u² - u³/3)`. (Quadratic ease-out of speed: instant response to the press, smooth peak.)
  - Cruise: `v = V`, `s = dA + V * τ`.
  - Decel `τ = t - (tA + tC)`, `x = clamp(τ / tD, 0, 1)`: `v(τ) = V * (1 - x)^3`, `s(τ) = dA + V * tC + V * tD / 4 * (1 - (1-x)^4)`. At `x = 1`, `s = dA + V*tC + dD = T` **exactly** (clamp `s = min(s, T)` to kill float dust).
- `pos(t) = pos0 + s(t)`.

Concrete durations for the 20-sample library:

| Profile | T range | D range | Peak speed | Cruise |
| --- | --- | --- | --- | --- |
| First | 12–31 | **2.19 s – 3.27 s** | 14.0–16.0 cards/s | 0.07–1.15 s |
| Subsequent | 9–28 | **1.79 s – 2.72 s** | 12.5–17.0 cards/s | 0.07–1.00 s |

(At T = 12 first: V = 14.0, tC = 69 ms, D = 2.19 s. At T = 31 first: V = 31/1.938 = 15.99, tC = 1.15 s, D = 3.27 s. At T = 9 subsequent: V = 12.5, tC = 73 ms, D = 1.79 s. At T = 28 subsequent: V = 17.0, tC = 1.0 s, D = 2.72 s. All match `A`, `C` above.)

Edge check for large user libraries: `N = 40`, first profile, worst case `T = 51` → `T/C = 26.3 < 28`, so `V = 26.3`, `tC = 1.15 s`, `D = 3.27 s`, cards pass every 38 ms — blur covers it. `N > 52` clamps at `V = 28` and lets `tC` grow (`D = 0.62 + (T - dA - dD)/28 + 1.5`); acceptable.

### 3.5 Per-frame evaluation, speed, blur, ticks

```js
function evalSpin(spin, t) {                     // t = seconds since spin start
  const { V, tA, tC, tD, D, pos0, T } = spin;
  let s, v;
  if (t < tA) { const u = t / tA; s = V * tA * (u*u - u*u*u/3); v = V * (1 - (1-u)*(1-u)); }
  else if (t < tA + tC) { const τ = t - tA; s = V*(2/3)*tA + V*τ; v = V; }
  else { const x = clamp((t - tA - tC) / tD, 0, 1); s = V*(2/3)*tA + V*tC + V*tD/4*(1 - Math.pow(1-x,4)); v = V*Math.pow(1-x,3); }
  spin.pos = pos0 + Math.min(s, T);
  spin.speed = v;                                // cards/s ≥ 0
  spin.phase = t < tA ? 'accel' : t < tA + tC ? 'cruise' : 'decel';
  spin.progress = Math.min(s, T) / T;
  return t >= D;                                 // landed
}
```

`speed` is known analytically (no differentiation noise) and mirrored into the global `speed` used by §1.6 blur.

Ticks: fire whenever `Math.floor(spin.pos)` changes AND `spin.speed ≥ 1.2`:

```js
if (Math.floor(spin.pos) !== spin.lastFloor) {
  spin.lastFloor = Math.floor(spin.pos);
  if (spin.speed >= 1.2) {
    const now = perfNow();
    if (now - spin.lastTickAt >= 28) {           // coalesce above ~35 cards/s
      spin.lastTickAt = now;
      LuckyAudio.tick({ speed: spin.speed, frac: spin.pos - Math.floor(spin.pos), strong: spin.speed >= V0 * 0.9 });
    }
  }
}
```

Tick rate therefore equals speed in cards/s (12–17 ticks/s at cruise → a slot-machine rattle), and naturally thins out during decel (last ticks at ~2/s as it hunts the mark). The tick on the final crossing (`frac` entering 0) lands on the landing frame and is suppressed in favour of the chime (`if (landing) skip tick`).

Whoosh cues: `LuckyAudio.whoosh({ dir: 'up', dur: tA })` on the spin start frame; `LuckyAudio.whoosh({ dir: 'down', dur: 420 })` on the first frame where `spin.phase` becomes `'decel'`.

Draw button state: on press frame → `body.classList.add('is-spinning')`, button shows 「抽取中…」 and after `350 ms` in spin the hint 「轻点跳过」 fades in (CSS, see §6.6). Stop current idle advance or settle by snapping: if state is `autoAdvance` or `settling`, first read current `pos` (keep it as `pos0` — the spin starts from wherever the carousel is, velocity discontinuity is hidden by the press feedback and accel ramp), then compute `c = Math.round(pos0)`… careful: target math uses `Math.round(pos0)` as the reference integer; travel `T` then ends at `pos0 + T`, whose nearest integer is `c + T ≡ target`. With `|pos0 - c| ≤ 0.5`, the landing error is ≤ 0.5 card! Fix: when starting a spin from a non-integer `pos0`, set `pos0 = Math.round(pos0)` is a jump. Better: keep `pos0` continuous and set `T' = T - (pos0 - c)` so that `pos0 + T' = c + T` (exact integer). `T' ∈ [T - 0.5, T + 0.5]`; the speed-profile formulas accept any real `T` ≥ dA+dD. Since `T ≥ T0 ≥ 9 > 0.5`, this is always valid. **Rule: `startPos = pos; c = Math.round(pos); totalTravel = T - (pos - c); endPos = c + T`.** When starting from settled idle, `pos` is already integer so `totalTravel = T`.

### 3.6 Skip-on-click (stage tap, 抽取 button, Space, Enter; Esc as silent alias)

Trigger: `pointerdown` on `#stage` (not on `#btnPrev/#btnNext`? those also skip), or press of `#btnDraw`, or Space/Enter keydown, while `state === 'spinning'` and not already skipping. Ignore if `t ≥ D - 0.06` (natural landing is imminent).

```js
function skipSpin(now) {
  const sp = spin;
  if (sp.skipped) return;
  sp.skipped = true;
  const remaining = sp.T - (pos - sp.pos0);        // cards left, ≥ 0
  const fin = clamp(remaining / (sp.V * 2.6), 0.12, 0.20);   // 120–200 ms
  sp.skip = { t0: now, from: pos, to: pos + remaining, dur: fin };
  LuckyAudio.whoosh({ dir: 'down', dur: 140, gain: 0.7 });
  // the rAF loop runs: ease = 1 - (1 - x)^3 with x = (now - t0)/dur; pos = from + (to-from)*ease; speed = (to-from)*3*(1-x)^2/dur;
  // when x ≥ 1 → same land() path as natural landing (chime, halo, collect).
}
```

- Skip finishes in ≤ 200 ms, lands on the exact same target integer, fires the identical landing celebration (chime, halo, bounce, sweep, collect clone). No special-case visuals.
- Blur: during skip `speed` comes from the derivative above (starts ≈ `remaining*3/dur`, up to ~60 cards/s → clamp blur at `6 * 1.25 = 7.5 px`) and reaches 0 exactly on landing.
- Ticks are suppressed during skip (only the down-whoosh).
- In a multi-draw, skip applies to the current spin only; the next picks still spin (each can be skipped again).
- During spin a single click/tap = skip. It never starts a drag; `pointermove` during spin is ignored until the spin has landed and `state === 'idle'`.

### 3.7 Reduced-motion draw variant

When `prefers-reduced-motion: reduce` (or `__lucky.setReducedMotion(true)` for QA):

- No idle auto-rotate, no travel, no blur, no whoosh, no bounce, no fly-clone travel.
- Press 抽取: button locks to 「抽取中…」; `state='spinning'` with `spin.reduced = true`; `spin.target` chosen by the same `planPicks`.
  - t = 0: center card `.cf-card__media` fades `opacity 1 → 0` over `160 ms` (`--ease-hover`); halo (soft, static, no sweep) fades in over 160 ms.
  - t = 160 ms: `pos = target` instantly (layoutPool rebinds), center card fades `0 → 1` over `200 ms` (ease-out), `state='landing'`.
  - t = 160 ms = landing frame: chime fires (same-frame causality preserved), halo fades in/out, no scale bounce, no light sweep; a 1.5 px accent ring border fades in 160 ms, out 420 ms.
  - t = 160 + 180 ms: tray chip inserted directly (scale 0.94 → 1, opacity 0 → 1, 160 ms ease-out; no clone flight); collect sound fires on the insert frame.
  - Next pick starts at `landing + 480 ms`; after last pick `state='idle'` at `landing + 520 ms`.
- Total per pick: 160 + 480 = 640 ms (first), 640 ms subsequent. Multi-draw of 3 ≈ 2.5 s.
- Drag with reduced motion: card follows finger 1:1 (direct manipulation is allowed — user-controlled), release snaps instantly to nearest (no momentum projection, no spring; one 120 ms opacity dip on the snapping cards is optional and skipped), no auto-advance.
- Ambient crossfade stays (slow color fade, helpful orientation).

### 3.8 Multi-draw sequencing table

Performed for `j = 0 .. picks.length - 1`. Let `L_j` = landing timestamp of pick `j` (seconds).

| Offset from `L_j` | Event |
| --- | --- |
| `+0 ms` | Landing frame: `land()` → `state='landing'`; chime; `.is-landed` on center card; halo on; light sweep scheduled (starts +40 ms); `#trayCount` reserved; if `j === resetAt-1` nothing yet |
| `+40 ms` | Light sweep runs (520 ms, `--ease-swift`) |
| `+180 ms` | `state='collecting'`; fly clone created in `#flyLayer` at the center card's screen rect |
| `+180 → +540 ms` | Clone flies card → tray slot (360 ms, `--ease-swift`), scale 1 → 0.20, radius 28 px → 10 px, opacity 1 → 0.9; a ghost placeholder chip (dashed outline) appears in tray at +180 ms to reserve width; tray scrolls to end |
| `+540 ms` | Clone removed; real `.tray-chip` inserted (scale 0.6 → 1 bounce, 360 ms); `LuckyAudio.collect(j)`; `#trayCount` increments with roll; if `resetAt === j + 1` → tray cleared here + toast 「本轮已抽完，已自动重置」 |
| `+560 ms` | If more picks: `startSpin(plan[j+1], 'subsequent')` → `state='spinning'`; else → `state='idle'`, input to 抽取 re-enabled, `IDLE_DELAY_AFTER_DRAW`, last landing fires `drawcomplete` |
| `+620 ms` | Landing visual cleanup only: remove `.is-landed`, halo off, sheen reset, bounce inline transform cleared |

- `startSpin` for subsequent picks resets `pos0 = pos` (integer), `c = round(pos)`, recomputes `T` and profile. Because the previous landing is exact, `totalTravel = T`.
- Clone rect: read `centerCard.getBoundingClientRect()` ONCE at +180 ms and the tray target anchor (`#trayList` last child or an appended ghost) ONCE; WAAPI is acceptable for the clone (`el.animate([...], {duration:360, easing:'cubic-bezier(0.22,1,0.36,1)', fill:'both'})`), it is non-interruptible and never targeted by pointer events. Update the ghost→chip swap in the `finished` promise, but guard the chip insertion with the rAF clock (`L_j + 540 ms`) to keep audio synced; if WAAPI finishes early/late, snap the clone to the final keyframe at +540 ms.
- If the sheet is open or tab hides mid-draw, the rAF clock pauses; on return, resume from stored `spin.t` (do not fast-forward).

### 3.9 Draw button & keyboard mapping

| Input | State | Action |
| --- | --- | --- |
| Click `#btnDraw` / `pointerdown`+up | idle | `requestDraw()` |
| Click `#btnDraw` / Space / Enter | spinning | `skipSpin()` |
| Click `#btnDraw` | landing / collecting | ignored (button shows progress; `aria-disabled="true"` only for AT, not pointer-events) |
| Space / Enter (focus not on a button/switch/sheet control) | idle | `requestDraw()` |
| Space / Enter | spinning | `skipSpin()` |
| ArrowLeft / ArrowRight (focus on stage or body) | idle | browse one card (fast) |
| ArrowLeft / ArrowRight | spinning / landing / collecting | ignored |
| Esc | sheet open | close sheet |
| Esc | spinning | skip (harmless alias, no close) |
| Esc | idle, no sheet | nothing |
| `1` / `3` / `5` | idle | set draw count |
| `M` | any | toggle sound |

`requestDraw()` guards: if `N === 0` → toast 「图片库是空的，先添加图片」 + `LuckyAudio.error()`; if `sheetOpen` → ignore; if state not `idle` → return. It calls `LuckyAudio.unlock()` first (must be inside the user gesture), then `planPicks`, then starts. ArrowLeft = `browseBy(-1)`, ArrowRight = `browseBy(+1)`:

```js
function browseBy(dir) {              // dir = -1 (left, previous) or +1 (right, next)
  if (state !== 'idle' && state !== 'autoAdvance') return;
  const target = Math.round(pos) + dir;  // from current nearest integer
  startSpringTo(target, { velocity: 0, response: 0.34, damping: 0.86 });  // state='settling'
  LuckyAudio.ui('nav', { dir });       // soft 1100/1300 Hz blip 22 ms, gain 0.03
  idleNextAt = now + IDLE_DELAY_AFTER_USER;
}
```

Keyboard browse deliberately uses a short spring (`0.34 s`, 0.86 damping → slight life) rather than the 1000 ms idle tween: keyboard actions must feel immediate. `#srLive` announces 「第 n / N 张：name」 at settle.

---

## 4. Landing celebration

Fires on `land()` — the same function for natural landings, skips, and reduced-motion variants. `land()` runs at the top of the frame, applies classes, then calls `LuckyAudio.chime()` in that same frame (audio before or after DOM write, no awaiting).

Constants for the center card bounce (analytic damped spring on `.cf-card__media` scale, initial velocity 0, applied ONCE per landing, never stacked — retrigger resets `t` from current scale if mid-bounce):

```js
// ζ = 0.55, ω0 = 2π / 0.45 = 13.96 rad/s → ωd = ω0*sqrt(1-ζ²) = 11.66, σ = ζ*ω0 = 7.68
// one clear overshoot: peak 1.078 at t ≈ 85 ms, dip 0.990 at t ≈ 354 ms, back to 1.001 by t = 620 ms
function landingBounce(t) {            // t seconds since landing; returns scale
  if (t >= 0.62) return 1;
  return 1 + 0.179 * Math.exp(-7.68 * t) * Math.sin(11.66 * t);
}
// applied as: media.style.transform = `scale(${landingBounce(t)})`; at t ≥ 0.62 → remove inline transform
```

This is a separate element from `.cf-card` (which keeps the carousel transform) and from `.cf-card__sheen` / `.cf-card__img`.

Timing table (t = ms from landing frame):

| t (ms) | Visual | Audio |
| --- | --- | --- |
| 0 | `.is-landed` added to center `.cf-card`: `#halo` becomes active (positioned at center card rect, scaled with stage), `--accent` = photo accent | `LuckyAudio.chime({ accent: photo.accent, index: photo.index })` — same frame |
| 0 → 120 | Halo: opacity 0 → 1 (`--ease-out`), ring scale 1.06 → 1.00, outer glow radius 1.0 → 1.08 | (chime sustains ~620 ms) |
| 0 → 620 | Bounce: `landingBounce(t)` on `.cf-card__media` (1.000 → peak 1.078 at 85 ms → dip 0.990 at 354 ms → 1.000 at 620 ms) | — |
| 40 → 560 | Light sweep on `.cf-card__sheen`: `translateX(-130%) → translateX(130%)`, 520 ms, `--ease-swift`; gradient `linear-gradient(105deg, transparent 36%, rgba(255,255,255,0.42) 50%, transparent 64%)`, `mix-blend-mode: screen`, opacity 0.9 | — |
| 280 → 530 | Halo fades: opacity 1 → 0 (250 ms, `--ease-hover`); ring expands to 1.10 | — |
| 530 | Halo fully off, `#halo` `aria-hidden` stays | — |
| 620 | Cleanup: remove `.is-landed`, card scale back to 1, sheen transform reset to `-130%` (no transition) | — |
| 180 → 540 | (per pick) clone flight (§3.8) | whoosh already ended; silent flight |
| 540 | Tray chip inserted with spring pop (scale 0.6 → 1, 360 ms, bounce 0.32) + accent flash on chip ring (opacity 0.8 → 0, 320 ms `--ease-out`) | `LuckyAudio.collect(j)` — same frame |

Halo DOM/CSS: `#halo` is a sibling of `#carousel` inside `#stage`, `pointer-events: none`, width/height = `S * 1.18`, centered on the stage center (same origin as center card at rest), behind the center card (`z-index: 95`, center card is 100) with the outer glow drawn outside the card bounds: `box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--accent) 70%, white), 0 0 60px 6px color-mix(in srgb, var(--accent) 55%, transparent), 0 0 140px 24px color-mix(in srgb, var(--accent) 32%, transparent)`. The halo sits behind the card so only its ring + glow are visible around the card. Animate only `opacity` and `transform: scale()` on `#halo` (CSS transitions, driven by `.is-landed` on body/card via a sibling selector or a `data-halo="on"` attribute on `#stage`). `#halo` gets `--accent` set once at landing.

Chime pitch: map `photo.hue` (0–360, from accent) to the 5-note C pentatonic set `[523.25, 587.33, 659.25, 783.99, 880.00]` by `Math.floor(hue / 72) % 5`; chime plays that note `f` then a fifth `f * 1.5` 55 ms later (see §7).

---

## 5. Drag / swipe

### 5.1 Constants

| Constant | Value |
| --- | --- |
| Drag start threshold (mouse) | `4 px` horizontal, dominant over vertical |
| Drag start threshold (touch/pen) | `8 px` horizontal, `|dx| > |dy| * 1.2`; if vertical dominates first → cancel (let page scroll; `touch-action: pan-y` on `#stage`) |
| Click/tap max movement | `< 6 px` (touch) / `< 4 px` (mouse) and duration `< 600 ms` |
| 1:1 pitch | `g` px per card (desktop `0.585 S` = 198.9 px, mobile `0.38 S` = 100.8 px) |
| Velocity window | last `100 ms` of pointer samples (ring buffer of `{t, x}`) |
| Velocity clamp | `± 4000 px/s` (`± 20 cards/s` desktop) |
| Deceleration rate `DR` | `0.997` |
| Momentum projection | `projectCards(vCards) = (vCards / 1000) * DR / (1 - DR)` = `vCards * 0.3323` s; clamp projection to `±4.65` cards (`|vCards| ≤ 14`) |
| Snap target | `Math.round(pos + projection)`, clamped to `[round(pos) - 5, round(pos) + 5]` |
| Snap spring | `response = 0.38 s` (ω0 = 16.53); flick (`|vCards| > 0.6`): `ζ = 0.78` (ωd = 10.34, σ = 12.90) → ~2% overshoot; rest release: `ζ = 1.0` critical, no overshoot; settles to exact integer |
| Max snap duration | `900 ms` hard clamp; snap `pos = target` when `|pos - target| < 0.002 && |vel| < 0.02` |
| Wheel/trackpad | horizontal `deltaX` only; per-event cap `±1.2` cards; settle `140 ms` after last wheel event |
| Cursor | `#stage`: `grab`; `.is-dragging #stage`: `grabbing`; during spin: `pointer`; on side cards `pointer` (hover fine pointers) |

### 5.2 Pointer flow

```js
let drag = null; // { pointerId, startX, startY, startT, posStart, active:false, samples:[] }

stage.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  if (sheetOpen) return;
  if (state === 'spinning') { skipSpin(perfNow()); return; }         // tap = skip
  if (state === 'landing' || state === 'collecting') return;         // brief: inputs locked by state
  if (drag) return;                                                 // multi-touch protection: ignore 2nd pointer
  LuckyAudio.unlock();
  // Interrupt any auto-advance or settle-from-drag: keep live pos & velocity
  if (state === 'autoAdvance' || state === 'settling') cancelTweenToDrag(); // state='idle' momentarily, velocity preserved
  e.currentTarget.setPointerCapture(e.pointerId);
  drag = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, startT: e.timeStamp,
           posStart: pos, active: false, samples: [{ t: e.timeStamp, x: e.clientX }] };
  stageHover = true;
  idleNextAt = Infinity;
  // press feedback on the grabbed card (CSS class), no movement yet
  pressCardAt(e.target);
});

stage.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
  if (!drag.active) {
    const th = e.pointerType === 'mouse' ? 4 : 8;
    if (e.pointerType !== 'mouse' && Math.abs(dy) > Math.abs(dx) * 1.2 && Math.abs(dy) > 8) { cancelDrag(); return; }
    if (Math.abs(dx) < th || Math.abs(dx) < Math.abs(dy)) return;
    drag.active = true;
    drag.posStart = pos;                     // anchor at the exact moment drag begins
    drag.startX = e.clientX;                 // so there is no 4–8px jump
    drag.startT = e.timeStamp;
    drag.samples = [{ t: e.timeStamp, x: e.clientX }];
    enterDragging();                         // state='dragging', body/data-state, class is-dragging, cursor grabbing
  }
  drag.samples.push({ t: e.timeStamp, x: e.clientX });
  while (drag.samples.length && e.timeStamp - drag.samples[0].t > 100) drag.samples.shift();
  pos = drag.posStart - (e.clientX - drag.startX) / pitchPx;   // 1:1 tracking, continuous, unbounded
  centerIndexLive = Math.round(pos);         // optional live readout only; ambient does NOT follow
});

stage.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const d = drag;
  if (!d.active) { drag = null; leavePress(); handleTap(d, e); return; }   // click / tap
  // velocity from the 100 ms window
  const s = d.samples, last = s[s.length - 1], first = s[0];
  const dt = (last.t - first.t) / 1000;
  let vPx = (dt >= 0.012 && s.length >= 2) ? (last.x - first.x) / dt : 0;
  vPx = clamp(vPx, -4000, 4000);
  const vCards = clamp(-vPx / pitchPx, -20, 20);
  drag = null; exitDragging();
  releaseToSnap(vCards);
});

stage.addEventListener('pointercancel', () => { if (drag) { drag = null; exitDragging(); releaseToSnap(0); } });
```

`touch-action: pan-y` on `#stage` so horizontal swipes never trigger browser back-navigation / scroll, while vertical scrolling of the page (mobile 844 px tall layout should not scroll, but sheet body does) stays native. `user-select: none; -webkit-user-drag: none;` on cards and stage. `click` events on `#stage` are suppressed after a drag via a `suppressClickUntil = now + 50` flag.

### 5.3 Drag visuals

- `.is-dragging` on `#stage`: cursor grabbing; card blur stays 0; center press-scale removed once drag starts; card brightness of center card +0.04 (it "lifts"); reflection follows automatically.
- While dragging, `speed = -vPx / pitchPx` for optional subtle streak: apply `spinBlur = clamp((|speed| - 6) * 0.35, 0, 2.5)` so a fast flick gets a hint of blur.
- Hover pause is implied (`stageHover` true during drag).
- The halo is hidden during drag.

### 5.4 Release: projection + velocity-handoff spring

```js
function releaseToSnap(vCards) {
  const proj = clamp((vCards / 1000) * 0.997 / 0.003, -4.65, 4.65);   // cards
  const base = Math.round(pos);
  let target = Math.round(pos + proj);
  target = clamp(target, base - 5, base + 5);
  const damping = Math.abs(vCards) > 0.6 ? 0.78 : 1.0;   // bounce only when the flick carried momentum
  startSpringTo(target, { velocity: vCards, response: 0.38, damping });
  state = 'settling';   // on settle → state='idle', idleNextAt = now + IDLE_DELAY_AFTER_USER, ambient crossfade, srLive announce
  // tiny landing tick when the snap lands (soft, no chime — chime is reserved for draws)
  LuckyAudio.ui('snap', { strength: clamp(Math.abs(target - pos) / 2, 0, 1) });
}
```

Analytic spring, evaluated in the rAF loop (seconds `t` since release):

```js
// startSpringTo(target, { velocity: v0, response, damping })   // v0 in units/s (cards/s)
const w0 = 2 * Math.PI / response;
const zeta = damping;
const wd = w0 * Math.sqrt(1 - zeta * zeta);
const sigma = zeta * w0;
const x0 = pos - target;
// x(t) = e^(-σt) * [ x0 * cos(wd t) + ((v0 + σ x0) / wd) * sin(wd t) ]     // offset from target
function xAt(t) {                                 // offset from target, cards
  const e = Math.exp(-sigma * t), c = Math.cos(wd * t), s = Math.sin(wd * t);
  return e * (x0 * c + ((v0 + sigma * x0) / wd) * s);
}
function evalSpring(t) {                          // cards, cards/s
  const h = 1e-4;
  const x = xAt(t);
  const v = (xAt(t + h) - xAt(t - h)) / (2 * h);  // central difference: exact enough, no sign mistakes
  return { pos: target + x, vel: v };
}
```

Settle when `|x| < 0.002 && |v| < 0.02`, or `t > 0.9`; then `pos = target` exactly. Typical settle: 500–700 ms. Initial `v0` is the release velocity in cards/s (`vCards` from §5.2, positive = forward). Damping is chosen at release: `zeta = Math.abs(vCards) > 0.6 ? 0.78 : 1.0` — a flick carries momentum and gets the ~2% overshoot of an under-damped spring (Apple: bounce only when the gesture carried momentum); a slow release (or a plain nearest-card snap, or wheel settle with no velocity) is critically damped and lands dead-flat. With `zeta = 1.0`, `wd = 0` and the closed form degenerates to `x(t) = e^(-w0 t) * (x0 + (v0 + w0 x0) * t)`.

Sanity examples (desktop pitch 198.9 px, `pos = 0`):
- Slow drag right by 120 px (≈ 0.60 cards → `pos = -0.60`), release at rest: `proj = 0`, target = `round(-0.60) = -1` → springs back to −1 (snaps forward to the card you revealed by more than half). With `pos = -0.40` release at rest → target 0, returns.
- Flick left 60 px in 100 ms → `vPx = -600 px/s`, `vCards = +3.0`, `proj = +0.997` cards, `pos ≈ 0.30 + 1.00 = 1.30` → target `1` (one card ahead, carried smoothly).
- Hard flick left 180 px in 100 ms → `vPx = -1800`, `vCards = +9.05`, `proj = +3.01`, `pos = 0.90 → 3.91` → target `4`.
- Flick right at rest (`pos = 0`): `vCards = -9`, `pos = 0 - 0.90`? (start offset) → target ≈ `-4`... `0 - 3.01 - 0.45 ≈ -3.46` → `-3`. Feels like a throw.

### 5.5 Tap on a side card / center card

`handleTap` (pointer did not become a drag):

```js
function handleTap(d, e) {
  if (state !== 'idle' && state !== 'autoAdvance') return;
  const card = e.target.closest('.cf-card');
  if (card && card.dataset.visible === '1') {
    const idx = +card.dataset.index;
    const dlt = wrapDelta(idx - pos, N);             // shortest signed distance in [-N/2, N/2)
    if (Math.abs(dlt) > 0.5) {                        // side card → bring it to center via nearest direction
      startSpringTo(pos + dlt, { velocity: 0, response: 0.42, damping: 0.86 });
      state = 'settling';
      LuckyAudio.ui('tap');
      idleNextAt = now + IDLE_DELAY_AFTER_USER;
      return;
    }
  }
  pulseCenterCard();     // center card tap: media scale 0.985 → 1 over 200 ms --ease-out + tiny soft tick
  LuckyAudio.ui('tap');
  idleNextAt = now + IDLE_DELAY_AFTER_USER;
}
```

`#btnPrev` / `#btnNext` (optional desktop arrows, 44 px glass circles at stage mid-height, fade in on stage hover, `aria-label` 上一张 / 下一张) call `browseBy(-1)` / `browseBy(+1)`.

### 5.6 Interruptibility matrix

| Current state | pointerdown on stage | pointerdown on 抽取 | Wheel | Arrow key | Esc |
| --- | --- | --- | --- | --- | --- |
| `idle` | begin drag candidate | draw | wheel browse | browse | — |
| `autoAdvance` | cancel tween at live `pos` (keep velocity for spring handoff), begin drag | draw from live `pos` (`totalTravel` correction §3.5) | cancel → wheel browse | cancel at nearest integer → browse | — |
| `settling` (spring) | cancel spring, keep live `pos` AND current velocity: first pointermove uses `pos = posLive - (x - startX)/pitch` (no jump) | draw from live `pos` | ignore until settle | ignore | — |
| `dragging` | second pointer ignored | (dock is reachable; pointerdown on button works — release drag first with velocity 0 then draw) | ignored | ignored | — |
| `spinning` | skip | skip | ignored | ignored | skip |
| `landing` | ignored (≤ 180 ms) | ignored | ignored | ignored | — |
| `collecting` | ignored (≤ 360 ms) | ignored | ignored | ignored | — |
| `sheetOpen` | handled by sheet | — | — | sheet nav | close sheet |

`cancelTweenToDrag()`: if `autoAdvance`, set `pos` to its evaluated live value, kill the tween, `state = 'idle'`. If `settling`, read `pos` and `vel` (spring finite-difference), kill spring, store `dragCarryVel = vel` (used only if the user releases within 80 ms without moving; simpler: drop velocity to 0 since the user has caught the card — Apple's "grab stops the object" is acceptable and expected). Keep `pos` — direction reads as the card sticking to your finger with no jump. When the user starts dragging during settle, velocity resets to 0 (catch). This is the rule: **catch kills velocity, position is preserved.**

### 5.7 Wheel / trackpad (decision: yes, horizontal only)

- Listen `wheel` on `#stage` with `{ passive: false }`; if `Math.abs(deltaX) > Math.abs(deltaY)` (or `e.shiftKey && deltaX === 0` using deltaY as horizontal) → `e.preventDefault()`, ignore if spinning/landing/collecting/sheet.
- Normalize `deltaMode` (line → ×16 px, page → ×400 px). `pos += clamp(dxPx, -240, 240) / pitchPx` — a two-finger swipe left (natural scrolling, `deltaX > 0`) pushes content left and advances forward, matching the finger drag direction. If state was `autoAdvance` or `settling`, cancel it first (pos preserved). Set `state='dragging'`-lite (`wheelActive = true`, no cursor change) for pause purposes, `idleNextAt = Infinity`.
- Debounce 140 ms → `releaseToSnap(vCardsFromAccumulated)` where `vCardsFromAccumulated = (pos - posAtFirstWheel) / elapsedSinceFirstWheel` clamped ±14. Wheel ticks do not play tick sounds; a single `ui('snap')` fires on settle. Vertical wheels are ignored (never trap vertical scroll; on the sheet body the stage handler does nothing because the sheet is on top).
- Rationale: trackpad two-finger swipe on a Cover Flow is the most natural browse gesture on a MacBook; native horizontal scroll would otherwise do nothing.

---

## 6. UI micro-interactions

All discrete UI motion uses CSS transitions (interruptible, retargetable) — never `@keyframes` for anything that can be triggered rapidly (toast, toggle, segmented thumb, chips, draw button label). `opacity` and `transform` only. Hover motion is always gated by `@media (hover: hover) and (pointer: fine)`.

### 6.1 Press feedback (pointer-down, before release)

```css
.pressable, .glass-btn, .draw-btn, #segCount button, #trayList .tray-chip, .sheet-add {
  transition: transform 160ms var(--ease-out), background-color 180ms var(--ease-hover), opacity 180ms var(--ease-hover);
  -webkit-tap-highlight-color: transparent;
}
.glass-btn:active, #segCount button:active, .tray-chip:active, .sheet-add:active { transform: scale(0.96); }
.draw-btn:active { transform: scale(0.955); }
.glass-btn--sm:active, #btnClearTray:active { transform: scale(0.94); }
```

- Press must show on `pointerdown` (CSS `:active` satisfies this on desktop and mobile when `touch-action: manipulation` is set).
- Release returns with the same transition (160 ms `--ease-out`).
- Add `@media (prefers-reduced-motion: reduce) { .pressable...:active { transform: none; } }` — press feedback becomes an opacity/background highlight instead (`background-color` darkens 8%).

### 6.2 Hover sheen on glass controls

- Each `.glass-btn`, `.draw-btn`, `.glass--tray`, `#sheetPanel` has `::after` radial highlight: `radial-gradient(120px circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.22), transparent 60%)`, `opacity: 0`, `transition: opacity 180ms var(--ease-hover)`, `mix-blend-mode: plus-lighter`, `pointer-events: none`.
- JS: on `pointerenter`/`pointermove` (rAF-throttled; only when `matchMedia('(hover: hover) and (pointer: fine)')`), set `el.style.setProperty('--mx', x + 'px'); el.style.setProperty('--my', y + 'px')` on the hovered element itself (not a parent), and add `.is-hover`. On `pointerleave`, opacity back to 0 over 220 ms. `:hover` raises `box-shadow` specular opacity 0.5 → 0.8 via `--sheen` (transition 180 ms).
- Center card hover: `scale` of `.cf-card__media` 1 → 1.02 (200 ms `--ease-out`) when `state === 'idle'`; side cards hover raise `brightness` by +0.10 via `--hover-bright` on `.cf-card__media` (160 ms). On touch devices none of this fires.
- Draw button hover: sheen slides across once (`::before` translateX −120% → 120%, 600 ms `--ease-swift`) at `pointerenter`, not looping.

### 6.3 Segmented control (1 / 3 / 5)

- `.seg-thumb`: absolutely positioned pill, width = active option's offsetWidth, moved with `transform: translate3d(offsetLeft px, 0, 0)`; `transition: transform 320ms cubic-bezier(0.32, 0.72, 0, 1), width 320ms cubic-bezier(0.32, 0.72, 0, 1)` (layout-safe: options have equal fixed flex-basis so width can also be constant; if equal widths, only transform). Initial placement without transition (`transition: none`) on boot and on resize.
- Active label: `color` + `font-weight` transition `160ms var(--ease-hover)`; icon/label opacity 0.72 → 1.
- On select: `LuckyAudio.ui('segment')`; if `state` is spinning/landing/collecting → selection is still allowed (applies to the NEXT draw); the spin in progress keeps its planned picks. `aria-checked` updates; roving tabindex; ArrowLeft/Right inside radiogroup moves selection.
- Layout jitter fix: use a 3-column equal grid (each option same width) so the thumb width is constant → only `translate3d` animates.

### 6.4 不重复 toggle

- Track 46×28 px, knob 22 px, 3 px inset → OFF `translate3d(0,0,0)`, ON `translate3d(18px, 0, 0)`.
- Knob transition: `transform 280ms cubic-bezier(0.34, 1.56, 0.64, 1)` (slight overshoot spring, bounce ≈ 0.22), and knob press `scale(0.92)` while `:active` (120 ms). Track background `180ms var(--ease-hover)` from `rgba(255,255,255,0.10)` to `var(--accent, #ffb84d)`; knob shadow subtle.
- Uses a real `<button role="switch">` or `#toggleNoRepeat` div with keydown Enter/Space. `LuckyAudio.ui('toggle', {on})`.
- No layout shift: label fixed width, knob translated inside fixed track.

### 6.5 图片库 sheet / drawer

Facing: desktop ≥ 900 px → right-side glass drawer, width `min(440px, 92vw)`, `top: 16px; right: 16px; bottom: 16px; border-radius: 30px`. Mobile < 900 px → bottom sheet, height `82vh` (max 720 px), full width minus 12 px side margin, `border-radius: 30px 30px 0 0`, bottom safe-area padding.

| Phase | Desktop drawer | Mobile bottom sheet |
| --- | --- | --- |
| Scrim in | `#sheetScrim` opacity 0 → 1, 240 ms `--ease-out`, `background: rgba(0,0,0,0.42)`, `backdrop-filter: blur(2px)` | same |
| Panel in | `opacity 0 → 1`, `transform: translate3d(32px, 0, 0) scale(0.97) → none`; `transform-origin` = trigger `#btnLibrary` center (compute at open: `originX = triggerRect.left + w/2 - panelRect.left`, set as inline px); `backdrop-filter: blur(0px) → blur(28px)` via `@property` or opacity/solid fallback; **420 ms `--ease-drawer`** | `transform: translate3d(0, 100%, 0) → translate3d(0,0,0)` with rounded top; **420 ms `--ease-drawer`**; content children stagger `translateY(10px) + opacity 0 → 1`, 260 ms `--ease-out`, delays 40/80/120 ms (grid sections only) |
| Panel out | reverse path: `translate3d(32px,0,0) scale(0.97)`, opacity → 0; **260 ms `--ease-exit`** | `translate3d(0, 100%, 0)`, opacity 1 → 0 in last 40%; **260 ms `--ease-exit`** |
| Scrim out | 220 ms `--ease-hover`, starts 20 ms after panel out begins | same |
| Interrupt | Re-open during closing: reverse transitions from current computed values (class toggled on same element; CSS transitions retarget automatically) | same |

- Focus: on open, focus moves to `#btnSheetClose` (or first focusable in panel); Tab is trapped inside panel; Esc / scrim click / close button dismiss; on close, focus returns to `#btnLibrary`. `#app` content behind gets `inert` (or `aria-hidden="true"`) while open.
- `sheetOpen` pauses idle rotation and any wheel/drag on stage. Draw controls remain behind scrim (not clickable).
- Reduced motion: panel opacity only (fade 200 ms in, 160 ms out), transform none, scrim fade.
- `#sheetBody` scroll: `overscroll-behavior: contain`, scrollbar hidden, edge fade masks top/bottom (CSS mask fixed 24 px).

### 6.6 Draw button morph

States via `data-mode="idle" | "spinning" | "landing" | "collecting"` on `#btnDraw` (CSS `[data-mode]` rules):

| State | `.draw-btn__label` | `.draw-btn__hint` | Visual |
| --- | --- | --- | --- |
| idle | 「抽取」 | hidden (`opacity 0`) | accent gradient fill, shimmer on hover only |
| spinning | 「抽取中…」 | 「轻点跳过」 visible after 350 ms in spin | label crossfade: old label `opacity 1→0, filter blur(0→3px)` 140 ms `--ease-hover`; new label `opacity 0→1, blur(3px→0)` 180 ms `--ease-out`, 60 ms later; hint fades in 180 ms; button min-width fixed to 176 px (desktop) / 148 px (mobile) so no layout shift; a subtle pulse ring (`opacity 0.35→0` breathing 1.2 s linear) on `::after` only during spinning |
| landing / collecting | 「已抽中」 | 「轻点跳过」 fading out 120 ms | brief; returns to idle at landing+560 ms with label 「抽取」 crossfade 180 ms |
| skip window | as spinning | same | pressing anywhere skips |

- Because label swaps are `opacity` + `filter: blur(≤3px)` on absolutely stacked spans, the button box never changes size.
- Reduced motion: opacity-only label swap 120 ms, no blur, no pulse ring.
- `aria-live` on a visually-hidden span inside the button? No — `#srLive` announces 「开始抽取，共 n 张」 at draw start, 「已抽中：name（第 j 张，共 k 张）」 at each landing, 「已放入结果栏」 at collect completion, 「抽取完成」 at draw complete. Button keeps `aria-label` 抽取 / 抽取中，轻点跳过.

### 6.7 Toast

- Position: top center, below header (`top: calc(env(safe-area-inset-top) + 76px)`), glass pill (same material as header), max-width `min(420px, calc(100vw - 32px))`, single line + optional action.
- Enter: `opacity 0 → 1`, `transform: translate3d(0, -10px, 0) scale(0.96) → none`, **260 ms `--ease-out`**.
- Exit: `opacity → 0`, `transform: translate3d(0, -6px, 0) scale(0.97)`, **180 ms `--ease-hover`** (exits the way it came — top).
- Auto-dismiss after `2600 ms` (timer pauses while hovered/focused; resumes on leave). Max 2 visible; a third replaces the oldest (exit old 180 ms). New toast retargets in place if same key.
- Reduced motion: opacity only (160 ms in, 140 ms out), no translate/scale.
- Used for: round auto-reset 「本轮已抽完，已自动重置」; pool short 「图片不足，本次抽取 n 张」; photos added 「已加入 n 张图片」; unsupported file 「已跳过 n 个不支持的文件」; empty draw 「图片库是空的，先添加图片」; samples restored 「示例图片已恢复」; save failure 「存储空间不足，图片仅在本次会话有效」.

### 6.8 Drop overlay (drag-and-drop anywhere)

- `dragenter`/`dragover` on `window` with `e.dataTransfer.types` containing `'Files'` → `e.preventDefault()`, increment drag depth counter; at depth 1 add `.is-visible` to `#dropOverlay`: `opacity 0 → 1` 160 ms `--ease-out`, inner card `scale(0.98) → 1` 200 ms `--ease-out`; overlay is full-viewport glass scrim (`rgba(8,9,12,0.55)` + `backdrop-filter: blur(10px)`), inner dashed 2 px accent ring, radius 28 px, label 「松开即可加入图片库」, icon (inline SVG arrow-down-into-tray).
- `dragleave` (depth → 0) or `drop`: `.is-visible` removed → opacity 180 ms `--ease-hover`, scale 0.985; on drop, process files immediately (overlay hides in parallel).
- `drop` over `#sheetLibrary` body has same behavior (depth counter on window handles it).
- Auto-hide if drag depth stuck > 1.5 s with no dragover events? Optional: reset counter on `window.blur`.

### 6.9 Tray chips & count

- `#trayDock`: glass tray floating above `#dock`; hidden (opacity 0, translateY 12px, pointer-events none, `visibility:hidden`) when tray is empty; appears when first chip is inserted/placeholder reserved: `opacity 0→1, translateY 12px→0`, 280 ms `--ease-out`, `visibility` toggles with `transition: opacity 280ms, transform 280ms, visibility 0s linear 280ms` (hide) / `0s` (show). Tray reserves fixed min-height 92 px (desktop) / 84 px (mobile) when visible so chip insertion causes zero layout shift. Empty tray over the whole time = tray hidden; when the last chip is removed, tray fades out 220 ms `--ease-hover`.
- `.tray-chip`: 64×64 px rounded 14 px thumbnail (desktop), 56×56 (mobile), with 1 px inner highlight and index badge (「1」,「2」… as small number, not emoji) top-left; remove button (×) appears on hover/focus (opacity 0 → 1 140 ms; always visible on touch) with 24 px hit target ≥ 32 px. Press scale 0.94 (§6.1). Hover: scale 1.04 160 ms `--ease-out` (fine pointers only).
- Insert (after clone arrives): chip starts `opacity 0, transform: scale(0.6)`; transitions to `opacity 1, transform: scale(1)` with `360ms cubic-bezier(0.34, 1.56, 0.64, 1)`; accent ring flash `box-shadow` via `::after` opacity 0.9 → 0 over 320 ms `--ease-out`. Ghost placeholder (dashed 1.5 px outline, same size, `opacity 0.5`) is inserted at clone launch (+180 ms) using the same 180 ms `--ease-out` fade+scale 0.9→1 so the tray makes room before the chip arrives; the ghost sits in the same flex slot and is replaced by the real chip in place (no reflow).
- Remove chip: `opacity → 0, transform: scale(0.85)`, 160 ms `--ease-hover`; then remove node (immediately, the remaining chips shift left with a 200 ms `--ease-out` transform retarget — implement with FLIP: record old rects, remove, apply `translateX(delta)` then transition to 0 over 200 ms; skip FLIP when reduced motion). `LuckyAudio.ui('remove')`, `#trayCount` decrements. If round had auto-reset pending? No — round state is derived from tray at draw time only. Removing all chips = round reset (toast none).
- Count (`#trayCount`): on increment, old value `translateY(0→-8px), opacity 1→0` 120 ms; new value `translateY(8px→0), opacity 0→1` 180 ms `--ease-out`; content updates immediately (announced via `aria-live="polite"` on `#trayCount`? Since chips pop rapidly keep `aria-live` off count and announce via `#srLive` once per collect). Use stacked spans or a simple two-span swap.
- 清空: chips stagger out right-to-left, 25 ms apart, each `opacity→0 scale(0.9)` 160 ms; tray hides at end (≤ 220 ms total for 5 chips); round reset; `LuckyAudio.ui('clear')`.
- Tray list overflow: `overflow-x: auto; scrollbar-width: none; scroll-behavior: auto;` `scroll-snap-type: x proximity`; after each insert, `trayList.scrollTo({ left: trayList.scrollWidth, behavior: reduced ? 'auto' : 'smooth' })`.

### 6.10 Library sheet items (shared with library agent's layout)

- Adding photos: drop-zone / 「添加图片」 button inside sheet; new user tiles enter with stagger: `opacity 0, scale(0.94) → 1` 260 ms `--ease-out`, 35 ms stagger, cap stagger at 8 tiles. Remove tile: scale 0.88 + opacity 0, 160 ms, then FLIP shift (reduced: none). Restore samples button: same.
- Empty state (0 photos): `#stage` shows an inline glass empty card 「图片库是空的」 + hint 「点右上角图片库，或把照片直接拖进窗口」 + button 「添加图片」 (opens sheet); carousel pool hidden (`#carousel { opacity: 0 }` 200 ms); `#btnDraw` `aria-disabled="true"`, visually dimmed (`opacity 0.55`), pressing shows toast + error sound; idle & wheel disabled. When the first photo is added: carousel fades in (240 ms `--ease-out`), card pool pops from scale 0.94, state → `idle`, idle timer starts (2600 ms).

---

## 7. Sound timing map & synthesis hints (for `js/audio.js`)

Audio is synthesized with WebAudio only. `LuckyAudio` module API (global, classic script):

```js
window.LuckyAudio = {
  init(), unlock(),                     // create/resume AudioContext on first user gesture
  setEnabled(on), isEnabled(),          // master gain ramp 0/0.9 over 80ms; persisted by app.js
  tick({ speed, frac, strong }),        // spin ticks
  whoosh({ dir: 'up'|'down', dur, gain }),
  chime({ accent, index }),             // landing
  collect(j),                           // tray chip arrival
  ui(kind, opts),                       // 'tap'|'nav'|'segment'|'toggle'|'remove'|'clear'|'snap'|'sheetOpen'|'sheetClose'|'toast'
  error(),                              // invalid action (empty draw, unsupported drop)
  stopAll(),                            // on hidden / draw cancel: duck master to 0 over 40ms and clear scheduled ticks
};
```

Master chain: `sources → per-cue gain → masterGain (0.9) → DynamicsCompressor → destination`. All cues fire **synchronously inside the same rAF callback that commits the visual change**, using `ctx.currentTime` as the start time (never `setTimeout`). When audio is disabled or the context is suspended, calls are no-ops that return immediately (never block visuals).

| Cue | Visual event (same frame) | Trigger time | Waveform / filter | Envelope | Notes |
| --- | --- | --- | --- | --- | --- |
| `tick` | `floor(pos)` crossing during spin | every crossing while `speed ≥ 1.2`, min 28 ms apart | triangle + sine at `f = 1350 + 32 * min(speed, 24)` Hz (13.5→16 cards/s ⇒ 1780→1860 Hz), plus 4 ms noise click through highpass 2500 Hz | attack 2 ms, decay 38 ms (exp), peak gain `0.05 + 0.006 * min(speed, 20)` (→0.13–0.17, `strong` +25%) | `frac` (0..1) can add +40 Hz * frac so each tick "ticks up" slightly; pan alternating ±0.18 stereo for slot-machine texture |
| `whoosh up` | spin start frame | t = 0, duration `tA` (620/520 ms) | white-noise buffer → bandpass, `f: 280 → 2200 Hz` (exp), Q 1.1; plus sine sub `110 → 170 Hz` | noise gain 0 → 0.10 (linear 35% of dur) → 0.02; sub gain 0 → 0.07 → 0.03 | gain × 0.8 for subsequent picks |
| `whoosh down` | first decel frame | t = `tA + tC`, duration 420 ms | same noise, bandpass `f: 1900 → 260 Hz`, Q 1.3 | gain 0.07 → 0.0 (exp-ish) | follows the speed collapse; filters the ear down to the landing |
| `whoosh skip` | skip frame | t = skip start, duration 140 ms | bandpass `1500 → 320 Hz` + small click | gain 0.06 → 0 | replaces the regular down-whoosh |
| `chime` | landing frame (`land()`) | t = 0; second note at +55 ms | sine note `f` from C-pentatonic map of `photo.hue` (`[523.25, 587.33, 659.25, 783.99, 880.00][floor(hue/72) % 5]`), then `1.5 f` (perfect fifth); shimmer sine `2f` gain 0.025 | note1: attack 6 ms, decay to −60 dB over 620 ms (exp); note2: attack 6 ms, decay 480 ms; peak gain 0.14 each | a touch of lowpass 5200 Hz keeps it glassy; on subsequent picks raise `f` one pentatonic step per pick index (max +2 steps) for an ascending run |
| `collect` | chip insertion frame | landing + 540 ms | sine `660 → 990 Hz` (exp over 70 ms) + tiny noise burst (bandpass 3000 Hz, 12 ms) | attack 3 ms, decay 90 ms; gain 0.08 | pitch × `1 + 0.06 * j` for pick ordinal `j` |
| `ui tap` | center card tap / tap | same frame | sine 240 Hz thump + 900 Hz blip | 50 ms, gain 0.05 | |
| `ui nav` | arrow key / arrow button | same frame | sine `1100 Hz` (next) / `980 Hz` (prev), 22 ms | attack 1 ms, decay 22 ms, gain 0.035 | must feel like a whisper |
| `ui snap` | drag snap lands | same frame as settle | sine 320 Hz, 45 ms + noise click | gain `0.03 + 0.04 * strength` | |
| `ui segment` | count selected | same frame | sine 1800 Hz, 18 ms, gain 0.04 | | |
| `ui toggle` | toggle click | same frame | on: sine `600 → 900 Hz` 70 ms; off: `900 → 600 Hz` | gain 0.05 | |
| `ui remove` | chip removed | same frame | sine `700 → 420 Hz` 80 ms | gain 0.05 | |
| `ui clear` | 清空 pressed | same frame | 3 descending blips 800/680/560 Hz, 25 ms apart | gain 0.04 | |
| `ui sheetOpen` | sheet open start | same frame | filtered noise swell 240 ms + sine 180 → 260 Hz | gain 0.03 | airy "materialize" |
| `ui sheetClose` | sheet close start | same frame | same reversed, 180 ms | gain 0.025 | |
| `ui toast` | toast enters | same frame | sine 740 Hz, 30 ms, gain 0.03 | | informational toast only |
| `error` | empty draw / unsupported | same frame | two sines 220 Hz + 233 Hz (beating), 70 ms each, gap 50 ms | gain 0.07 | gentle, not a buzzer |
| idle tick | auto-advance at t = 500 ms | fixed | sine 900 Hz, 24 ms, gain 0.015 | | barely audible |

Rules:
- **Causality**: the sound names the visual event it accompanies — tick = a card crossing center, chime = the card locked in center, collect = the chip landing in the tray, whoosh = acceleration/deceleration. Never play collect before the chip appears.
- **Harmony**: chime fires on the landing frame, collect on the chip-insert frame, toggle/segment on the state-change frame — zero added latency.
- **Utility**: drag tracking has no sound (ticks only during draw spin, not auto-advance or wheel); hover has no sound; only one soft snap when a drag settles.
- Reduced motion: no whooshes, no ticks; chime + collect + ui only.
- Tab hidden / `stopAll()`: ramp master to 0 in 40 ms and cancel all active sources; restore on return.

---

## 8. Reduced motion, low-power, performance

### 8.1 Media queries (bake into both CSS files)

```css
@media (prefers-reduced-motion: reduce) { /* CSS transitions drop transform motion; JS reads matchMedia live */ }
@media (prefers-reduced-transparency: reduce) {
  /* glass surfaces → solid rgba(22,23,28,0.94); backdrop-filter: none; drop inner specular; keep 1px border */
  :root { --refl-opacity: 0; }
}
@media (prefers-contrast: more) {
  /* text rgba(255,255,255,0.98); secondary rgba(255,255,255,0.82); borders rgba(255,255,255,0.45); scrim 0.65; --refl-opacity: 0; focus ring 3px */
}
```

JS listens to all three `matchMedia` change events and updates `#app.dataset.*` / `reducedMotion` / `transparent` flags live. `prefers-reduced-motion` handling is fully specified in §3.7 plus: hover scales off, press scales off, toast/sheet opacity only, chip pop becomes fade 140 ms, landing bounce & light sweep & halo expansion off, ambient crossfade kept (900 ms color/opacity only), drag still tracks 1:1 with instant snap on release.

### 8.2 Low-power / `is-lite`

Enter automatically when either:
- rolling average frame interval over the last 45 frames > `24 ms` while in `spinning` or `dragging` (measured in the single rAF loop; hysteresis: leave only after 180 consecutive frames < 18 ms), or
- `navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4`, or `navigator.deviceMemory && navigator.deviceMemory <= 2`, or `matchMedia('(update: slow)')`.
- Manual override for QA: `__lucky.setLite(true)`; value persists in `sessionStorage` only if forced by QA.

In `is-lite` (`html.is-lite`):
- Pool of visible cards capped at 7 (|d| ≤ 3) desktop / 5 mobile; hide reflections (`--refl-opacity: 0`); ambient blur reduced (`blur(28px)` instead of `60px`); spin blur × 0.55 (max 3.3 px); stage streak overlay hidden; grain texture static (always static); tick sounds thinned to max 14/s; `#halo` glow uses single shadow layer.
- Never disable core feedback (chime, halo opacity, chip insert).

### 8.3 Performance rules

1. **Single rAF loop** (`app.js`). No `setInterval`, no per-tween `requestAnimationFrame`, no CSS animations driving the carousel. `dt = min((now - last) / 1000, 0.05)`; when tab hidden the loop is cancelled (`cancelAnimationFrame`) and restarted on `visibilitychange`; spin resumes from stored `spin.t` (no catch-up).
2. **Only `transform`, `opacity`, and `filter` (blur/brightness, spin-only) are written per frame**; `z-index` written only when its integer value changes (cache `card._z`). Never write `left/top/width/height`, never read layout (`getBoundingClientRect`, `offsetWidth`) inside the loop — measure once at spin start / sheet open / drag start and on resize (ResizeObserver debounced 100 ms).
3. **`will-change` discipline**: `.cf-card { will-change: transform; }` permanently (9 elements). `filter` is not in `will-change`; `.cf-card.is-blurring { will-change: transform, filter; }` only while `spinBlur > 0.1` (add at spin start on pool cards, remove at `land() + 50 ms`). Never put `will-change` on `#ambient`, `.glass` or `#halo`.
4. **Stacking via `perspective` on `#stage`, `transform-style: flat` on `#carousel`** — so `z-index`, `opacity`, `filter` behave consistently. Do not add `backdrop-filter` to any `.cf-card`. Glass blur (`backdrop-filter`) lives only on the 5 static chrome surfaces (header, dock, tray, sheet, toast), never animated in size.
5. **Image work**: all photos pre-decoded to thumbnails (≤ 680 px square for samples; user photos compressed to max 900 px, JPEG q 0.82 in library.js); ambient = 64 px blurred data URL, applied as CSS background on one layer (GPU cached). Never re-encode during interaction.
6. **Grain**: static inline SVG `feTurbulence` data URI at `opacity 0.06`, `pointer-events: none`, no animation. Vignette static radial-gradient.
7. **Memory**: pool elements never recreated; `tray` chips are plain DOM (≤ 30 chips cap: when tray exceeds 30, oldest chips collapse into 「+n」 counter chip with fade 160 ms).
8. **Pause when hidden**: on `visibilitychange` hidden → stop loop, `LuckyAudio.stopAll()`, pause toast timers, remember `spin.t`; on visible → `last = performance.now()`, restart loop, `idleNextAt = now + IDLE_DELAY`.
9. **Frame budget**: per frame in spin: 9 × (string math + 4 style writes ≈ 0.15 ms) + 1 audio schedule every ~4 frames → well under 2 ms JS on M-series; GPU cost dominated by 9 images with 3D transforms and a max 6 px blur — tested target 60 fps on MacBook Air and iPhone-class mobile.

---

## 9. QA hooks — `window.__lucky`

Exposed in every build (tiny, ~2 KB; no security concern for a local-first static app). All methods synchronous unless stated; they return plain JSON-serializable data (never DOM nodes).

```js
window.__lucky = {
  version: '1.0',
  // ---- state ----
  getState(),            // → {
                         //   state: 'boot'|'idle'|'autoAdvance'|'dragging'|'settling'|'spinning'|'landing'|'collecting'|'sheet',
                         //   pos: number, centerIndex: number, photoCount: number,
                         //   spin: null | { phase:'accel'|'cruise'|'decel'|'skip'|'reduced', t, duration, target, progress, speed, travel, skipped },
                         //   draw: null | { count, done, picks:[idx...], resetAt, j },
                         //   tray: [ { index, name, photoId } ... ],
                         //   drawCount: 1|3|5, noRepeat: boolean, soundOn: boolean,
                         //   sheetOpen: boolean, reducedMotion: boolean, lite: boolean,
                         //   idlePaused: boolean, idleNextInMs: number|null, hidden: boolean }
  getCardTransforms(),   // → [{ slot, index, visible, d, x, rot, scale, z, opacity, zIndex, blurPx } × 9]  (pure function re-eval or last applied values)
  getTrayRects(),        // → [{ index, rect:{x,y,w,h} }] in viewport coords
  getCenterRect(),       // → { x, y, w, h } of center .cf-card__media
  getAudioLog(),         // → [{ t: ms-since-load, name, args, spinT|null }] last 200 cues (audio.js records every call even when muted)
  // ---- actions ----
  draw(n?),              // same as pressing 抽取; n optional overrides count for this call
  skip(),                // same as skip-on-click (no-op if not spinning)
  next(), prev(),        // same as ArrowRight / ArrowLeft
  goTo(index, opts?),    // spring to a specific photo index (nearest direction unless opts.forward); opts {instant:true} snaps
  setDrawCount(n),       // 1|3|5
  setNoRepeat(on),
  setSound(on), toggleSound(),
  openLibrary(), closeLibrary(),
  clearTray(), addChipForTest?(...) // NOT provided — use library API
  resetRound(),          // clear tray, reset round flags
  restoreSamples(),      // forwards to LuckyLibrary.restoreSamples()
  // ---- test rig ----
  setRandom(fn),         // fn: () => [0,1); returns previous fn (reset with setRandom(Math.random))
  setTimeScale(x),       // 0.25 = slow-motion for review; scales dt of the rAF clock only (audio still fires on frame)
  setReducedMotion(bool),// overrides media query (null = follow system)
  setLite(bool|null),    // overrides is-lite (null = auto)
  setPaused(bool),       // freeze the rAF clock (for screenshot diffing) — does not change state
  advance(ms),           // step the paused clock by ms and render one frame (only when paused)
  // ---- events ----
  on(event, cb), off(event, cb)   // events: 'statechange' {from,to}, 'spinstart' {j,target,T,D,V,first},
                                  // 'spinend' {j,target,skipped,duration}, 'land' {j,index}, 'cloneStart' {j,index,rect,targetRect},
                                  // 'collect' {j,index}, 'drawcomplete' {picks,totalMs}, 'roundreset' {atPick},
                                  // 'toast' {text,kind}, 'sheetopen', 'sheetclose', 'settle' {centerIndex}, 'import' {added,skipped}
};
```

Determinism for automated tests:
- `__lucky.setRandom(mulberry32(seed))` before `draw()` makes targets, and therefore `T`, `D`, and all landing indices fully deterministic. Example expected values for N = 20: if `rng()` first returns `0.0`, target = first eligible index; with `pos = 0`, `target = 0`, `r = 0`, first profile → `T = 12 + mod(0 - 0 - 12, 20) = 12`, `D = 2.19 s`. `target = 5` → `T = 12 + mod(5-12, 20) = 25`, `A = 0.7883`, `C = 1.9383`, `V = clamp(14, 25/1.9383, 25/0.7883) = 14.0`, `tC = 25/14 - 0.7883 = 0.997 s`, `D = 0.62 + 0.997 + 1.50 = 3.117 s`.
- `body.dataset.state`, `body.dataset.sheetOpen`, `#btnDraw[data-mode]`, `html.classList.contains('is-lite')`, `.cf-card[data-visible="1"]` (≤ 7 desktop / ≤ 5 mobile at rest), `#trayList .tray-chip` count, `#halo` computed opacity are DOM-observable for visual/E2E checks without the debug object.
- Suggested QA scenarios (the reviewer will run these): boot idle auto-advance after 2.6 s then every 3.2 s; hover pauses; draw 1 → lands in 2.19–3.27 s, center index === spin.target, chime logged at same frame as `land`; skip lands ≤ 200 ms later; multi 3 runs 3 spins with 560 ms gaps and 3 unique chips when 不重复 on; exhaustion resets with toast; removal/restore/import persists after reload; keyboard-only run; reduced-motion run; 390×844 layout: 5 visible cards, no horizontal overflow.

---

## Appendix A — constant sheet (single source of truth for `js/app.js`)

```js
const MOTION = {
  pool: { half: 4 },                                           // 9 slots
  geo: {
    desktop: { S: [220, 340], Sfn: 'clamp(220px, min(23.6vw, 38vh), 340px)', gK: 0.585, c: 0.030, thMax: 88, lam: 0.45, zStep: 62, persp: 1100, perspY: '46%', W: 3.5, refl: 0.30 },
    mobile:  { Sfn: 'min(68vw, 300px)', gK: 0.380, c: 0.045, thMax: 84, lam: 0.42, zStep: 52, persp: 900,  perspY: '44%', W: 2.5, refl: 0.22 }
  },
  idle: { firstDelay: 2600, delay: 3200, afterDraw: 4200, afterUser: 3200, duration: 1000, tickAt: 500 },
  spin: {
    first: { tA: 0.62, tD: 1.50, tCmax: 1.15, V0: 14.0, T0: 12 },
    sub:   { tA: 0.52, tD: 1.20, tCmax: 1.00, V0: 12.5, T0: 9 },
    Vmax: 28, firstGapMs: 8000, skipMinMs: 120, skipMaxMs: 200, skipImminentMs: 60,
    tickMinGapMs: 28, tickMinSpeed: 1.2, blurStartSpeed: 2.5, blurK: 0.42, blurMax: 6.0, stretchK: 0.022
  },
  seq: { cloneStartMs: 180, cloneFlyMs: 360, cloneArriveMs: 540, nextSpinMs: 560, cleanupMs: 620, sweepStartMs: 40, sweepMs: 520, rollMs: 180 },
  reduced: { fadeOutMs: 160, fadeInMs: 200, cloneStartMs: 180, nextSpinMs: 480, cleanupMs: 520 },
  land: { bounceT: 0.62, haloInMs: 120, haloOutStartMs: 280, haloOutEndMs: 530 },
  drag: { thMouse: 4, thTouch: 8, clickMaxMouse: 4, clickMaxTouch: 6, clickMaxMs: 600, velWindowMs: 100, velClampPx: 4000, velClampCards: 20, DR: 0.997, projClamp: 4.65, snapClamp: 5, snapResponse: 0.38, snapDampingFlick: 0.78, snapDampingRest: 1.0, flickVelThreshold: 0.6, snapMaxMs: 900, wheelSettleMs: 140, wheelEventClampPx: 240 },
  keys: { arrowSpring: { response: 0.34, damping: 0.86 }, cardTapSpring: { response: 0.42, damping: 0.86 } },
  sound: { master: 0.9 }
};
```

## Appendix B — implementation order (for the app agent)

1. Pool + `layoutPool()` + `placeCard()` at integer `pos` → verify static fan at 1440×900 and 390×844 against §1.3 table.
2. rAF clock + idle timer + `autoAdvance` tween → hover/focus/sheet pause.
3. Spin evaluation (`evalSpin`), `planPicks`, skip, landing, collect clone, tray chips, multi-draw clock.
4. Pointer drag + spring + wheel + tap + keyboard.
5. Audio cues wired to the frame events of steps 2–4 (ticks in loop, chime in `land()`, collect on chip insert).
6. Micro-interactions (press, sheen, segmented, toggle, sheet, toast, drop overlay, button morph).
7. Reduced motion, `is-lite`, `visibilitychange`, `window.__lucky`, then QA scenarios in §9.
