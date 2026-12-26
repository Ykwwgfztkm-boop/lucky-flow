# Liquid Glass on the Web: Research and Implementation Brief for Lucky Flow

Research date: 2026-12-26. Scope: static, no-framework, no-CDN, offline site for **Lucky Flow 「幸运封面」**.
Everything below is written to be copied into `css/liquid-glass.css`, `css/app.css`, `js/audio.js`, and `js/app.js` without adding dependencies.

## Verdict first

1. **Real refractive Liquid Glass (`feDisplacementMap` inside `backdrop-filter: url()`) is Chromium-only as of late 2026.** Safari has an unmerged WebKit PR; Firefox does not accelerate the needed SVG filters. Do not make it load-bearing and do not gate it with `@supports`.
2. **Do not ship WebGL, WebGPU, `html2canvas`, DOM cloning, or per-surface SVG lenses in v1.** The chrome floats over a heavily blurred ambient backdrop, where true lensing is barely visible; the cost, complexity, and cross-browser gaps are not justified. (An optional Chromium-only SVG enhancement is documented below if a later spike wants it.)
3. **Win with the four cross-browser layers:** backdrop blur + saturation, a dark tint with a contrast floor, a masked Fresnel rim + cyan/magenta chromatic fringe, and a pointer-following specular sheen, all under crisp content. Add static film grain and a dynamic color glow. This is what reads as "iOS 26" at a glance.
4. **Glass is for floating chrome only:** header pills, bottom dock, result tray, library sheet. Never put `backdrop-filter` on cards, never nest glass in glass, and cap concurrent glass surfaces at about four. Keep chrome out of the animated carousel region so blur caches are not invalidated every frame.
5. **Cover Flow:** use Swiper's offset math, but drive it with your own rAF loop. Put `perspective` on the stage, apply `translate3d(...) rotateY(...) scale(...)` plus explicit `z-index` per card, and skip `transform-style: preserve-3d`. Render reflections as a mirrored `<img>` with a gradient mask (no blur filter). No Swiper dependency.
6. **Audio:** one lazily unlocked `AudioContext`, cached noise buffer, master limiter. Tick = 2.4–3.3 kHz bandpass noise burst + short low sine "thock"; whoosh = looping bandpass noise with frequency sweep and gain driven by spin speed; chime = 3-note D-major-pentatonic glass arpeggio with sine partials at 1, 2.01, 3.02 and a high-passed sparkle.
7. **Accessibility is part of the material:** honor all three preferences. `prefers-reduced-transparency` is unsupported in Safari and Firefox by default, so add an in-app "减弱透明效果" toggle. `forced-colors` is never active on Safari, so do not rely on it for iOS. Use a two-color focus ring outside glass.

---

## 1. Browser state, verified 2026-12-26

| Capability | Chromium (Chrome/Edge) | Safari / iOS WebKit | Firefox | Decision for Lucky Flow |
| --- | --- | --- | --- | --- |
| `backdrop-filter: blur() saturate() ...` | Chrome 76+ | Safari 18+ unprefixed; Safari 9–17 needs `-webkit-` | Firefox 103+ | Baseline everywhere. Always emit `-webkit-backdrop-filter` then `backdrop-filter`. caniuse global support 97.21%. |
| `backdrop-filter: url(#svg)` with `feDisplacementMap` | Works (Chrome/Edge desktop and Android) | **No.** WebKit bug 245510 open since 2022-09-21; fix PR 68614 still open/merging-blocked, last updated 2026-11-12. Not in Safari 27 notes. | **No.** Backdrop path cannot draw non-GPU-accelerated SVG filters; `feImage`/`feDisplacementMap` incomplete (Mozilla bug 1972363, duplicate of 1961378). | Optional enhancement only, explicitly opt-in. Never the baseline. |
| `@supports (backdrop-filter: url(#x))` / `CSS.supports` | True | True in browsers that parse `url()` but render no refraction | Unreliable | **Never use to gate refraction.** Gate with a runtime Chromium check plus a user/perf flag. |
| `prefers-reduced-motion: reduce` | Chrome 74+ | Safari 10.1+ | Firefox 63+ | Required; drive CSS and JS (stop idle/spin, direct landing). |
| `prefers-reduced-transparency: reduce` | Chrome/Edge 118+ | **Not supported** (WebKit bug 175497) | Firefox 113+ behind a pref only | Honor in CSS and add in-app "减弱透明效果" toggle for Safari/Firefox. |
| `prefers-contrast: more` | Chrome 96+ | Safari 14.1+ | Firefox 101+ | Required. On Safari this is the usable proxy for Increase Contrast. |
| `forced-colors: active` | Chrome 89+ | Never active (no forced-colors mode on Apple platforms) | Firefox 89+ | Required for Windows high contrast; not an iOS/Safari path. |
| `corner-shape: squircle` | Chrome/Edge 139+ | Safari 27.3+ (reported 2026-12-14) | Not supported | Optional cosmetic progressive enhancement; always keep a `border-radius` fallback. |
| `-apple-visual-effect: -apple-system-glass-material` | No | WKWebView only, behind a private preference | No | Do not use. Not a web API. |

Sources for the table: [MDN BCD backdrop-filter](https://github.com/mdn/browser-compat-data/blob/main/css/properties/backdrop-filter.json), [MDN BCD media features](https://github.com/mdn/browser-compat-data/blob/main/css/at-rules/media.json), [caniuse css-backdrop-filter](https://caniuse.com/css-backdrop-filter), [WebKit bug 245510](https://bugs.webkit.org/show_bug.cgi?id=245510), [WebKit PR 68614](https://github.com/WebKit/WebKit/pull/68614), [Mozilla bug 1972363](https://bugzilla.mozilla.org/show_bug.cgi?id=1972363), [Safari 27 beta notes](https://webkit.org/blog/17967/news-from-wwdc26-webkit-in-safari-27-beta/), [W3C svgwg issue 1142](https://github.com/w3c/svgwg/issues/1142), [web-platform-dx corner-shape](https://web-platform-dx.github.io/web-features-explorer/features/corner-shape/).

### What Apple actually defines

Apple's [Materials HIG](https://developer.apple.com/design/human-interface-guidelines/materials) and WWDC25 sessions [219](https://developer.apple.com/videos/play/wwdc2025/219/) / [356](https://developer.apple.com/videos/play/wwdc2025/356/) frame Liquid Glass as a **functional layer** over content, not a card style. Two variants: **Regular** (blurs and adjusts luminosity; safe for text; most controls) and **Clear** (highly translucent; only over rich media; add a dark dimming layer at **35% opacity** when the content behind is bright). It is not to be used as a content-layer decoration or layered glass-on-glass. Accessibility settings are expected to change the material: Reduce Transparency -> more opaque, Increase Contrast -> stronger fill and border, Reduce Motion -> no morph/elastic motion.

Neither Apple nor WebKit ships a public CSS property or official web demo for this. Apple's `-apple-visual-effect` is private to WKWebView ([Alastair, 2025-09-15](https://alastair.is/apple-has-a-private-css-property-to-add-liquid-glass-effects-to-web-content/)). The web version is necessarily an approximation.

### Why `backdrop-filter: url()` is not interoperable

- The Filter Effects Level 2 grammar allows a `<filter-value-list>`, and SVG filter references are part of it; the spec says the first filter function or reference takes the element's Backdrop Root Image ([Filter Effects Module Level 2](https://drafts.csswg.org/filter-effects-2/)). But SVG-filter-on-backdrop behavior is not implemented consistently.
- [WebKit bug 245510](https://bugs.webkit.org/show_bug.cgi?id=245510) documents the gap. Comments from July–September 2026 describe PRs [68613](https://github.com/WebKit/WebKit/pull/68613) (crash/prerequisite), [68614](https://github.com/WebKit/WebKit/pull/68614) (software backdrop path), and [69566](https://github.com/WebKit/WebKit/pull/69566) (WPT edge cases). On 2026-12-26 all three are still open and unmerged; PR 68614 also lists known limits (subframes not captured, rotated/scaled elements sample an axis-aligned region, backdrops moved by accelerated animation only update on repaint).
- Firefox's backdrop path does not draw the non-GPU-accelerated filters that `feImage` + `feDisplacementMap` need ([bug 1972363](https://bugzilla.mozilla.org/show_bug.cgi?id=1972363)).
- [W3C svgwg issue 1142](https://github.com/w3c/svgwg/issues/1142), filed 2026-06-25, requests a standard `BackdropGraphic` input or refraction primitive. It is still open with no vendor commitment. Do not wait for it.
- Practitioner reports agree: the Reatom research brief, kube.io's Chrome-only demo, and the July 2026 [competitive landscape review](https://github.com/Surdeddd/liquidglassjs/blob/main/docs/research/competitive-landscape.md) all classify refraction via SVG-in-backdrop as Chromium-only.

### Library landscape: what to learn, what to skip

Numbers are approximate July 2026 figures from the [LiquidGlassJS competitive landscape](https://github.com/Surdeddd/liquidglassjs/blob/main/docs/research/competitive-landscape.md), cross-checked against primary repos.

| Implementation | Technique | Lesson |
| --- | --- | --- |
| [rdev/liquid-glass-react](https://github.com/rdev/liquid-glass-react) | SVG `feDisplacementMap` in `backdrop-filter` + experimental shader mode | Market leader by downloads, but README warns Safari/Firefox show no displacement; React 19 only; open layout/frame-drop issues. Demo-grade, not a dependency for this project. |
| [LiquidGlassJS](https://github.com/Surdeddd/liquidglassjs) (`@surdeddd/liquidglass`) | Capability-routed backends: `backdrop-filter: url()` on Chromium, `filter: url()` over copied DOM elsewhere, WebGL over owned scenes | The right architecture conceptually, but far too heavy for one static page. Confirms there is no single cross-browser live-backdrop lens. |
| dashersw/liquid-glass-js, liquidGL, ybouane/liquidglass, Specy | WebGL shader over an `html2canvas`/`html-to-image` snapshot | Real dispersion/Fresnel, but the backdrop is a stale raster, expensive to recapture, and breaks on CORS, animations, sticky elements, and scroll. Overkill here. |
| samasante/liquid-glass, PallavAg/liquid-glass-web-react | `filter: url()` on content you own or a counter-positioned live copy | Genuine cross-browser bending, but only for content you duplicate; wrong tool for floating chrome over an ambient field. |
| [shuding/liquid-glass](https://github.com/shuding/liquid-glass), [kube.io](https://kube.io/blog/liquid-glass-css-svg/) | Canvas-generated Snell/SDF displacement map, `feDisplacementMap` in `backdrop-filter` | Best reference for the optional Chromium lens. Snell's law through a convex squircle gives a convex read; `feTurbulence` looks like jelly, not glass. |
| liquid-dom, HTML-in-Canvas | WebGPU + `copyElementImageToTexture()` behind a Chrome flag | The likely future of live-DOM refraction; not shippable now. |
| Apple private property | `-apple-visual-effect` | Not web-accessible. |

### Performance model

Backdrop blur cost scales roughly with `blurred area in device px × kernel radius × concurrent surfaces × invalidation rate`. The invalidation rate is what kills carousel sites: if animated cards move behind glass, the blur is recomputed every frame.

- Budget: up to 4 concurrent glass surfaces on desktop and mobile; blur radius 16–24px; never blur cards.
- Keep header, tray, and dock outside the carousel's animated rectangle, or at least ensure moving cards never pass behind them. Keep the ambient background static during a spin so those blur caches stay valid.
- Never animate `blur()` radius, backdrop size, or the displacement map. Animate `transform` and `opacity` only.
- Avoid `will-change: backdrop-filter`; avoid permanent `will-change` on ancestors. Do not stack a full-screen blurred scrim behind a glass sheet: use a plain `rgba` dim plus the sheet's single glass surface.
- Optional FPS guard: average frame time during a spin; if under ~45fps, set `html[data-perf="low"]` for the session, which drops chrome blur to 10px and disables motion blur and any refraction. Do not auto-degrade for the whole site on a single hiccup.

---

## 2. Recommended glass system

### 2.1 Layer recipe

Applied to each floating surface (`.glass`):

1. **Optics:** element-level `backdrop-filter: blur(20px) saturate(1.8) brightness(1.06)` with a translucent fill. Backdrop-filter does not blur the element's own children, so text stays crisp.
2. **Tint:** dark lifted fill plus a weak top-light gradient; this is the contrast contract, not the blur.
3. **Rim:** a 1px masked gradient ring (bright on top-left and bottom edge) plus inset top highlight; convex read.
4. **Chromatic fringe:** a second, very low-alpha cyan/magenta gradient inside the same masked ring. Keep it subtle; real glass fringing at UI scale is tiny. Do not run three-pass RGB displacement.
5. **Specular sheen:** a radial-gradient layer driven by `--mx/--my` under the content; only on fine pointers; brightens on hover, plus inner illumination and `scale(.97)` on press.
6. **Content:** crisp, high-contrast, above all decorative layers (`z-index: 2`).
7. **Global finish:** static grain overlay below chrome and a vignette; dynamic ambient layer behind everything.

Rules:
- Glass on chrome only. Cards, tray chips, segmented-control thumbs, dock buttons, and sheet list items get **crystal fills** (semi-opaque gradients + inset rim), never their own `backdrop-filter`.
- Never put glass inside a parent with `opacity < 1`, `filter`, `mask`, `clip-path`, `mix-blend-mode`, or `will-change` naming one of those properties; those create a Backdrop Root per the [Filter Effects Level 2 spec](https://drafts.csswg.org/filter-effects-2/). Animate the glass element itself, not an opacity-animated wrapper.
- Spec nuance: the current draft says transforms, `z-index`, and fixed/sticky positioning do **not** create a Backdrop Root. Practitioner claims that transforms always break nested glass are overstated. However, nested `backdrop-filter` itself is a Backdrop Root, and Safari/Chrome have clipping/compositing bugs around transformed and nested glass. Test the sheet on real Safari; keep glass surfaces siblings, not nested.
- Do not put `isolation: isolate` on glass ancestors. `backdrop-filter` already creates a stacking context.
- Always give glass a meaningful fallback fill (around `rgba(14, 14, 20, .78)`) for browsers without backdrop-filter.

### 2.2 Copy-paste CSS

```css
:root {
  color-scheme: dark;
  --glass-blur: 20px;
  --glass-sat: 1.8;
  --glass-fill: rgba(16, 16, 22, 0.46);
  --glass-fill-strong: rgba(14, 14, 20, 0.68);
  --glass-ink: #f8f8fb;
  --glass-muted: rgba(248, 248, 251, 0.74);
  --glass-radius: 28px;
  --glass-shadow: 0 18px 50px rgba(0, 0, 0, 0.42), 0 2px 10px rgba(0, 0, 0, 0.28);
}

.glass {
  position: relative;
  border-radius: var(--glass-radius);
  color: var(--glass-ink);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.02) 36%, rgba(255, 255, 255, 0) 62%),
    var(--glass-fill);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-sat)) brightness(1.06);
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-sat)) brightness(1.06);
  box-shadow:
    var(--glass-shadow),
    inset 0 1px 0 rgba(255, 255, 255, 0.34),
    inset 0 -1px 0 rgba(255, 255, 255, 0.08),
    inset 0 0 0 1px rgba(255, 255, 255, 0.06);
}

/* Fresnel rim + subtle chromatic dispersion, masked to a 1px ring */
.glass::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  padding: 1px;
  border-radius: inherit;
  pointer-events: none;
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.82) 0%, rgba(255, 255, 255, 0.10) 26%, rgba(255, 255, 255, 0.04) 58%, rgba(255, 255, 255, 0.56) 100%),
    linear-gradient(315deg, rgba(110, 220, 255, 0.45) 0%, transparent 28%, transparent 70%, rgba(255, 130, 220, 0.38) 100%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  opacity: 0.78;
}

/* Pointer-following specular sheen, painted under the content */
.glass::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  pointer-events: none;
  background: radial-gradient(220px circle at var(--mx, 28%) var(--my, 0%), rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.06) 38%, transparent 68%);
  opacity: var(--sheen, 0.55);
  transition: opacity 0.2s ease;
}
.glass > * { position: relative; z-index: 2; }

/* Inner controls are crystal/transparent; never add another backdrop-filter */
.lg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: inherit;
  border-radius: 999px;
  cursor: pointer;
  transition: background-color 0.16s ease, transform 0.12s ease;
}
.lg-btn:active { transform: scale(0.97); background: rgba(255, 255, 255, 0.16); }

@media (hover: hover) and (pointer: fine) {
  .glass:hover { --sheen: 0.95; }
  .lg-btn:hover { background: rgba(255, 255, 255, 0.10); }
}

/* Two-color focus ring, outside the glass, not clipped. WCAG C40: >=9:1 between bands. */
:where(button, [href], input, select, textarea, [tabindex]):focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 3px;
  box-shadow: 0 0 0 6px #050507;
}
```

Notes:
- The tint floor (`--glass-fill` ~.46 over an ambient lifted at .55 brightness) is intended to keep white text above 4.5:1 even on the brightest sample. Verify with the brightest bundled image; raise alpha rather than adding heavy text shadows.
- The `.glass::before` masked ring uses both `-webkit-mask-composite: xor` and `mask-composite: exclude`; keep both declarations.
- Large surfaces such as the library sheet should use a stronger fill (`--glass-fill-strong`) and stronger blur (24px), and hide the header/dock/tray while the modal is open to cut concurrent surfaces to one.
- `:focus-visible` box-shadow overrides the glass shadow; that is fine for focus state.

### 2.3 Pointer-following sheen (fine pointers only)

```js
(function initSheen() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let pending = null;
  let raf = 0;
  document.addEventListener('pointermove', (e) => {
    if (!(e.target instanceof Element)) return;
    const el = e.target.closest('.glass');
    if (!el) return;
    pending = { el, x: e.clientX, y: e.clientY };
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!pending) return;
      const { el: g, x, y } = pending;
      pending = null;
      const r = g.getBoundingClientRect();
      g.style.setProperty('--mx', `${(((x - r.left) / r.width) * 100).toFixed(1)}%`);
      g.style.setProperty('--my', `${(((y - r.top) / r.height) * 100).toFixed(1)}%`);
    });
  }, { passive: true });

  document.addEventListener('pointerout', (e) => {
    if (e.pointerType !== 'mouse' || !(e.target instanceof Element)) return;
    const el = e.target.closest('.glass');
    if (el && !el.contains(e.relatedTarget)) {
      el.style.removeProperty('--mx');
      el.style.removeProperty('--my');
    }
  }, { passive: true });
})();
```

For press illumination, on `pointerdown` set `--px/--py` on the pressed control and render a white radial gradient at that point inside its active state; clear it on `pointerup`/`pointercancel`. Keep it on the sheen layer, never on the element carrying `backdrop-filter`. Do not add a travelling highlight at rest; Apple reserves motion for interaction.

### 2.4 Static film grain

Generate a 128px noise tile once with canvas; never animate SVG `feTurbulence` per frame.

```js
function mountGrain() {
  if (window.matchMedia('(prefers-reduced-transparency: reduce)').matches) return;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 150;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  document.documentElement.style.setProperty('--grain-url', `url("${c.toDataURL('image/png')}")`);
  document.querySelector('.grain')?.classList.add('is-on');
}
```

```css
.grain {
  position: fixed;
  inset: 0;
  z-index: 15; /* above ambient + carousel, below chrome */
  pointer-events: none;
  opacity: 0;
  background-image: var(--grain-url);
  background-size: 128px 128px;
  mix-blend-mode: overlay;
}
.grain.is-on { opacity: 0.055; }
```

If `mix-blend-mode: overlay` causes compositing trouble on low-end mobile, switch to normal blending at `opacity: .035`. Hide grain in forced-colors and strong-contrast modes.

### 2.5 Ambient backdrop and dynamic glow

Derive a 48px center-cropped JPEG from the settled center image, let CSS upscale and blur it, and crossfade only two layers. Never crossfade during a spin. The same tiny canvas yields the average RGB for `--glow-rgb`.

```js
const ambLayers = Array.from(document.querySelectorAll('.ambient__layer'));
let ambFront = 0;
let ambToken = 0;

function tinyBackdrop(url, size = 48) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = c.height = size;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        const s = Math.min(img.naturalWidth, img.naturalHeight);
        ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
        const d = ctx.getImageData(0, 0, size, size).data; // throws on a tainted canvas
        let r = 0, g = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
        const n = d.length / 4;
        resolve({
          dataUrl: c.toDataURL('image/jpeg', 0.8),
          rgb: `${Math.round(r / n)} ${Math.round(g / n)} ${Math.round(b / n)}`,
        });
      } catch {
        resolve({ dataUrl: null, rgb: '96 108 138' });
      }
    };
    img.onerror = () => resolve({ dataUrl: null, rgb: '96 108 138' });
    img.src = url;
  });
}

async function setAmbient(url) {
  const token = ++ambToken;
  const tiny = await tinyBackdrop(url);
  if (token !== ambToken) return; // a newer settle won
  const next = 1 - ambFront;
  const el = ambLayers[next];
  el.style.backgroundImage = `url("${tiny.dataUrl || url}")`;
  el.style.opacity = '1';
  ambLayers[ambFront].style.opacity = '0';
  ambFront = next;
  document.documentElement.style.setProperty('--glow-rgb', tiny.rgb);
}
```

```css
.ambient { position: fixed; inset: 0; z-index: 0; overflow: hidden; background: #07070a; }
.ambient__layer {
  position: absolute;
  inset: -8%;
  background: center / cover no-repeat;
  filter: blur(28px) saturate(1.35) brightness(0.55);
  transform: scale(1.1);
  opacity: 0;
  transition: opacity 0.7s ease;
}
.ambient__glow {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(62% 52% at 50% 56%, rgb(var(--glow-rgb, 96 108 138) / 0.42), transparent 72%);
  mix-blend-mode: screen;
}
```

Call `setAmbient(centerPhoto.url)` on initial load and only when the carousel settles after a draw, idle step, or drag. On `file://`, the canvas may be tainted; the catch path uses the original image and CSS blur handles it. `getImageData` works normally over the local HTTP server for same-origin samples and IndexedDB blobs.

### 2.6 Optional Chromium lens (do not ship in v1)

Only consider this after the four-layer glass is polished and measured. A plausible v2 target is one surface over content-rich pixels (for example, the top strip of the library sheet); lensing over an already blurred ambient field is invisible. Gate it with all of: Chromium detection (exclude Chrome/Firefox/Edge on iOS, which are all WebKit), not reduced transparency/solid mode, not `data-perf="low"`, and an explicit user setting. Map constraints from practitioner findings: `feImage` must be an inline data URL (external hrefs fail silently); set `color-interpolation-filters="sRGB"`; regenerate the map from the live element size and radius; keep the map at or below ~512px per side; scale units depend on `filterUnits`.

```js
// Rounded-rect convex lens map. R = inward X shift, G = inward Y shift, 128 = neutral.
function makeLensMap(w, h, radius = 24, bezel = 18, n = 1.5168) {
  radius = Math.min(radius, w / 2, h / 2);
  const B = Math.max(1, Math.min(bezel, radius, h / 2));
  const T = B * 0.7;
  const k = Math.min(1, 512 / Math.max(w, h));
  const mw = Math.max(8, Math.round(w * k));
  const mh = Math.max(8, Math.round(h * k));
  const c = document.createElement('canvas');
  c.width = mw; c.height = mh;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(mw, mh);
  const eps = 1e-4;
  const f = (x) => Math.pow(1 - Math.pow(1 - x, 4), 0.25); // convex squircle bevel
  const shifts = new Float32Array(mw * mh);
  const normals = new Float32Array(mw * mh * 2);
  let maxShift = 0;

  for (let j = 0; j < mh; j++) {
    for (let i = 0; i < mw; i++) {
      const px = (i + 0.5) / k, py = (j + 0.5) / k;
      const dx = px - w / 2, dy = py - h / 2;
      const qx = Math.abs(dx) - (w / 2 - radius);
      const qy = Math.abs(dy) - (h / 2 - radius);
      const d = radius - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0));
      if (d <= 0 || d >= B) continue; // outside the rounded rect, or flat interior

      let nx, ny; // inward normal
      if (qx > 0 && qy > 0) {
        const L = Math.hypot(qx, qy);
        nx = -Math.sign(dx) * qx / L;
        ny = -Math.sign(dy) * qy / L;
      } else if (qx > qy) {
        nx = -Math.sign(dx); ny = 0; // left/right edge
      } else {
        nx = 0; ny = -Math.sign(dy); // top/bottom edge
      }

      const x = Math.min(1, d / B); // 0 at outer rim, 1 at inner edge
      const x1 = Math.min(1, x + eps), x0 = Math.max(0, x - eps);
      const slope = (f(x1) - f(x0)) / (x1 - x0);
      const thetaS = Math.min(1.3, Math.atan(slope)); // clamp near the vertical edge
      const thetaR = Math.asin(Math.min(1, Math.sin(thetaS) / n));
      const shift = T * Math.tan(thetaS - thetaR);
      const idx = j * mw + i;
      shifts[idx] = shift;
      normals[idx * 2] = nx;
      normals[idx * 2 + 1] = ny;
      if (shift > maxShift) maxShift = shift;
    }
  }

  for (let idx = 0; idx < mw * mh; idx++) {
    const m = maxShift ? shifts[idx] / maxShift : 0;
    img.data[idx * 4] = 128 + normals[idx * 2] * m * 127;
    img.data[idx * 4 + 1] = 128 + normals[idx * 2 + 1] * m * 127;
    img.data[idx * 4 + 2] = 128;
    img.data[idx * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return { href: c.toDataURL('image/png'), maxShift };
}

// One filter per target element, pixel-space (userSpaceOnUse) so scale is in CSS px.
function bindLens(el, filterId, strength = 0.55) {
  const filter = document.getElementById(filterId);
  const feImage = filter.querySelector('feImage');
  const feDisp = filter.querySelector('feDisplacementMap');
  let raf = 0;
  const rebuild = () => {
    raf = 0;
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
    if (w < 2 || h < 2) return;
    const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 24;
    const map = makeLensMap(w, h, r, Math.max(10, Math.min(20, h * 0.28)));
    filter.setAttribute('width', w); filter.setAttribute('height', h);
    feImage.setAttribute('width', w); feImage.setAttribute('height', h);
    feImage.setAttribute('href', map.href);
    feDisp.setAttribute('scale', (map.maxShift * strength).toFixed(2));
  };
  const ro = new ResizeObserver(() => { if (!raf) raf = requestAnimationFrame(rebuild); });
  ro.observe(el);
  rebuild();
  return () => { ro.disconnect(); if (raf) cancelAnimationFrame(raf); };
}

function canRefract() {
  const root = document.documentElement;
  if (root.dataset.solid === 'true' || root.dataset.perf === 'low') return false;
  if (window.matchMedia('(prefers-reduced-transparency: reduce)').matches) return false;
  const ua = navigator.userAgent;
  const iosWebKit = /CriOS|FxiOS|EdgiOS/.test(ua);
  const chromium = !!navigator.userAgentData?.brands?.some((b) => b.brand === 'Chromium')
    || (/Chrome\/\d+/.test(ua) && !iosWebKit && !/Firefox\//.test(ua));
  return chromium;
}
```

```html
<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute">
  <filter id="lg-refract-sheet" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse"
          x="0" y="0" width="640" height="72" color-interpolation-filters="sRGB">
    <feImage href="" x="0" y="0" width="640" height="72" preserveAspectRatio="none" result="map" />
    <feDisplacementMap in="SourceGraphic" in2="map" scale="4" xChannelSelector="R" yChannelSelector="G" />
  </filter>
</svg>
```

```css
/* Base declaration stays for every browser; override only after canRefract() passes. */
.glass--lens {
  -webkit-backdrop-filter: blur(20px) saturate(1.8) brightness(1.06);
  backdrop-filter: blur(20px) saturate(1.8) brightness(1.06);
}
html[data-refract="true"] .glass--lens {
  backdrop-filter: url(#lg-refract-sheet) blur(2px) saturate(1.8) brightness(1.06);
}
```

Use `strength` around 0.4–0.7. Higher blur fights the lens: keep blur at 1.5–4px when refraction is on. If any step throws or the effect looks wrong, remove `data-refract` and fall back to blur.

---

## 3. Cover Flow engineering

### 3.1 The math (from Swiper, adapted)

Swiper's `effect-coverflow` source ([effect-coverflow.ts](https://github.com/nolimits4web/swiper/blob/master/src/modules/effect-coverflow/effect-coverflow.ts), [API docs](https://v9.swiperjs.com/swiper-api#coverflow-effect)) computes for each slide:

```js
centerOffset = (center - slideCenter) / slideSize;       // negative for slides to the right
rotateY = rotate * modifier * centerOffset;              // default rotate: 50
translateZ = -depth * Math.abs(offsetMultiplier);        // default depth: 100
translateX = stretch * offsetMultiplier;                 // default stretch: 0
scale = 1 - (1 - scaleOption) * Math.abs(offsetMultiplier);
zIndex = -Math.round(Math.abs(offsetMultiplier)) + 1;
```

Its defaults are `rotate: 50`, `stretch: 0`, `depth: 100`, `scale: 1`, `modifier: 1`, `slideShadows: true`. There is no reflection option; Swiper only overlays `.swiper-slide-shadow-left/right` gradients whose opacity follows the offset. In practice Cover Flow needs `centeredSlides: true`, `slidesPerView: 'auto'`, and `watchSlidesProgress`.

Our own coordinate: let `d = shortest signed index delta = index - pos` (right positive). Then `rotateY` must be **negative for right-side cards** so their right (outer) edge recedes and they face the center. The adapted formula:

```js
x     = d * cardW * spacing;
z     = -Math.abs(d) * depth;
ry    = -Math.sign(d) * maxTilt * Math.tanh(Math.abs(d) / 1.35);
scale = 1 - scaleDrop * Math.min(Math.abs(d), 3) / 3;
transform = `translate3d(${x}px,0,${z}px) rotateY(${ry}deg) scale(${scale})`;
zIndex = 100 - Math.round(Math.abs(d) * 10);
```

Infinite wrap and visibility:

```js
function shortestDelta(i, pos, n) {
  let d = ((i - pos) % n + n) % n;
  if (d > n / 2) d -= n;
  return d;
}
```

Hide cards beyond the cutoff with `visibility: hidden` so only about 7 (desktop) or 5 (mobile) are painted. Opacity fade on the card element itself (`opacity` on a transformed card is fine; no preserve-3d children are involved).

Suggested tuning, to be adjusted by eye:

| Setting | Desktop 1440x900 | Mobile 390x844 |
| --- | --- | --- |
| Card width | `clamp(200px, 23vw, 320px)` (~320px) | `min(54vw, 220px)` (~210px) |
| Visible full cards / fade band | 7 (`|d| <= 3`), fade 3.0 -> 4.0 | 5 (`|d| <= 2`), fade 2.0 -> 3.0 |
| `spacing` (fraction of card width) | 0.58 | 0.62 |
| `depth` (px per step) | 180 | 120 |
| `maxTilt` (deg) | 68 (d=1 ~43 deg, d=2 ~61 deg, d=3 ~66 deg) | 60 (d=1 ~38 deg, d=2 ~54 deg) |
| `scaleDrop` over 3 steps | 0.20 (d=3 -> 0.80) | 0.22 |
| `perspective` | 1300px | 900px |
| `perspective-origin` | 50% 42% | 50% 42% |
| Reflection | 42% height, 8px gap, 24% opacity | 38% height, 6px gap, 22% opacity |

Calculate drag distance in projected pixels so dragging feels 1:1:

```js
// cardW = measured card width in px; cfg = active breakpoint config
function stepPx(cardW, cfg) {
  return cardW * cfg.spacing * (cfg.perspective / (cfg.perspective + cfg.depth));
}
```

Measure `cardW` from `cards[0].offsetWidth` (or `getBoundingClientRect().width`) on resize. Do **not** `parseFloat` a CSS custom property holding `clamp(...)`; computed custom properties are not resolved to pixels.

### 3.2 Card DOM, CSS, reflection

Keep the 3D context simple: `.cf__viewport` clips; `.cf__stage` holds `perspective`; cards are direct children with transforms. No `preserve-3d`.

```html
<div class="cf" id="carousel">
  <div class="cf__viewport">
    <div class="cf__stage" tabindex="0" role="region" aria-roledescription="封面轮播"
         aria-label="封面轮播，共 20 张。左右方向键浏览，空格键或回车键抽取。" aria-busy="false">
      <div class="cf-card" aria-hidden="true">
        <div class="cf-card__frame">
          <img class="cf-card__img" src="assets/samples/s01.jpg" alt="" draggable="false" decoding="async">
          <span class="cf-card__gloss"></span>
        </div>
        <div class="cf-card__reflection"><img src="assets/samples/s01.jpg" alt="" draggable="false"></div>
      </div>
      <!-- remaining cards -->
    </div>
  </div>
</div>
```

```css
.cf__viewport { position: relative; overflow: hidden; padding: 16px 12px 12px; }
.cf__stage {
  --card: clamp(200px, 23vw, 320px);
  --persp: 1300px;
  position: relative;
  height: calc(var(--card) * 1.48);
  perspective: var(--persp);
  perspective-origin: 50% 42%;
  outline: none;
  touch-action: pan-y;
  user-select: none;
}
@media (max-width: 640px) {
  .cf__stage { --card: min(54vw, 220px); --persp: 900px; }
}
.cf-card {
  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--card);
  height: var(--card);
  margin-left: calc(var(--card) / -2);
  margin-top: calc(var(--card) / -2);
  border-radius: 20px;
  transform-origin: 50% 50%;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
@media (max-width: 640px) { .cf-card { border-radius: 15px; } }

.cf-card__frame {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  overflow: hidden;
  background: #15151b;
  box-shadow:
    0 28px 54px -16px rgba(0, 0, 0, 0.82),
    0 12px 22px -10px rgba(0, 0, 0, 0.55),
    inset 0 0 0 1px rgba(255, 255, 255, 0.10);
}
.cf-card__img { width: 100%; height: 100%; object-fit: cover; display: block; }

.cf-card__gloss {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(128deg, rgba(255, 255, 255, 0.30) 0%, rgba(255, 255, 255, 0.06) 16%, transparent 32%, transparent 72%, rgba(255, 255, 255, 0.08) 100%),
    radial-gradient(120% 70% at 18% 0%, rgba(255, 255, 255, 0.22), transparent 55%);
  mix-blend-mode: screen;
  opacity: 0.75;
}

/* Classic Cover Flow floor reflection. Mask stays on the unflipped wrapper; only the img flips. */
.cf-card__reflection {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 8px);
  height: 42%;
  border-radius: inherit;
  overflow: hidden;
  opacity: 0.24;
  pointer-events: none;
  -webkit-mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.8), transparent 72%);
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.8), transparent 72%);
}
.cf-card__reflection img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transform: scaleY(-1);
}

/* Temporary motion blur: toggle class at speed thresholds; never animate the blur radius. */
.cf__stage.is-fast .cf-card.is-visible .cf-card__img {
  filter: blur(1.4px);
  transform: scale(1.035);
}

.cf__stage:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 6px;
  box-shadow: 0 0 0 9px #050507;
  border-radius: 26px;
}
```

Layout loop:

```js
function layout(pos) {
  const { spacing, depth, maxTilt, scaleDrop } = cfg;
  const edge = cfg.visible / 2;          // 3.5 desktop, 2.5 mobile
  const fadeStart = edge - 0.5;
  const fadeEnd = edge + 0.5;
  for (let i = 0; i < cards.length; i++) {
    const el = cards[i];
    const d = shortestDelta(i, pos, cards.length);
    const ad = Math.abs(d);
    if (ad >= fadeEnd) {
      el.style.visibility = 'hidden';
      el.classList.remove('is-visible');
      continue;
    }
    const opacity = ad <= fadeStart ? 1 : (fadeEnd - ad) / (fadeEnd - fadeStart);
    if (opacity < 0.02) {
      el.style.visibility = 'hidden';
      el.classList.remove('is-visible');
      continue;
    }
    const x = d * cardW * spacing;
    const z = -ad * depth;
    const ry = -Math.sign(d) * maxTilt * Math.tanh(ad / 1.35);
    const scale = 1 - scaleDrop * Math.min(ad, 3) / 3;
    el.style.visibility = 'visible';
    el.classList.add('is-visible');
    el.style.opacity = opacity.toFixed(3);
    el.style.transform = `translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    el.style.zIndex = String(100 - Math.round(ad * 10));
  }
}
```

Do not put `will-change` on all 20 cards. If desired, apply `.cf.is-spinning .cf-card.is-visible { will-change: transform, opacity; }` so at most the visible set is promoted during animation.

### 3.3 Spin timeline, landing, skip

Use a velocity profile instead of a single easing curve: fast spin-up (~18% of duration), cruise (~30%), long deceleration (~52%). The integral below maps progress `u` in [0,1] to distance fraction with peak speed ≈ 1.84x average.

```js
// A=0.18 spin-up, C=0.30 cruise, P=2.4 decel exponent. Normalized so easeSpin(1) === 1.
function easeSpin(u, A = 0.18, C = 0.30, P = 2.4) {
  const D = 1 - A - C;
  let s;
  if (u <= A) s = (u * u) / (2 * A);
  else if (u <= A + C) s = A / 2 + (u - A);
  else {
    const w = Math.min(1, (u - A - C) / D);
    s = A / 2 + C + (D * (1 - Math.pow(1 - w, P + 1))) / (P + 1);
  }
  return s / (A / 2 + C + D / (P + 1));
}

function makeSpinPlan(targetIndex, pos, n) {
  const base = Math.round(pos);
  const delta = ((targetIndex - base) % n + n) % n;
  const turns = Math.max(2, Math.ceil(24 / n)); // at least ~24 card crossings
  const end = base + turns * n + delta;          // integer, end % n === targetIndex
  const distance = end - pos;
  const duration = Math.min(3200, Math.max(2100, 1900 + distance * 14));
  const peak = (distance / (duration / 1000)) / 0.543; // cards per second at cruise
  return { end, duration, peak };
}
```

- The final position is always an integer so the chosen card lands dead center. After completion, normalize `pos = end % n`.
- With `n = 20`, turns = 2 (about 40+ crossings, ~2.4–2.7s). With `n = 5`, turns = 5 (about 25 crossings, ~2.3s).
- Per frame: `u = clamp((now - t0) / duration, 0, 1)`, `next = start + (end - start) * easeSpin(u)`, compute `speed01 = clamp(((next - prev) / dt) / peak, 0, 1)`, update `pos`, call `layout(pos)`, drive whoosh gain, toggle `.is-fast` at `speed01 > 0.62`, and play a tick when `Math.floor(pos)` crosses an integer (the audio layer throttles to >=62ms).
- Remove `.is-fast` on finish. Call `commitCenter()` once on finish: update `aria-label`/live region, set ambient/glow, mark tray state, chime.
- **Skip:** a click on the stage, Space/Enter, or the "跳过" button during a spin cancels rAF and immediately sets `pos = plan.end`; normalize, `layout`, call `commitCenter` with the same chime. For multi-draw, make picks after a skip use a short 700–900ms spin (still skippable) rather than restarting full 2.4s spins.
- Reduced motion: no spin; compute the chosen target, set `pos = end` immediately, layout, and show only a soft 150ms highlight/opacity on the center card and tray update.
- `.is-fast` blur toggle: on at high cruise speed and off below threshold. Scale the image 1.035 inside the clipped frame so blur does not reveal transparent edge samples. Disable under reduced motion and `data-perf="low"`.

Suggested spin targets: avoid the current center card if more than one candidate exists and no-repeat is off. Under no-repeat, exclude tray IDs; if the pool is empty, clear the tray/round, show the toast "本轮已抽完，已自动重置", then continue with the remaining picks. With zero photos, disable draw and show an empty-state prompt to add photos.

### 3.4 Drag, momentum, snap, idle

```js
let drag = null;

// Module-scope cardW (measured card width in px) and cfg (active breakpoint config).
function stepPx() {
  return cardW * cfg.spacing * (cfg.perspective / (cfg.perspective + cfg.depth));
}

function onPointerDown(e) {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (spinning || sheetOpen) return;
  stopAnim();
  pauseIdle();
  drag = {
    id: e.pointerId, x: e.clientX, y: e.clientY,
    startPos: pos, lastX: e.clientX, lastT: performance.now(), v: 0, axis: null,
  };
  e.currentTarget.setPointerCapture?.(e.pointerId);
}

function onPointerMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  if (!drag.axis) {
    if (Math.hypot(dx, dy) < 6) return;
    drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (drag.axis === 'y') { drag = null; scheduleIdle(); return; }
  }
  const now = performance.now();
  const dt = Math.max(1, now - drag.lastT);
  const instV = -((e.clientX - drag.lastX) / dt) * 1000 / stepPx(); // index units per second
  drag.v = drag.v * 0.72 + instV * 0.28;
  drag.lastX = e.clientX;
  drag.lastT = now;
  pos = drag.startPos - dx / stepPx();
  layout(pos);
}

function onPointerUp(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  let target = Math.round(pos);
  if (Math.abs(d.v) > 0.55) {
    target = d.v > 0 ? Math.floor(pos) + 1 : Math.ceil(pos) - 1;
  }
  snapTo(target, 170, d.v, commitCenter);
  scheduleIdle();
}
```

- Listen to `pointerdown` on `.cf__viewport`, `pointermove`/`pointerup`/`pointercancel` on it (or capture on viewport). If `pointercancel` fires, snap to the nearest integer. Ignore any second pointer while dragging.
- `touch-action: pan-y` on the stage lets vertical gestures scroll while horizontal drags stay with the carousel. `user-select: none` on the stage; `draggable="false"` on images.
- `snapTo(target, stiffness, initialVelocity, done)` is a critically damped spring: `c = 2 * sqrt(k)`, `a = -k * (pos - target) - c * v`, integrate with `dt <= 0.032`, stop when `|pos - target| < 0.002 && |v| < 0.02`. Use `k = 170` for user snaps (~0.45s) and `k = 42` for idle steps (~1.2s). Carry the drag velocity into the snap. Under reduced motion, set `pos = target` immediately.
- Idle: after 5s without interaction, advance +1 every 3.4s with the soft spring. Pause on pointer hover, keyboard focus inside the carousel, active drag, sheet open, document hidden, and any spin; reschedule on leave/close/blur. Never run idle rotation under reduced motion. Ambient crossfade happens only when the spring settles.
- `commitCenter()` must be idempotent: guard against calling `setAmbient` twice for the same photo.

### 3.5 Cover Flow pitfalls

- **Shadow and focus-ring clipping:** put `overflow: hidden` only on the outer viewport; never on the perspective stage or any 3D card wrapper. Leave top padding and stage height for the drop shadow, focus ring, and reflection. Full clipping of the stage clips side cards' shadows abruptly at the edges; a horizontal edge fade can be done with a mask on the outer viewport (not the stage).
- **Z-order:** with perspective + per-card transforms (no `preserve-3d`), paint order is normal stacking order. Set explicit `z-index`; center highest, farther cards lower. Reflection stays inside its card so center's floor reflection naturally sits below scaled-down side cards.
- **Misleading `preserve-3d` advice:** you do not need `preserve-3d` or `backface-visibility: hidden` for this effect. `preserve-3d` adds flattening traps (opacity, filter, overflow, mask on intermediate wrappers) and Safari snapshot/compositing quirks. If you do use it, every intermediate wrapper must preserve 3D and avoid grouping properties. Keep tilt below ~75 degrees so backfaces never show.
- **Centering:** center cards with layout (50% + negative half-size margins) rather than `translate(-50%, -50%)` inside the same transform string; mixing percentage translate with 3D transforms is a common source of drift.
- **Reflection mask orientation:** apply `scaleY(-1)` to the inner image only; mask the unflipped wrapper so the fade runs downward. `-webkit-box-reflect` is WebKit-only and not a cross-browser answer. Do not blur reflections with a per-card `filter: blur()`; it is a real performance hit on mobile Safari.
- **Motion blur:** never tween blur radius per frame; toggle a fixed-blur class at a speed threshold. `filter: blur()` combined with many 3D-transformed layers can be expensive on iOS; verify on a real phone, and disable in low-power mode.
- **Infinite-wrap landing:** compute the target as an integer `end` congruent to the target index modulo `n`, at least `turns * n` ahead of the current position; otherwise the spin lands between cards or takes a backward path.
- **Safari 3D compositing:** reported issues include vanishing slides when an ancestor has a 3D transform and an intermediate `overflow: hidden`, and jank when many layers are forced. Keep painted cards to 7/5, avoid unnecessary `will-change`, and test in real iOS Safari.
- **Pointer edge cases:** call `setPointerCapture`, handle `pointercancel`, ignore secondary pointers, reset velocity state after cancel, and never start a drag on a control inside the carousel (there are none in the recommended composite-widget setup).

---

## 4. Synthesized sound (Web Audio only)

### 4.1 Engine rules

- **One `AudioContext` per page**, created lazily on the first `pointerdown`/`touchstart`/`keydown` gesture (capture, passive). Call `ctx.resume()` if suspended and start a one-sample silent buffer inside the gesture for iOS. Autoplay policy blocks sound before a gesture ([MDN Autoplay guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay)); do not construct the context on page load.
- Master chain: `GainNode (0.55) -> DynamicsCompressorNode (threshold -10, knee 8, ratio 8, attack .003, release .2) -> destination`. The limiter prevents clipping when ticks, whoosh, and chime overlap.
- Cache a 1-second mono white-noise `AudioBuffer`; reuse it for ticks, whoosh, and sparkle. Do not allocate buffers per sound.
- Every short-lived node disconnects in `source.onended`.
- Envelopes: `setValueAtTime` then exponential ramps to `0.0001`, never to `0` (targets of 0 throw). Use `setTargetAtTime` for continuous gain control (whoosh speed) and `cancelScheduledValues` before stopping.
- Respect the explicit sound toggle; ramp `master.gain` to 0 or 0.55 with `setTargetAtTime`. Persist the toggle. Do not silently force mute based on `prefers-reduced-motion`; keep audio preference independent. Under reduced motion there is no spin, so simply skip tick/whoosh and play only the settle chime (if sound is on).
- No sound on hover or during idle auto-rotation. No sound before the first gesture. On tab hide, stop the whoosh and cancel rAF; resume cleanly on return.
- Optional battery saver: after ~20s with no sound, call `ctx.suspend()`, clear the timer on the next sound; the next gesture resumes it.

### 4.2 Engine (unlock, noise cache, toggle)

```js
const Sound = (() => {
  let ctx = null;
  let master = null;
  let noise = null;
  let enabled = true;
  let idleTimer = 0;

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = enabled ? 0.55 : 0;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 8;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.2;
      master.connect(limiter).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    // iOS needs a source started inside the gesture.
    try {
      const s = ctx.createBufferSource();
      s.buffer = ctx.createBuffer(1, 1, 22050);
      s.connect(ctx.destination);
      s.start(0);
    } catch {}
  }

  function getNoise() {
    if (!noise) {
      const len = Math.floor(ctx.sampleRate * 1);
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return noise;
  }

  function setEnabled(on) {
    enabled = !!on;
    if (master) master.gain.setTargetAtTime(enabled ? 0.55 : 0.0001, ctx.currentTime, 0.02);
    if (!enabled) whooshStop(0.06);
    try { localStorage.setItem('lf.sound', enabled ? '1' : '0'); } catch {}
  }

  function noteActivity() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }, 20000);
  }

  // Attach once, capture + passive. Keep listening so a suspended context resumes on later gestures.
  for (const ev of ['pointerdown', 'touchstart', 'keydown']) {
    document.addEventListener(ev, unlock, { capture: true, passive: true });
  }
  try { enabled = localStorage.getItem('lf.sound') !== '0'; } catch {}

  return { unlock, getNoise, setEnabled, noteActivity, get ctx() { return ctx; }, get master() { return master; }, get enabled() { return enabled; } };
})();
```

Place the `tick`, `whooshStart`/`whooshSpeed`/`whooshStop`, and `chime` functions below inside the same IIFE, before its `return`, so they share the closure variables `ctx`, `master`, `enabled`, and `getNoise()`. Add them to the returned object, for example `return { unlock, setEnabled, tick, whooshStart, whooshSpeed, whooshStop, chime, noteActivity }`. Call `noteActivity()` whenever a sound starts, and call `unlock()` on `visibilitychange`/`pageshow` when visible so a suspended context recovers.

### 4.3 Tick (soft mechanical click), throttled to >=62ms

```js
let lastTickAt = -Infinity;

function tick(intensity = 0.6) {
  if (!ctx || !enabled || ctx.state !== 'running') return;
  const now = performance.now();
  if (now - lastTickAt < 62) return;
  lastTickAt = now;
  const t = ctx.currentTime;

  // 1. Airy click: 45ms bandpass-filtered noise
  const src = ctx.createBufferSource();
  src.buffer = getNoise();
  src.playbackRate.value = 0.9 + Math.random() * 0.2;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 2400 + Math.random() * 900; // 2.4-3.3 kHz
  bp.Q.value = 3.2;
  const g = ctx.createGain();
  const amp = 0.10 + 0.08 * intensity;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(amp, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
  src.connect(bp).connect(g).connect(master);
  src.start(t, Math.random() * 0.5, 0.045);
  src.stop(t + 0.045);
  src.onended = () => { src.disconnect(); bp.disconnect(); g.disconnect(); };

  // 2. Body "thock": 190 -> 110 Hz sine, 55ms
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(190, t);
  o.frequency.exponentialRampToValueAtTime(110, t + 0.035);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(amp * 0.55, t + 0.004);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
  o.connect(og).connect(master);
  o.start(t);
  o.stop(t + 0.06);
  o.onended = () => { o.disconnect(); og.disconnect(); };
}
```

### 4.4 Whoosh (one looping noise voice per spin)

```js
let whooshSrc = null, whooshFilter = null, whooshGain = null;

function whooshStart(durationSec) {
  if (!ctx || !enabled || ctx.state !== 'running') return;
  whooshStop(0.05);
  const t = ctx.currentTime;
  whooshSrc = ctx.createBufferSource();
  whooshSrc.buffer = getNoise();
  whooshSrc.loop = true;

  whooshFilter = ctx.createBiquadFilter();
  whooshFilter.type = 'bandpass';
  whooshFilter.Q.value = 0.9;
  whooshFilter.frequency.setValueAtTime(260, t);
  whooshFilter.frequency.exponentialRampToValueAtTime(1500, t + durationSec * 0.35);
  whooshFilter.frequency.exponentialRampToValueAtTime(420, t + durationSec);

  whooshGain = ctx.createGain();
  whooshGain.gain.setValueAtTime(0.0001, t);
  whooshSrc.connect(whooshFilter).connect(whooshGain).connect(master);
  whooshSrc.start(t);
}

// Call once per animation frame with speed01 in [0, 1].
function whooshSpeed(speed01) {
  if (!whooshGain) return;
  whooshGain.gain.setTargetAtTime(0.012 + 0.14 * speed01, ctx.currentTime, 0.06);
}

function whooshStop(fade = 0.12) {
  if (!whooshSrc) return;
  const src = whooshSrc, bp = whooshFilter, g = whooshGain;
  whooshSrc = whooshFilter = whooshGain = null;
  const t = ctx.currentTime;
  g.gain.cancelScheduledValues(t);
  g.gain.setTargetAtTime(0.0001, t, Math.max(0.01, fade / 3));
  try { src.stop(t + fade + 0.05); } catch {}
  src.onended = () => { src.disconnect(); bp.disconnect(); g.disconnect(); };
}
```

Let the frequency sweep run on a schedule; let JS drive only the gain (via `whooshSpeed`) so per-frame updates do not fight a pre-scheduled envelope. On skip or finish, call `whooshStop(0.08)`. If a new spin starts, `whooshStart` stops the old voice first.

### 4.5 Glass chime (settle)

D-major pentatonic arpeggio: D6 (1174.66 Hz), E6 (1318.51 Hz), A6 (1760.00 Hz), staggered 75ms, each with sine partials at 1, 2.01, and 3.02 for a glassy inharmonic shimmer. For the last pick of a multi-draw, add D7 (2349.32 Hz).

```js
function chime(final = false) {
  if (!ctx || !enabled || ctx.state !== 'running') return;
  const t0 = ctx.currentTime + 0.01;
  const notes = final ? [1174.66, 1318.51, 1760.00, 2349.32] : [1174.66, 1318.51, 1760.00];
  const partials = [[1, 1], [2.01, 0.34], [3.02, 0.14]];

  notes.forEach((freq, i) => {
    const st = t0 + i * 0.075;
    const noteGain = ctx.createGain();
    noteGain.gain.setValueAtTime(0.0001, st);
    noteGain.gain.exponentialRampToValueAtTime(0.10 * (1 - i * 0.10), st + 0.008);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, st + 1.25);
    noteGain.connect(master);

    partials.forEach(([mult, amp]) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq * mult;
      o.detune.value = (Math.random() - 0.5) * 4; // +/-2 cents
      const pg = ctx.createGain();
      pg.gain.value = amp;
      o.connect(pg).connect(noteGain);
      o.start(st);
      o.stop(st + 1.3);
      o.onended = () => { o.disconnect(); pg.disconnect(); };
    });
    setTimeout(() => noteGain.disconnect(), Math.ceil((st - ctx.currentTime + 1.4) * 1000));
  });

  // Airy sparkle: high-passed noise, 0.5s
  const n = ctx.createBufferSource();
  n.buffer = getNoise();
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 6500;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.0001, t0);
  ng.gain.exponentialRampToValueAtTime(0.028, t0 + 0.02);
  ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
  n.connect(hp).connect(ng).connect(master);
  n.start(t0, 0.1, 0.55);
  n.stop(t0 + 0.55);
  n.onended = () => { n.disconnect(); hp.disconnect(); ng.disconnect(); };
}
```

Note: in `chime`, `noteGain` has no source that ends at the note level; disconnecting via `setTimeout` is acceptable, or route partials through a shared per-note gain whose last oscillator's `onended` disconnects it. Keep the setTimeout short and one per note.

### 4.6 Mix and CPU budget

| Layer | Peak gain (pre-master) | Duration | Concurrent nodes |
| --- | --- | --- | --- |
| Tick | 0.10–0.18 | 45–60ms | 2 per tick, >=62ms apart |
| Whoosh | 0.012–0.152 | spin duration | 3 nodes total for the whole spin |
| Chime note | 0.10 fundamental + partials | 1.25s | 3 notes x 3 oscillators (4 x 3 on final) |
| Sparkle | 0.028 | 0.5s | 3 nodes |

All gain values are starting points; verify on laptop speakers and headphones. The limiter handles overlap. The whole idle state creates zero audio nodes. There is no `setInterval`; schedule everything against `ctx.currentTime`.

---

## 5. Preference modes and accessibility

### 5.1 What each mode changes

| Mode | Carousel | Ambient / glass | Sound | Notes |
| --- | --- | --- | --- | --- |
| Default | Idle auto-rotate; full spin; spring snap; motion blur; reflection | Blur, sheen, chromatic rim, grain, glow; 700ms ambient crossfade | Tick, whoosh, chime; default on; unlock on first gesture | 60fps target; <=4 glass surfaces. |
| `prefers-reduced-motion: reduce` | No auto-rotate; draw sets target instantly with a <=150ms highlight/opacity cue; no spring bounce, no momentum, no blur; keyboard and drag still work 1:1 | Keep static 3D layout; ambient changes instantly (or 150ms opacity); no sheen transition | Skip tick/whoosh (no spin); keep settle chime if sound is on. Do not auto-mute | User controls still work; nothing is removed, only non-essential motion. |
| Reduced transparency (CSS media + in-app toggle) | Unchanged | No `backdrop-filter`; solid dark surfaces (#111116 / #131318), 1px visible border, soft shadow; ambient replaced by flat dark gradient; hide sheen/grain/glow | Unchanged | Needed because Safari/Firefox lack the media query. In-app label "减弱透明效果". |
| `prefers-contrast: more` / Increase Contrast | No motion blur; keep core feedback | Solid near-black surfaces (#050507), white text, 1.5px near-white border, no grain/sheen/chromatic fringe/ambient blur; focus ring stronger | Unchanged | Works in Safari 14.1+. Treat as stronger than reduced transparency. |
| `forced-colors: active` | Same layout; no decorative effects | `Canvas` / `CanvasText`; `backdrop-filter: none`; hide `::before`/`::after` decorations and grain; system colors for controls; 2px outline `Highlight` on focus | Unchanged | Windows high contrast. Never matches on Safari. |

### 5.2 CSS for solid, high-contrast, and forced-colors

```css
/* JS sets html[data-solid="true"] when the OS prefers reduced transparency OR the in-app toggle is on. */
@media (prefers-reduced-transparency: reduce) {
  .glass {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    background: #131318;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 12px 36px rgba(0, 0, 0, 0.45);
  }
  .glass::before { opacity: 0.35; }
  .glass::after { display: none; }
  .ambient { display: none; }
  .ambient__glow, .grain { display: none; }
  body { background: #08080b; }
}

html[data-solid="true"] .glass {
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
  background: #131318;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 12px 36px rgba(0, 0, 0, 0.45);
}
html[data-solid="true"] .glass::before { opacity: 0.35; }
html[data-solid="true"] .glass::after { display: none; }
html[data-solid="true"] .ambient,
html[data-solid="true"] .ambient__glow,
html[data-solid="true"] .grain { display: none; }
html[data-solid="true"] body { background: #08080b; }

@media (prefers-contrast: more) {
  .glass {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    background: #050507;
    color: #ffffff;
    box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.88), 0 10px 30px rgba(0, 0, 0, 0.6);
  }
  .glass::before, .glass::after, .ambient, .ambient__glow, .grain { display: none; }
  .cf-card__frame { box-shadow: 0 20px 44px rgba(0, 0, 0, 0.85), inset 0 0 0 2px rgba(255, 255, 255, 0.75); }
  .cf-card__gloss { display: none; }
  .lg-btn:hover, .lg-btn:active { background: #26262c; }
  body { background: #050507; }
  .cf__stage.is-fast .cf-card.is-visible .cf-card__img { filter: none; transform: none; }
}

@media (forced-colors: active) {
  .glass, .glass:hover {
    background: Canvas;
    color: CanvasText;
    border: 1px solid CanvasText;
    box-shadow: none;
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .glass::before, .glass::after, .ambient, .ambient__glow, .grain,
  .cf-card__gloss, .cf-card__reflection { display: none; }
  .cf-card__frame { box-shadow: none; border: 2px solid CanvasText; }
  .lg-btn { color: ButtonText; }
  :where(button, [href], input, select, textarea, [tabindex]):focus-visible {
    outline: 2px solid Highlight;
    outline-offset: 3px;
    box-shadow: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ambient__layer { transition: none; }
  .glass::after { transition: none; }
  .lg-btn { transition: background-color 0.12s linear; }
  .lg-btn:active { transform: none; }
  .cf__stage.is-fast .cf-card.is-visible .cf-card__img { filter: none; transform: none; }
  .tray__item, .toast { animation: none !important; }
}
```

Under reduced motion, open and close the library sheet with opacity only (no slide or scale); handle that entrance in JS or with a dedicated media query in `app.css`. Do not simply set `transform: none` on a sheet whose closed state relies on a transform.

Keep media blocks separate; CSS cannot combine a selector list with `@media`. If both the OS setting and the in-app toggle can apply, the duplicated `html[data-solid="true"]` rules are intentional.

### 5.3 JS preference wiring and in-app solid toggle

```js
const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const mqTransparency = window.matchMedia('(prefers-reduced-transparency: reduce)');
const mqContrast = window.matchMedia('(prefers-contrast: more)');

let reduceMotion = mqMotion.matches;
let solidPref = false;
try { solidPref = localStorage.getItem('lf.solid') === '1'; } catch {}

function syncSolid() {
  const solid = mqTransparency.matches || solidPref;
  document.documentElement.dataset.solid = String(solid);
  // The toggle reflects the effective state; if the OS preference is on, disable un-setting it.
  const btn = document.getElementById('solid-toggle');
  if (btn) {
    btn.setAttribute('aria-checked', String(solid));
    btn.disabled = mqTransparency.matches;
  }
}

function onMotionChange(e) {
  reduceMotion = e.matches;
  if (reduceMotion) {
    stopIdle();
    // If a spin is running, finish it immediately via the skip path.
    skipSpin?.();
  } else {
    scheduleIdle();
  }
}

mqTransparency.addEventListener?.('change', syncSolid);
mqMotion.addEventListener?.('change', onMotionChange);
mqContrast.addEventListener?.('change', () => { /* optional perf tweak: cancel motion blur */ });
syncSolid();
```

- `prefers-reduced-transparency: reduce` is matched by JS even in Safari where it always returns false; the in-app toggle is the practical fallback. Persist `lf.solid`; `syncSolid` makes OS "reduce" win.
- On the toggle change: `solidPref = next; try { localStorage.setItem('lf.solid', next ? '1' : '0'); } catch {}; syncSolid();`. Label it "减弱透明效果" and put it in the library sheet's display section, not the primary dock.
- For reduced motion, the JS flag must gate idle scheduling, spin duration, spring snapping, ambient transitions, and motion blur. CSS alone is not enough because the carousel is JS-driven.
- Add a `change` listener to `mqMotion` and update behavior live; no reload required.

### 5.4 Keyboard, focus, ARIA, dialog

- **Carousel is one composite widget.** Put `tabindex="0"` on `.cf__stage` (a single tab stop) instead of 20 focusable cards. Cards are `aria-hidden="true"`, non-focusable `<div>`s; clicking a side card recenters it, and clicking the stage during a spin skips. This gives `Space`/`Enter` to "抽取" without competing with a card button.
- **Keys:** `ArrowLeft`/`ArrowRight` change center by -1/+1 (snap; instant under reduced motion); `Space`/`Enter` draws when idle and skips when spinning; `Escape` closes the sheet. Scope global shortcuts so they do nothing while focus is in a button, input, or the sheet; native button activation wins. Add `aria-keyshortcuts` on the stage/draw button if useful.
- **Live regions:** a visually hidden `role="status" aria-live="polite" aria-atomic="true"` announces settled center ("当前封面：第 3 张，共 20 张，山间清晨") and draw results ("已抽取：山间清晨。本轮已抽 1 张，共 3 张。"). Do not announce every tick or every card crossing while spinning. Set `aria-busy="true"` on the stage during a spin and `false` on settle.
- **Sheet:** use native `<dialog>` (`showModal()`), which supplies focus trapping, Esc/cancel, inert background, and focus return. Put the glass surface on the dialog or its inner panel; label with `aria-labelledby`. Disable opening it during a spin, or skip the spin first. `Esc` closes via `cancel`; also handle a close button. While open, pause idle; optionally hide header/dock/tray under the scrim to keep one glass surface active.
- **Segmented control 1/3/5:** `role="radiogroup" aria-label="抽取数量"` with three `role="radio"` buttons (roving tabindex; Left/Right/Up/Down move selection) or native radio inputs. Show checked state with a crystal thumb, `aria-checked`.
- **No-repeat switch:** `<button type="button" role="switch" aria-checked="true" id="no-repeat">不重复</button>` with a visible state track/thumb. Persist if desired.
- **Sound toggle:** icon button in the header with `aria-pressed` and `aria-label="声音：开"` / `"声音：关"`; bespoke inline SVG with `aria-hidden="true"`, stroke 1.75, no emoji. "抽取" and "图片库" buttons have visible text labels or `aria-label`.
- **Drag-and-drop anywhere:** listen on `window` for `dragenter`/`dragover` (preventDefault, show overlay), `dragleave` (counter), and `drop` (preventDefault, process `dataTransfer.files`). Use a plain dark overlay, not a full-screen backdrop blur. Filter to decodable images and report rejected files via toast. The overlay should be `aria-hidden="true"`; announce additions through the status region.
- **Empty state:** when zero photos, show a clear panel with "添加照片" and "恢复示例图片" in the stage, disable "抽取", and announce the state. The tray hides or shows an empty hint; avoid an empty glass tray costing a blur surface if it can be hidden cleanly.
- **Focus visibility:** the two-color white/black ring outside glass is required on every interactive control; verify against both bright and dark photos. In forced-colors, keep `outline: 2px solid Highlight` and no box-shadow.

---

## 6. Integration notes for Lucky Flow

- **Files and globals:** classic `<script defer>` files with IIFEs exposing `window.LuckyFlow.Library`, `.Audio`, `.App`; no ES modules (file:// CORS). `assets/samples/manifest.js` sets `window.LUCKY_FLOW_SAMPLES = [{ id, file, title, rgb }]`; never `fetch()` JSON, which fails on file://.
- **Samples:** ~20 square-cropped JPEGs from Lorem Picsum (Unsplash license), ~1000x1000, quality ~80, local only. Precompute an `rgb` average per sample in the manifest as a glow fallback. No network requests at runtime.
- **User photos:** accept image files via picker (`accept="image/*" multiple`) and window drop. Decode with `createImageBitmap` or `Image`, downscale longest edge to 1280px, center square is not required because cards use `object-fit: cover`; encode JPEG quality 0.82 (or WebP if supported) and store the Blob plus `{ id, name, createdAt, rgb }` in IndexedDB. Keep object URLs and revoke them when removing photos. On quota or IndexedDB failure (possible on file://), keep an in-memory copy, show a toast that it is session-only, and continue.
- **Removed samples:** track hidden sample IDs (localStorage or an IndexedDB settings record), not by deleting files. "恢复已移除的示例" clears the hidden set. The library sheet also lists samples with remove controls; no confirm dialog needed.
- **Tray:** a picked thumbnail flies from the center card's bounding rect to the new tray slot with WAAPI (`transform` + `opacity`, ~550ms, `cubic-bezier(.2,.8,.2,1)`); under reduced motion, skip the flight and update the tray in place. Tray items are solid/crystal chips (no backdrop blur). Removing a photo from the library also removes it from the tray and picked set; if the tray becomes empty, the round resets.
- **Draw pool and no-repeat:** maintain `pickedIds` for the current round. For each pick, candidates = photos not in `pickedIds` when no-repeat is on, else all photos (avoid the current center if more than one candidate). If no-repeat exhausts the pool, clear tray + `pickedIds`, toast "本轮已抽完，已自动重置", then continue the remaining picks; with a single photo this can reset each pick, which is acceptable. If the user removes/toggles photos mid-round, reconcile `pickedIds` against current photo IDs.
- **Center commit:** after every settle, normalize `pos`, set the stage's accessible label/current announcement, call `setAmbient(center.url)`, and update the glow. Do not call it mid-spin. On initial load, call it once after images and fonts are ready; a dark base color avoids a flash.
- **Draw disabling:** disable draw when there are no photos or during an active spin (the button becomes "跳过" while spinning). Disable count/no-repeat/library controls during multi-draw; a skip advances the current pick. Escape during a spin does nothing unless a sheet is open.
- **Layout budget at 1440x900:** header ~64px + 20px top; stage card ~320px + reflection ~150px; tray ~92px; dock ~84px + 20px bottom. Total fits with gaps if the stage height is ~480px; reduce card max to 300px if the tray crowds the stage. At 390x844: header ~56px; card ~210px + reflection ~86px; tray ~78px; dock ~76px. Keep header, tray, dock outside the stage rectangle so no glass overlaps moving cards.
- **Offline check:** DevTools Network with cache disabled must show only localhost requests; no Google Fonts, no CDN icons, no audio files. System font stack: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`.

---

## 7. Consolidated pitfall checklist

### Glass and backdrop-filter
- [ ] Baseline blur uses both `-webkit-backdrop-filter` and `backdrop-filter`.
- [ ] No `backdrop-filter: url()` in baseline CSS; no `@supports` gate for refraction.
- [ ] No nested glass; inner buttons/chips are crystal fills only.
- [ ] No glass inside an ancestor with `opacity < 1`, `filter`, `mask`, `clip-path`, `mix-blend-mode`, or `will-change` naming one of those.
- [ ] Glass surfaces are <=4 concurrently; none overlap the spinning carousel; ambient is static during spin.
- [ ] No blur radius, glass size, or displacement map animation.
- [ ] Sheet uses a plain dim scrim, not a second full-screen blur; optional hiding of background chrome.
- [ ] Tint floor verified against the brightest sample for 4.5:1 white text; increased contrast switches to solid surfaces.
- [ ] `prefers-reduced-transparency` is backed by an in-app toggle because Safari/Firefox do not support it.
- [ ] Hover-only styles are wrapped in `@media (hover: hover) and (pointer: fine)`.

### Cover Flow
- [ ] No `overflow: hidden` on the perspective stage or 3D wrappers; clipping only on the outer viewport.
- [ ] No `preserve-3d` requirement; explicit `z-index`; center card highest.
- [ ] Cards centered via layout margins, not percentage translate inside the 3D transform.
- [ ] Reflection is a mirrored `<img>` inside an unflipped masked wrapper; no `-webkit-box-reflect`, no per-card blur.
- [ ] Far cards set `visibility: hidden`; only 5–7 painted.
- [ ] `cardW` measured from layout; infinite-wrap target `end` is an integer congruent to the chosen index.
- [ ] Blur toggles as a fixed class at speed thresholds, never as a per-frame radius; disabled in reduced motion/low-power.
- [ ] `touch-action: pan-y`; pointer capture; `pointercancel` handled; velocity resets.
- [ ] Idle pauses on hover, focus, drag, sheet, hidden tab; stopped under reduced motion; rAF cancelled when idle/hidden.

### Audio
- [ ] `AudioContext` created on first gesture; silent buffer started for iOS; resumed on tab restore.
- [ ] Single context, cached noise buffer, master limiter, node cleanup in `onended`.
- [ ] Every exponential ramp targets `0.0001`; `cancelScheduledValues` before stop; no `setInterval`.
- [ ] Ticks throttled to >=62ms; whoosh single voice; skip fades whoosh in ~80ms and chimes once.
- [ ] Sound toggle ramps master gain and persists; no audio before first gesture; no hover sounds.
- [ ] Tested at laptop-speaker volume and on headphones; no harsh clipping when tick + whoosh + chime overlap.

### Accessibility and product
- [ ] Reduced motion: no auto-rotate, no spin, no bounce/momentum, no blur; direct landing with short opacity feedback; chime still plays if sound is on.
- [ ] `prefers-contrast: more` and `forced-colors: active` both styled; Safari forced-colors not assumed.
- [ ] Two-color focus ring, outside glass, not clipped; `forced-colors` uses `Highlight`.
- [ ] Composite carousel widget: single tab stop, arrows browse, Space/Enter draw/skip, live region announces only settled states.
- [ ] `<dialog>` sheet with focus trap, Esc close, focus return; shortcuts scoped away from controls and sheet.
- [ ] Every sound has a visual counterpart; sound toggle has accessible state.
- [ ] Zero emoji; all icons inline SVG (stroke 1.75); no external fonts, CDN, or audio files.
- [ ] Works with local HTTP server and degrades gracefully on file:// (IndexedDB/canvas taint fallbacks).

---

## 8. Notes for reconciling the parallel design docs

These documents were written in parallel; the implementation owner should resolve these points explicitly rather than copying both versions:

- **Safari and `prefers-reduced-transparency`:** `design-apple-liquid-glass.md` states that the media query works on Safari 17+. It does not: Safari has no implementation as of Safari 27.x (WebKit bug 175497), and Firefox only supports it behind a pref. A CSS-only fallback will never activate on iPhone or macOS Safari. Use an in-app "减弱透明效果" toggle (persisted) and optionally map `prefers-contrast: more` as well.
- **Rotation sign and geometry:** `design-ux.md` uses right-positive `d = i - pos` and negative `rotateY` on the right; `design-motion.md` describes left as `d > 0` and uses a different sign narrative, up to 88°/84° tilt, and `zStep = 62`. `design-ux.md` uses up to 52°. Pick one convention. This brief uses right-positive `d` (right card gets negative `rotateY`), with a capped 60–68° `maxTilt`. Verify the fan visually; the exact decay curve matters less than consistent signs, explicit z-index, and flat 3D context.
- **Spin blur:** `design-motion.md` computes a fresh `blur(0–6px)` and per-card `filter` every frame; `design-ux.md` suggests up to 4px; this brief recommends a fixed blur class (about 1.4px) toggled at speed thresholds, or an overlay, because changing a filter radius forces re-rasterization and `filter` + 3D layers are costly on iOS. If the team wants 4–6px, prototype first and keep it gated behind lite mode / reduced motion; fall back to the threshold approach if frames drop.
- **Optional SVG refraction:** `design-apple-liquid-glass.md` §3.4 uses `feTurbulence` displacement, a `@supports` gate, and sets `-webkit-backdrop-filter: none` in the override. `feTurbulence` reads as wobbly water rather than a convex lens; `@supports` is not a trustworthy gate; and the override must never be applied on Safari/iOS. Keep it default-off, gate with the runtime Chromium check, exclude `CriOS`/`FxiOS`/`EdgiOS`, and prefer the SDF convex map in §2.6 if the team keeps the enhancement. Deleting the enhancement is also a valid outcome.
- **Glass surface budget:** `design-apple-liquid-glass.md` allows up to 10 fixed `backdrop-filter` elements (including toast and the full-screen drop overlay), and `design-ux.md` gives toast a 24px blur. This brief recommends at most about 4 concurrent glass surfaces and plain `rgba` dim/overlay layers without backdrop blur for scrim, toast, and drop overlay. At minimum, do not blur full-screen overlays while the carousel is spinning, and measure on mobile.
- **Class names:** `design-ux.md` specifies `.lg` / `.lg--pill` / `.lg--sheet` / `.lg--tray` / `.lg--dock`; `design-apple-liquid-glass.md` uses `.glass` plus weight classes. The snippets here use `.glass` as neutral reference code; map them to the chosen token and class system rather than shipping two parallel glass implementations.
- **Timing and extras:** `design-motion.md` adds a 9-slot DOM pool, horizontal wheel support, and specific idle schedules (2.6s / 3.2s / 4.2s). Those are product choices and do not conflict with this brief's constraints: keep only the visible set painted, cancel rAF when hidden, and never run idle motion under reduced motion.

---

## 9. Sources

Primary specifications, vendor docs, and bug trackers:
- [Apple HIG: Materials](https://developer.apple.com/design/human-interface-guidelines/materials) (Clear dimming 35%, functional layer, regular vs clear)
- [Apple: Adopting Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass)
- [WWDC25 session 219: Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/) and [session 356](https://developer.apple.com/videos/play/wwdc2025/356/)
- [W3C Filter Effects Module Level 2](https://drafts.csswg.org/filter-effects-2/) (backdrop-filter, Backdrop Root triggers)
- [W3C CSS Transforms Level 2](https://drafts.csswg.org/css-transforms-2/) (3D rendering context and flattening)
- [W3C svgwg issue 1142](https://github.com/w3c/svgwg/issues/1142) (interoperable backdrop displacement, filed 2026-06-25)
- [WebKit bug 245510](https://bugs.webkit.org/show_bug.cgi?id=245510), [PR 68614](https://github.com/WebKit/WebKit/pull/68614), [PR 68613](https://github.com/WebKit/WebKit/pull/68613), [PR 69566](https://github.com/WebKit/WebKit/pull/69566)
- [Mozilla bug 1972363](https://bugzilla.mozilla.org/show_bug.cgi?id=1972363), duplicate of [1961378](https://bugzilla.mozilla.org/show_bug.cgi?id=1961378)
- [MDN: backdrop-filter](https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter)
- [MDN: prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
- [MDN: prefers-reduced-transparency](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-transparency)
- [MDN: Web Audio API best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)
- [MDN: Autoplay guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay)
- [WCAG 2.2 Technique C40: two-color focus indicator](https://www.w3.org/WAI/WCAG22/Techniques/css/C40)
- [WebKit: News from WWDC26, Safari 27 beta](https://webkit.org/blog/17967/news-from-wwdc26-webkit-in-safari-27-beta/)
- [Swiper effect-coverflow source](https://github.com/nolimits4web/swiper/blob/master/src/modules/effect-coverflow/effect-coverflow.ts) and [Swiper v9 API](https://v9.swiperjs.com/swiper-api#coverflow-effect)
- [MDN browser-compat-data](https://github.com/mdn/browser-compat-data) and [caniuse css-backdrop-filter](https://caniuse.com/css-backdrop-filter) (fetched 2026-12-26)
- [web-platform-dx: corner-shape](https://web-platform-dx.github.io/web-features-explorer/features/corner-shape/)
- [Alastair: Apple private -apple-visual-effect](https://alastair.is/apple-has-a-private-css-property-to-add-liquid-glass-effects-to-web-content/)

Practitioner research and implementation references:
- [Reatom: Liquid Glass on the web (2025-2026 research brief)](https://github.com/reatom/reatom/blob/60f81eab7ac19b5b4d73bbe4bdb12d9ac570fbaf/examples/gallery/docs/liquid-glass-web.md) (SDF/Snell maps, four-layer model, state table, performance rules)
- [kube.io: Liquid Glass in the Browser, Refraction with CSS and SVG](https://kube.io/blog/liquid-glass-css-svg/) (Snell maps, feDisplacementMap encoding, Chrome-only demo)
- [LiquidGlassJS: Liquid Glass for the Web, Competitive Landscape (July 2026)](https://github.com/Surdeddd/liquidglassjs/blob/main/docs/research/competitive-landscape.md)
- [rdev/liquid-glass-react](https://github.com/rdev/liquid-glass-react)
- [CSS-Tricks: Getting Clarity on Apple's Liquid Glass](https://css-tricks.com/getting-clarity-on-apples-liquid-glass/)
- [html-in-canvas.dev: Liquid Glass Effect in CSS and WebGL](https://html-in-canvas.dev/liquid-glass-effect/)
- [ui-craft sound reference](https://github.com/educlopez/ui-craft/blob/HEAD/skills/ui-craft/references/sound.md) and [tiks procedural UI sounds](https://github.com/rexa-developer/tiks) (Web Audio recipes, envelopes, cleanup)
- [web-audio-synthesis reference](https://github.com/ai-workspace-lab/xworkspace-core-skills/blob/c674688ee7527521f5afd12cc13beaeffb11b70c/skills/audio-production/sound-fx-for-video/references/web-audio-synthesis.md)
- [Addy Osmani: Cover Flow with Modern CSS](https://addyosmani.com/blog/coverflow/) (alternative scroll-driven approach, for reference only; this brief uses rAF for full spin control)
