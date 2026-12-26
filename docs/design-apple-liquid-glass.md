# Lucky Flow 「幸运封面」— Apple Liquid Glass 视觉设计规范（深色主题）

> 适用对象：CSS / JS / HTML 实现者与后续审核者。
> 范围：整站最终视觉与材质语言（暗色主题），覆盖桌面 1440×900 与移动 390×844。
> 参考基因：iOS 26 Liquid Glass、visionOS、macOS Tahoe；方法来自 `apple-design` 与 `soft-skill` 两份参考。
> 本文所有数值均为可直接落地的最终值；class 名可按既有实现微调，但 **token 名、颜色、层级、圆角、玻璃配方以本文为准**。

实现文件映射（仅供对照，不要越界修改）：

| 文件 | 承接本文内容 |
| --- | --- |
| `css/liquid-glass.css` | 第 2 节全部 tokens；第 3 节 `.glass*` 材质基底；第 5 节图标尺寸规则；第 6 节偏好回退 |
| `css/app.css` | 第 4 节各组件布局与状态；字体阶梯；响应式断点 |
| `js/app.js` | 写入 `--mx / --my`、`--glow-rgb`、`--spin-blur`、`--card-glow`；切换 `.is-center / .is-landed / .is-spinning / .is-open` 等状态类 |
| `index.html` | 第 4 节 markup 结构；第 5 节 inline SVG；`data-glass` 属性 |

### 跨文档对齐（与 `design-ux.md`、`design-motion.md` 并读）

三份文档同日并行产出，按以下优先级执行，避免实现者卡住：

- **文案、状态与行为规则、撤销 / 新手引导 / 图片分组 / 边界情况、`data-testid`**：以 `design-ux.md` 为准；本文中的文案是「文案所在位置与样式」，若与 UX 文案表不一致，文字换成 UX 的，样式保留本文的。
- **卡片几何（尺寸、俯仰、透视、池化 9 槽）、抽取时间轴、速度曲线、落定光晕 / 回弹时序、背景切换时机**：以 `design-motion.md` 为准（§1.2–1.7、§3、§4）。本文 §4.3.2 已改写为与其 §1.2–1.3 同一套公式，若 motion 后续调整，以 motion 为准。
- **颜色 token 名与数值、材质配方、圆角、阴影、字体字阶、图标**：以本文为准（`--accent: #FFC66D`、`--focus: #86BDFF`、`--r-card: 30/24px`、`--r-sheet: 36/28px` 等）。
- **z-index**：header/chrome 50（在 tray 40、dock 45 之上）→ sheet 80 → drop 90 → toast 95（始终在 sheet 之上）→ grain 100。
- **不重复**：默认开启；**开始抽取前**若「本轮未抽过的剩余」小于本次张数（且总池足够），先清空托盘与本轮记录、toast 后正常抽满（细则见 `design-ux.md` §4.3）。
- **类名映射**（若实现沿用 `design-motion.md` 的 DOM 契约，按下表把本文的材质挂到既有类名上即可，token 与数值不变）：

| 本文（自洽参考实现） | `design-motion.md` DOM 契约 | 说明 |
| --- | --- | --- |
| `.glass-chrome` | `.glass--pill` | 同一种薄玻璃重量（品牌胶囊、图标按钮、toast 变体） |
| `.glass-dock` | `.glass--dock` / `.glass--tray` | 同一种中厚玻璃重量（dock、托盘） |
| `.glass-sheet` | `.glass--sheet` | 同一种厚玻璃重量（抽屉、空状态面板） |
| `.btn-draw` | `.draw-btn` | 着色玻璃主按钮 |
| `.card-wrap` / `.card` | `.cf-card` / `.cf-card__media` | 3D 容器 / 实体卡片 |
| `.coverflow` | `#carousel` + `#stage` | 轮播原点容器 / 舞台 |
| `.landing-ring` | `#halo` | 落定光晕（单圈 + 外发光） |
| `.backdrop` | `#ambient` | 环境背景（A/B 双层 + 辉光） |
| `.tray` / `.dock` / `.sheet` / `.toast` / `.empty` | `#trayDock` / `#dock` / `#sheetLibrary` / `.toast` / `.empty-state` | 同概念 |
| `--glow-rgb` | `--accent`（motion 的 `photo.accent`） | 主色；两者可同时写入，避免二选一 |

---

## 1. 艺术方向与 Design Read

### Design Read（一段话）

这不是一个「带玻璃效果的抽奖网页」，而是 **一台摆在暗房里的光学仪器**：整个屏幕是一块近黑的影院画布，正在被中央那张照片的放大虚影缓慢染色；照片本身像一块带白边的厚相纸，立在一条看不见的弧面上，左右两张向内收拢、微微倾斜，倒影落在黑玻璃台面上。所有可操作的部件——顶部的品牌胶囊、底部的胶囊底座、结果托盘、图片库抽屉——都像从同一块液态玻璃上切下来的实体，浮在内容之上 1 层到 2 层的位置：边缘有一圈被光打亮的折射白线，顶部有一道细高光，鼠标划过时高光像手电筒一样在玻璃表面滑动。整屏只有一个暖琥珀色（「幸运」色）用来标记「抽取 / 选中 / 命中」，其余全是黑、白、灰和照片本身的颜色。安静时它自己慢慢转；按下「抽取」的瞬间，整条弧面像老虎机转轮一样加速、带出轻微动态模糊和合成音，再像有阻尼的机械轮一样缓缓停稳，命中那张照片弹一下、亮一圈、被吸进底部的玻璃托盘里。情绪关键词：**暗、静、贵、有触感、命中时有仪式感**。

### 五个形容词

1. **Cinematic（电影感）** — 近黑底、大虚化、宽幅暗角、胶片颗粒，像 Apple 发布会 Keynote 里的一段演示。
2. **Luminous（通透流光）** — 不是磨砂塑料，而是有厚度、有折射边、有顶光的液态玻璃。
3. **Tactile（可触摸）** — 每个胶囊、每张卡片都有实体重量：按下会缩、松开会弹、拖动 1:1 跟手。
4. **Restrained（克制）** — 96% 的画面是中性黑白灰；颜色来自照片本身和唯一的琥珀强调色。
5. **Playful（克制里的玩心）** — 仪式感只集中在「抽取」一个动作：转轮、弹跳、光晕、托盘飞入，其余时刻一律安静。

### 要避免的（What to avoid）

- 霓虹赛博朋克：青色 + 品红发光描边、网格地平线、扫描线。
- 紫粉渐变（`#7C3AED → #EC4899`）——「AI 味」最强的配色捷径。
- 彩色玻璃按钮：每个按钮一个颜色。整站只有一个强调色（暖琥珀），一个系统焦点色（冷蓝，只用于键盘焦点）。
- 磨砂玻璃叠磨砂玻璃：大玻璃面板里再放浅色半透明按钮，可读性会塌。
- 满屏 `box-shadow` 彩色辉光和 `text-shadow` 发光字。
- 圆角不统一：胶囊、卡片、抽屉各用一套半径；或小圆角 + 胶囊混搭。
- 居中的 emoji 标题、粗描边图标、Material 风格实心图标、常见的系统外字体（Inter / Roboto / Arial）。
- 廉价的 3D：卡片不加透视直接 `translateX` 平铺；左右卡片不倾斜、不缩小；没有倒影；用 `linear` 缓动。
- 转圈过程中背景跟着闪现（strobe）——背景只在停稳后交叉淡入淡出。

---

## 2. 最终 Design Tokens

全部放在 `css/liquid-glass.css` 的 `:root`。`color-scheme: dark` 固定写死（本版只做深色主题）。

```css
/* ============================================================
   Lucky Flow — Design Tokens (dark, iOS 26 Liquid Glass direction)
   ============================================================ */
:root {
  color-scheme: dark;

  /* ── 1. Canvas 画布 ─────────────────────────────────────── */
  --canvas-0: #050608;            /* 最深：页面底 / 抽屉内陷 */
  --canvas-1: #0A0C10;            /* 默认页面底 */
  --canvas-2: #11141A;            /* 不透明回退面（reduced-transparency） */
  --canvas-3: #181C24;            /* 控件凹槽 / 次级面 */
  --canvas-4: #222732;            /* 悬浮 / hover 面 */
  --scrim: rgba(3, 4, 6, 0.56);   /* 抽屉遮罩 */
  --scrim-strong: rgba(2, 3, 5, 0.74);

  /* ── 2. 文字层级（在近黑底上实测目标：主 ≥ 7:1，次 ≥ 4.5:1，辅 ≥ 4.5:1） ── */
  --text-primary: #F5F5F7;        /* 标题、品牌、按钮主文案 */
  --text-secondary: #B4B9C4;      /* 正文、说明、未选中标签 */
  --text-tertiary: #8A909E;       /* 辅助说明、kbd 提示、占位 */
  --text-disabled: rgba(245, 245, 247, 0.30);
  --text-on-accent: #1C1304;      /* 琥珀按钮上的深色字（约 11.8:1） */
  --text-on-light: #101216;       /* 白色滑块上的字 */

  /* ── 3. 发丝线 / 描边 ───────────────────────────────────── */
  --hairline-soft: rgba(255, 255, 255, 0.06);
  --hairline: rgba(255, 255, 255, 0.10);
  --hairline-strong: rgba(255, 255, 255, 0.18);
  --hairline-top: rgba(255, 255, 255, 0.34);  /* 顶缘受光 */
  --hairline-dark: rgba(0, 0, 0, 0.48);       /* 玻璃内壁暗线 */

  /* ── 4. 强调色：一个暖琥珀（幸运/抽取/选中）+ 一个冷蓝（仅键盘焦点） ── */
  --accent: #FFC66D;              /* Lucky Amber */
  --accent-hi: #FFD892;
  --accent-mid: #FFC26A;
  --accent-lo: #F0A248;
  --accent-ink: #1C1304;
  --accent-soft: rgba(255, 198, 109, 0.16);
  --accent-line: rgba(255, 198, 109, 0.42);
  --accent-glow: rgba(255, 176, 72, 0.52);
  --focus: #86BDFF;               /* 键盘焦点环，仅此一处用冷色 */
  --focus-halo: rgba(134, 189, 255, 0.30);
  --danger: #FF7A7A;              /* 仅删除悬停时使用 */
  --danger-soft: rgba(255, 122, 122, 0.18);

  /* 动态色：JS 从中心图取色后写入（空格分隔的 RGB 三元组）；默认暖琥珀 */
  --glow-rgb: 255 190 110;
  --tint-rgb: 110 150 255;

  /* ── 5. 玻璃材质 tint（四种重量，详见第 3 节） ───────────── */
  --glass-top-sheen: rgba(255, 255, 255, 0.14);
  --glass-chrome-top: rgba(34, 37, 46, 0.46);
  --glass-chrome-bot: rgba(17, 19, 26, 0.52);
  --glass-dock-top: rgba(24, 27, 35, 0.60);
  --glass-dock-bot: rgba(10, 12, 17, 0.68);
  --glass-sheet-top: rgba(22, 24, 32, 0.76);
  --glass-sheet-bot: rgba(9, 11, 15, 0.84);
  --glass-well: rgba(0, 0, 0, 0.42);           /* 玻璃上的「凹槽」，不是玻璃 */
  --glass-solid-fill: rgba(255, 255, 255, 0.07);      /* 玻璃面板内的实心次级按钮 */
  --glass-solid-fill-hover: rgba(255, 255, 255, 0.12);
  --glass-rim: linear-gradient(
    155deg,
    rgba(255, 255, 255, 0.62) 0%,
    rgba(255, 255, 255, 0.16) 24%,
    rgba(255, 255, 255, 0.05) 46%,
    rgba(255, 255, 255, 0.10) 70%,
    rgba(255, 255, 255, 0.34) 100%
  );
  --glass-blur-chrome: blur(20px) saturate(170%) brightness(1.08);
  --glass-blur-dock: blur(28px) saturate(180%) brightness(1.06);
  --glass-blur-sheet: blur(40px) saturate(160%) brightness(0.96);
  --glass-blur-draw: blur(12px) saturate(170%) brightness(1.08);

  /* ── 6. 圆角（连续圆角观感：大半径 + 同心递减 + 胶囊） ───── */
  --r-xs: 8px;
  --r-sm: 12px;
  --r-chip: 14px;
  --r-md: 18px;
  --r-lg: 24px;
  --r-card: 30px;                 /* Cover Flow 卡片（桌面）；移动端 24px */
  --r-xl: 32px;
  --r-sheet: 36px;                /* 桌面抽屉；移动底部抽屉 28px */
  --r-pill: 999px;
  --r-full: 50%;

  /* ── 7. 间距（4px 基准） ─────────────────────────────────── */
  --sp-1: 4px;
  --sp-2: 8px;
  --sp-3: 12px;
  --sp-4: 16px;
  --sp-5: 20px;
  --sp-6: 24px;
  --sp-7: 28px;
  --sp-8: 32px;
  --sp-10: 40px;
  --sp-12: 48px;
  --sp-16: 64px;

  /* ── 8. 字体与字阶（系统字体；中文 PingFang SC；数字 ui-rounded） ── */
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
    "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif;
  --font-rounded: ui-rounded, "SF Pro Rounded", -apple-system, BlinkMacSystemFont,
    "PingFang SC", system-ui, sans-serif;

  --text-display: clamp(2.25rem, 1.4rem + 3vw, 3.5rem); /* 36 → 56：仅空状态大标题 */
  --text-brand: 1.3125rem;     /* 21px  Lucky Flow 品牌字 */
  --text-title: 1.0625rem;     /* 17px  抽屉标题、空状态标题 */
  --text-body: 0.9375rem;      /* 15px  正文、说明 */
  --text-control: 0.9375rem;   /* 15px  按钮、分段控件 */
  --text-caption: 0.75rem;     /* 12px  辅助说明、徽标 */
  --text-eyebrow: 0.6875rem;   /* 11px  微型标签（本轮抽到 / 共 N 张） */
  --text-numeral: 0.9375rem;   /* 15px  ui-rounded 数字 */

  --track-display: -0.03em;    /* 大字号负字距 */
  --track-brand: -0.022em;
  --track-title: -0.012em;
  --track-body: -0.004em;      /* 正文接近 0 */
  --track-caption: 0.006em;    /* 小字号微正字距 */
  --track-eyebrow: 0.09em;     /* 全大写 + 宽字距 */

  --leading-display: 1.04;
  --leading-brand: 1.12;
  --leading-title: 1.3;
  --leading-body: 1.5;

  /* ── 9. 阴影（中性黑，带环境光扩散；不用纯黑硬阴影） ─────── */
  --shadow-chrome: 0 10px 30px -10px rgba(0, 0, 0, 0.60), 0 2px 8px rgba(0, 0, 0, 0.32);
  --shadow-dock: 0 28px 64px -20px rgba(0, 0, 0, 0.75), 0 10px 24px -10px rgba(0, 0, 0, 0.55);
  --shadow-sheet: 0 48px 120px -28px rgba(0, 0, 0, 0.85), 0 12px 32px -12px rgba(0, 0, 0, 0.60);
  --shadow-card: 0 40px 80px -24px rgba(0, 0, 0, 0.72), 0 14px 28px -12px rgba(0, 0, 0, 0.50);
  --shadow-card-center: 0 48px 96px -24px rgba(0, 0, 0, 0.78), 0 18px 36px -14px rgba(0, 0, 0, 0.55);
  --shadow-accent: 0 10px 30px -8px rgba(255, 168, 58, 0.52), 0 2px 6px rgba(0, 0, 0, 0.38);

  /* ── 10. 尺寸与布局 ─────────────────────────────────────── */
  --card-size: clamp(220px, min(23.6vw, 38vh), 340px); /* 对齐 design-motion.md §1.2：1440×900 → 340；390×844 → 265（下方媒体查询覆盖） */
  --chrome-inset: 20px;          /* 顶部 chrome 距边 */
  --chrome-h: 46px;              /* 顶部胶囊高 */
  --dock-h: 68px;                /* 桌面 dock 高 */
  --dock-inset: 24px;            /* 桌面 dock 距底 */
  --tray-h: 60px;                /* 桌面托盘高 */
  --tray-gap: 12px;              /* 托盘与 dock 间距 */
  --touch-min: 44px;             /* 最小可点区域 */

  /* ── 11. 动效 ───────────────────────────────────────────── */
  --dur-instant: 100ms;          /* 按下反馈 */
  --dur-fast: 180ms;             /* hover / 小状态 */
  --dur-med: 320ms;              /* 滑块、chip、toast */
  --dur-slow: 520ms;             /* 抽屉、飞入托盘 */
  --dur-settle: 900ms;           /* 背景交叉淡入（对齐 design-motion.md §1.7 的 --t-ambient） */
  --ease-standard: cubic-bezier(0.32, 0.72, 0, 1);      /* Apple 抽屉/停稳曲线 */
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);       /* 与 design-motion.md 对齐（自动轮播前进） */
  --ease-spring: cubic-bezier(0.34, 1.36, 0.44, 1);     /* 滑块、chip 弹出 */
  --ease-spring-soft: cubic-bezier(0.22, 1.25, 0.36, 1);/* 卡片落定回弹 */

  /* ── 12. 层叠顺序（禁止随意写 z-index: 9999） ─────────────── */
  --z-backdrop: 0;      /* 环境背景、调色、暗角 */
  --z-stage: 10;        /* Cover Flow 舞台 */
  --z-chrome: 50;       /* 顶部品牌胶囊、右上图标（高于 tray 40 / dock 45，对齐 design-ux.md §0.1） */
  --z-tray: 40;         /* 结果托盘 */
  --z-dock: 45;         /* 底部停靠栏 */
  --z-toast: 60;        /* 普通 toast（无抽屉时） */
  --z-scrim: 70;        /* 抽屉遮罩 */
  --z-sheet: 80;        /* 图片库抽屉 */
  --z-drop: 90;         /* 拖拽照片覆盖层 */
  --z-toast-top: 95;    /* 抽屉/拖拽之上的 toast */
  --z-grain: 100;       /* 全局胶片颗粒，盖在所有层之上 */

  /* ── 13. 胶片颗粒（内联 SVG data URI，无外部文件） ─────────── */
  --grain-url: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='2' stitchTiles='stitch' seed='7'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23g)'/%3E%3C/svg%3E");
  --grain-opacity: 0.055;
}

/* 平板 / 移动几何档（< 900px）：与 design-motion.md §1.2 的 Mobile 列对齐 */
@media (max-width: 899px) {
  :root { --card-size: min(68vw, 300px); }   /* 390 → 265；768 → 300 */
}

/* 移动端（≤ 640px）覆盖 */
@media (max-width: 640px) {
  :root {
    --card-size: min(68vw, 300px); /* 390 → 265，对齐 design-motion.md §1.2 */
    --chrome-inset: 12px;
    --chrome-h: 44px;
    --dock-h: 126px;
    --dock-inset: 12px;
    --tray-h: 56px;
    --tray-gap: 10px;
    --r-card: 24px;
    --r-sheet: 28px;
    --text-brand: 1.1875rem;  /* 19px */
    --grain-opacity: 0.045;
  }
}
```

### 字体与字距使用规则

| 角色 | 字体 | 字号 / 行高 / 字重 / 字距 | 用途 |
| --- | --- | --- | --- |
| Brand 品牌 | `--font-sans` | `--text-brand` / 1.12 / 600 / `--track-brand` | 「Lucky Flow」字标 |
| Display 展示 | `--font-sans` | `--text-display` / 1.04 / 600 / `--track-display` | 仅空状态大标题（移动端可降到 `--text-brand` 的 1.5 倍） |
| Title 标题 | `--font-sans` | `--text-title` / 1.3 / 600 / `--track-title` | 抽屉标题、空状态标题、toast 重点 |
| Body 正文 | `--font-sans` | `--text-body` / 1.5 / 400 / `--track-body` | 说明文字；**放在玻璃上时字重升到 500**（vibrancy） |
| Control 控件 | `--font-sans` | `--text-control` / 1 / 600 / `0` | 按钮、分段控件、切换标签 |
| Caption 说明 | `--font-sans` | `--text-caption` / 1.35 / 500 / `--track-caption` | 辅助说明、计数徽标、脚注 |
| Eyebrow 眉标 | `--font-sans` | `--text-eyebrow` / 1.2 / 600 / `--track-eyebrow`，`text-transform: uppercase` | 「本轮抽到」「共 N 张」 |
| Numeral 数字 | `--font-rounded` | `--text-numeral` / 1 / 600 / `0`，`font-variant-numeric: tabular-nums` | 托盘计数、数量徽标、分段数字 |

规则：
- 全局 `body { font-family: var(--font-sans); font-optical-sizing: auto; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }`。
- **字距随字号变化**：大字号负字距，正文接近 0，小字号微正，全大写眉标宽字距。不要全站一个 `letter-spacing`。
- 中文不要人为加粗（避免伪粗体）：`font-synthesis: none;` 中文标题用 600 即可，正文 400 / 玻璃上 500。
- 品牌英文「Lucky Flow」正常大小写（不写全大写），`white-space: nowrap`。中文副标「幸运封面」用 Caption 规格、`--text-secondary`。
- 任何地方都不使用 emoji；星形装饰一律用第 5 节的 inline SVG。

### 颜色使用配比（审核时按此判断是否「克制」）

- 中性黑 / 白 / 灰 + 照片：约 **92%**。
- 暖琥珀 `--accent`：约 **6%**——仅限 ①「抽取」主按钮；② 分段控件选中态（白滑块，非琥珀）；③ 「不重复」开启态；④ 命中卡片辉光与落定光晕；⑤ 托盘里新落入的 chip 描边；⑥ 空状态主按钮。**不要**给标题、图标按钮、背景大面积上琥珀。
- 冷蓝 `--focus`：< 1%，只出现在 `:focus-visible` 焦点环。
- 红色 `--danger`：仅删除按钮 hover 时。

---

## 3. Liquid Glass 材质系统

### 3.1 它和「普通 glassmorphism」差在哪

网上常见的玻璃拟态是：`background: rgba(255,255,255,.08); backdrop-filter: blur(20px); border: 1px solid rgba(255,255,255,.15)`。它在暗色照片背景上会变成一块发灰发脏的磨砂塑料——没有厚度、没有受光、没有层次，而且所有控件长得一样重。

本项目的 Liquid Glass 用 8 条规则把「磨砂」变成「有厚度的玻璃」：

1. **折射边（Lensing edge）**：每条边不是均匀的 1px 白线，而是一圈**渐变边缘光**——左上最亮（约 62% 白），中段几乎消失（5%），右下角有一道回弹光（34%）。这是光从玻璃边沿折射出来的特征，靠 `::before` + `mask-composite: exclude` 实现。
2. **顶部镜面高光 + 底部焦散**：`inset 0 1px 0` 的顶线是全屏最亮的一道白；底部内侧有一道柔和的亮雾（`inset 0 -16px 24px -18px`），模拟光穿过厚玻璃从底缘漏出；左右内侧也有很淡的侧壁反光——这是「厚度」的来源。
3. **跟随指针的镜面高光（Specular sheen）**：高光位置由 `--mx / --my` 控制，鼠标在玻璃上移动时，一小块白色镜面反射跟着走；离开后回到顶部默认位。这让玻璃在物理上「有表面」。
4. **自适应色调（Adaptive tint）**：`backdrop-filter` 带 `saturate(160–180%)` 和 `brightness(0.96–1.08)`——玻璃会放大背后照片的颜色，而不是把它洗成灰色；同时背景的模糊虚影只使用居中照片，玻璃自然「吸」到当前照片的色。
5. **四种重量形成深度层级**：顶部 chrome 最轻（薄、透、柔影）→ 底部 dock 与托盘中等偏厚（更暗、更大投影、更强顶光）→ 抽屉最厚（最暗、40px 模糊、最深投影）→ 抽取按钮是唯一的**着色玻璃**（琥珀染色 + 强内高光 + 暖色投影）。重量 = 层级，不能反过来。
6. **绝不在玻璃上叠浅色玻璃**：玻璃面板里的控件只用三种「非玻璃」材质——内陷凹槽（`--glass-well`）、实心薄填充（`--glass-solid-fill`）、或唯一的琥珀主按钮。整屏同时最多两到三层玻璃，且只在固定 chrome 上。
7. **形状语言统一**：所有浮动 chrome 都是全圆角胶囊（`--r-pill`）；大面板半径 28–36px，卡片 30px。嵌套元素遵循同心圆角：内半径 ≈ 外半径 − 内边距（例如 dock 内高 48 的按钮 + 10px 内边距 → 胶囊 24/999；卡片内图片直接继承 `--r-card`）。
8. **物质化入场（Materialize）**：玻璃出现不是单纯淡入，而是 `opacity + translate + scale(.98 → 1)`，让 blur 和位移同时发生（抽屉、托盘、toast 都遵循）。

### 3.2 通用玻璃基底（所有重量共用）

把下面这段放进 `css/liquid-glass.css`。所有 `.glass` 元素再加一个重量类（`.glass-chrome` / `.glass-dock` / `.glass-sheet` / `.btn-draw`）来设置 CSS 变量。

```css
/* 通用玻璃基底 —— 所有重量共享的层结构：
   element 背景 = [顶部受光渐变] + [tint 渐变]（重量类里覆盖）
   element box-shadow = [外投影] + [内壁折射：顶线/底焦散/侧壁/发丝内圈]
   ::before = 渐变边缘光（1px，mask-composite 挖空）
   ::after  = 跟随指针的镜面高光（--mx / --my）
   全局 grain 在最上层统一覆盖（见 4.1）                                   */

.glass {
  position: relative;
  isolation: isolate;
  border: 0;
  color: var(--text-primary);
  -webkit-backdrop-filter: var(--glass-blur, var(--glass-blur-chrome));
  backdrop-filter: var(--glass-blur, var(--glass-blur-chrome));
  box-shadow:
    var(--glass-outer, var(--shadow-chrome)),
    /* 内壁折射（来自 --glass-inner，重量类可覆写） */
    var(--glass-inner,
      inset 0 1px 0 rgba(255, 255, 255, 0.42),
      inset 0 -1px 0 rgba(255, 255, 255, 0.12),
      inset 0 0 0 1px rgba(255, 255, 255, 0.04),
      inset 0 16px 26px -18px rgba(255, 255, 255, 0.24),
      inset 0 -16px 24px -18px rgba(255, 255, 255, 0.16),
      inset 12px 0 20px -18px rgba(255, 255, 255, 0.18),
      inset -12px 0 20px -18px rgba(255, 255, 255, 0.18));
  transition:
    transform var(--dur-instant) var(--ease-out),
    box-shadow var(--dur-med) var(--ease-out),
    background-color var(--dur-med) var(--ease-out),
    filter var(--dur-fast) var(--ease-out);
}

/* 边缘光：左上最亮 → 中段消失 → 右下回弹 */
.glass::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 2;
  border-radius: inherit;
  padding: 1px;
  background: var(--glass-rim);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  pointer-events: none;
}

/* 跟随指针的镜面高光；--mx/--my 由 js/app.js 写入（百分比） */
.glass::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  pointer-events: none;
  opacity: 0;
  background:
    radial-gradient(130px 92px at var(--mx, 50%) var(--my, 10%),
      rgba(255, 255, 255, 0.24), transparent 72%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.06), transparent 36%);
  transition: opacity 260ms var(--ease-out);
}
.glass:hover::after,
.glass:focus-within::after,
.glass.is-sheen::after {
  opacity: 1;
}

/* 玻璃上的真实内容永远在材质层之上（flex/grid 子项无需 position 即生效） */
.glass > * { position: relative; z-index: 1; }
```

> 说明：内壁高光放在元素的 `box-shadow` 里而不是 `::after` 上，这样指针高光只改变 `opacity`（合成器友好），内壁高光不会跟着变暗。`z-index: 2` 的 `::before` 只负责边缘光。约定：**玻璃元素的直接子元素一律是文档流 / flex 子项**（用 `position: relative` 参与层叠）；需要绝对定位的装饰元素请放到更深一层容器里，并显式写 `position: absolute; z-index: 2;` 以免被这条规则覆盖。

**指针高光追踪脚本**（放在 `js/app.js` 末尾，或任何初始化处；只给带 `data-glass` 属性的元素绑定）：

```js
/* 玻璃镜面高光：把指针位置写入 --mx / --my（百分比，rAF 节流） */
(function initGlassSheen() {
  const targets = document.querySelectorAll('[data-glass]');
  if (!targets.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let raf = 0;
  let next = null;
  function flush() {
    raf = 0;
    if (!next) return;
    const { el, x, y } = next;
    el.style.setProperty('--mx', x.toFixed(1) + '%');
    el.style.setProperty('--my', y.toFixed(1) + '%');
    next = null;
  }
  function track(e) {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    next = {
      el,
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100
    };
    if (!raf) raf = requestAnimationFrame(flush);
  }
  function reset(e) {
    const el = e.currentTarget;
    el.style.setProperty('--mx', '50%');
    el.style.setProperty('--my', '8%');
  }
  targets.forEach((el) => {
    el.addEventListener('pointerenter', track, { passive: true });
    el.addEventListener('pointermove', track, { passive: true });
    el.addEventListener('pointerleave', reset, { passive: true });
    el.addEventListener('pointercancel', reset, { passive: true });
  });
})();
```

- 触屏没有 hover：在 `pointerdown` 时给被按的玻璃元素临时加 `.is-sheen` 并写入一次 `--mx/--my`，`pointerup` 后 260ms 移除（可选，提升按压反馈）。
- 默认 `--mx: 50%; --my: 8%` 写在玻璃元素的 CSS 里，保证静态时顶部中央有一块高光。

### 3.3 四种玻璃重量（完整 CSS）

#### 重量 1 · Chrome Pill（顶部品牌胶囊、右上图标按钮、toast 变体）

最轻的玻璃：薄、透、柔和投影。高度 46px（移动 44px），全圆角。

```css
.glass-chrome {
  --glass-blur: var(--glass-blur-chrome);
  --glass-outer: var(--shadow-chrome);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.03) 24%, rgba(255, 255, 255, 0) 52%),
    linear-gradient(180deg, var(--glass-chrome-top) 0%, var(--glass-chrome-bot) 100%);
}
```

#### 重量 2 · Dock Capsule（底部停靠栏、结果托盘）

中厚玻璃：更暗、更实、投影更大更深、顶光更强、底缘有回弹。胶囊形（`border-radius: var(--r-pill)`），桌面高 68px。

```css
.glass-dock {
  --glass-blur: var(--glass-blur-dock);
  --glass-outer: var(--shadow-dock);
  --glass-inner:
    inset 0 1px 0 rgba(255, 255, 255, 0.46),
    inset 0 -1px 0 rgba(255, 255, 255, 0.14),
    inset 0 0 0 1px rgba(255, 255, 255, 0.04),
    inset 0 22px 34px -24px rgba(255, 255, 255, 0.28),
    inset 0 -20px 28px -22px rgba(255, 255, 255, 0.22),
    inset 14px 0 22px -20px rgba(255, 255, 255, 0.20),
    inset -14px 0 22px -20px rgba(255, 255, 255, 0.20);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.03) 20%, rgba(255, 255, 255, 0) 46%),
    linear-gradient(180deg, var(--glass-dock-top) 0%, var(--glass-dock-bot) 100%);
}
.glass-dock::before {
  background: linear-gradient(
    160deg,
    rgba(255, 255, 255, 0.72) 0%,
    rgba(255, 255, 255, 0.20) 20%,
    rgba(255, 255, 255, 0.05) 48%,
    rgba(255, 255, 255, 0.10) 74%,
    rgba(255, 255, 255, 0.42) 100%
  );
}
```

#### 重量 3 · Sheet Panel（图片库抽屉）

最厚的玻璃：40px 模糊、`brightness(0.96)` 压暗背景以保证内容可读、最深投影、最大圆角（桌面 36px / 移动底部抽屉 28px）。抽屉下方有遮罩，所以它无需再叠其他玻璃。

```css
.glass-sheet {
  --glass-blur: var(--glass-blur-sheet);
  --glass-outer: var(--shadow-sheet);
  --glass-inner:
    inset 0 1px 0 rgba(255, 255, 255, 0.34),
    inset 0 -1px 0 rgba(255, 255, 255, 0.08),
    inset 0 0 0 1px rgba(255, 255, 255, 0.03),
    inset 0 26px 40px -30px rgba(255, 255, 255, 0.16),
    inset 0 -26px 40px -30px rgba(255, 255, 255, 0.08);
  background:
    radial-gradient(120% 42% at 50% 0%, rgba(255, 255, 255, 0.08), transparent 62%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0) 18%),
    linear-gradient(180deg, var(--glass-sheet-top) 0%, var(--glass-sheet-bot) 100%);
}
.glass-sheet::before {
  background: linear-gradient(
    160deg,
    rgba(255, 255, 255, 0.46) 0%,
    rgba(255, 255, 255, 0.12) 18%,
    rgba(255, 255, 255, 0.04) 50%,
    rgba(255, 255, 255, 0.08) 82%,
    rgba(255, 255, 255, 0.26) 100%
  );
}
```

#### 重量 4 · Primary Draw Button（「抽取」主按钮 —— 着色玻璃）

全站唯一的有色玻璃：琥珀染色、半透明到能看到背景色光、强顶光、暖色外投影、按下缩放、悬停有斜向扫光。它是视觉焦点，也是唯一允许承载 `--accent` 大面积颜色的元素。

```css
.btn-draw {
  --mx: 50%;
  --my: 10%;
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 48px;
  min-width: 112px;
  padding: 0 22px 0 16px;
  overflow: hidden;                 /* 裁切扫光；圆角继承，边缘光仍可见 */
  border: 0;
  border-radius: var(--r-pill);
  font: 600 var(--text-control) / 1 var(--font-sans);
  letter-spacing: 0.01em;
  color: var(--accent-ink);
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  -webkit-backdrop-filter: var(--glass-blur-draw);
  backdrop-filter: var(--glass-blur-draw);
  background:
    /* 0) 跟随指针的镜面高光（默认停在顶部中央） */
    radial-gradient(96px 66px at var(--mx) var(--my),
      rgba(255, 255, 255, 0.62) 0%, rgba(255, 255, 255, 0.18) 38%, transparent 72%),
    /* 1) 顶部受光 */
    linear-gradient(180deg, rgba(255, 255, 255, 0.34) 0%, rgba(255, 255, 255, 0.06) 28%, rgba(255, 255, 255, 0) 54%),
    /* 2) 琥珀染色基底（半透明 90–94%，让背景色光透进来） */
    linear-gradient(180deg,
      rgba(255, 216, 146, 0.94) 0%,
      rgba(255, 194, 106, 0.92) 46%,
      rgba(240, 162, 72, 0.90) 100%);
  box-shadow:
    var(--shadow-accent),
    inset 0 1px 0 rgba(255, 255, 255, 0.78),
    inset 0 -2px 5px rgba(150, 84, 12, 0.34),
    inset 0 0 0 1px rgba(255, 255, 255, 0.26),
    inset 0 14px 20px -14px rgba(255, 255, 255, 0.55);
  transition:
    transform var(--dur-instant) var(--ease-out),
    filter var(--dur-fast) var(--ease-out),
    box-shadow var(--dur-fast) var(--ease-out),
    opacity var(--dur-fast) var(--ease-out);
}

/* 暖色折射边缘光 */
.btn-draw::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 2;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(
    160deg,
    rgba(255, 252, 240, 0.96) 0%,
    rgba(255, 255, 255, 0.40) 24%,
    rgba(255, 255, 255, 0.06) 54%,
    rgba(255, 244, 214, 0.62) 100%
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  pointer-events: none;
}

/* 悬停斜向扫光（从左下扫到右上；soft-light 只提亮不洗白） */
.btn-draw::after {
  content: "";
  position: absolute;
  inset: -40% -60%;
  z-index: 0;
  pointer-events: none;
  background: linear-gradient(105deg, transparent 40%, rgba(255, 255, 255, 0.58) 50%, transparent 60%);
  transform: translateX(-70%);
  transition: transform 720ms var(--ease-out);
  mix-blend-mode: soft-light;
}
.btn-draw:hover::after,
.btn-draw:focus-visible::after { transform: translateX(70%); }

.btn-draw > * { position: relative; z-index: 1; }
.btn-draw .icon { width: 20px; height: 20px; }

/* 悬停：微微提亮并加一点暖辉 */
.btn-draw:hover {
  filter: brightness(1.045) saturate(1.04);
}
/* 按下：立刻缩、压暗、收掉外发光（pointerdown 即有反馈） */
.btn-draw:active,
.btn-draw.is-pressed {
  transform: scale(0.965);
  filter: brightness(0.96) saturate(0.98);
  box-shadow:
    0 4px 14px -6px rgba(255, 168, 58, 0.40),
    inset 0 1px 0 rgba(255, 255, 255, 0.55),
    inset 0 2px 8px rgba(140, 78, 10, 0.42),
    inset 0 0 0 1px rgba(255, 255, 255, 0.20);
  transition-duration: 80ms;
}
/* 抽取进行中：图标缓慢旋转，按钮不可重复触发（仍可点击 = 跳过） */
.btn-draw.is-spinning .icon-sparkle { animation: sparkle-turn 1.1s linear infinite; }
@keyframes sparkle-turn {
  from { transform: rotate(0deg) scale(1); }
  50%  { transform: rotate(180deg) scale(1.08); }
  to   { transform: rotate(360deg) scale(1); }
}
.btn-draw[disabled],
.btn-draw[aria-disabled="true"] {
  opacity: 0.42;
  filter: grayscale(0.35) brightness(0.8);
  box-shadow: none;
  pointer-events: none;
}
```

> 对比度提示：`--accent-ink #1C1304` 叠在 `#FFC26A` 上约 11.8:1；即使背景是纯白（最坏情况）仍高于 7:1，任何照片背景下都清晰。

### 3.4 可选渐进增强：SVG 位移折射（默认关闭）

Liquid Glass 在真机上的「边缘透镜感」是光在玻璃边缘被弯折。Web 端可用 SVG `feDisplacementMap` 对 `backdrop-filter` 做轻微位移来模拟，但 **Safari / Firefox 对 `backdrop-filter: url()` 支持不可靠**，一旦被当作「支持但渲染为空白」就会把整块玻璃的模糊吃掉。因此：

- **默认不开启**；只在 JS 确认是 Chromium 内核且 `CSS.supports` 通过时，给 `<html>` 加 `.has-lens`。
- 位移幅度必须小（`scale` 8–12），只作用于 dock 或抽屉这类大块玻璃；卡片、按钮不用。
- 必须在 `prefers-reduced-transparency: reduce` 下强制关闭。
- 如果肉眼看起来像「水波纹抖动」而不是「边缘折射」，直接删掉，不要恋战。

```html
<!-- 放在 index.html <body> 开头，宽高为 0 不占位 -->
<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute">
  <filter id="liquid-lens" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.008 0.014" numOctaves="1" seed="4" result="noise"/>
    <feGaussianBlur in="noise" stdDeviation="2" result="smooth"/>
    <feDisplacementMap in="SourceGraphic" in2="smooth" scale="10" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
</svg>
```

```css
/* 只在 .has-lens 存在时覆盖；基础规则里的 blur 仍是安全回退 */
.has-lens .glass-dock {
  -webkit-backdrop-filter: none;
  backdrop-filter: blur(2px) saturate(185%) url("#liquid-lens");
}
```

```js
/* 开启条件：Chromium 内核 + 支持 url() backdrop-filter + 未要求降低透明度 */
(function maybeEnableLens() {
  const brands = navigator.userAgentData && navigator.userAgentData.brands;
  const isChromium = brands
    ? brands.some((b) => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand))
    : /Chrome\/\d+/.test(navigator.userAgent); /* Safari/Firefox 不含 Chrome/，返回 false */
  const supports = window.CSS && CSS.supports('backdrop-filter', 'url("#liquid-lens") blur(2px)');
  const noReduce = !matchMedia('(prefers-reduced-transparency: reduce)').matches;
  if (isChromium && supports && noReduce) document.documentElement.classList.add('has-lens');
})();
```

> 上线前在 Chrome / Safari / `file://` 三种环境各截一张图；若 Safari 出现玻璃变透明无模糊，检查是否误加了 `.has-lens`（Safari 的 `navigator.userAgentData` 为 undefined，上面的判断会走 UA 分支，务必保证 Safari 返回 false）。

### 3.5 材质分层规则（审核清单）

| 层级 | 材质 | 允许放入的「内层材质」 |
| --- | --- | --- |
| 顶部 chrome（品牌胶囊、图标按钮） | 重量 1 | 图标、文字、小计数徽标（实心 `--canvas-3` 小胶囊） |
| 底部 dock、结果托盘 | 重量 2 | 内陷凹槽（分段轨道 `--glass-well`）、白色滑块（实心高光）、切换按钮（实心薄填充）、琥珀主按钮（重量 4） |
| 图片库抽屉 | 重量 3 | 实心薄填充按钮（`--glass-solid-fill`）、内陷搜索/计数条（可选）、照片缩略图、琥珀主按钮（仅空状态/添加照片） |
| Toast / 拖拽覆盖层 | 重量 1 变体 / 整屏覆盖 | 图标 + 文字 / 大号边缘光框 |

- **禁止**：`.glass-chrome`、`.glass-dock`、`.glass-sheet` 互相嵌套；在抽屉里再放一块模糊玻璃卡片；给卡片或图片网格加 `backdrop-filter`。
- **禁止**：玻璃上放 `opacity < 1` 的浅色底按钮——需要次级按钮时用 `--glass-solid-fill`（白 7%）+ `box-shadow: inset 0 0 0 1px var(--hairline)`。
- `backdrop-filter` 只出现在固定元素：header 内胶囊、dock、托盘、sheet、toast、drop overlay（全页同时 ≤ 10 个）。
- 每块玻璃都必须保留 `::before` 边缘光与被光打亮的顶线；如果视觉上被背景吃掉，优先提高 tint 不透明度（+0.06），而不是加彩色 glow。

---

## 4. 组件级样式矩阵与实现指引

### 4.0 页面构图与 DOM 骨架

整个页面是**单屏、不滚动**的固定舞台（`height: 100dvh; overflow: hidden`），分为 5 个视觉带：环境背景 → 3D 轮播 → 顶部 chrome → 底部托盘 + dock → 最上层颗粒。

**桌面 1440×900 构图**

```
┌──────────────────────────────────────────────────────────────────────┐
│  [* Lucky Flow | 幸运封面]                      [snd]  [▣ 图库 20]      │ ← y 20..66
│                                                                      │
│                    ▁▂▃▄   ┌─────────────┐   ▄▃▂▁                    │
│                  d=-2 -1  │   中心卡 340 │  +1 +2      d=±3 在边缘    │ ← 中心 y ≈ 414
│                           └─────────────┘                            │
│                              ░░ 倒影 ░░                              │
│                                                                      │
│                  [ 本轮抽到  ■ ■ □  2/5  清空 ]                      │ ← tray y ≈ 736..796
│            ( 1 [3] 5 )  [ 不重复 ]  [ * 抽取 ]                       │ ← dock y ≈ 808..876
│   ← → 浏览 · 空格 抽取                                               │ ← hints（可选）
└──────────────────────────────────────────────────────────────────────┘
```

**移动 390×844 构图**

```
┌──────────────────────────┐
│ [* Lucky Flow] [snd][▣ 20] │ ← y 12..56
│                          │
│      ▁▂ ┌────────┐ ▃▁    │ ← 中心卡 265，中心 y ≈ 371
│         └────────┘       │
│           ░░ 倒影 ░░      │
│                          │
│  [ 本轮抽到 ■ ■ □ 2/5 清空 ]│ ← tray y ≈ 640..696（非空时）
│  ┌────────────────────┐  │
│  │ ( 1 [3] 5 ) [不重复] │  │ ← dock y ≈ 706..832（两行）
│  │ [      * 抽取      ] │  │
│  └────────────────────┘  │
└──────────────────────────┘
```

**DOM 骨架**（语义、z-index 次序与 ARIA 一次到位）：

```html
<body>
  <!-- 1. 环境背景：当前中心图的巨幅虚化 + 调色 + 暗角 -->
  <div class="backdrop" aria-hidden="true">
    <div class="backdrop__img" data-backdrop="a"></div>
    <div class="backdrop__img" data-backdrop="b"></div>
    <div class="backdrop__grade"></div>
    <div class="backdrop__tint"></div>
    <div class="backdrop__vignette"></div>
  </div>

  <!-- 2. 顶部 chrome -->
  <header class="topbar">
    <div class="brand glass glass-chrome" data-glass>
      <svg class="brand__mark" viewBox="0 0 24 24" aria-hidden="true"><!-- sparkle-filled --></svg>
      <span class="brand__name">Lucky Flow</span>
      <span class="brand__divider" aria-hidden="true"></span>
      <span class="brand__sub">幸运封面</span>
    </div>
    <div class="topbar__actions">
      <button class="icon-btn glass glass-chrome" data-glass type="button"
              aria-label="音效" aria-pressed="true">
        <svg class="icon icon-sound-on" viewBox="0 0 24 24" aria-hidden="true"><!-- speaker-on --></svg>
        <svg class="icon icon-sound-off" viewBox="0 0 24 24" aria-hidden="true" hidden><!-- speaker-off --></svg>
      </button>
      <button class="icon-btn icon-btn--pill glass glass-chrome" data-glass type="button"
              aria-label="打开图片库，当前 20 张照片" aria-haspopup="dialog">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><!-- photo-stack --></svg>
        <span class="count-badge" data-library-count>20</span>
      </button>
    </div>
  </header>

  <!-- 3. 3D 轮播舞台 -->
  <main class="stage">
    <div class="coverflow" data-role="coverflow" role="region"
         aria-roledescription="carousel" aria-label="照片轮播，左右方向键浏览，空格键抽取"
         tabindex="-1">
      <div class="landing-ring" aria-hidden="true"></div>
      <!-- JS 渲染：li.card-wrap > div.card > img.card__img ；div.card-reflection > img -->
      <ul class="coverflow__cards" role="list" aria-live="off"></ul>
    </div>

    <!-- 空状态（0 张照片时显示，轮播 hidden） -->
    <section class="empty glass glass-sheet" data-glass hidden aria-labelledby="empty-title">…</section>
  </main>

  <!-- 4. 结果托盘（空时不可见） -->
  <aside class="tray glass glass-dock" data-glass aria-label="本轮抽到的封面，共 0 张">…</aside>

  <!-- 5. 底部 dock -->
  <nav class="dock glass glass-dock" data-glass aria-label="抽取控制">…</nav>

  <!-- 6. 浮层 -->
  <div class="drop-overlay" hidden>…</div>
  <div class="scrim" hidden></div>
  <aside class="sheet glass glass-sheet" data-glass role="dialog" aria-modal="true"
         aria-labelledby="sheet-title" tabindex="-1">…</aside>
  <div class="toast glass glass-chrome" role="status" aria-live="polite"></div>

  <!-- 7. 可选：SVG 折射滤镜（3.4） -->
</body>
```

**组件样式矩阵**

| 组件 | 材质 / 层级 | 尺寸 · 圆角 | 关键视觉规则 |
| --- | --- | --- | --- |
| 环境背景 | 图像虚化层，z 0 | 铺满 `inset: -12%` | 只取中心图；`blur(56px) saturate(165%) brightness(.58)`；停稳后才 900ms 交叉淡入（`--dur-settle`）；转轮中冻结 |
| 调色 / 暗角 / 颗粒 | 纯渐变 / SVG 噪点 | 铺满固定 | 上下压暗 + 中心透出 + 1:1 暗角；颗粒 5.5%，`soft-light` 或 `overlay` |
| 品牌胶囊 | 玻璃重量 1，z 50 | 高 46（移动 44），`--r-pill`，左 20 上 20 | 琥珀星标 24 + 「Lucky Flow」+ 发丝分隔线 + 「幸运封面」；移动端隐藏副标 |
| 音效按钮 | 玻璃重量 1，z 50 | 46×46 圆形（移动 44） | 扬声器开/关两枚 SVG 切换；`aria-pressed`；按下缩 0.94 |
| 图片库按钮 | 玻璃重量 1，z 50 | 高 46，胶囊，右 20 上 20 | 相册图标 + 圆角计数徽标（`ui-rounded` 数字，`--canvas-3` 实心小胶囊） |
| Cover Flow 卡片 | 实体卡片（非玻璃），z 10 | 边长 `--card-size`（340 / 265），圆角 30（移动 24） | 渐变边缘光 1.5px + 顶部受光 + 内阴影；外阴影双层；中心卡带动态色辉光 |
| 卡片倒影 | 镜像图 + 遮罩 | 卡片下方 10px，高 40% | `scaleY(-1)` + 上实下透遮罩 + `blur(1.2px)`；中心 34% / 邻卡 18% |
| 落定光晕（halo） | 纯发光描边，z 10（卡片后） | 宽高 = 卡 × 1.18，同心圆角 | 命中帧 120ms 亮起（scale 1.06→1.00），280–530ms 淡出并微扩到 1.10；琥珀/照片主色三层光晕；对齐 design-motion.md §4 |
| 底部 dock | 玻璃重量 2，z 45 | 桌面高 68 胶囊；移动 366×126 大圆角 34 | 内含：凹槽分段控件、不重复开关、琥珀主按钮；移动端两行（上：分段 + 开关；下：抽取通栏） |
| 分段控件 | 凹槽 + 白色实心滑块 | 轨道高 50，按钮 46×44 | 选中滑块白→浅灰渐变、微投影；滑动 420ms 带回弹；选中字 `--text-on-light` |
| 不重复开关 | 实心薄填充 / 琥珀染色 | 高 44，胶囊 | 开：琥珀字 + 浅琥珀底 + 琥珀描边 + 6px 发光点；关：次级灰字 + 白 7% 底 |
| 抽取按钮 | 玻璃重量 4（着色玻璃），z 45 | 高 48，`min-width: 112`，胶囊；移动 100%×50 | 琥珀染色、指针高光、悬停斜扫光、按下缩放 0.965、转轮时星标旋转 |
| 结果托盘 | 玻璃重量 2，z 40 | 桌面高 60 胶囊，居中；移动高 56 | 眉标「本轮抽到」+ 48px 圆角缩略 chip（移动 42）+ 计数 `2/5` + 「清空」；空时隐藏 |
| 图片库抽屉 | 玻璃重量 3，z 80；遮罩 z 70 | 桌面：右贴 16px、宽 420、上下 16、圆角 36；移动：底部抽屉高 82dvh、圆角 28 | 标题 + 关闭；添加照片 tile；3 列照片网格；hover 删除；恢复示例图片 |
| Toast | 玻璃重量 1 变体，z 60 / 95 | 高 44 胶囊，顶部居中，chrome 下方 12px | 图标 + 一句短文案；2.6s 自动消失；`role="status"` |
| 拖拽覆盖层 | 整屏暗化模糊 + 边缘光框，z 90 | 铺满，内框 `inset: 16px`，圆角 32 | 仅外部文件拖入时出现；大图标 + 「松手添加照片」+ 格式说明 |
| 空状态 | 玻璃重量 3 小面板，z 10 | 桌面最大宽 520；移动宽 100%-24px | 相册图标 + 标题 + 说明 + 主按钮「添加照片」+ 次按钮「恢复示例图片」 |
| 键盘提示 hints | 纯文字，z 20 | 左下，`--caption` 三级色 | 仅 ≥ 1024px 且有照片时显示：「← → 浏览 · 空格 抽取」 |

### 4.1 环境背景、调色、暗角、颗粒

```css
/* ── 背景最底层：近黑画布 ─────────────────────────────── */
html, body {
  height: 100%;
  margin: 0;
  background: var(--canvas-0);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-optical-sizing: auto;
  font-synthesis: none;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  overflow: hidden;
  overscroll-behavior: none;
}
body { position: relative; min-height: 100dvh; }

/* ── 环境背景层 ─────────────────────────────────────────── */
.backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-backdrop);
  overflow: hidden;
  background:
    radial-gradient(48% 52% at 24% 28%, rgb(var(--glow-rgb) / 0.16), transparent 70%),
    radial-gradient(46% 54% at 78% 72%, rgb(var(--tint-rgb) / 0.12), transparent 72%),
    var(--canvas-0);
}
.backdrop__img {
  position: absolute;
  inset: -12%;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  filter: blur(56px) saturate(165%) brightness(0.58) contrast(1.06);
  transform: translateZ(0) scale(1.12);
  opacity: 0;
  transition: opacity var(--dur-settle) var(--ease-out);
  will-change: opacity;
}
.backdrop__img.is-active { opacity: 1; }

/* 调色：上/下压暗保住 chrome 与 dock 的可读性，中段透出照片色 */
.backdrop__grade {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(5, 6, 8, 0.78) 0%,
    rgba(5, 6, 8, 0.38) 22%,
    rgba(5, 6, 8, 0.30) 50%,
    rgba(5, 6, 8, 0.52) 72%,
    rgba(5, 6, 8, 0.88) 100%
  );
}

/* 动态色光：JS 在停稳后把中心图主色写入 --glow-rgb / --tint-rgb */
.backdrop__tint {
  position: absolute;
  inset: -10%;
  pointer-events: none;
  background:
    radial-gradient(42% 48% at 22% 30%, rgb(var(--glow-rgb) / 0.20), transparent 72%),
    radial-gradient(46% 52% at 80% 68%, rgb(var(--tint-rgb) / 0.14), transparent 74%);
  filter: blur(32px);
  transition: background 900ms var(--ease-out);
}

/* 暗角：屏幕四周压到近黑，把视线收进中心卡片 */
.backdrop__vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    ellipse 118% 96% at 50% 45%,
    transparent 34%,
    rgba(3, 4, 6, 0.52) 70%,
    rgba(2, 3, 4, 0.92) 100%
  );
}

/* 空状态背景：没有中心图时，用安静的默认径向光 */
.backdrop.is-empty .backdrop__img { opacity: 0 !important; }
.backdrop.is-empty .backdrop__grade { background: rgba(5, 6, 8, 0.55); }
.backdrop.is-empty .backdrop__tint {
  background:
    radial-gradient(40% 44% at 50% 34%, rgba(255, 190, 110, 0.10), transparent 72%),
    radial-gradient(50% 54% at 76% 76%, rgba(110, 150, 255, 0.07), transparent 74%);
}

/* ── 全局胶片颗粒：固定层、不拦截事件、盖在所有内容上 ─────── */
body::after {
  content: "";
  position: fixed;
  inset: 0;
  z-index: var(--z-grain);
  pointer-events: none;
  background-image: var(--grain-url);
  background-size: 160px 160px;
  background-repeat: repeat;
  opacity: var(--grain-opacity);
  mix-blend-mode: overlay;
}
```

**JS 行为（背景只在停稳时切换，绝不随转轮 strobe）**

- 维护两个 `.backdrop__img` 图层（a / b）交替使用。`setBackdrop(photo)`：给未激活层设置 `backgroundImage = url(photo.src)`，强制一次 reflow 后加 `.is-active`，900ms 后移除旧层的 `.is-active`。
- 调用时机只有两个：① 初次渲染；② 一次抽取（或手动浏览）**停稳**、中心索引变化后。拖拽/转轮过程中不调用。
- 停稳时同步更新 `--glow-rgb` / `--tint-rgb`（见下方取色说明），CSS 900ms 过渡自动完成色光淡变。
- 空状态：`.backdrop` 加 `.is-empty`，背景回到默认径向光，不再设置图片。
- 性能：`backdrop__img` 只过渡 `opacity`，不要过渡 `filter`；移动端可把 blur 降到 44px（在 `@media (max-width: 640px)` 里覆盖 `filter: blur(44px) …`）。

**主色提取（动态辉光用，失败要能回退）**

```js
/* 从图片取 2 个主色 → 写入 --glow-rgb（亮）/ --tint-rgb（暗/对比）。
   注意：file:// 下直接画本地 <img> 可能污染 canvas 抛 SecurityError，
   必须 try/catch；失败时保留默认琥珀/冷蓝，不影响任何功能。 */
function extractTints(img) {
  try {
    const c = document.createElement('canvas');
    c.width = 8; c.height = 8;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, 8, 8);
    const { data } = ctx.getImageData(0, 0, 8, 8);
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < data.length; i += 4) {
      const max = Math.max(data[i], data[i + 1], data[i + 2]);
      if (max < 24 || max > 245) continue; // 跳过死黑与死白
      r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
    }
    if (!n) return null;
    return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n) };
  } catch (_) {
    return null; // file:// 被污染：回退默认色
  }
}
```

- 同时建议在 `assets/samples/manifest.js` 的每个条目里可选手写 `tint: [r,g,b]` 作为预计算主色，file:// 场景直接用它，零 canvas 风险。
- 拿到主色后做「提亮 8% / 限饱和度 ≤ 75%」再写入，避免背景被高饱和照片染成荧光色；例如 `--glow-rgb: 255 190 110`（默认暖琥珀）。无法取色时不要清空变量，保持默认。

### 4.2 顶部 Chrome：品牌胶囊与右上图标按钮

```css
.topbar {
  position: fixed;
  top: calc(var(--chrome-inset) + env(safe-area-inset-top, 0px));
  left: calc(var(--chrome-inset) + env(safe-area-inset-left, 0px));
  right: calc(var(--chrome-inset) + env(safe-area-inset-right, 0px));
  z-index: var(--z-chrome);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  pointer-events: none;
}
.topbar > * { pointer-events: auto; }
.topbar__actions { display: flex; align-items: center; gap: var(--sp-2); }

/* 品牌胶囊 */
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  height: var(--chrome-h);
  padding: 0 16px 0 12px;
  border-radius: var(--r-pill);
  white-space: nowrap;
}
.brand__mark {
  width: 24px; height: 24px;
  flex: none;
  color: var(--accent);
  filter: drop-shadow(0 0 10px rgba(255, 190, 100, 0.42));
}
.brand__name {
  font-size: var(--text-brand);
  font-weight: 600;
  line-height: var(--leading-brand);
  letter-spacing: var(--track-brand);
  color: var(--text-primary);
}
.brand__divider {
  width: 1px; height: 16px;
  background: linear-gradient(180deg, transparent, var(--hairline-strong) 30%, var(--hairline-strong) 70%, transparent);
}
.brand__sub {
  font-size: var(--text-caption);
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0.04em;
  color: var(--text-secondary);
}

/* 图标按钮：圆形玻璃胶囊 */
.icon-btn {
  display: inline-grid;
  place-items: center;
  width: var(--chrome-h);
  height: var(--chrome-h);
  padding: 0;
  border: 0;
  border-radius: var(--r-pill);
  color: var(--text-primary);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: transform var(--dur-instant) var(--ease-out), color var(--dur-fast) var(--ease-out);
}
.icon-btn .icon { width: 20px; height: 20px; }
.icon-btn:hover { color: #fff; }
.icon-btn:active { transform: scale(0.93); }
.icon-btn[aria-expanded="true"] { color: var(--accent); }

/* 图片库按钮：图标 + 计数徽标 */
.icon-btn--pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  width: auto;
  padding: 0 9px 0 13px;
}
.count-badge {
  display: inline-grid;
  place-items: center;
  min-width: 26px;
  height: 24px;
  padding: 0 7px;
  border-radius: var(--r-pill);
  font: 600 12px / 1 var(--font-rounded);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0;
  color: var(--text-secondary);
  background: rgba(255, 255, 255, 0.08);
  box-shadow: inset 0 0 0 1px var(--hairline-soft), inset 0 1px 0 rgba(255, 255, 255, 0.10);
}
.icon-btn--pill:hover .count-badge { color: var(--text-primary); }

@media (max-width: 640px) {
  .brand { padding: 0 14px 0 10px; gap: 8px; }
  .brand__mark { width: 21px; height: 21px; }
  .brand__divider,
  .brand__sub { display: none; } /* 视觉隐藏，保留在 DOM 中即可；按钮 aria-label 已含信息 */
}
```

**Markup 与行为**

- 品牌胶囊不加 `aria-hidden`：它是站点标题，建议外层用 `<h1 class="brand ...">` 或给 `role="img"` 的星标加 `aria-label="Lucky Flow 幸运封面"`，避免读屏重复朗读。若用 `<h1>`，重置 `margin: 0; font-size: inherit; font-weight: inherit;`。
- 音效按钮：两枚 SVG 直接堆叠并用 `hidden` 属性切换（JS 改 `aria-pressed` 时同步切换 `hidden`），不要用两张背景图。
- 图片库按钮：`aria-expanded` 在抽屉打开时为 true；`aria-label` 里带当前数量（如「打开图片库，当前 20 张照片」），每次增删后更新；移动端数字徽标仍显示。
- 不显示浏览器原生 tooltip 之外的浮层；`title` 可加（「音效」「图片库」）作为桌面补充，主要靠 `aria-label`。

### 4.3 Cover Flow：卡片框、3D 布局、倒影、落定光晕

#### 4.3.1 舞台与卡片 CSS

```css
/* 舞台：铺满全屏承接空白处拖拽（位于 chrome / dock 之下）；perspective 挂在原点容器上 */
.stage { position: fixed; inset: 0; z-index: var(--z-stage); pointer-events: auto; cursor: grab; }
body.is-dragging, body.is-dragging * { cursor: grabbing !important; }

.coverflow {
  position: fixed;
  left: 50%;
  top: 46%;                       /* 对齐 design-motion.md：桌面卡片中心 y ≈ 414；< 900px 时 44% */
  width: 0; height: 0;
  perspective: 1100px;            /* 桌面 1100px；< 900px 时 900px（见 4.10） */
  perspective-origin: 50% 50%;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  cursor: grab;
  pointer-events: auto;
  outline: none;
}
.coverflow.is-dragging { cursor: grabbing; }
.coverflow.is-spinning { cursor: default; }
.coverflow__cards {
  position: absolute;
  left: 0; top: 0;
  margin: 0; padding: 0;
  list-style: none;
  transform-style: preserve-3d;
}

/* 单张卡片的 3D 容器：位置全部由 JS 写入 transform（见 4.3.2） */
.card-wrap {
  position: absolute;
  left: calc(var(--card-size) / -2);
  top: calc(var(--card-size) / -2);
  width: var(--card-size);
  height: var(--card-size);
  transform-style: preserve-3d;
  will-change: transform, opacity;
  pointer-events: none;
}
.card-wrap.is-visible { pointer-events: auto; }

/* 卡片本体：实体「相纸」——厚白边、顶光、内阴影、双层投影 */
.card {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: var(--r-card);
  overflow: hidden;
  background: #0B0D11;
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.07),
    var(--shadow-card);
  cursor: pointer;
  transform: translateZ(0);
  transition: box-shadow 420ms var(--ease-out);
  -webkit-tap-highlight-color: transparent;
}

/* 图片：铺满 + 4% 过扫（裁掉圆角外溢与模糊边缘） */
.card__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
  transform: scale(1.04);
  filter: blur(var(--spin-blur, 0px));
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
}

/* 顶部受光 + 内阴影（压在图片上） */
.card::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 2;
  border-radius: inherit;
  pointer-events: none;
  background:
    linear-gradient(180deg,
      rgba(255, 255, 255, 0.22) 0%,
      rgba(255, 255, 255, 0.05) 12%,
      rgba(255, 255, 255, 0) 28%),
    linear-gradient(180deg,
      transparent 62%,
      rgba(0, 0, 0, 0.22) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.46),
    inset 0 0 0 1px rgba(255, 255, 255, 0.06),
    inset 0 -24px 36px -26px rgba(0, 0, 0, 0.72);
}

/* 折射边缘光（1.5px 渐变描边：左上最亮 → 中段消失 → 右下回弹） */
.card::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 3;
  border-radius: inherit;
  padding: 1.5px;
  background: linear-gradient(
    165deg,
    rgba(255, 255, 255, 0.74) 0%,
    rgba(255, 255, 255, 0.20) 20%,
    rgba(255, 255, 255, 0.05) 46%,
    rgba(255, 255, 255, 0.10) 76%,
    rgba(255, 255, 255, 0.44) 100%
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  pointer-events: none;
}

/* 中心卡：更亮的边 + 来自照片主色的辉光（JS 在 wrap 上写 --card-glow） */
.card-wrap.is-center .card {
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.26),
    var(--shadow-card-center),
    0 0 72px -16px var(--card-glow, rgba(255, 190, 100, 0.50));
}

/* 命中回弹（作用在 .card 的 scale 上，不与 wrap 的 3D transform 冲突）。
   与 design-motion.md §4 的 landingBounce 对齐：峰值 1.078 @ 85ms，回弹 0.990 @ 354ms，620ms 结束。
   若实现按 motion 文档用 JS 弹簧直接写 inline scale，则本 keyframes 仅作 CSS 回退。 */
.card-wrap.is-landed .card {
  animation: card-land 620ms linear both;
}
@keyframes card-land {
  0%   { transform: scale(1); }
  14%  { transform: scale(1.078); }
  57%  { transform: scale(0.990); }
  100% { transform: scale(1); }
}

/* 经典 Cover Flow 落地倒影：镜像图片 + 上实下透遮罩 */
.card-reflection {
  position: absolute;
  top: calc(100% + 10px);
  left: 0;
  width: 100%;
  height: 42%;
  border-radius: var(--r-card);
  overflow: hidden;
  pointer-events: none;
  opacity: 0.12;
  transform: scaleY(-1);
  transform-origin: 50% 50%;
  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.55) 55%, rgba(0, 0, 0, 0.92) 100%);
  mask-image: linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.55) 55%, rgba(0, 0, 0, 0.92) 100%);
  transition: opacity 420ms var(--ease-out);
  filter: blur(1.2px) saturate(110%) brightness(0.88);
}
.card-reflection img {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  height: var(--card-size);   /* 与卡片同尺寸，底部对齐 → 翻转后露出照片底边 */
  object-fit: cover;
  display: block;
}
.card-wrap.is-center .card-reflection { opacity: 0.30; }  /* 对齐 motion §1.2：桌面 0.30 */
.card-wrap.is-near .card-reflection { opacity: 0.20; }
@media (max-width: 899px) {
  .card-wrap.is-center .card-reflection { opacity: 0.22; }
  .card-wrap.is-near .card-reflection { opacity: 0.15; }
}

/* 落定光晕（halo）：单圈同心圆角描边 + 三层外发光，位于卡片之后。
   对齐 design-motion.md §4：0–120ms 亮起（scale 1.06→1.00），280–530ms 淡出（scale→1.10），620ms 清理。
   JS 在命中帧把该图主色写到 --halo（或与 --glow-rgb 同步）。 */
.landing-ring {
  position: absolute;
  left: 0; top: 0;
  width: calc(var(--card-size) * 1.18);
  aspect-ratio: 1;
  border-radius: calc(var(--r-card) + 20px);
  translate: -50% -50%;
  pointer-events: none;
  opacity: 0;
  z-index: 0;
  --halo: var(--accent, #FFC66D);
  /* 回退光晕（不支持 color-mix 时） */
  box-shadow:
    0 0 0 1.5px rgba(255, 232, 190, 0.88),
    0 0 60px 6px rgb(var(--glow-rgb) / 0.50),
    0 0 140px 24px rgb(var(--glow-rgb) / 0.26);
}
@supports (color: color-mix(in srgb, red 50%, white)) {
  .landing-ring {
    box-shadow:
      0 0 0 1.5px color-mix(in srgb, var(--halo) 70%, white),
      0 0 60px 6px color-mix(in srgb, var(--halo) 55%, transparent),
      0 0 140px 24px color-mix(in srgb, var(--halo) 32%, transparent);
  }
}
.coverflow.is-landed .landing-ring { animation: ring-halo 620ms linear both; }
@keyframes ring-halo {
  0%   { opacity: 0; transform: scale(1.06); }
  19%  { opacity: 1; transform: scale(1.00); }   /* ≈120ms 完全亮起 */
  45%  { opacity: 1; transform: scale(1.02); }   /* ≈280ms 开始淡出 */
  85%  { opacity: 0; transform: scale(1.10); }   /* ≈530ms 全灭 */
  100% { opacity: 0; transform: scale(1.10); }   /* 620ms 清理 */
}

/* 拖拽中避免选中与系统手势视觉干扰 */
.coverflow ::selection { background: transparent; }

/* < 900px：切到移动几何档（透视 900、中心 44%） */
@media (max-width: 899px) {
  .coverflow { perspective: 900px; top: 44%; }
}
```

> `corner-shape: squircle` 可选渐进增强（接近 Apple 连续圆角）：`@supports (corner-shape: squircle) { .card, .card-reflection, .glass-sheet, .photo-tile, .chip { corner-shape: squircle; } }`。不支持时自动忽略；不要用在 `--r-pill` 胶囊上。

#### 4.3.2 3D 布局数学（与 `design-motion.md` §1.2–1.3 对齐）

用一个**浮点位置 `pos`**（单位：卡片索引，可大于 `N` 或小于 0，环形取模）驱动 **9 个池化槽位**（`k = -4..+4`）。对每张卡：`d = idx - pos`，`u = |d|`，`sgn = Math.sign(d)`。拖动时 `pos` 1:1 变化；自动轮播 / 转轮 / 吸附都是对 `pos` 做动画。几何常量：

| 常量 | 桌面（≥ 900px） | 移动（< 900px） |
| --- | --- | --- |
| 卡片边长 `S` | `--card-size` → 1440×900 时 **340px** | `min(68vw, 300px)` → 390×844 时 **265px** |
| 基准间距 `g` | `0.585 × S` → 198.9px | `0.38 × S` → 100.8px |
| 压缩系数 `c` | 0.03 | 0.045 |
| 最大俯仰 `θmax` | 88° | 84° |
| 俯仰衰减 `λ` | 0.45 | 0.42 |
| 后退步长 `zStep` | 62px | 52px |
| 透视 `P` | 1100px（origin 50% 46%） | 900px（origin 50% 44%） |
| 可见半窗 `W` | 3.5（7 张） | 2.5（5 张） |
| 倒影不透明度（中心 / 邻卡） | 0.30 / 0.20 | 0.22 / 0.15 |

```
x(u)       = sgn * g * (u - c * u²)
rot(u)     = sgn * θmax * (1 - λ^u)          // 右侧卡为正：左缘（内侧）朝向观者；左侧卡为负：右缘朝内 → 面向观者的凹弧
scale(u)   = 1 - 0.15 * u^0.9
z(u)       = -zStep * u
opacity(u) = clamp(1 - 0.10*u - 0.06*max(0, u-1), 0.55, 1)
bright(u)  = clamp(1 - 0.28*min(u, 2.5), 0.55, 1)
edge(u)    = 1 - smoothstep(W - 0.45, W, u)   // W 附近平滑淡出，避免卡片「pop」消失
visible    = edge(u) > 0.001
zIndex     = floor(100 - 10*u) - (d < 0 ? 1 : 0)   // 左侧卡在并列时略靠前
```

```js
/* 每帧（rAF）对 9 个槽位各写一次 transform / opacity / filter / zIndex；不读布局、不改 left/top */
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const GEO_DESKTOP = { S: 340, gK: 0.585, c: 0.03, thetaMax: 88, lambda: 0.45, zStep: 62, W: 3.5 }; // 实际 S 取运行时 --card-size
const GEO_MOBILE  = { S: 265, gK: 0.38,  c: 0.045, thetaMax: 84, lambda: 0.42, zStep: 52, W: 2.5 };

function placeCard(wrap, d, S, geo, spinning, speed /* 张/秒 */, isLite) {
  const u = Math.abs(d);
  const sgn = d < 0 ? -1 : d > 0 ? 1 : 0;
  const g = geo.gK * S;
  const x = sgn * g * (u - geo.c * u * u);
  const rot = sgn * geo.thetaMax * (1 - Math.pow(geo.lambda, u));
  const scale = 1 - 0.15 * Math.pow(u, 0.9);
  const z = -geo.zStep * u;
  const opacity = Math.min(1, Math.max(0.55, 1 - 0.10 * u - 0.06 * Math.max(0, u - 1)));
  const bright = Math.min(1, Math.max(0.55, 1 - 0.28 * Math.min(u, 2.5)));
  const edge = 1 - smoothstep(geo.W - 0.45, geo.W, u);

  /* 动态模糊（仅 spinning 时；与 design-motion.md §1.6 同式） */
  const v = Math.abs(speed);
  const spinBlur = spinning ? Math.min(6.0, Math.max(0, (v - 2.5) * 0.42)) * (isLite ? 0.55 : 1) : 0;
  const cardBlur = spinBlur * (1 - 0.35 * Math.min(1, u / 2));

  wrap.style.transform =
    `translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)}) scaleX(${(1 + 0.022 * spinBlur).toFixed(4)})`;
  wrap.style.opacity = (opacity * edge).toFixed(3);
  wrap.style.visibility = edge > 0.001 ? 'visible' : 'hidden';
  wrap.style.zIndex = String(Math.floor(100 - 10 * u) - (d < 0 ? 1 : 0));
  wrap.style.filter = `brightness(${bright.toFixed(3)})`;
  if (cardBlur > 0.1) wrap.style.setProperty('--spin-blur', cardBlur.toFixed(2) + 'px');
  else wrap.style.removeProperty('--spin-blur');

  wrap.classList.toggle('is-center', u < 0.5);
  wrap.classList.toggle('is-near', u >= 0.5 && u < 1.5);
  wrap.classList.toggle('is-visible', edge > 0.05);
}
```

> 说明：motion 文档把模糊写在卡片的 `filter` 上（`brightness()` 与 `blur()` 合并）；本文为了把「模糊只作用于照片层、边框与倒影保持锐利」而拆成 `filter: brightness()` + 图片上的 `--spin-blur`。两者观感一致；若实现直接照搬 motion 的 `filter`，本文 `.card__img { filter: blur(var(--spin-blur, 0px)) }` 保持为 0 即可，二选一，不要同时叠加两套 blur。

**落位核对表**

桌面（S = 340，g = 198.9，P = 1100）：

| `d` | x / z / rotateY / scale（× 透视后有效缩放） | 投影范围（以屏幕中心为 0，近似） |
| --- | --- | --- |
| 0 | 0 / 0 / 0° / 1.000（1.000） | [-170, +170]，宽 340px |
| ±1 | 193 / -62 / 48.4° / 0.850（0.805） | 约 [102, 284]，宽 182px；内缘被中心卡压住约 68px，外露约 114px |
| ±2 | 374 / -124 / 70.2° / 0.722（0.649） | 约 [337, 411]，宽 74px；与 ±1 边缘之间约 53px 空隙 |
| ±3 | 543 / -186 / 80.0° / 0.611（0.522） | 约 [528, 559]，宽约 31px 的侧立窄边，1440 宽下完整可见（边缘 720） |
| ≥ 4 | 超出 W = 3.5，`edge → 0` 隐藏 | — |

移动（S = 265，g = 100.8，P = 900，视口半宽 195）：

| `d` | x / z / rotateY / scale（有效缩放） | 投影范围与可见性 |
| --- | --- | --- |
| 0 | 0 / 0 / 0° / 1.000（1.000） | [-132.6, +132.6] |
| ±1 | 96 / -52 / 48.7° / 0.850（0.804） | 约 [26, 167]；中心卡压住内缘，在外侧露出约 34px（超出 195 的部分被屏幕裁掉） |
| ±2 | 183 / -104 / 69.2° / 0.722（0.647） | 约 [153, 214]；比 ±1 更靠里、位于其后，在外侧再露出约 28px 窄边（153–195 中先前被 ±1 遮住 153–167） |
| ±3 | 262 / -156 / 77.8° / 0.611 | 超出 W = 2.5，隐藏 |

- 桌面完整可见 **7 张**（d = -3…+3）；移动可见 **5 张**（中心 + ±1 露出一截 + ±2 露窄边），与 brief 的「桌面约 7、移动约 5」一致。
- 两侧卡片旋转方向为**凹弧**：右侧卡正角度、左侧卡负角度，内缘朝向观者，中心卡压住邻卡内缘；若实测方向相反（看起来像凸面），检查 `sgn` 是否被取反。
- 点邻卡（`u ≈ 1` 或更远且 `is-visible`）：把 `pos` 动画到该索引（桌面 360ms / 移动 320ms `--ease-standard`）；点中心卡不动作。
- 性能：9 个槽位常驻 DOM；图片切换用已 `decode()` 的 `src` 直接替换，不重建节点、不闪白。图片预加载在初始化时完成。

#### 4.3.3 状态类契约（交互动效交给 JS，CSS 只负责外观）

| 类 / 属性 | 挂载位置 | 视觉含义 |
| --- | --- | --- |
| `.is-center` | `.card-wrap` | 中心卡：更强外投影 + 主色辉光 + 亮边；倒影 30%（移动 22%） |
| `.is-near` | `.card-wrap` | ±1 邻卡：倒影 20%（移动 15%） |
| `.is-visible` | `.card-wrap` | 可点击（指针事件开启） |
| `.is-landed` | `.card-wrap`（命中的卡）+ `.coverflow`（或 `#stage`） | 触发 `card-land` 回弹（620ms）与 `ring-halo` 光晕（620ms）；`animationend` / 620ms 定时清理后移除，保证可重复触发 |
| `.is-dragging` | `.coverflow` | 光标 grabbing；暂停自动播放 |
| `.is-spinning` | `.coverflow` + `.btn-draw` | 光标 default；按钮星标旋转；背景冻结；点击=跳过 |
| `--spin-blur` | `.card-wrap`（行内） | 卡片图片模糊像素（`< 900px` 且 `isLite` 时 ×0.55）；静止时移除 |
| `--card-glow` | `.card-wrap`（行内/初始化写入） | 每张图的主色辉光，默认 `rgba(255,190,100,.5)` |

#### 4.3.4 动效编排（视觉时序；时间轴与 `design-motion.md` §3–§4 对齐）

| 阶段 | 时长（首次 / 后续） | `pos` 行为 | 视觉表现 | 声音（js/audio.js 对齐） |
| --- | --- | --- | --- | --- |
| 按下 | 0ms | 不动 | `.btn-draw` 立刻缩到 0.965；指针高光跟随 | 轻触 click |
| 加速 | 620ms / 520ms | 速度按二次 ease-out 上升到峰值（首次约 14–16 张/秒，后续 12.5–17 张/秒） | `--spin-blur` 随速度出现（峰值 ≤6px，`isLite` 时 ×0.55）；`landing-ring` 隐藏；背景冻结 | tick 频率随速度上升成「哒哒哒」 |
| 巡航 | 约 70–1150ms / 70–1000ms | 保持峰值速度（`tC ≤ tCmax`） | 模糊维持；两侧卡片化作流动光带 | tick 连成轻微呼呼声 |
| 减速 | 1500ms / 1200ms | 速度按 `(1 − x)³` 衰减，到 0 时位置恰好等于目标（无位置过冲）；`v < 2.5` 的最后约 300ms 模糊精确归零 | 模糊完全消失，卡片落定清晰；背景准备交叉淡入 | tick 间隔逐渐拉开；落定帧柔和 chime |
| 落定 | 命中帧 t = 0 起 620ms | `pos` 精确锁在目标整数 | t=0：`.is-landed`（光晕亮起 + chime 同帧）；0→120ms 光晕 opacity 0→1、scale 1.06→1.00；0→620ms 卡片回弹（峰值 1.078 @ 85ms，回弹 0.990 @ 354ms）；40→560ms 卡片表面一道 105° 高光扫过；280→530ms 光晕淡出并微扩到 1.10；背景 900ms 交叉淡入 + 主色更新；620ms 清理 `.is-landed` | chime 与落定帧同帧触发（音高由照片主色映射到 C 五声音阶，见 motion §4） |
| 飞入托盘 | 每张落定后 +180ms 开始 | — | +180→+540ms（360ms）：clone 从中心卡缩飞至托盘槽位（scale 1→0.20，圆角 28→10，opacity 1→0.9）；托盘先出现一个占位槽；+540ms 真实 chip 以 360ms 回弹（scale 0.6→1）+ 琥珀描边闪烁；计数滚动更新 | `collect` 音与 chip 插入同帧 |
| 下一张 | +560ms | 后续抽次从当前整数位置重新加速（后续档，1.79–2.72s） | 回到「加速」阶段；上一张的清理在 +620ms 完成 | 同加速阶段 |
| 跳过 | 点击/空格 | 直接跳到目标位置（≤180ms `--ease-out` 或瞬时对齐） | 立即清模糊；落定反馈照常（光晕 + 回弹 + chime）；不弹 toast | 一次短 chime |

- **随机目标**：在开始转轮之前用 `crypto.getRandomValues` 从候选池选出目标与落点（保证「不重复」正确），转轮只是把它「演」到中心。首次档约 2.19–3.27s，后续档约 1.79–2.72s，多张间隔 560ms；5 张连抽总时长约 10–14s。具体速度曲线、距离 `T` 与模糊公式见 `design-motion.md` §3.3–3.5、§1.6。
- **不重复与自动重置**：默认开启。**开始抽取前**检查本轮未抽过的剩余：若为 0 → 清空托盘与本轮记录，toast「这一轮都抽过啦，已重新开始」；若剩余 > 0 但小于本次张数（且总池足够）→ 清空并 toast「剩下的不够抽 {effective} 张，已重新开始这一轮」，然后正常抽满。总照片数少于所选张数时按 UX 规则 clamp 并 toast「只有 {N} 张图片，这次抽 {N} 张」。规则细则以 `design-ux.md` §4.3 为准。
- **自动轮播**：启动动画结束后空闲 2600ms 推进第 1 格，之后每 3200ms 一格；抽完一次后等 4200ms；拖动 / 方向键 / 关抽屉后等 3200ms；每格 1000ms `--ease-in-out` 前进 +1 张（右侧新照片转到中心）。hover、拖动、转轮中、抽屉打开、页面隐藏、托盘操作时暂停；`prefers-reduced-motion: reduce` 时完全关闭。
- **拖拽**：`pointerdown` 挂在 `.stage`（空白处也能拖；事件 target 落在 `.topbar / .tray / .dock / .sheet / .empty button / .empty a` 内部时直接忽略）；按下进入 `.is-dragging` 并给 `body` 加 `.is-dragging`，先不移动，超过 6px 阈值才算拖动；1:1 跟手（`pos = pos0 − dx / g`，`g` 为上方基准间距：桌面 `0.585 × S`，移动 `0.38 × S`）；松手用投影公式 `project(v) = (v/1000) * 0.998 / 0.002` 预测落点再吸附到最近整数，并把松手速度交给弹簧（`apple-design` 第 5、6 节；细节见 motion §5）；环形循环，无硬边。轻点不拖 = 点击卡片（邻卡居中；中心卡无动作）。
- **窗口失焦**：标签页隐藏或抽屉遮挡时 rAF 暂停，回来从暂停处继续；不追帧、不快进。

### 4.4 底部 Dock：分段控件、不重复开关、抽取按钮

**Markup**

```html
<nav class="dock glass glass-dock" data-glass aria-label="抽取控制">
  <!-- 1 / 3 / 5 分段控件：凹槽 + 滑动白色滑块 -->
  <div class="seg" role="radiogroup" aria-label="抽取数量" data-value="1">
    <span class="seg__thumb" aria-hidden="true"></span>
    <button class="seg__btn" type="button" role="radio" aria-checked="true"  data-count="1">1</button>
    <button class="seg__btn" type="button" role="radio" aria-checked="false" data-count="3">3</button>
    <button class="seg__btn" type="button" role="radio" aria-checked="false" data-count="5">5</button>
  </div>

  <!-- 不重复开关：默认开启（抽取更符合预期；可按产品决定默认值，但必须与 aria-checked 同步） -->
  <button class="toggle" type="button" role="switch" aria-checked="true" aria-label="不重复抽取">
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><!-- shuffle --></svg>
    <span class="toggle__label">不重复</span>
    <span class="toggle__dot" aria-hidden="true"></span>
  </button>

  <!-- 唯一的着色玻璃：抽取主按钮 -->
  <button class="btn-draw" type="button" aria-label="抽取 1 张封面">
    <svg class="icon icon-sparkle" viewBox="0 0 24 24" aria-hidden="true"><!-- sparkle --></svg>
    <span class="btn-draw__label">抽取</span>
  </button>
</nav>
```

**CSS**

```css
.dock {
  position: fixed;
  left: 50%;
  bottom: calc(var(--dock-inset) + env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%);
  z-index: var(--z-dock);
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  height: var(--dock-h);
  padding: 0 10px;
  border-radius: var(--r-pill);
}

/* ── 分段控件：玻璃上的「凹槽」+ 实心白色滑块（不是玻璃叠玻璃） ── */
.seg {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  height: 50px;
  padding: 3px;
  border-radius: var(--r-pill);
  background: var(--glass-well);
  box-shadow:
    inset 0 1px 3px rgba(0, 0, 0, 0.62),
    inset 0 0 0 1px rgba(255, 255, 255, 0.06),
    0 1px 0 rgba(255, 255, 255, 0.06);
}
.seg__thumb {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc((100% - 6px) / 3);
  border-radius: var(--r-pill);
  background: linear-gradient(180deg, #FFFFFF 0%, #ECEEF3 100%);
  box-shadow:
    0 1px 3px rgba(0, 0, 0, 0.45),
    0 0 0 0.5px rgba(0, 0, 0, 0.30),
    inset 0 1px 0 #FFFFFF;
  transition: transform 420ms var(--ease-spring);
  pointer-events: none;
}
.seg[data-value="1"] .seg__thumb { transform: translateX(0); }
.seg[data-value="3"] .seg__thumb { transform: translateX(100%); }
.seg[data-value="5"] .seg__thumb { transform: translateX(200%); }

.seg__btn {
  position: relative;
  z-index: 1;
  height: 44px;
  min-width: 46px;
  padding: 0;
  border: 0;
  border-radius: var(--r-pill);
  background: transparent;
  font: 600 var(--text-control) / 1 var(--font-rounded);
  font-variant-numeric: tabular-nums;
  color: var(--text-secondary);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: color 220ms var(--ease-out), transform var(--dur-instant) var(--ease-out);
}
.seg__btn:hover { color: var(--text-primary); }
.seg__btn:active { transform: scale(0.93); }
.seg__btn[aria-checked="true"] { color: var(--text-on-light); font-weight: 700; }

/* ── 不重复开关：实心薄填充 → 开启时琥珀染色 ── */
.toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 44px;
  padding: 0 13px 0 11px;
  border: 0;
  border-radius: var(--r-pill);
  font: 600 14px / 1 var(--font-sans);
  letter-spacing: 0.01em;
  color: var(--text-secondary);
  background: var(--glass-solid-fill);
  box-shadow:
    inset 0 0 0 1px var(--hairline),
    inset 0 1px 0 rgba(255, 255, 255, 0.10);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    color var(--dur-fast) var(--ease-out),
    background-color var(--dur-fast) var(--ease-out),
    box-shadow var(--dur-fast) var(--ease-out),
    transform var(--dur-instant) var(--ease-out);
}
.toggle .icon { width: 17px; height: 17px; flex: none; }
.toggle:hover {
  color: var(--text-primary);
  background: var(--glass-solid-fill-hover);
}
.toggle:active { transform: scale(0.96); }
.toggle__dot {
  width: 6px; height: 6px;
  border-radius: var(--r-full);
  background: rgba(255, 255, 255, 0.24);
  transition: background-color var(--dur-fast) var(--ease-out), box-shadow var(--dur-fast) var(--ease-out);
}
.toggle[aria-checked="true"] {
  color: var(--accent);
  background: var(--accent-soft);
  box-shadow:
    inset 0 0 0 1px var(--accent-line),
    inset 0 1px 0 rgba(255, 255, 255, 0.22),
    0 4px 14px -8px var(--accent-glow);
}
.toggle[aria-checked="true"] .toggle__dot {
  background: var(--accent-hi);
  box-shadow: 0 0 8px 1px var(--accent-glow);
}

/* ── 移动端：同一胶囊内两行（上：分段 + 开关；下：抽取通栏） ── */
@media (max-width: 640px) {
  .dock {
    left: 12px;
    right: 12px;
    bottom: calc(12px + env(safe-area-inset-bottom, 0px));
    transform: none;
    width: auto;
    height: auto;
    padding: 10px;
    flex-wrap: wrap;
    gap: 8px;
    border-radius: 34px;
  }
  .seg { flex: 1 1 auto; height: 48px; padding: 2px; }
  .seg__thumb { top: 2px; bottom: 2px; left: 2px; width: calc((100% - 4px) / 3); }
  .seg__btn { height: 44px; min-width: 0; }
  .toggle { flex: 0 0 auto; padding: 0 12px 0 10px; }
  .btn-draw { flex: 1 0 100%; height: 50px; }
}
```

**尺寸核对**

- 桌面 dock 内容宽：`10 + 144 + 8 + ~106 + 8 + 112 + 10 ≈ 398px`，高 68px，胶囊。
- 移动 dock 宽 `390 − 24 = 366px`：第一行 = 分段（约 176，可伸缩）+ 8 + 开关（约 108）= 292px；第二行抽取按钮通栏 346×50。总高 `10 + 48 + 8 + 50 + 10 = 126px`。
- 所有可点目标 ≥ 44px（分段 44 高、开关 44 高、抽取 48/50 高）。

**交互细节**

- 分段切换用 `data-value` + `aria-checked` 同步；键盘焦点在 radiogroup 内用 ← → 切换（roving tabindex 或移动焦点均可），且不影响轮播的 ← →（radiogroup 聚焦时拦截）。
- 转轮中：`.btn-draw` 加 `.is-spinning`，`aria-busy="true"`；**仍允许点击/空格 = 跳过到结果**，不要设 `disabled`。
- 空库（0 张照片）：`.btn-draw` 设 `aria-disabled="true"`，分段可留但抽取禁用；点击不触发转轮，可弹 toast「先添加一张照片」或直接无响应——推荐前者（引导明确）。
- 不重复开启且开始抽取前候选不足时，由 JS 在起转前重置本轮并 toast（规则见 4.3.4 与 `design-ux.md` §4.3），不要在按钮上叠加警告图标；抽取进行中按钮文字切换为「抽取中」并在右侧（桌面）/ 按钮内（移动）显示进度 `{k}/{K}`，文案见 UX 文案表。

### 4.5 结果托盘与「飞入托盘」

**Markup**

```html
<aside class="tray glass glass-dock" data-glass aria-label="本轮抽到的封面，共 0 张" hidden>
  <span class="tray__eyebrow">本轮抽到</span>
  <ul class="tray__chips" role="list">
    <!-- JS 追加： -->
    <li class="chip" data-photo-id="…">
      <img src="…" alt="" draggable="false">
      <button class="chip__remove" type="button" aria-label="移除第 1 张抽中的封面">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><!-- xmark --></svg>
      </button>
    </li>
  </ul>
  <span class="tray__count"><span data-tray-n>2</span><span class="tray__slash">/</span><span data-tray-max>5</span></span>
  <button class="tray__clear" type="button">清空</button>
</aside>
```

**CSS**

```css
.tray {
  position: fixed;
  left: 50%;
  bottom: calc(var(--dock-inset) + var(--dock-h) + var(--tray-gap) + env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%);
  z-index: var(--z-tray);
  display: flex;
  align-items: center;
  gap: 10px;
  height: var(--tray-h);
  padding: 0 8px 0 16px;
  border-radius: var(--r-pill);
  /* 物质化入场：位移 + 缩放 + 透明度；[hidden] 时彻底不占位 */
  transition:
    opacity var(--dur-med) var(--ease-out),
    transform var(--dur-med) var(--ease-standard),
    visibility 0s linear var(--dur-med);
}
.tray[hidden] {
  display: flex;             /* 允许过渡而不是 display:none 突跳 */
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  transform: translateX(-50%) translateY(10px) scale(0.97);
}
.tray.is-visible {
  visibility: visible;
  opacity: 1;
  transform: translateX(-50%) translateY(0) scale(1);
  transition-delay: 0s;
}

.tray__eyebrow {
  font: 600 var(--text-eyebrow) / 1 var(--font-sans);
  letter-spacing: var(--track-eyebrow);
  text-transform: uppercase;
  color: var(--text-tertiary);
  white-space: nowrap;
}
.tray__chips {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
  min-width: 48px;           /* 至少保留一个槽位宽度，出现时不抖 */
}
.chip {
  position: relative;
  width: 48px;
  height: 48px;
  flex: none;
  border-radius: var(--r-chip);
  background: var(--canvas-3);
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.32),
    0 5px 12px -4px rgba(0, 0, 0, 0.55);
}
.chip img {
  width: 100%; height: 100%;
  object-fit: cover;
  display: block;
  border-radius: inherit;
  user-select: none;
  -webkit-user-drag: none;
}
.chip.is-new {
  animation: chip-pop 560ms var(--ease-spring) both;
  box-shadow:
    0 0 0 1.5px var(--accent),
    0 0 16px 0 rgb(var(--glow-rgb) / 0.45),
    0 5px 12px -4px rgba(0, 0, 0, 0.55);
}
@keyframes chip-pop {
  0%   { transform: scale(0.4); opacity: 0; }
  60%  { transform: scale(1.12); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}
.chip__remove {
  position: absolute;
  top: -7px; right: -7px;
  width: 24px; height: 24px;
  display: grid; place-items: center;
  padding: 0;
  border: 0;
  border-radius: var(--r-full);
  color: var(--text-on-light);
  background: rgba(245, 245, 247, 0.94);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
  opacity: 0;
  transform: scale(0.8);
  cursor: pointer;
  transition: opacity var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-spring), background-color var(--dur-fast);
}
.chip__remove .icon { width: 13px; height: 13px; stroke-width: 2.2; }
/* 扩大命中区域到 44×44（不改变视觉大小） */
.chip__remove::after { content: ""; position: absolute; inset: -10px; border-radius: var(--r-full); }
.chip:hover .chip__remove,
.chip:focus-within .chip__remove { opacity: 1; transform: scale(1); }
.chip__remove:hover { background: var(--danger); color: #1A0505; }

.tray__count {
  display: inline-flex;
  align-items: baseline;
  gap: 2px;
  font: 600 var(--text-numeral) / 1 var(--font-rounded);
  font-variant-numeric: tabular-nums;
  color: var(--text-primary);
  min-width: 34px;
  justify-content: center;
}
.tray__slash { color: var(--text-tertiary); font-weight: 500; }
.tray__clear {
  height: 40px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--r-pill);
  font: 600 13px / 1 var(--font-sans);
  color: var(--text-secondary);
  background: var(--glass-solid-fill);
  box-shadow: inset 0 0 0 1px var(--hairline), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color var(--dur-fast), color var(--dur-fast), transform var(--dur-instant);
}
.tray__clear:hover { background: var(--glass-solid-fill-hover); color: var(--text-primary); }
.tray__clear:active { transform: scale(0.95); }

@media (max-width: 640px) {
  .tray {
    left: 12px;
    right: 12px;
    bottom: calc(12px + var(--dock-h) + var(--tray-gap) + env(safe-area-inset-bottom, 0px));
    transform: none;
    height: var(--tray-h);
    padding: 0 8px 0 14px;
    gap: 8px;
  }
  .tray[hidden] { transform: translateY(10px) scale(0.97); }
  .tray.is-visible { transform: translateY(0) scale(1); }
  .tray__eyebrow { display: none; }       /* 移动端空间紧，读屏仍可读 aria-label */
  .tray__chips { flex: 1 1 auto; gap: 6px; }
  .chip { width: 42px; height: 42px; border-radius: 12px; }
  .tray__clear { height: 38px; padding: 0 12px; }
}
```

**飞入托盘动画（JS，一次「命中」的收尾；时序对齐 `design-motion.md` §3.8 / §4）**

1. 目标卡落定（`.is-landed`）后 **+180ms** 进入收集阶段：记录中心卡图片的 `getBoundingClientRect()` 作为起点；记录托盘下一个空槽位为终点（托盘未显示时先显示托盘；空槽位 = `tray__chips` 左侧 + 已有 chip 数 × (chip 宽 48 + gap 6)）。同时在托盘里放一个占位槽（可用 `--hairline` 实线浅框，不用虚线），为即将到来的 chip 预留宽度、防止托盘抖动。
2. 创建一个固定定位的 `.fly-clone`（`position: fixed; z-index: calc(var(--z-grain) - 1)`；`pointer-events: none`）：内容为同一张图，初始 `border-radius: var(--r-card)`，带 1.5px 渐变边缘光，起点位置与尺寸 = 中心卡 rect。
3. **+180 → +540ms（360ms）**，用 Web Animations API（`easing: cubic-bezier(0.22, 1, 0.36, 1)`，`fill: both`）把 clone 从起点移动到终点：`scale` 1 → 0.20、圆角 28px → 10px、`opacity` 1 → 0.9；到 +540ms 无论动画是否提前结束都直接移除 clone，插入真实 `.chip`（`.is-new`：`chip-pop` 360ms，scale 0.6 → 1，`--ease-spring`），同时移除占位槽、更新计数（滚动/弹一下，`ui-rounded` 数字）并触发 `collect` 音效；托盘若溢出则滚动到末尾。
4. 焦点保持在抽取按钮（不要移入托盘）；读屏由 live region 播报「抽中了：{标题}。这是第 {k}/{N} 张。」
5. 若 `prefers-reduced-motion: reduce`：不做 clone 飞行、不加占位槽，chip 在落定后直接以 160ms 透明度淡入出现。
6. 托盘清空（`清空` 或移除最后一个 chip）→ 移除 `.is-visible` → 托盘滑下淡出；`hidden` 由 JS 在 300ms 后设置。若 UX 的「清空」带撤销：toast 内可放一个 32px 高的实心小胶囊按钮 `.toast__action`（白 12% 底 + 发丝描边，文字 `--accent`），样式与 toast 同圆角体系。

### 4.6 图片库抽屉（Library Sheet）

玻璃重量 3，桌面为右侧悬浮抽屉，移动端为底部抽屉。**抽屉内所有按钮都是实心薄填充（`--glass-solid-fill`）或琥珀主按钮，不用玻璃**，避免玻璃叠玻璃。

**Markup**

```html
<div class="scrim" hidden></div>
<aside class="sheet glass glass-sheet" data-glass role="dialog" aria-modal="true"
       aria-labelledby="sheet-title" tabindex="-1" inert>
  <div class="sheet__grab" aria-hidden="true"></div>
  <header class="sheet__head">
    <div class="sheet__heading">
      <p class="sheet__eyebrow">PHOTO LIBRARY</p>
      <h2 class="sheet__title" id="sheet-title">图片库</h2>
    </div>
    <button class="sheet__close" type="button" aria-label="关闭图片库">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><!-- xmark --></svg>
    </button>
  </header>

  <p class="sheet__meta">共 20 张示例照片。都只存在这台电脑上，不会上传。</p>

  <div class="sheet__body">
    <div class="photo-grid">
      <button class="add-tile" type="button" aria-label="添加照片">
        <span class="add-tile__icon">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><!-- plus --></svg>
        </span>
        <span class="add-tile__label">添加照片</span>
        <span class="add-tile__hint">JPG / PNG / WebP / HEIC</span>
      </button>

      <figure class="photo-tile" data-photo-id="sample-03">
        <img src="assets/samples/sample-03.jpg" alt="晨雾中的山脊" draggable="false">
        <button class="photo-tile__remove" type="button" aria-label="删除照片：晨雾中的山脊">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><!-- xmark --></svg>
        </button>
      </figure>
      <!-- 其余照片由 JS 渲染；用户照片与示例照片同一外观 -->
    </div>
  </div>

  <footer class="sheet__foot">
    <button class="btn-secondary" type="button" data-restore aria-label="恢复 8 张被移除的示例图片">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><!-- restore --></svg>
      <span>恢复示例图片（<span data-restore-count>8</span>）</span>
    </button>
    <span class="sheet__foot-note">点击照片可移到中心</span>
  </footer>
</aside>
```

**CSS**

```css
/* ── 遮罩：压暗 + 极轻模糊，模糊不超过 4px（移动端可只压暗） ── */
.scrim {
  position: fixed;
  inset: 0;
  z-index: var(--z-scrim);
  background: var(--scrim);
  -webkit-backdrop-filter: blur(4px) saturate(90%);
  backdrop-filter: blur(4px) saturate(90%);
  opacity: 0;
  transition: opacity var(--dur-med) var(--ease-out);
}
.scrim.is-open { opacity: 1; }
.scrim[hidden] { display: none; }

/* ── 抽屉主体：桌面右侧悬浮抽屉 ── */
.sheet {
  position: fixed;
  top: 16px;
  right: 16px;
  bottom: 16px;
  z-index: var(--z-sheet);
  width: min(420px, calc(100vw - 32px));
  display: flex;
  flex-direction: column;
  border-radius: var(--r-sheet);
  overflow: hidden;                /* 裁切内部滚动与底部栏；边缘光在 ::before 上不受影响 */
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateX(calc(100% + 24px)) scale(0.985);
  transform-origin: 100% 50%;
  transition:
    transform var(--dur-slow) var(--ease-standard),
    opacity var(--dur-med) var(--ease-out),
    visibility 0s linear var(--dur-slow);
}
.sheet.is-open {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translateX(0) scale(1);
  transition-delay: 0s;
}

.sheet__grab { display: none; }

.sheet__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--sp-4);
  padding: 24px 20px 10px 24px;
  flex: none;
}
.sheet__eyebrow {
  margin: 0 0 6px;
  font: 600 var(--text-eyebrow) / 1.2 var(--font-sans);
  letter-spacing: var(--track-eyebrow);
  text-transform: uppercase;
  color: var(--text-tertiary);
}
.sheet__title {
  margin: 0;
  font-size: 1.375rem;             /* 22px 抽屉标题，比站点 title 大一档 */
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.018em;
  color: var(--text-primary);
}
.sheet__close {
  flex: none;
  width: 44px; height: 44px;
  display: grid; place-items: center;
  padding: 0;
  border: 0;
  border-radius: var(--r-full);
  color: var(--text-primary);
  background: var(--glass-solid-fill);
  box-shadow: inset 0 0 0 1px var(--hairline), inset 0 1px 0 rgba(255, 255, 255, 0.10);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color var(--dur-fast), transform var(--dur-instant);
}
.sheet__close:hover { background: var(--glass-solid-fill-hover); }
.sheet__close:active { transform: scale(0.93); }
.sheet__close .icon { width: 18px; height: 18px; }

.sheet__meta {
  margin: 0;
  padding: 0 24px 16px;
  font-size: var(--text-caption);
  line-height: 1.4;
  letter-spacing: var(--track-caption);
  color: var(--text-tertiary);
  flex: none;
}

/* 滚动区域：不要在这里加 backdrop-filter */
.sheet__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px 20px 20px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.18) transparent;
}
.sheet__body::-webkit-scrollbar { width: 8px; }
.sheet__body::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.16);
  border-radius: 999px;
  border: 2px solid transparent;
  background-clip: content-box;
}

.photo-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

/* 添加照片 tile：实心浅槽，不用虚线框（虚线框显廉价） */
.add-tile {
  aspect-ratio: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px;
  border: 0;
  border-radius: var(--r-md);
  color: var(--text-secondary);
  background:
    radial-gradient(90% 70% at 50% 0%, rgba(255, 255, 255, 0.08), transparent 70%),
    rgba(255, 255, 255, 0.05);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.16);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color var(--dur-fast) var(--ease-out),
    box-shadow var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-instant) var(--ease-out);
}
.add-tile__icon {
  width: 40px; height: 40px;
  display: grid; place-items: center;
  border-radius: var(--r-full);
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.08);
  box-shadow: inset 0 0 0 1px var(--hairline), inset 0 1px 0 rgba(255, 255, 255, 0.12);
  transition: color var(--dur-fast), background-color var(--dur-fast), transform var(--dur-med) var(--ease-spring);
}
.add-tile__icon .icon { width: 20px; height: 20px; }
.add-tile__label {
  font: 600 13px / 1.2 var(--font-sans);
  letter-spacing: -0.005em;
  color: var(--text-primary);
}
.add-tile__hint {
  font: 500 10px / 1.2 var(--font-sans);
  letter-spacing: 0.02em;
  color: var(--text-tertiary);
  text-align: center;
}
.add-tile:hover {
  color: var(--accent);
  background:
    radial-gradient(90% 70% at 50% 0%, rgba(255, 198, 109, 0.14), transparent 70%),
    rgba(255, 255, 255, 0.07);
  box-shadow:
    inset 0 0 0 1px var(--accent-line),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
}
.add-tile:hover .add-tile__icon {
  color: var(--accent);
  background: var(--accent-soft);
  transform: scale(1.06) rotate(90deg);
}
.add-tile:active { transform: scale(0.97); }

/* 照片缩略图：实体小相纸，悬停浮起 + 边缘光；删除按钮悬停/聚焦出现 */
.photo-tile {
  position: relative;
  aspect-ratio: 1;
  margin: 0;
  border-radius: var(--r-md);
  background: var(--canvas-3);
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.10),
    0 10px 20px -12px rgba(0, 0, 0, 0.65);
  transition: transform 260ms var(--ease-out), box-shadow 260ms var(--ease-out);
}
.photo-tile img {
  width: 100%; height: 100%;
  object-fit: cover;
  display: block;
  border-radius: inherit;
  user-select: none;
  -webkit-user-drag: none;
}
.photo-tile::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 2;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.50), rgba(255, 255, 255, 0.10) 40%, rgba(255, 255, 255, 0.04) 70%, rgba(255, 255, 255, 0.22));
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  pointer-events: none;
  opacity: 0.7;
  transition: opacity 260ms var(--ease-out);
}
.photo-tile:hover,
.photo-tile:focus-within {
  transform: translateY(-2px);
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.24),
    0 16px 28px -12px rgba(0, 0, 0, 0.75);
}
.photo-tile:hover::before,
.photo-tile:focus-within::before { opacity: 1; }

.photo-tile__remove {
  position: absolute;
  top: 6px; right: 6px;
  z-index: 3;
  width: 30px; height: 30px;
  display: grid; place-items: center;
  padding: 0;
  border: 0;
  border-radius: var(--r-full);
  color: #fff;
  background: rgba(10, 12, 16, 0.78);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.20), 0 3px 8px rgba(0, 0, 0, 0.45);
  cursor: pointer;
  opacity: 0;
  transform: scale(0.86);
  transition: opacity var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-spring), background-color var(--dur-fast), color var(--dur-fast);
}
.photo-tile__remove .icon { width: 14px; height: 14px; stroke-width: 2.1; }
.photo-tile__remove::after { content: ""; position: absolute; inset: -7px; border-radius: var(--r-full); } /* 44×44 命中 */
.photo-tile:hover .photo-tile__remove,
.photo-tile:focus-within .photo-tile__remove { opacity: 1; transform: scale(1); }
.photo-tile__remove:hover { background: var(--danger); color: #1A0505; }
.photo-tile__remove:active { transform: scale(0.92); }

/* 触屏没有 hover：删除按钮常显，降低一点存在感 */
@media (hover: none) {
  .photo-tile__remove { opacity: 0.92; transform: scale(0.94); }
}

/* ── 底栏：实心次级按钮「恢复示例图片」 ── */
.sheet__foot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  padding: 12px 20px calc(16px + env(safe-area-inset-bottom, 0px)) 20px;
  border-top: 1px solid var(--hairline-soft);
  background: rgba(8, 10, 14, 0.34);
}
.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 44px;
  padding: 0 16px 0 13px;
  border: 0;
  border-radius: var(--r-pill);
  font: 600 14px / 1 var(--font-sans);
  letter-spacing: 0.005em;
  color: var(--text-primary);
  background: var(--glass-solid-fill);
  box-shadow: inset 0 0 0 1px var(--hairline), inset 0 1px 0 rgba(255, 255, 255, 0.10);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color var(--dur-fast), transform var(--dur-instant), opacity var(--dur-fast);
}
.btn-secondary .icon { width: 17px; height: 17px; }
.btn-secondary:hover { background: var(--glass-solid-fill-hover); }
.btn-secondary:active { transform: scale(0.96); }
.btn-secondary:disabled { opacity: 0.38; pointer-events: none; }
.btn-secondary__count {
  display: inline-grid;
  place-items: center;
  min-width: 22px;
  height: 20px;
  padding: 0 6px;
  border-radius: var(--r-pill);
  font: 600 11px / 1 var(--font-rounded);
  font-variant-numeric: tabular-nums;
  color: var(--accent-ink);
  background: var(--accent);
}
.sheet__foot-note {
  font: 500 var(--text-caption) / 1.3 var(--font-sans);
  color: var(--text-tertiary);
  text-align: right;
}

/* ── 移动端：底部抽屉 ── */
@media (max-width: 640px) {
  .scrim { -webkit-backdrop-filter: none; backdrop-filter: none; background: rgba(2, 3, 5, 0.62); }

  .sheet {
    top: auto;
    left: 8px;
    right: 8px;
    bottom: calc(8px + env(safe-area-inset-bottom, 0px));
    width: auto;
    height: min(82dvh, 720px);
    border-radius: var(--r-sheet);
    transform: translateY(calc(100% + 16px));
    transform-origin: 50% 100%;
  }
  .sheet.is-open { transform: translateY(0); }

  .sheet__grab {
    display: block;
    flex: none;
    width: 36px; height: 5px;
    margin: 9px auto 0;
    border-radius: var(--r-pill);
    background: rgba(255, 255, 255, 0.24);
  }
  .sheet__head { padding: 12px 14px 8px 20px; }
  .sheet__title { font-size: 1.25rem; }
  .sheet__meta { padding: 0 20px 14px; }
  .sheet__body { padding: 4px 16px 16px; }
  .photo-grid { gap: 8px; }
  .photo-tile, .add-tile { border-radius: 16px; }
  .sheet__foot { padding: 10px 16px 14px; }
  .sheet__foot-note { display: none; }
  .btn-secondary { flex: 1 1 auto; }
}
```

**交互与无障碍**

- 打开：给 scrim 去 `hidden` + 下一帧 `.is-open`；给 sheet 去 `inert`、加 `.is-open`、不移 `hidden`（用 `visibility` 控制）；`aria-expanded` 同步；焦点移到抽屉标题或抽屉容器（`tabindex="-1"`）；在抽屉内做焦点循环（Tab / Shift+Tab）；Esc 或点遮罩或点关闭按钮关闭，关闭后焦点回到「图片库」按钮。
- 点击照片缩略图（非删除按钮）→ 关闭抽屉并把该照片转到中心（`pos` 动画 420ms）。
- 删除：立即从网格移除并 toast「已删除 1 张照片」；若删的是示例图，记入 removedSamples，底栏恢复按钮启用并显示数量。用户照片删除后立即从 IndexedDB 与运行时库移除。
- 添加照片：点击添加 tile 或按键盘 Enter 触发隐藏的 `<input type="file" accept="image/*" multiple>`（不要把它藏成 `display:none` 以外无法点击，用 `.visually-hidden` + label 或 JS `.click()` 均可）；选择后压缩到最长边 1600px（JPEG/WebP quality 0.85，保持正方形居中裁切或原比例 cover，体现存储友好）→ 写入 IndexedDB → 加入库末尾 → toast「已添加 N 张照片」；若当前为空库，关闭抽屉并显示轮播中心第一张。
- 移除后库为空：抽屉内保留添加 tile + 提示条「当前没有照片，可添加或恢复示例图片」；关闭抽屉后页面显示空状态（4.9）。
- 恢复示例图片：只恢复 `removedSamples` 中的示例（不删用户照片），恢复后 toast「已恢复 {k} 张示例图片」，按钮在 k=0 时隐藏（或 disabled，二者择一，但不要导致布局跳动）；计数徽标更新。底栏按钮文案「恢复示例图片（k）」、副标题、图标（`restore` 或 `undo`）与分组等以 `design-ux.md` §5.4 为准。
- 超过 120 张用户照片时：不做分页，网格滚动即可；压缩 + IndexedDB 足够。照片总数 > 999 时计数徽标显示「999+」（仅防御）。

### 4.7 Toast

```html
<div class="toast glass glass-chrome" role="status" aria-live="polite" aria-atomic="true">
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><!-- info 或 check --></svg>
  <span class="toast__text"></span>
</div>
```

```css
.toast {
  position: fixed;
  top: calc(var(--chrome-inset) + var(--chrome-h) + 12px + env(safe-area-inset-top, 0px));
  left: 50%;
  z-index: var(--z-toast);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  max-width: calc(100vw - 32px);
  padding: 0 18px 0 14px;
  border-radius: var(--r-pill);
  font: 500 14px / 1.2 var(--font-sans);
  letter-spacing: -0.002em;
  color: var(--text-primary);
  /* 比普通 chrome 胶囊更实一点，保证在任何背景上可读 */
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.03) 24%, rgba(255, 255, 255, 0) 52%),
    linear-gradient(180deg, rgba(26, 29, 38, 0.78) 0%, rgba(13, 15, 21, 0.84) 100%);
  -webkit-backdrop-filter: blur(24px) saturate(170%) brightness(1.04);
  backdrop-filter: blur(24px) saturate(170%) brightness(1.04);
  box-shadow:
    0 14px 36px -12px rgba(0, 0, 0, 0.72),
    0 2px 8px rgba(0, 0, 0, 0.36),
    inset 0 1px 0 rgba(255, 255, 255, 0.42),
    inset 0 -1px 0 rgba(255, 255, 255, 0.12),
    inset 0 0 0 1px rgba(255, 255, 255, 0.04);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translate(-50%, -8px) scale(0.96);
  transition:
    opacity var(--dur-fast) var(--ease-out),
    transform var(--dur-med) var(--ease-spring-soft),
    visibility 0s linear var(--dur-med);
}
.toast.is-visible {
  opacity: 1;
  visibility: visible;
  transform: translate(-50%, 0) scale(1);
  transition-delay: 0s;
}
.toast .icon { width: 18px; height: 18px; flex: none; color: var(--accent); }
.toast[data-tone="ok"] .icon { color: var(--accent); }
.toast[data-tone="error"] .icon { color: var(--danger); }
.toast__action {
  flex: none;
  height: 30px;
  padding: 0 12px;
  margin-left: 4px;
  border: 0;
  border-radius: var(--r-pill);
  font: 600 13px / 1 var(--font-sans);
  color: var(--accent);
  background: rgba(255, 255, 255, 0.12);
  box-shadow: inset 0 0 0 1px var(--hairline), inset 0 1px 0 rgba(255, 255, 255, 0.14);
  cursor: pointer;
}
.toast__action:hover { background: rgba(255, 255, 255, 0.18); }
.toast__action:active { transform: scale(0.95); }
.toast__text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* 抽屉打开时，toast 要压在抽屉之上 */
.sheet.is-open ~ .toast { z-index: var(--z-toast-top); }

@media (max-width: 640px) {
  .toast {
    top: calc(var(--chrome-inset) + var(--chrome-h) + 10px + env(safe-area-inset-top, 0px));
    max-width: calc(100vw - 24px);
    height: 42px;
    padding: 0 16px 0 12px;
    font-size: 13px;
  }
  .toast__text { white-space: normal; }
}
```

- 单例：新 toast 直接替换文本、重置计时（普通 2600ms、错误 4200ms；到时移除 `.is-visible`，300ms 后清理文本）。
- 文案全部以 `design-ux.md` §5.5 文案表为准，例如：`这一轮都抽过啦，已重新开始`、`剩下的不够抽 {k} 张，已重新开始这一轮`、`已添加 {n} 张照片`、`已移除这张照片`、`已恢复 {k} 张示例图片`、`已清空本轮结果`。带「撤销」的 toast（移除 / 清空）可容纳一个 `.toast__action`（高 30px、胶囊、`background: rgba(255,255,255,.12)`、`box-shadow: inset 0 0 0 1px var(--hairline)`、文字 `--accent` 13px 600），toast 宽度相应放宽，移动端允许换行。错误类 toast 停留 4200ms，其余 2600ms。
- 图标：一般提示用 `info`，成功/完成类用 `check`（通过 `.toast svg` 的 `data-icon` 切换或直接替换 `use`/内联内容）。

### 4.8 拖拽覆盖层（Drag-drop Overlay）

```html
<div class="drop-overlay" hidden aria-hidden="true">
  <div class="drop-overlay__frame">
    <span class="drop-overlay__icon">
      <svg class="icon" viewBox="0 0 24 24"><!-- photo-stack --></svg>
    </span>
    <p class="drop-overlay__title">松手，把照片放进图片库</p>
    <p class="drop-overlay__hint">JPG、PNG、WebP、GIF、AVIF、HEIC 都可以，一次放多张也行</p>
  </div>
</div>
```

```css
.drop-overlay {
  position: fixed;
  inset: 0;
  z-index: var(--z-drop);
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(4, 5, 7, 0.66);
  -webkit-backdrop-filter: blur(14px) saturate(130%);
  backdrop-filter: blur(14px) saturate(130%);
  opacity: 0;
  transition: opacity var(--dur-fast) var(--ease-out);
  pointer-events: none;           /* 拖拽事件仍由 window 监听，不拦截 */
}
.drop-overlay.is-visible { opacity: 1; }
.drop-overlay[hidden] { display: none; }

.drop-overlay__frame {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px;
  border-radius: var(--r-xl);
  text-align: center;
  background: rgba(255, 255, 255, 0.025);
  box-shadow:
    inset 0 0 0 1.5px rgba(255, 214, 156, 0.55),
    inset 0 0 0 4px rgba(255, 255, 255, 0.04),
    inset 0 0 90px rgba(255, 190, 100, 0.10),
    0 0 80px -24px rgba(255, 190, 100, 0.35);
}
.drop-overlay__icon {
  width: 76px; height: 76px;
  display: grid; place-items: center;
  margin-bottom: 6px;
  border-radius: var(--r-full);
  color: var(--accent);
  background: rgba(255, 255, 255, 0.07);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.30),
    0 14px 32px -12px rgba(0, 0, 0, 0.6),
    0 0 36px -10px rgba(255, 190, 100, 0.35);
  animation: drop-breathe 2.4s var(--ease-in-out) infinite;
}
.drop-overlay__icon .icon { width: 32px; height: 32px; }
@keyframes drop-breathe {
  0%, 100% { transform: translateY(0) scale(1); }
  50%      { transform: translateY(-4px) scale(1.03); }
}
.drop-overlay__title {
  margin: 0;
  font-size: 1.5rem;              /* 24px */
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.022em;
  color: var(--text-primary);
}
.drop-overlay__hint {
  margin: 0;
  max-width: 32ch;
  font-size: var(--text-body);
  line-height: 1.5;
  color: var(--text-secondary);
}
```

- JS：`dragenter` / `dragover`（`preventDefault`）时若 `e.dataTransfer.types.includes('Files')` 则计数 +1 并显示；`dragleave` 计数 −1，到 0 隐藏；`drop` 计数清零、隐藏、处理文件并 toast。覆盖层自身 `pointer-events: none`，事件统一挂在 `window` 上，避免子元素触发 dragleave 抖动。
- 拖入非图片文件同样接收并在处理后按 UX 规则用单条 toast 汇总（如「有 {m} 个文件不是图片，没有添加」，见 `design-ux.md` §5.5–5.6）；覆盖层只在 `dataTransfer.types` 含 `Files` 时显示。
- 在抽屉打开时也可以拖入：覆盖层 z 90 高于抽屉 z 80，toast z 95 压在最上。

### 4.9 空状态（0 张照片）

```html
<section class="empty glass glass-sheet" data-glass hidden aria-labelledby="empty-title">
  <span class="empty__icon" aria-hidden="true">
    <svg class="icon" viewBox="0 0 24 24"><!-- photo-stack --></svg>
  </span>
  <h2 class="empty__title" id="empty-title">还没有照片</h2>
  <p class="empty__body">先放几张照片进来，再让运气帮你挑一张。</p>
  <div class="empty__actions">
    <button class="btn-draw empty__add" type="button">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><!-- plus --></svg>
      <span>添加照片</span>
    </button>
    <button class="btn-secondary" type="button" data-restore-empty>
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><!-- restore --></svg>
      <span>恢复示例图片（8）</span>
    </button>
  </div>
  <p class="empty__note">也可以把照片直接拖进窗口 · 照片只保存在这台电脑上，不会上传</p>
</section>
```

```css
.empty {
  position: fixed;
  left: 50%;
  top: 45%;
  transform: translate(-50%, -50%);
  z-index: var(--z-stage);
  width: min(520px, calc(100vw - 32px));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0;
  padding: 36px 32px 28px;
  border-radius: var(--r-xl);
  text-align: center;
  pointer-events: auto;
  cursor: default;
}
.empty[hidden] { display: none; }
.empty__icon {
  width: 68px; height: 68px;
  display: grid; place-items: center;
  margin-bottom: 18px;
  border-radius: var(--r-full);
  color: var(--accent);
  background: rgba(255, 255, 255, 0.07);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.16),
    inset 0 1px 0 rgba(255, 255, 255, 0.28),
    0 16px 32px -14px rgba(0, 0, 0, 0.6),
    0 0 36px -12px rgba(255, 190, 100, 0.30);
}
.empty__icon .icon { width: 30px; height: 30px; }
.empty__title {
  margin: 0 0 8px;
  font-size: 1.5rem;              /* 24px，移动端 21px */
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.022em;
  color: var(--text-primary);
}
.empty__body {
  margin: 0 auto 22px;
  max-width: 34ch;
  font-size: var(--text-body);
  font-weight: 500;               /* 玻璃上正文升到 500 */
  line-height: 1.6;
  letter-spacing: var(--track-body);
  color: var(--text-secondary);
}
.empty__actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}
.empty__add { height: 48px; padding: 0 22px 0 17px; }
.empty__note {
  margin: 18px 0 0;
  font-size: var(--text-caption);
  line-height: 1.4;
  letter-spacing: var(--track-caption);
  color: var(--text-tertiary);
}

@media (max-width: 640px) {
  .empty {
    top: 42%;
    width: calc(100vw - 24px);
    padding: 28px 20px 22px;
    border-radius: 28px;
  }
  .empty__title { font-size: 1.3125rem; }
  .empty__actions { flex-direction: column; width: 100%; }
  .empty__actions > * { width: 100%; height: 50px; }
}
```

- 空状态显示时：`.coverflow`、`.tray`、`.hints` 隐藏（`hidden`）；`.backdrop` 加 `.is-empty`；dock 保留但「抽取」按钮 `aria-disabled="true"`；自动轮播关闭。
- 空状态面板是「安静时刻」，只保留一处琥珀（图标与主按钮），其余全部中性。
- 恢复示例图片 → 空状态消失，轮播淡入（opacity 0 → 1，240ms），背景淡入第一张，中心卡 `.is-landed` 可触发一次轻量落地反馈（可选，不播放 chime）。

### 4.10 键盘提示与响应式

```css
.hints {
  position: fixed;
  left: calc(var(--chrome-inset) + env(safe-area-inset-left, 0px));
  bottom: calc(var(--dock-inset) + var(--dock-h) / 2 + env(safe-area-inset-bottom, 0px));
  transform: translateY(50%);
  z-index: 20;
  display: none;
  align-items: center;
  gap: 14px;
  font: 500 var(--text-caption) / 1 var(--font-sans);
  letter-spacing: 0.02em;
  color: var(--text-tertiary);
  pointer-events: none;
  user-select: none;
}
@media (min-width: 1024px) { .hints { display: flex; } }
.hints kbd {
  display: inline-grid;
  place-items: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  margin-right: 5px;
  border-radius: 6px;
  font: 600 11px / 1 var(--font-rounded);
  color: var(--text-secondary);
  background: rgba(255, 255, 255, 0.06);
  box-shadow: inset 0 0 0 1px var(--hairline), inset 0 1px 0 rgba(255, 255, 255, 0.08);
}
```

```html
<div class="hints" aria-hidden="true">
  <span><kbd>←</kbd><kbd>→</kbd>浏览</span>
  <span><kbd>空格</kbd>抽取</span>
  <span><kbd>Esc</kbd>关闭</span>
</div>
```

**断点汇总**

| 视口 | 卡片尺寸 | 可见卡片 | Dock | 托盘 | 抽屉 | 其他 |
| --- | --- | --- | --- | --- | --- | --- |
| ≥ 1280（含 1440×900） | 340px | 7（d=-3…+3；±3 为约 31px 侧立窄边） | 单行胶囊 68 高，居中 | 位于 dock 上方 12px，居中 | 右侧悬浮 420 宽，四边 16 | hints 显示；品牌副标显示；透视 1100 |
| 1024–1279 | 约 242–340（`clamp(220px, min(23.6vw, 38vh), 340px)`） | 7 或 5（±3 贴边） | 单行 | 同上 | 右侧 400–420 | hints 显示 |
| 641–899 | 约 300（`min(68vw, 300px)`，移动几何：P=900、W=2.5） | 5（±2 窄边） | 单行（最窄 641 时 398 宽可容纳） | 同上 | 右侧 400 | hints 隐藏；品牌副标可隐藏（≤ 760） |
| ≤ 640（含 390×844） | 265px（`min(68vw, 300px)`） | 5（±1 外露约 34px，±2 再露约 28px 窄边） | 366×126 两行，圆角 34，底 12 + safe-area | dock 上方 10px，高 56，左右 12 | 底部抽屉，高 82dvh，左右底 8 | 品牌副标隐藏；backdrop blur 44px；颗粒 0.045；hints 隐藏 |
| 矮视口（`max-height: 560px`） | `min(30vw, 34vh)` | 同宽度断点 | 同宽度断点 | 同宽度断点 | 抽屉高度 92dvh | 轮播中心 `top: 44%`；倒影高度降到 30% |

补充：
- 桌面端也支持触控板（pointer events 统一处理，不区分鼠标/触摸）。
- 所有底部固定元素统一加 `env(safe-area-inset-bottom)`；顶部 chrome 加 `env(safe-area-inset-top)`。
- 横屏手机 844×390 命中「矮视口」，卡片受 `38vh` 限制（约 148px，偏小）——可接受；不要为横屏单独做布局。
- `< 900px` 时轮播几何切到移动档（透视 900px、基准间距 `0.38 × S`、`top: 44%`），卡片尺寸由 `--card-size: min(68vw, 300px)` 决定；这是 `design-motion.md` §1.2 的桌面 / 移动分界。
- 上述 `< 900px` 覆盖已写在 4.3.1 的 CSS 末尾（`@media (max-width: 899px)`），token 的 `--card-size` 档位也已在第 2 节末尾给出。

---

## 5. 图标集（全部 inline SVG）

**统一规格**

- `viewBox="0 0 24 24"`，线稿图标 `fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"`。
- 每个 SVG 都带 `aria-hidden="true" focusable="false"`；图标永远是文字的补充，按钮的可访问名由 `aria-label` 或可见文案提供。
- 视觉线宽统一 1.75px（在 20px 渲染尺寸下约 1.46px），只有删除小叉（13–14px）允许临时提到 2.1–2.2 保证可辨。
- 不使用粗描边、不使用双色、不使用 Material/Lucide 现成图标库。路径全部手写，风格接近 SF Symbols 的细线版。
- 默认渲染尺寸：按钮内 20px；开关/次级按钮/toast 17–18px；照片删除 14px、chip 删除 13px；空状态/拖拽层 30–32px；品牌星标为**实心** 24px。

公共 CSS：

```css
.icon {
  width: 20px;
  height: 20px;
  flex: none;
  display: block;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}
```

**图标清单（12 枚线稿 + 1 枚实心品牌标）**

| 名称 | 用途 | 渲染色 | 尺寸 |
| --- | --- | --- | --- |
| `sparkle` | 「抽取」按钮、空状态装饰备选 | `--accent-ink`（按钮上）/ `--accent` | 20 |
| `sparkle-filled` | 品牌胶囊星标（实心版） | `--accent` + 暖色 drop-shadow | 24 |
| `speaker-on` | 音效开启 | `--text-primary` | 20 |
| `speaker-off` | 音效关闭 | `--text-primary`（可选降为 secondary） | 20 |
| `photo-stack` | 图片库按钮、添加照片 tile 备选、空状态、拖拽层 | 跟随文字色 | 20 / 30 / 32 |
| `plus` | 添加照片按钮 / tile / 空状态主按钮 | 跟随文字色 | 20 / 18 |
| `xmark` | 关闭抽屉、移除 chip、删除照片 | 跟随文字色 | 18 / 13 / 14 |
| `chevron-left` / `chevron-right` | 浏览方向提示；若实现左右翻页按钮则复用（可选） | 跟随文字色 | 18 |
| `shuffle` | 「不重复」开关 | 随开关状态（灰 / 琥珀） | 17 |
| `check` | toast 成功类消息 | `--accent` | 18 |
| `info` | toast 一般提示 | `--accent` | 18 |
| `restore` | 恢复示例图片 | 跟随文字色 | 17 |

**1. `sparkle`（四芒星 + 右上小星，描边版）**

```html
<svg class="icon icon-sparkle" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
     aria-hidden="true" focusable="false">
  <path d="M10.5 3.5C11 8 13.5 10.5 18 11.5C13.5 12.5 11 15 10.5 19.5C10 15 7.5 12.5 3 11.5C7.5 10.5 10 8 10.5 3.5Z"/>
  <path d="M18.5 2.4C18.7 4 19.5 4.8 21.1 5C19.5 5.2 18.7 6 18.5 7.6C18.3 6 17.5 5.2 15.9 5C17.5 4.8 18.3 4 18.5 2.4Z"/>
</svg>
```

形状说明：大星以 (10.5, 11.5) 为心，四尖分别指向 (10.5, 3.5) / (18, 11.5) / (10.5, 19.5) / (3, 11.5)，四边用向内收的二次贝塞尔曲线形成凹边；右上角另有一枚圆润小星，中心约 (18.5, 5)，半径 2.6，与大星不接触。

**2. `sparkle-filled`（品牌标，实心版）**

```html
<svg class="brand__mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <path fill="currentColor" d="M10.5 3.5C11 8 13.5 10.5 18 11.5C13.5 12.5 11 15 10.5 19.5C10 15 7.5 12.5 3 11.5C7.5 10.5 10 8 10.5 3.5Z"/>
  <path fill="currentColor" d="M18.5 2.4C18.7 4 19.5 4.8 21.1 5C19.5 5.2 18.7 6 18.5 7.6C18.3 6 17.5 5.2 15.9 5C17.5 4.8 18.3 4 18.5 2.4Z"/>
</svg>
```

同一组路径，`fill="currentColor"`、无描边。24px 尺寸下在品牌胶囊里足够压得住，配合 `drop-shadow(0 0 10px rgba(255,190,100,.42))` 像一点暖光。

**3. `speaker-on`（扬声器 + 两道声波）**

```html
<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
     aria-hidden="true" focusable="false">
  <path d="M11.5 5.4 7.1 9.1H4.7A1.2 1.2 0 0 0 3.5 10.3v3.4a1.2 1.2 0 0 0 1.2 1.2h2.4l4.4 3.7V5.4Z"/>
  <path d="M15.2 9.3a4 4 0 0 1 0 5.4"/>
  <path d="M17.9 6.6a7.7 7.7 0 0 1 0 10.8"/>
</svg>
```

形状说明：喇叭口朝右，矩形后腔左侧两角圆角半径 1.2；右端为一条竖直边 x=11.5 从 y=5.4 到 18.6；两道向右鼓出的弧线：内弧弦长 5.4（半径 4），外弧弦长 10.8（半径 7.7）。

**4. `speaker-off`（扬声器 + 叉号）**

```html
<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
     aria-hidden="true" focusable="false">
  <path d="M11.5 5.4 7.1 9.1H4.7A1.2 1.2 0 0 0 3.5 10.3v3.4a1.2 1.2 0 0 0 1.2 1.2h2.4l4.4 3.7V5.4Z"/>
  <path d="M16 9.6l4.6 4.8M20.6 9.6 16 14.4"/>
</svg>
```

形状说明：与前一枚共享喇叭主体；声波处换成两条交叉短线（X），中心约 (18.3, 12)，视觉上一眼可知「静音」。

**5. `photo-stack`（相册/图库：叠放的两张相片 + 山 + 太阳）**

```html
<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
     aria-hidden="true" focusable="false">
  <path d="M7.4 6.4V5.9A2.4 2.4 0 0 1 9.8 3.5h8.3A2.4 2.4 0 0 1 20.5 5.9v8.3a2.4 2.4 0 0 1-2.4 2.4h-.5"/>
  <rect x="4" y="6.6" width="12.6" height="13.8" rx="2.4"/>
  <circle cx="8.3" cy="10.9" r="1.1"/>
  <path d="M4.5 17.2l3.3-3.3a1.1 1.1 0 0 1 1.6 0l2.8 2.8"/>
  <path d="M11.5 15.6l1-1a1.1 1.1 0 0 1 1.6 0l1.9 1.9"/>
</svg>
```

形状说明：前面一张相片是 12.6×13.8、圆角 2.4 的圆角矩形（左上角在 (4, 6.6)）；后面一张只画上方与右侧的「L 形」轮廓（顶边 y=3.5、右边 x=20.5，圆角 2.4），暗示第二张叠在后面；相片内左上偏中一个半径 1.1 的太阳，下方两段山峰折线（第一座尖峰在 (8.2, 13.9) 附近，第二座靠右）。

**6. `plus`**

```html
<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
     aria-hidden="true" focusable="false">
  <path d="M12 5v14M5 12h14"/>
</svg>
```

**7. `xmark`**

```html
<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
     aria-hidden="true" focusable="false">
  <path d="M6.6 6.6l10.8 10.8M17.4 6.6 6.6 17.4"/>
</svg>
```

小尺寸（13–14px）删除场景可内联覆盖 `stroke-width: 2.2`，与大图标保持相近的视觉重量。

**8. `chevron-left` 与 `chevron-right`**

```html
<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
     aria-hidden="true" focusable="false">
  <path d="M14.5 5.5 8 12l6.5 6.5"/>
</svg>

<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
     aria-hidden="true" focusable="false">
  <path d="M9.5 5.5 16 12l-6.5 6.5"/>
</svg>
```

用途：可选——若在轮播两侧加翻页按钮、或在抽屉/空状态做方向提示时使用；若最终没有翻页按钮，可只在 `.hints` 里用 `<kbd>` 文本（← →），这两枚 SVG 不必强行塞进页面。

**9. `shuffle`（不重复开关）**

```html
<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
     aria-hidden="true" focusable="false">
  <path d="M3.5 7h2.6c1.6 0 3.1.8 4 2.2l3.9 5.6c.9 1.4 2.4 2.2 4 2.2h2.5"/>
  <path d="M3.5 17h2.6c1.6 0 3.1-.8 4-2.2l3.9-5.6c.9-1.4 2.4-2.2 4-2.2h2.5"/>
  <path d="M18.2 4.5 20.8 7l-2.6 2.5"/>
  <path d="M18.2 14.5 20.8 17l-2.6 2.5"/>
</svg>
```

形状说明：两条从左侧 y=7 / y=17 出发的 S 形路径在中间交叉，末端在右侧 x=20.8 处各带一个尖角箭头（指向右上 / 右下）。语义是「随机、打乱、不重复」，比生造一个带斜杠的循环箭头更干净、10px 下也可辨。

**10. `check`**

```html
<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
     aria-hidden="true" focusable="false">
  <path d="M5 12.6l4.6 4.6L19.2 7.6"/>
</svg>
```

**11. `info`**

```html
<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
     aria-hidden="true" focusable="false">
  <circle cx="12" cy="12" r="8.6"/>
  <path d="M12 11.2v5.2"/>
  <path d="M12 7.8h.01"/>
</svg>
```

第二段 `M12 7.8h.01` 在 round cap 下渲染为一个直径 1.75 的圆点。

**12. `restore`（逆时针回转箭头）**

```html
<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
     aria-hidden="true" focusable="false">
  <path d="M4 12.2a8.2 8.2 0 1 0 8.2-8.2c-2.3 0-4.4.9-6 2.5L4 8.3"/>
  <path d="M4 4v4.3h4.3"/>
</svg>
```

形状说明：外圈是一段从左侧 (4, 12.2) 出发、逆时针绕过下方/右侧回到顶部 (12.2, 4) 的大圆弧（半径 8.2），顶部再接一段向左下回收的曲线落到 (4, 8.3)；左上角 (4, 4) 处是一个「L」形箭头（向下 4.3、向右 4.3）。实现后请在 17px 和 20px 下各目检一次箭头是否与弧线衔接自然，必要时微调端点 0.2–0.4px。

**图标使用禁令**：不引入 iconfont、不引入第三方 SVG sprite/CDN、不用 emoji 替代图标、不给图标加彩色渐变。

---

## 6. 无障碍与偏好回退

### 6.1 键盘与读屏

| 按键 | 作用域 | 行为 |
| --- | --- | --- |
| `←` / `→` | 全局（焦点不在分段 radiogroup 内时） | 上一张 / 下一张，吸附 360ms `--ease-standard`；暂停自动轮播 3s |
| `Space` / `Enter` | 焦点在按钮上 | 触发该按钮原生行为（不拦截，避免双重触发） |
| `Space` / `Enter` | 焦点在轮播区域（`.coverflow` 或 body） | 开始抽取；转轮中再按 = 跳到结果 |
| `←` / `→` | 焦点在分段 radiogroup 内 | 切换 1 / 3 / 5，不同时移动轮播 |
| `Enter` / `Space` | 焦点在卡片上（若实现卡片可聚焦） | 把该卡移到中心 |
| `Esc` | 抽屉打开 / 拖拽覆盖层显示 | 关闭抽屉（焦点回到图片库按钮）/ 取消拖拽显示 |
| `Tab` / `Shift+Tab` | 抽屉打开时 | 焦点在抽屉内循环（焦点陷阱）；关闭后回到触发元素 |

- 焦点顺序（DOM 顺序即视觉顺序）：音效按钮 → 图片库按钮 → 轮播区域（`tabindex="0"`，`role="region"`，`aria-roledescription="carousel"`）→ 托盘内 chip 移除按钮（仅托盘可见时）→ 分段控件（roving tabindex）→ 不重复开关 → 抽取按钮。
- **焦点环**（唯一使用冷蓝色的地方）：

```css
:focus { outline: none; }
:where(button, a, input, [tabindex], .coverflow):focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 3px;
}
/* 玻璃胶囊的焦点环稍微外扩，避免压在边缘光上 */
.glass:focus-visible, .btn-draw:focus-visible { outline-offset: 3px; }
```

`outline` 在现代浏览器中跟随 `border-radius`；不要用 `box-shadow` 做焦点环（会覆盖玻璃的内壁高光）。`#86BDFF` 在深色底上对比度 > 3:1，满足非文本对比要求。

- **读屏动态播报**：
  - 在 `</body>` 前放一个隐藏 live region：`<div class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-live></div>`。
  - 每次命中后写入：「抽中了：{照片标题}。这是第 {k}/{N} 张。」
  - 轮播中心切换（手动浏览）可节流播报：「{照片标题}，第 {i} 张，共 {n} 张」。
  - 删除/恢复/添加结果用 toast 的 `role="status"` 播报，不重复播报。
- **抽屉**：`role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1"`；关闭状态用 `inert` + `visibility: hidden`；打开时给背景的 `header / main / .tray / .dock` 加 `inert`，关闭时移除。移动端抽屉不做拖拽关闭（只做按钮/Esc/遮罩点击），避免复杂手势与读屏冲突。
- **图片替代文本**：示例图在 manifest 里带中文 `title/alt`（如「晨雾中的山脊」）；用户上传照片 alt 用「你添加的照片 3」或文件名（去扩展名）；卡片 `<img alt>` 用可读标题，装饰性倒影与托盘缩略图 `alt=""`。
- **触控目标**：所有交互控件视觉与命中区域 ≥ 44×44 CSS px（`--touch-min`）；chip 删除与照片删除按钮通过 `::after { inset: -7px / -10px }` 把命中区扩到 44；`button { touch-action: manipulation; }` 去除双击缩放延迟；`<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`，**不要**写 `user-scalable=no`。
- **语义**：`<html lang="zh-CN">`；页面 `<title>Lucky Flow 幸运封面</title>`；`<meta name="theme-color" content="#050608">`；声音开关用 `aria-pressed`；「不重复」用 `role="switch"` + `aria-checked`；数量用 `role="radiogroup"` + `role="radio"` + `aria-checked`；抽屉按钮 `aria-haspopup="dialog"` + `aria-expanded`。
- 转轮中按钮 `aria-busy="true"`，文案保持「抽取」（跳过时含义不变），避免读屏焦点丢失。

### 6.2 `prefers-reduced-motion: reduce`

原则：**减少位移与弹跳，不减少反馈**。所有内容仍可操作、仍有命中确认，只是改为短促透明/颜色变化。

- JS 侧：关闭自动轮播；转轮不快速旋转——改为 220ms 内直接淡入到结果（`pos` 瞬间对齐，中心卡 opacity 0 → 1，`--spin-blur` 恒为 0）；不做飞入托盘的 clone 动画，chip 直接出现；拖拽松手后 120ms 内吸附；卡片落定不回弹（不触发 `card-land`）；`landing-ring` 不缩放，仅一次 500ms 的柔和透明度脉冲；背景 200ms 交叉淡入；点击跳过逻辑保留。
- CSS 侧：

```css
@media (prefers-reduced-motion: reduce) {
  /* 去掉弹性/扫光/呼吸类循环动画 */
  .btn-draw.is-spinning .icon-sparkle,
  .drop-overlay__icon { animation: none !important; }
  .btn-draw::after { display: none; }
  .card-wrap.is-landed .card { animation: none !important; }

  /* 抽屉：只保留透明度，去掉位移与缩放 */
  .sheet {
    transform: none !important;
    transition: opacity 160ms ease, visibility 0s linear 160ms !important;
  }
  .sheet.is-open { transition-delay: 0s !important; }

  /* 托盘 / toast / 背景 / 滑块 / chip：短透明度变化，不做位移弹跳 */
  .tray { transition: opacity 140ms ease, visibility 0s linear 140ms !important; }
  .tray[hidden],
  .tray.is-visible { transform: translateX(-50%) !important; }
  .toast { transform: translate(-50%, 0) !important; transition: opacity 140ms ease, visibility 0s linear 140ms !important; }
  .toast.is-visible { transition-delay: 0s !important; }
  .seg__thumb { transition: transform 120ms ease !important; }
  .chip.is-new { animation: none !important; }
  .backdrop__img { transition: opacity 200ms linear !important; }
  .card, .card-reflection, .glass, .photo-tile, .add-tile, .add-tile__icon { transition-duration: 120ms !important; }

  /* 落定光晕：不缩放，只做透明度脉冲 */
  .coverflow.is-landed .landing-ring { animation: ring-fade 500ms ease both !important; }
  @keyframes ring-fade { 0% { opacity: 0; } 30% { opacity: 0.85; } 100% { opacity: 0; } }
}
@media (max-width: 640px) and (prefers-reduced-motion: reduce) {
  .tray[hidden], .tray.is-visible { transform: none !important; }
  .toast { transform: translate(-50%, 0) !important; }
}
```

### 6.3 `prefers-reduced-transparency: reduce`

原则：**把玻璃变成实心（或近实心）面板**，保留边缘光与层次，但关掉 `backdrop-filter` 与指针镜面；文字对比不降反升。

```css
@media (prefers-reduced-transparency: reduce) {
  .glass, .btn-draw, .toast, .drop-overlay, .scrim {
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }
  .glass-chrome { background: rgba(22, 24, 31, 0.97); }
  .glass-dock   { background: rgba(13, 15, 21, 0.97); }
  .glass-sheet  { background: #0D0F14; }
  .toast        { background: rgba(18, 20, 27, 0.98); }
  .btn-draw     { background: linear-gradient(180deg, #FFD892 0%, #FFC26A 46%, #F0A248 100%); }
  .scrim        { background: rgba(2, 3, 5, 0.84); }
  .drop-overlay { background: rgba(4, 5, 7, 0.93); }
  .glass::after, .btn-draw::after { display: none; }        /* 关闭指针镜面与扫光 */
  .backdrop__img { filter: blur(40px) saturate(150%) brightness(0.52); }
  .backdrop__tint { opacity: 0.7; }
  :root { --grain-opacity: 0.035; }
}
```

### 6.4 `prefers-contrast: more`

```css
@media (prefers-contrast: more) {
  :root {
    --text-primary: #FFFFFF;
    --text-secondary: #E7E9EF;
    --text-tertiary: #C4C9D4;
    --hairline: rgba(255, 255, 255, 0.36);
    --hairline-strong: rgba(255, 255, 255, 0.58);
    --accent: #FFD27E;
  }
  .glass-chrome { background: rgba(16, 18, 24, 0.94); }
  .glass-dock   { background: rgba(10, 12, 17, 0.95); }
  .glass-sheet  { background: rgba(9, 11, 15, 0.97); }
  .glass::before, .card::before, .btn-draw::before {
    background: linear-gradient(155deg, rgba(255, 255, 255, 0.96) 0%, rgba(255, 255, 255, 0.58) 45%, rgba(255, 255, 255, 0.92) 100%);
  }
  .glass, .btn-draw {
    box-shadow:
      var(--glass-outer, var(--shadow-chrome)),
      0 0 0 1px rgba(255, 255, 255, 0.42),
      var(--glass-inner);
  }
  .card-wrap.is-center .card {
    box-shadow: 0 0 0 2px #FFFFFF, var(--shadow-card-center), 0 0 0 6px rgba(255, 210, 126, 0.45);
  }
  .toggle[aria-checked="false"] { box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.62); color: var(--text-secondary); }
  .toggle[aria-checked="true"] { box-shadow: inset 0 0 0 1.5px var(--accent), inset 0 1px 0 rgba(255, 255, 255, 0.34); }
  .photo-tile, .chip { box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.55); }
  :where(button, a, input, [tabindex], .coverflow):focus-visible { outline-width: 3px; outline-offset: 3px; }
}
```

### 6.5 浏览器能力回退

```css
/* 不支持 backdrop-filter 的浏览器：玻璃退化为实心深色面板 + 边缘光 */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass-chrome { background: rgba(22, 24, 31, 0.94); }
  .glass-dock   { background: rgba(13, 15, 21, 0.96); }
  .glass-sheet  { background: #0D0F14; }
  .btn-draw     { background: linear-gradient(180deg, #FFD892 0%, #FFC26A 46%, #F0A248 100%); }
  .toast        { background: rgba(16, 18, 24, 0.96); }
  .drop-overlay { background: rgba(4, 5, 7, 0.92); }
}

/* Windows 高对比模式：玻璃边让系统色说话 */
@media (forced-colors: active) {
  .glass, .btn-draw, .card, .photo-tile, .chip, .toast, .sheet { border: 1px solid CanvasText; }
  .seg__thumb { forced-color-adjust: none; background: Highlight; }
}
```

兼容性提醒：`prefers-reduced-transparency` 在 Safari（17+）与部分 Chromium 版本生效，其他浏览器会直接忽略该媒体查询，不影响正常玻璃表现；`prefers-contrast: more` 同理。所有回退都是纯 CSS，不依赖 JS。

**辅助工具类**

```css
.sr-only {
  position: absolute !important;
  width: 1px; height: 1px;
  padding: 0; margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
button { touch-action: manipulation; }
```

---

## 7. 什么会让它看起来「廉价 / AI 味」——避坑清单

1. **紫粉渐变**（紫 → 粉 → 橙的 135° 渐变）当主视觉或按钮底色。本作主视觉只有「照片 + 近黑 + 一处琥珀」。
2. **霓虹发光字 / 文字描边 / 青色描边**：发光只允许出现在「落定光晕」与主按钮的暖色投影，文字永远不加 glow。
3. **过度发光**：`box-shadow: 0 0 40px #FFC66D` 满屏撒。辉光只出现在中心卡、落定光晕、主按钮三层，且带负 spread 与低 alpha。
4. **廉价毛玻璃**：浅灰半透明底 + 1px 白边 + 无内壁高光。按第 3 节配方做：边缘光渐变 + 顶线 + 底焦散 + 指针镜面 + 自适应 tint。
5. **玻璃叠玻璃**：在 `.glass-sheet` 里再放模糊卡片按钮；或在 dock 里再放一块玻璃分段轨道。内层只用凹槽、实心薄填充、或唯一琥珀按钮。
6. **颜色太多**：给音效开、图库、清空、删除各配一种颜色。整站只有琥珀 + 焦点蓝 + 删除 hover 红。
7. **居中堆叠的模板结构**：大标题 + 副标题 + 三张卡片 + 一排 emoji 图标。本页是「光学仪器」式构图：chrome 在角、卡在中央、dock 在底。
8. **emoji 当图标**：星标、喇叭、相册、加号、关闭、删除全部用第 5 节 SVG。文件里一个 emoji 都不留。
9. **通用字体**：`Inter`、`Roboto`、`Arial`、`system-ui` 打头。必须 `-apple-system / SF Pro / PingFang SC` 打头，数字用 `ui-rounded`。
10. **字距千篇一律**：大标题不加负字距、全大写眉标不加宽字距、中文假粗体（`font-weight: 800` 导致合成粗体）。遵守第 2 节字距表 + `font-synthesis: none`。
11. **圆角混乱**：胶囊里嵌小圆角矩形、按钮 8px 与卡片 30px 混用、外圆角比内圆角还小。胶囊 + 同心圆角，一张图里不超过 3 种半径。
12. **3D 很平**：左右卡只 `translateX` 不旋转、不缩小、没透视、没倒影——像一排贴纸。必须有 `perspective: 1400px` + `rotateY` + 负 Z + 缩放 + 倒影 + 遮挡关系（中心卡压住邻卡内缘）。
13. **默认缓动**：`ease`、`linear`、`ease-in-out` 一把梭；转轮用匀速转圈然后硬停。必须用 `--ease-standard` / `--ease-spring-soft` / 指数减速，末段带轻微过冲。
14. **转轮时背景乱闪**：每过一张卡就换一次背景或主色，画面像迪厅。背景只在停稳后 900ms 交叉淡入。
15. **虚线框添加按钮 / 灰色占位图 / 原生 `<input type="file">` 裸奔**：添加 tile 用实心浅槽 + 加号圆钮；空状态有完整文案与两个行动按钮。
16. **原生滚动条、原生 focus 蓝框、原生 tooltip 撑破布局**：滚动条做成 8px 细条；焦点环自定义；不显示浏览器原生 title 之外的浮层。
17. **阴影脏/硬**：纯黑 `0 2px 4px rgba(0,0,0,.9)` 或彩色阴影乱撒。用大 blur、负 spread、低 alpha 的双层中性阴影（tokens 第 9 节）。
18. **动效拖沓或太抢**：抽屉 1s 才出来、每次 hover 弹 1.2 倍、按钮点击抖三下。hover 只提亮/镜像高光，按下 100ms 内缩到 0.96–0.965，抽屉 520ms，命中回弹 620ms。
19. **忽略 reduced-motion / 透明度偏好 / 键盘**：转轮必须能在减弱动态下变成淡入，抽屉必须纯 CSS 也可以打开，焦点环不能消失。
20. **把 0 张照片的空库当成「加载失败」**：空状态必须有标题、解释、添加与恢复两个出口，且 dock 抽取按钮明确禁用。

---

## 8. 实现者验收清单（QA）

### 8.1 视觉静态检查（1440×900 与 390×844 各截一张）

- [ ] 背景是当前中心图的巨幅虚化（可辨认色块，不可辨认细节），上/下压暗后 chrome 与 dock 区域的文字对比清晰；整屏四角压到接近纯黑。
- [ ] 顶部左侧品牌胶囊、右侧两枚图标按钮均为薄玻璃：能看到左上亮、右下回弹的 1px 渐变边缘光与顶线高光；胶囊为全圆角。
- [ ] 中心卡最大、水平正对；±1 向中心倾斜约 48°（移动约 49°）并缩小到约 0.85；±2 / ±3 更小、更斜、更暗（桌面 ±3 是约 31px 的侧立窄边）；中心卡压住邻卡内缘；桌面完整看到 7 张，移动看到中心 + 两侧各两张（±1 外露约 34px、±2 窄边约 28px）。
- [ ] 每张卡片有 1.5px 渐变边缘光、顶部高光、底部内阴影、大投影；中心卡有一圈来自照片主色的柔和辉光；下方有逐渐消失的镜像倒影。
- [ ] 底部 dock 是更厚更暗的玻璃胶囊；分段控件是凹槽 + 白色滑块；「不重复」开启时为琥珀字 + 浅琥珀底 + 发光点；「抽取」是唯一琥珀着色玻璃，带暖色外投影。
- [ ] 全屏可见细颗粒（不刺眼、不脏）；没有紫粉渐变、没有霓虹描边、没有任何 emoji。
- [ ] 字体为系统 SF Pro / PingFang SC；「Lucky Flow」负字距；计数数字为圆体等宽；正文不假粗。

### 8.2 交互状态检查

- [ ] 空闲 2600ms 后自动轮播（之后每 3200ms 一格，1000ms `--ease-in-out` 前进 1 张；抽完后等 4200ms）；hover 任意 chrome / 拖动 / 打开抽屉时暂停；移开后恢复。
- [ ] 鼠标在任意玻璃上移动，镜面高光跟随（`--mx/--my` 更新）；离开回到顶部中央；hover 主按钮有从左下到右上的斜扫光。
- [ ] 拖动轮播 1:1 跟手，松手带惯性并吸附；按下按钮立刻缩到 0.965；分段滑块切换有轻微回弹；「不重复」切换有 140ms 颜色/描边过渡。
- [ ] 点击「抽取」：先加速（模糊出现）→ 巡航 → 三次方减速（无位置过冲）→ 停在随机目标；停稳瞬间中心卡回弹（峰值约 1.078、620ms）、单圈光晕亮起后淡出、chime、+180ms 起托盘落入 chip（360ms 飞行）；整个过程背景不闪，只在停稳后 900ms 淡入新背景与新主色光。
- [ ] 转轮中点击任意处/空格：立即跳到结果并触发落定反馈；按钮星标旋转；`aria-busy` 正确。
- [ ] 多张（1/3/5）依次抽取，chip 依次飞入（间隔 560ms 开始下一张），计数 `k/5` 更新；开始前若本轮剩余不够则先重置并有对应 toast。
- [ ] 0 张照片：空状态出现，dock 抽取禁用，背景回到默认径向光，自动轮播停止；「恢复示例图片」后轮播/背景淡入。
- [ ] 图片库抽屉：桌面右侧悬浮、移动底部；打开有位移 + 缩放 + 淡入；hover 照片浮起并出现删除；删除示例后恢复按钮启用并显示数量；恢复后 toast 且计数正确；Esc / 遮罩 / 关闭按钮均可关闭并把焦点还给图库按钮。
- [ ] 拖拽外部图片到页面任意位置：出现带暖色边缘光的整屏覆盖层；松手后压缩入库 + toast；拖入非图片不报错；抽屉打开时拖拽同样生效。
- [ ] 空状态、toast、删除、计数徽标（`20`）在所有状态下不遮挡、不溢出、不抖动。

### 8.3 偏好与无障碍检查

- [ ] 系统开启「减弱动态效果」：无自动轮播、无高速旋转/模糊、无飞入动画、无回弹；抽取在 220ms 内淡入结果并给落定光晕一次透明度脉冲；抽屉只淡入。
- [ ] 系统开启「降低透明度」：所有玻璃变为近实心，无 `backdrop-filter`，指针高光关闭，文字依然清晰。
- [ ] 系统开启「增强对比度」：文字更亮、描边更实、中心卡有明确高亮轮廓。
- [ ] 键盘 Tab 顺序合理；焦点环始终可见（冷蓝 2px + 3px 偏移）；← → 浏览、空格/回车抽取、Esc 关闭；抽屉焦点陷阱生效。
- [ ] 读屏（VoiceOver）可读出轮播区域名、按钮名称、开关状态、抽屉标题、每次命中结果与 toast。
- [ ] 所有可点目标 ≥ 44×44；页面可 200% 缩放不横向溢出。
- [ ] 纯 `file://` 直接打开 `index.html` 也能看到完整玻璃与交互（无 ES module、无 fetch 本地 JSON、无外部字体/CDN）。

### 8.4 性能检查

- [ ] Chrome DevTools Performance：转轮期间桌面 ≥ 55fps、移动（390 模拟，4x CPU throttle）≥ 45fps；无长任务 > 50ms。
- [ ] 转轮期间只更新 `.card-wrap` 的 `transform / opacity / --spin-blur`；不触发 layout；不更新背景层；`--mx/--my` 更新经 rAF 节流。
- [ ] 静止时全页 `backdrop-filter` 元素 ≤ 10 个，且都在 fixed 元素上；卡片与网格无 `backdrop-filter`；`prefers-reduced-transparency` 与不支持 `backdrop-filter` 的浏览器均无残留模糊层。
- [ ] 静止时没有卡片持有 blur 滤镜（`--spin-blur` 已移除）；图片已预载，切卡不闪白。

### 8.5 已知风险与给其他角色的提醒

1. **`file://` 下 canvas 取色会被安全策略拦截**：`extractTints` 必须 `try/catch`；默认暖琥珀/冷蓝始终可用；示例图建议在 manifest 里预置 `tint`，本地服务与 `file://` 都稳定。
2. **SVG `url()` 折射是实验特性**：默认关闭，只在确认 Chromium 时启用（3.4）；Safari 绝不能拿到 `.has-lens`，否则会失去模糊。若时间紧，直接跳过 3.4，不影响主视觉。
3. **`corner-shape: squircle` 是可选增强**：不同浏览器支持不一，必须包在 `@supports` 里，且只用于大圆角卡片/面板；胶囊保持普通圆角。不确定就整体不启用。
4. **高亮白底照片**：若背景虚化后过亮导致 chrome 文字对比不足，优先把 `.backdrop__grade` 顶部 alpha 从 0.78 提到 0.86，或把 `--glass-chrome-top/bot` 各提高 0.05；不要给文字加阴影。
5. **class 名自由度**：若实现沿用 `design-motion.md` 的 DOM 契约与 class/id 名，按文首「类名映射」把本文的材质重量挂到既有类上即可；`data-glass` 属性是与指针高光脚本的唯一约定。视觉（颜色、玻璃配方、圆角、阴影、字体、图标）以本文为准；几何 / 时间轴 / 状态属性以 `design-motion.md` 为准；文案与行为细则以 `design-ux.md` 为准。
6. **不重复默认开启**：本文按默认开启设计（`aria-checked="true"`）。若产品决定默认关闭，只需改初始状态与 `aria-checked`，视觉不变。
7. **移动端 5 张的「±1 / ±2」都是窄边**：按 design-motion.md 的移动几何，390 宽下 ±1 外露约 34px、±2 再露约 28px 窄边；这是经典 Cover Flow 手机上的扇面观感，属于预期，不要为了「露更多」而改小旋转角或缩小中心卡。若真机宽度 < 360，±2 被屏幕裁掉一部分也正常。
8. **抽屉打开时 toast 的层级**：依赖 DOM 中 `.toast` 位于 `.sheet` 之后（兄弟选择器 `.sheet.is-open ~ .toast`）；若调整 DOM 顺序，需同步改用 JS 加类。
9. **无外部资源**：字体只用系统字体；图标全部内联；颗粒为内联 data URI；不引用任何 CDN、字体文件、图片外链。示例照片放 `assets/samples/`。
10. **用户照片隐私**：用户照片只进 IndexedDB 与页面内存，不出现在任何网络请求、不上传、不写进 `docs/` 或仓库；文案中明确「照片只保存在这台设备上」。

