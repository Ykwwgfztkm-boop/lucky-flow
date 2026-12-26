# Lucky Flow 「幸运封面」· DESIGN.md（唯一事实来源 / Single Source of Truth）

> 版本：1.0（2026-12-26，设计总监合并稿）
> 读者：`index.html`、`css/liquid-glass.css`、`css/app.css`、`js/library.js`、`js/audio.js`、`js/app.js` 的实现者与审核者。
> 本文合并并裁决了 `design-apple-liquid-glass.md`、`design-motion.md`、`design-ux.md`、`research-liquid-glass.md` 四份文档。**凡本文与旧文档冲突，以本文为准；旧文档作为背景资料，不再是契约。**
> 写法约定：中文说明 + 英文技术术语；所有 CSS 变量名、DOM `id`、`data-testid`、localStorage key、函数名均按本文原样书写，不得改名。

---

## 0. 如何使用本文档与冲突裁决

### 0.1 四条不可越过的线

1. **纯静态、离线可用**：无框架、无构建、无 CDN、无网络请求、无 ES module、无 `fetch` 本地 JSON、无音频文件。经典 `<script defer>`，`file://` 直接打开也能用。
2. **视觉只有一种颜色**：暖琥珀 `--accent: #FFC66D` 是全站唯一品牌强调色，**永不随照片改变**；冷蓝 `--focus: #86BDFF` 只用于键盘焦点。照片取色只写入 `--photo-rgb / --photo-accent`（光晕、环境光、中心卡辉光、铃音音高）。
3. **玻璃只做浮层**：`backdrop-filter` 只能出现在 header 的两枚胶囊、dock、托盘、sheet、toast 上。卡片、缩略图、dock 内控件、sheet 内按钮一律不用 `backdrop-filter`；禁止玻璃叠玻璃。
4. **文案唯一**：所有界面文字、toast、`aria-label`、live region 播报只允许使用 §8.2 的字符串。无 emoji、无 em-dash（`—`/`–`）、无「极致 / 一键 / 沉浸」类套话。

### 0.2 冲突裁决表（实现时直接按右列，不再翻旧文档）

| # | 冲突点 | 旧文档说法 | **最终裁决（本文）** |
| --- | --- | --- | --- |
| R1 | 照片取色变量名 | 动效文档把照片主色写进 `--accent`；视觉文档 `--accent` 是品牌琥珀 | `--accent` 固定 `#FFC66D`；照片主色写 `--photo-rgb`（`"r g b"`）、`--photo-accent`（hex，默认 `#FFC66D`）、`photo.hue` |
| R2 | 旋转方向 | 视觉文档正文写「右侧卡为正」；三份公式实际都是左正右负 | 物理结果：**左侧邻卡 rotateY 为正（+），右侧邻卡为负（−）**，外缘朝前、内缘后收，呈凹弧；以 `d = wrapDelta(pos - idx, N)` 为准（`d > 0` = 左） |
| R3 | 卡片几何 | UX §3.3 的分段公式（X1=268、移动 236px 等） | 用动效文档 §1.2–1.3 的连续公式：桌面 `S=340, g=0.585S, θmax=88°, λ=0.45, zStep=62, P=1100, W=3.5`；移动 `S=min(68vw,300px)=265.2, g=0.38S, θmax=84°, λ=0.42, zStep=52, P=900, W=2.5` |
| R4 | 卡片圆角 / 手机尺寸 | 早期文档 22px、248px、360px | 圆角桌面 30 / 移动 24；卡片 340 / 265；移动断点 `< 900px` |
| R5 | 「不重复」重置时机 | 动效文档：抽到池空才重置；UX：抽取**前**剩余不足即重置 | **UX**：开抽前若 `N ≥ effective` 且本轮剩余 `< effective` → 清空托盘与本轮记录，toast 后正常抽满；文案见 §8.2（`toast.reset.exhausted` / `toast.reset.partial`）；默认开启 |
| R6 | 多抽中「跳过」 | 动效文档：只跳过当前这一张，后面继续转；UX：跳过当前并取消剩余 | **UX**：一次跳过 = 当前这张立即落定 + 取消本次尚未开始的 picks，回到 `idle`；文案「点一下，跳过剩下的」 |
| R7 | Toast 条数与时长 | 动效文档最多 2 条、2600ms；UX 单实例、2600/4200/6000ms | **单实例**；info/success 2600ms、error 4200ms、带操作（撤销）6000ms；悬停/聚焦暂停计时 |
| R8 | Esc 优先级 | 动效：Sheet → 跳过；UX：可关闭 toast → Sheet → 跳过 | **可关闭的 toast（带操作按钮）→ Sheet → 正在旋转（跳过）**；拖拽中 Esc 无效 |
| R9 | Sheet 形态 | 动效/视觉：桌面右侧 420–440 抽屉；UX：桌面居中 760 浮层 | **UX**：桌面居中 760px 浮层（5 列网格），移动底部抽屉（3 列）；进出场路径对称 |
| R10 | Sheet 遮罩是否模糊 | 视觉文档 `blur(4px)`；研究文档建议纯 rgba 压暗 | 纯 `rgba(3,4,6,0.56)` 压暗，**不加 backdrop-filter**（省一层模糊）；contrast 模式 0.74 |
| R11 | 托盘缩略图 | 动效 64/56px；视觉 48/42px | **UX**：48×48（桌面，托盘高 60）/ 42×42（移动，托盘高 56），圆角 14 / 12 |
| R12 | 托盘内单张移除 | 动效/视觉每个 chip 有 × 移除按钮 | **UX**：chip 是单个按钮，点击 = 把该张转回中心；清空用「清空 + 撤销」；不设 chip × 按钮 |
| R13 | 托盘计数 `2/5` | 动效/视觉有 `n/max` 计数 | 不显示；托盘只含「本轮抽到」+ chips + 「清空」；`result-tray[data-count]` 供 QA |
| R14 | Dock 尺寸与「不重复」控件 | UX：单行 64/72 高、iOS 拨动开关；视觉：68 高、胶囊型琥珀开关；动效：46×28 轨道 | 桌面单行 68 高；移动**两行玻璃面板 126 高**（第一行分段+开关，第二行通栏抽取）；「不重复」用胶囊开关（开启=琥珀字+浅琥珀底+发光点） |
| R15 | 顶栏玻璃数量 | 视觉：品牌 + 两个独立玻璃胶囊（3 个模糊面） | 品牌胶囊 1 个 + 右侧「操作胶囊」1 个（内含图片库、音效两个实心 `lg-btn`）；静止时全页玻璃面 = 品牌 + 操作胶囊 + dock + 托盘 = **4 个**，符合研究预算 |
| R16 | 拖拽阈值 / 投影 / 弹簧 | UX：10px、DR 0.998、damping .82、上限 ±6 | 动效：鼠标 4px / 触摸 8px；DR 0.997；投影上限 ±4.65 卡；flick ζ=0.78 / 静止 ζ=1.0，response 0.38s；吸附上限 ±5 卡 |
| R17 | 落定回弹 / 背景淡入 | UX：1.045、360ms、700ms | 动效：解析弹簧峰值 1.078 @85ms、0.990 @354ms、620ms 结束；背景交叉淡入 900ms |
| R18 | `#stage` 角色 | 动效 `role="application"`；UX `role="region"` | **UX**：`role="region"` + `aria-roledescription="封面轮播"` + `aria-label` |
| R19 | 卡片 alt | 动效：卡 `aria-hidden` + `#srLive`；UX：二选一 | 9 张池化卡全部 `aria-hidden="true"`，信息由 `#a11y-status` 播报；`center-card` 仍是 DOM 事实上的居中卡（`data-testid` 动态迁移） |
| R20 | 图片压缩尺寸 | 研究 1280/0.82；动效 900/0.82；UX 1600/0.86 | **UX**：最大边 1600、JPEG 0.86、直存条件 ≤1600px 且 ≤900KB 且 jpeg/png/webp/gif/avif；上限 300 张含示例 |
| R21 | 音效 API | 动效 `tick({speed}) / whoosh() / chime() / land`；brief 要求 `play(name) + tick(intensity) / startSpin / updateSpin / stopSpin / land / collect / toggleClick` | 以 brief 的 API 为门面（见 §7.1），内部用动效/研究的合成配方与时间表；`play(name, opts)` 同时可用 |
| R22 | 减弱透明度 | 视觉文档称 Safari 17+ 支持媒体查询 | 研究文档正确：Safari/Firefox 不支持该媒体查询 → CSS 同时响应媒体查询与 `html[data-solid="true"]`，并在 Sheet 底部提供「减弱透明效果」开关（持久化） |
| R23 | 礼物式增强 | 视觉文档 `.has-lens`（SVG 位移折射）、`corner-shape` | **v1 不实现 `.has-lens`**（Chromium 专属且收益低）；`corner-shape: squircle` 允许包在 `@supports` 内，纯可选 |
| R24 | 示例 manifest | UX 骨架写 `LUCKY_FLOW_SAMPLES`、`s_01`、`01.jpg` | 已落盘文件为准：`window.LUCKY_SAMPLES`，id `sample-01`..`sample-20`，`src: "assets/samples/sample-01.jpg"`，含 `title / alt / credit` |
| R25 | 空库点「抽取」 | 动效：toast「图片库是空的，先添加图片」；UX：按钮禁用 | 按钮保留可聚焦（`aria-disabled="true"` + `data-state="disabled"`），按下 → error toast + `LuckyAudio.error()`；文案用 §8.2 `toast.draw.empty` |
| R26 | 本地存储键 | 需求：`luckyflow.sound`、`luckyflow.hiddenSamples`；UX：`luckyflow.settings.v1` 含 sound、`luckyflow.samples.hidden.v1`；研究：`lf.solid` | 统一为：`luckyflow.sound`、`luckyflow.hiddenSamples`、`luckyflow.settings.v1`、`luckyflow.onboard.v1`、`luckyflow.solid.v1`；IDB `luckyflow / photos` |

---

## 1. 愿景、Design Read、不可妥协原则与避坑

### 1.1 Design Read（一段话，所有实现者先读这段）

这不是一个「带玻璃效果的抽奖网页」，而是**一台摆在暗房里的光学仪器**：整屏是一块近黑的影院画布，正被中央那张照片的放大虚影缓慢染色；照片像带白边的厚相纸，立在一条看不见的弧面上，左右邻卡向内收拢、微微倾斜，倒影落在黑玻璃台面上。所有可操作部件——顶部胶囊、底部 dock、结果托盘、图片库面板——都像从同一块液态玻璃上切下来的实体，浮在内容之上：边缘有一圈渐变折射边，顶部一道细高光，指针划过时高光像手电一样在表面滑动。全屏只有一个暖琥珀色用来标记「抽取 / 开启 / 命中」，其余是黑、白、灰和照片自己的颜色。安静时它慢慢转；按下「抽取」的瞬间，整条弧面像老虎机转轮一样加速，带出轻微动态模糊与合成音，再像有阻尼的机械轮一样缓缓停稳，命中那张照片弹一下、亮一圈、被吸进底部的玻璃托盘。情绪关键词：**暗、静、贵、有触感、命中时有仪式感**。

五个形容词：Cinematic（电影感）、Luminous（通透流光）、Tactile（可触摸）、Restrained（克制，约 92% 中性色）、Playful（玩心只集中在「抽取」一个动作）。

用户：19 岁非编程背景的中国用户；界面语言中文，品牌英文 `Lucky Flow`。他之后会换成自己的照片——示例图只做演示，任何个人数据都不得写进代码或仓库。

### 1.2 不可妥协原则（验收时逐条对照）

- **回应在按下时**：所有按钮 `pointerdown` 即缩放/高亮（100–160ms），不等 `click`。
- **1:1 跟手**：拖拽时卡片贴在指针上；松手把速度交给弹簧；同帧因果——chime 与落定帧、collect 与 chip 插入帧、toggle/segment 与状态变化帧同帧触发。
- **可打断**：自动轮播、吸附弹簧可随时被抓起；「抓起即清零速度，位置不跳」；转轮可跳过。
- **背景永不频闪**：环境背景只在落定（auto 结束、拖拽吸附、抽取落定、键盘翻页落定）时 900ms 交叉淡入；旋转、拖动中不动。
- **一屏只做一件事**：不滚动页面（`100dvh`，`overflow: hidden`）；照片是主角，舞台不放大标语。
- **可访问不是补丁**：三套偏好（减弱动态 / 减弱透明 / 增强对比）+ 键盘全流程 + ARIA 播报 + 焦点陷阱 + 44px 触控目标。
- **60fps**：单一 rAF 循环；每帧只写 `transform / opacity / filter`；不在循环里读布局；`backdrop-filter` 只在静止的 4 个浮层上。

### 1.3 避坑清单（出现任意一条即打回）

1. 紫粉渐变、霓虹青/品红描边、扫描线、网格地平线。
2. 发光字、文字阴影、彩色 `box-shadow` 满屏撒（辉光只允许：中心卡主色辉光、落定光晕、抽取按钮暖投影、开启态开关）。
3. 浅灰半透明 + 1px 白线的「廉价毛玻璃」；玻璃叠玻璃；给卡片或缩略图加 `backdrop-filter`。
4. 每个按钮一个颜色（删除 hover 才允许红色 `--danger`）。
5. 卡片只 `translateX` 不旋转、没透视、没倒影、没有中心卡压住邻卡内缘。
6. `ease` / `linear` 一把梭；转轮匀速转再硬停。
7. 转轮时背景/主色跟着每张卡闪。
8. emoji 当图标；`Inter` / `Roboto` / `Arial` 打头；中文 800 伪粗体；字距全站一个值。
9. 圆角混乱（胶囊里塞小圆角矩形；一张图超过 3 种半径）。
10. 原生 `input[type=file]` 裸奔、原生焦点蓝框、原生滚动条。
11. 抽屉/面板 1 秒才出、hover 弹 1.2 倍、按钮抖三下。
12. 把 0 张照片当成「加载失败」；忽略减弱动态/透明度/对比度。
13. 居中堆叠的模板结构（大标题 + 副标题 + 三张卡片 + 一排图标）。

---

## 2. 最终 Design Tokens（唯一一套，写入 `css/liquid-glass.css` 的 `:root`）

```css
/* ============================================================
   Lucky Flow · Design Tokens v1.0（深色，Liquid Glass 方向）
   ============================================================ */
:root {
  color-scheme: dark;

  /* 1. Canvas 画布 */
  --canvas-0: #050608;
  --canvas-1: #0A0C10;
  --canvas-2: #11141A;
  --canvas-3: #181C24;
  --canvas-4: #222732;
  --scrim: rgba(3, 4, 6, 0.56);
  --scrim-strong: rgba(2, 3, 5, 0.74);

  /* 2. 文字 */
  --text-primary: #F5F5F7;
  --text-secondary: #B4B9C4;
  --text-tertiary: #8A909E;
  --text-disabled: rgba(245, 245, 247, 0.30);
  --text-on-accent: #1C1304;
  --text-on-light: #101216;

  /* 3. 发丝线 */
  --hairline-soft: rgba(255, 255, 255, 0.06);
  --hairline: rgba(255, 255, 255, 0.10);
  --hairline-strong: rgba(255, 255, 255, 0.18);
  --hairline-top: rgba(255, 255, 255, 0.34);
  --hairline-dark: rgba(0, 0, 0, 0.48);

  /* 4. 品牌色（固定） */
  --accent: #FFC66D;
  --accent-hi: #FFD892;
  --accent-mid: #FFC26A;
  --accent-lo: #F0A248;
  --accent-ink: #1C1304;
  --accent-soft: rgba(255, 198, 109, 0.16);
  --accent-line: rgba(255, 198, 109, 0.42);
  --accent-glow: rgba(255, 176, 72, 0.52);
  --focus: #86BDFF;
  --focus-halo: rgba(134, 189, 255, 0.30);
  --danger: #FF7A7A;
  --danger-soft: rgba(255, 122, 122, 0.18);

  /* 5. 照片动态色（JS 写入；默认=暖琥珀） */
  --photo-rgb: 255 190 110;
  --photo-accent: #FFC66D;

  /* 6. 玻璃 tint（四种重量） */
  --glass-chrome-top: rgba(34, 37, 46, 0.46);
  --glass-chrome-bot: rgba(17, 19, 26, 0.52);
  --glass-dock-top: rgba(24, 27, 35, 0.60);
  --glass-dock-bot: rgba(10, 12, 17, 0.68);
  --glass-sheet-top: rgba(22, 24, 32, 0.78);
  --glass-sheet-bot: rgba(9, 11, 15, 0.86);
  --glass-solid-fill: rgba(255, 255, 255, 0.07);
  --glass-solid-fill-hover: rgba(255, 255, 255, 0.12);
  --glass-well: rgba(0, 0, 0, 0.42);
  --glass-blur-chrome: blur(20px) saturate(170%) brightness(1.08);
  --glass-blur-dock: blur(28px) saturate(180%) brightness(1.06);
  --glass-blur-sheet: blur(36px) saturate(160%) brightness(0.98);

  /* 7. 圆角 */
  --r-xs: 8px;  --r-sm: 12px;  --r-chip: 14px;  --r-md: 18px;  --r-lg: 24px;
  --r-card: 30px;      /* 移动 24px */
  --r-xl: 32px;
  --r-sheet: 36px;     /* 移动底部抽屉 28px */
  --r-pill: 999px;
  --r-full: 50%;

  /* 8. 间距（4px 基准） */
  --sp-1: 4px; --sp-2: 8px; --sp-3: 12px; --sp-4: 16px; --sp-5: 20px;
  --sp-6: 24px; --sp-7: 28px; --sp-8: 32px; --sp-10: 40px; --sp-12: 48px; --sp-16: 64px;

  /* 9. 字体与字阶 */
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
    "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif;
  --font-rounded: ui-rounded, "SF Pro Rounded", -apple-system, BlinkMacSystemFont,
    "PingFang SC", system-ui, sans-serif;
  --text-display: clamp(2.25rem, 1.4rem + 3vw, 3.5rem); /* 36 → 56，仅空态大标题 */
  --text-brand: 1.3125rem;   /* 21px */
  --text-title: 1.0625rem;   /* 17px */
  --text-body: 0.9375rem;    /* 15px */
  --text-control: 0.9375rem; /* 15px */
  --text-caption: 0.75rem;   /* 12px */
  --text-eyebrow: 0.6875rem; /* 11px */
  --text-numeral: 0.9375rem; /* 15px */
  --track-display: -0.03em;  --track-brand: -0.022em; --track-title: -0.012em;
  --track-body: -0.004em;    --track-caption: 0.006em; --track-eyebrow: 0.09em;
  --leading-display: 1.04;   --leading-brand: 1.12;   --leading-title: 1.3; --leading-body: 1.5;

  /* 10. 阴影（中性黑，大 blur、负 spread、低 alpha） */
  --shadow-chrome: 0 10px 30px -10px rgba(0, 0, 0, 0.60), 0 2px 8px rgba(0, 0, 0, 0.32);
  --shadow-dock: 0 28px 64px -20px rgba(0, 0, 0, 0.75), 0 10px 24px -10px rgba(0, 0, 0, 0.55);
  --shadow-sheet: 0 48px 120px -28px rgba(0, 0, 0, 0.85), 0 12px 32px -12px rgba(0, 0, 0, 0.60);
  --shadow-card: 0 40px 80px -24px rgba(0, 0, 0, 0.72), 0 14px 28px -12px rgba(0, 0, 0, 0.50);
  --shadow-card-center: 0 48px 96px -24px rgba(0, 0, 0, 0.78), 0 18px 36px -14px rgba(0, 0, 0, 0.55);
  --shadow-accent: 0 10px 30px -8px rgba(255, 168, 58, 0.52), 0 2px 6px rgba(0, 0, 0, 0.38);

  /* 11. 布局尺寸 */
  --card-size: clamp(220px, min(23.6vw, 38vh), 340px); /* 1440×900 → 340；≥900px 用此式 */
  --card-top: 46%;        /* 轮播圆心 y 比例；<900px 为 44% */
  --chrome-inset: 24px;   /* 桌面左右；移动 12px */
  --chrome-top: 20px;     /* 移动 max(12px, safe-top) */
  --chrome-h: 48px;       /* 移动 44px */
  --dock-h: 68px;         /* 移动 126px */
  --dock-inset: 24px;     /* 移动 12px */
  --dock-gap: 10px;       /* dock 内边距 */
  --tray-h: 60px;         /* 移动 56px */
  --tray-gap: 12px;       /* 移动 10px */
  --touch-min: 44px;

  /* 12. 动效 Token */
  --dur-instant: 100ms; --dur-press: 140ms; --dur-fast: 180ms; --dur-ui: 220ms;
  --dur-med: 320ms; --dur-sheet: 420ms; --dur-sheet-out: 260ms; --dur-ambient: 900ms;
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);          /* 进入 / 松开 / 落定 */
  --ease-swift: cubic-bezier(0.22, 1, 0.36, 1);        /* 飞入托盘 / 扫光 */
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);      /* 自动轮播前进 */
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);       /* sheet 进入 / 分段滑块 */
  --ease-exit: cubic-bezier(0.3, 0, 0.8, 0.15);        /* sheet 退出 */
  --ease-hover: cubic-bezier(0.25, 0.1, 0.25, 1);      /* 颜色 / 透明度 / 淡出 */
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);    /* chip 弹出 / 开关顿点 */

  /* 13. 层叠顺序（禁止 z-index: 9999 之类的魔法数） */
  --z-backdrop: 0;  --z-stage: 10;  --z-hint: 20;  --z-tray: 40;  --z-dock: 45;
  --z-chrome: 50;   --z-scrim: 70;  --z-sheet: 80; --z-drop: 90;  --z-toast: 95; --z-grain: 100;

  /* 14. 胶片颗粒（静态内联 SVG，无外部文件） */
  --grain-opacity: 0.055;
}

/* < 900px：移动几何档（与 §5 一致） */
@media (max-width: 899px) {
  :root {
    --card-size: min(68vw, 300px);          /* 390 → 265.2 */
    --card-top: 44%;
    --chrome-inset: 12px;
    --chrome-top: max(12px, env(safe-area-inset-top, 0px));
    --chrome-h: 44px;
    --dock-h: 126px;
    --dock-inset: 12px;
    --dock-gap: 10px;
    --tray-h: 56px;
    --tray-gap: 10px;
    --r-card: 24px;
    --r-sheet: 28px;
    --text-brand: 1.1875rem;                /* 19px */
    --grain-opacity: 0.045;
  }
}
```

**字体规则**：
- `body { font-family: var(--font-sans); font-optical-sizing: auto; font-synthesis: none; -webkit-font-smoothing: antialiased; }`
- 字距随字号：大标题负字距，正文近 0，小字微正，全大写眉标 `0.09em`。中文不人为加粗（标题 600，正文 400，玻璃上的正文 500）。
- 品牌英文 `Lucky Flow` 正常大小写、`white-space: nowrap`；中文副标「幸运封面」用 caption 规格、`--text-secondary`。
- 数字（计数徽标、进度 `2/3`、kbd）用 `--font-rounded` + `font-variant-numeric: tabular-nums`。
- 颜色配比：中性色 + 照片 ≈ 92%；琥珀 ≈ 6%（只给：抽取按钮、抽取时进度/跳过提示、开关开启态、命中光晕、center 卡辉光、空态主按钮、undo 文字按钮）；冷蓝 < 1%（只给 `:focus-visible`）；红只在删除/移除 hover。

**焦点环（全站统一，替代浏览器默认）**：
```css
:where(button, [href], input, select, textarea, [tabindex]):focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
  box-shadow: 0 0 0 5px rgba(5, 6, 8, 0.85);
}
.stage:focus-visible { outline: none; box-shadow: none; }
.stage:focus-visible .cf-card[data-center="true"] .cf-card__media {
  outline: 2px solid var(--focus); outline-offset: 6px;
  box-shadow: 0 0 0 10px rgba(5, 6, 8, 0.85), var(--shadow-card-center);
}
```
（两色环：冷蓝内环 + 近黑外环，亮底照片上也可见；contrast 模式升级为 3px。）

---

## 3. Liquid Glass 材质配方（canonical CSS，写入 `css/liquid-glass.css`）

### 3.1 设计原则（研究结论落地）

跨浏览器能稳定成立的只有四层，这就是本项目的「Liquid Glass 网页近似（liquid-glass-web-approx）」：
1. **折射模糊**：`backdrop-filter: blur() saturate() brightness()` + 深色 tint（对比度合同靠 tint，不靠模糊）。
2. **Fresnel 边缘光**：1px 渐变环（左上最亮 → 中段消失 → 右下回弹），叠加极淡的青色/品红色散（alpha ≤ 0.28，不能像霓虹）。
3. **内壁高光**：`inset 0 1px 0` 顶线 + 底部焦散 + 左右侧壁反光（放在 `box-shadow`，保证质感稳定）。
4. **指针镜面高光**：`--mx / --my` 径向高光（`::after`，只动 `opacity`），只在细指针设备上启用。

禁止/不做：`backdrop-filter: url(#svg)` 位移折射（Chromium 专属，v1 不做）；WebGL / html2canvas；对玻璃元素 `will-change: backdrop-filter`；给玻璃的祖先加 `opacity < 1 / filter / mask / clip-path / mix-blend-mode`（会破坏 Backdrop Root）；在玻璃内再放玻璃。

**玻璃面预算**：静止时同屏 ≤ 4 个 `backdrop-filter` 元素 = 品牌胶囊 + 右侧操作胶囊 + dock + 托盘（空时隐藏）；toast 出现时短暂 +1；sheet 打开时 +1（此时背后有 scrim 压暗）。卡片、托盘 chip、分段滑块、dock 内按钮、sheet 内按钮、下拉卡片都是「实心填充 / 凹槽 / 着色」材质，**零 `backdrop-filter`**。

### 3.2 基底与边缘光

```css
.glass {
  position: relative;
  border: 0;
  color: var(--text-primary);
  -webkit-backdrop-filter: var(--glass-blur, var(--glass-blur-chrome));
  backdrop-filter: var(--glass-blur, var(--glass-blur-chrome));
  box-shadow:
    var(--glass-outer, var(--shadow-chrome)),
    inset 0 1px 0 rgba(255, 255, 255, 0.42),
    inset 0 -1px 0 rgba(255, 255, 255, 0.12),
    inset 0 0 0 1px rgba(255, 255, 255, 0.04),
    inset 0 16px 26px -18px rgba(255, 255, 255, 0.24),
    inset 0 -16px 24px -18px rgba(255, 255, 255, 0.16),
    inset 12px 0 20px -18px rgba(255, 255, 255, 0.18),
    inset -12px 0 20px -18px rgba(255, 255, 255, 0.18);
  transition: transform var(--dur-press) var(--ease-out), box-shadow var(--dur-ui) var(--ease-out),
              background-color var(--dur-ui) var(--ease-out);
}
/* Fresnel 边缘光 + 极淡色散（1px 环，mask-composite 挖空） */
.glass::before {
  content: ""; position: absolute; inset: 0; z-index: 2; border-radius: inherit; padding: 1px;
  pointer-events: none;
  background:
    var(--glass-rim,
      linear-gradient(155deg, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0.16) 24%,
        rgba(255,255,255,0.05) 46%, rgba(255,255,255,0.10) 70%, rgba(255,255,255,0.34) 100%)),
    linear-gradient(315deg, rgba(110,220,255,0.26) 0%, transparent 26%, transparent 74%, rgba(255,130,220,0.22) 100%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}
/* 指针镜面高光（默认停在顶部中央；--mx/--my 为百分比） */
.glass::after {
  content: ""; position: absolute; inset: 0; z-index: 0; border-radius: inherit; pointer-events: none;
  opacity: 0;
  background:
    radial-gradient(130px 92px at var(--mx, 50%) var(--my, 10%), rgba(255, 255, 255, 0.24), transparent 72%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.06), transparent 36%);
  transition: opacity 260ms var(--ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .glass:hover::after, .glass:focus-within::after, .glass.is-sheen::after { opacity: 1; }
}
.glass > * { position: relative; z-index: 1; } /* 绝对定位的装饰子元素请显式写 z-index: 2 */
```

**指针高光脚本**（`app.js`，约 25 行）：`document.addEventListener('pointermove')` 找到最近的 `.glass`，rAF 节流写入 `--mx / --my`（`((clientX-left)/width*100).toFixed(1)+'%'`）；`pointerleave`（`pointerout` 且 `relatedTarget` 不在元素内）重置为 `50% / 8%`。跳过条件：`!matchMedia('(hover: hover) and (pointer: fine)').matches`、`html[data-reduced-motion="true"]`、`html[data-solid="true"]`，或 `pointerType !== 'mouse'`。

### 3.3 四种重量（完整类）

```css
/* 重量 1 · 顶部 Chrome 胶囊（品牌胶囊、右侧操作胶囊、toast） */
.glass--pill {
  --glass-blur: var(--glass-blur-chrome);
  --glass-outer: var(--shadow-chrome);
  border-radius: var(--r-pill);
  background:
    linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 24%, rgba(255,255,255,0) 52%),
    linear-gradient(180deg, var(--glass-chrome-top) 0%, var(--glass-chrome-bot) 100%);
}

/* 重量 2 · Dock / 托盘（同一种中厚玻璃） */
.glass--dock, .glass--tray {
  --glass-blur: var(--glass-blur-dock);
  --glass-outer: var(--shadow-dock);
  --glass-rim: linear-gradient(160deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.20) 20%,
    rgba(255,255,255,0.05) 48%, rgba(255,255,255,0.10) 74%, rgba(255,255,255,0.42) 100%);
  border-radius: var(--r-pill);
  background:
    linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.03) 20%, rgba(255,255,255,0) 46%),
    linear-gradient(180deg, var(--glass-dock-top) 0%, var(--glass-dock-bot) 100%);
  box-shadow:
    var(--shadow-dock),
    inset 0 1px 0 rgba(255, 255, 255, 0.46), inset 0 -1px 0 rgba(255, 255, 255, 0.14),
    inset 0 0 0 1px rgba(255, 255, 255, 0.04),
    inset 0 22px 34px -24px rgba(255, 255, 255, 0.28), inset 0 -20px 28px -22px rgba(255, 255, 255, 0.22),
    inset 14px 0 22px -20px rgba(255, 255, 255, 0.20), inset -14px 0 22px -20px rgba(255, 255, 255, 0.20);
}

/* 重量 3 · Sheet 面板（最厚：36px 模糊、压暗背景保可读、最深投影） */
.glass--sheet {
  --glass-blur: var(--glass-blur-sheet);
  --glass-outer: var(--shadow-sheet);
  --glass-rim: linear-gradient(160deg, rgba(255,255,255,0.46) 0%, rgba(255,255,255,0.12) 18%,
    rgba(255,255,255,0.04) 50%, rgba(255,255,255,0.08) 82%, rgba(255,255,255,0.26) 100%);
  border-radius: var(--r-sheet);
  background:
    radial-gradient(120% 42% at 50% 0%, rgba(255, 255, 255, 0.08), transparent 62%),
    linear-gradient(180deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0) 18%),
    linear-gradient(180deg, var(--glass-sheet-top) 0%, var(--glass-sheet-bot) 100%);
  box-shadow:
    var(--shadow-sheet),
    inset 0 1px 0 rgba(255, 255, 255, 0.34), inset 0 -1px 0 rgba(255, 255, 255, 0.08),
    inset 0 0 0 1px rgba(255, 255, 255, 0.03),
    inset 0 26px 40px -30px rgba(255, 255, 255, 0.16), inset 0 -26px 40px -30px rgba(255, 255, 255, 0.08);
}

/* 重量 1 变体 ·浮卡（仅用于 onboarding 气泡）：与 chrome 同 blur/tint/投影，但圆角 20px */
.glass--card {
  --glass-blur: var(--glass-blur-chrome);
  --glass-outer: var(--shadow-chrome);
  border-radius: 20px;
  background:
    linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 24%, rgba(255,255,255,0) 52%),
    linear-gradient(180deg, var(--glass-chrome-top) 0%, var(--glass-chrome-bot) 100%);
}
```

### 3.4 玻璃内的次级控件（实心，不用玻璃）

```css
/* Crystal 按钮：用于 header 操作胶囊内、sheet 工具栏、清空按钮等 */
.lg-btn {
  appearance: none; border: 0; background: transparent; color: inherit; border-radius: var(--r-pill);
  cursor: pointer; -webkit-tap-highlight-color: transparent; touch-action: manipulation;
  transition: background-color var(--dur-fast) var(--ease-hover), color var(--dur-fast) var(--ease-hover),
              transform var(--dur-press) var(--ease-out), opacity var(--dur-fast) var(--ease-hover);
}
@media (hover: hover) and (pointer: fine) { .lg-btn:hover { background: rgba(255, 255, 255, 0.10); } }
.lg-btn:active { transform: scale(0.96); background: rgba(255, 255, 255, 0.14); }

/* 实心次级按钮（sheet 工具栏、恢复、空态次按钮） */
.btn-solid {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  min-height: 40px; padding: 0 14px; border: 0; border-radius: var(--r-pill);
  font: 600 13px/1 var(--font-sans); color: var(--text-primary); cursor: pointer;
  background: var(--glass-solid-fill);
  box-shadow: inset 0 0 0 1px var(--hairline), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  transition: background-color var(--dur-fast) var(--ease-hover), transform var(--dur-press) var(--ease-out), color var(--dur-fast);
}
@media (hover: hover) and (pointer: fine) { .btn-solid:hover { background: var(--glass-solid-fill-hover); } }
.btn-solid:active { transform: scale(0.95); }
.btn-solid[disabled], .btn-solid[aria-disabled="true"] { opacity: 0.45; cursor: default; }
```

### 3.5 重量 4 ·「抽取」主按钮（全站唯一着色材质，amber crystal）

按钮位于 dock 内部，**不写 `backdrop-filter`**（父级 dock 已是 Backdrop Root）；琥珀渐变本身 90–94% 不透明，观感与着色玻璃一致。

```css
.draw-btn {
  --mx: 50%; --my: 10%;
  position: relative; isolation: isolate; overflow: hidden;
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  height: 48px; min-width: 148px; padding: 0 22px 0 18px;
  border: 0; border-radius: var(--r-pill);
  font: 600 1rem/1 var(--font-sans); letter-spacing: 0.01em; color: var(--accent-ink);
  white-space: nowrap; cursor: pointer; -webkit-tap-highlight-color: transparent; touch-action: manipulation;
  background:
    radial-gradient(96px 66px at var(--mx) var(--my), rgba(255,255,255,0.62) 0%, rgba(255,255,255,0.18) 38%, transparent 72%),
    linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 28%, rgba(255,255,255,0) 54%),
    linear-gradient(180deg, rgba(255,216,146,0.94) 0%, rgba(255,194,106,0.92) 46%, rgba(240,162,72,0.90) 100%);
  box-shadow:
    var(--shadow-accent),
    inset 0 1px 0 rgba(255,255,255,0.78), inset 0 -2px 5px rgba(150,84,12,0.34),
    inset 0 0 0 1px rgba(255,255,255,0.26), inset 0 14px 20px -14px rgba(255,255,255,0.55);
  transition: transform 120ms var(--ease-out), filter var(--dur-fast) var(--ease-out),
              box-shadow var(--dur-fast) var(--ease-out), opacity var(--dur-fast) var(--ease-out);
}
.draw-btn::before { /* 暖色折射边缘光 */
  content: ""; position: absolute; inset: 0; z-index: 2; border-radius: inherit; padding: 1px; pointer-events: none;
  background: linear-gradient(160deg, rgba(255,252,240,0.96) 0%, rgba(255,255,255,0.40) 24%,
    rgba(255,255,255,0.06) 54%, rgba(255,244,214,0.62) 100%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude;
}
.draw-btn::after { /* 悬停斜扫光（只扫一次，不循环） */
  content: ""; position: absolute; inset: -40% -60%; z-index: 0; pointer-events: none;
  background: linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.58) 50%, transparent 60%);
  transform: translateX(-70%); transition: transform 720ms var(--ease-out); mix-blend-mode: soft-light;
}
@media (hover: hover) and (pointer: fine) {
  .draw-btn:hover::after, .draw-btn:focus-visible::after { transform: translateX(70%); }
  .draw-btn:hover { filter: brightness(1.045) saturate(1.04); }
}
.draw-btn:active { transform: scale(0.955); filter: brightness(0.96) saturate(0.98); transition-duration: 80ms; }
.draw-btn > * { position: relative; z-index: 1; }
.draw-btn .icon { width: 20px; height: 20px; flex: none; }
.draw-btn[aria-disabled="true"], .draw-btn[data-state="disabled"] { opacity: 0.42; filter: grayscale(0.35) brightness(0.8); }
/* 旋转中：图标旋转（reduced-motion 下关闭）；aria-disabled="true" 但保持可聚焦、点击=跳过 */
.draw-btn[data-state="spinning"] .icon-sparkle { animation: sparkle-turn 1.1s linear infinite; }
@keyframes sparkle-turn { from { transform: rotate(0deg); } 50% { transform: rotate(180deg) scale(1.08); } to { transform: rotate(360deg); } }
```

**「不重复」胶囊开关**（dock 内，非玻璃）：

```css
.switch {
  display: inline-flex; align-items: center; gap: 7px; height: 44px; padding: 0 13px 0 11px;
  border: 0; border-radius: var(--r-pill); flex: none; cursor: pointer;
  font: 600 14px/1 var(--font-sans); letter-spacing: 0.01em; color: var(--text-secondary);
  background: var(--glass-solid-fill);
  box-shadow: inset 0 0 0 1px var(--hairline), inset 0 1px 0 rgba(255, 255, 255, 0.10);
  transition: color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out),
              box-shadow var(--dur-fast) var(--ease-out), transform var(--dur-press) var(--ease-out);
}
.switch .icon { width: 17px; height: 17px; flex: none; }
.switch__dot { width: 6px; height: 6px; border-radius: 50%; background: rgba(255,255,255,0.24);
  transition: background-color var(--dur-fast) var(--ease-out), box-shadow var(--dur-fast) var(--ease-out); }
@media (hover: hover) and (pointer: fine) { .switch:hover { color: var(--text-primary); background: var(--glass-solid-fill-hover); } }
.switch:active { transform: scale(0.96); }
.switch[aria-checked="true"] {
  color: var(--accent); background: var(--accent-soft);
  box-shadow: inset 0 0 0 1px var(--accent-line), inset 0 1px 0 rgba(255,255,255,0.22), 0 4px 14px -8px var(--accent-glow);
}
.switch[aria-checked="true"] .switch__dot { background: var(--accent-hi); box-shadow: 0 0 8px 1px var(--accent-glow); }
.switch[aria-disabled="true"] { opacity: 0.5; cursor: default; }
```

### 3.6 卡片框与倒影（`.cf-card` 结构由 `app.js` 建 9 个池化槽）

```css
.cf-card {
  position: absolute; left: 50%; top: var(--card-top);
  width: var(--card-size); height: var(--card-size);
  margin: calc(var(--card-size) / -2) 0 0 calc(var(--card-size) / -2);
  transform-origin: 50% 50%; will-change: transform; pointer-events: none;
  backface-visibility: hidden;
}
.cf-card[data-visible="1"] { pointer-events: auto; cursor: pointer; }
.cf-card__media {
  position: relative; width: 100%; height: 100%; border-radius: var(--r-card); overflow: hidden;
  background: #0B0D11; transform: translateZ(0);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.07), var(--shadow-card);
  transition: box-shadow 420ms var(--ease-out), filter 200ms var(--ease-out);
}
.cf-card__img {
  position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center;
  display: block; transform: scale(1.04); pointer-events: none; user-select: none; -webkit-user-drag: none;
}
.cf-card__gloss { /* 顶部受光 + 底部内阴影 + 1.5px 渐变边缘光（::before） */
  position: absolute; inset: 0; z-index: 2; border-radius: inherit; pointer-events: none;
  background:
    linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.05) 12%, rgba(255,255,255,0) 28%),
    linear-gradient(180deg, transparent 62%, rgba(0,0,0,0.22) 100%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.46), inset 0 0 0 1px rgba(255,255,255,0.06),
              inset 0 -24px 36px -26px rgba(0,0,0,0.72);
}
.cf-card__gloss::before {
  content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1.5px; pointer-events: none;
  background: linear-gradient(165deg, rgba(255,255,255,0.74) 0%, rgba(255,255,255,0.20) 20%, rgba(255,255,255,0.05) 46%,
    rgba(255,255,255,0.10) 76%, rgba(255,255,255,0.44) 100%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude;
}
.cf-card__sheen { /* 落定扫光：JS 驱动 translateX(-130% → 130%)，t = land+40..+560ms */
  position: absolute; inset: 0; z-index: 3; border-radius: inherit; pointer-events: none;
  background: linear-gradient(105deg, transparent 36%, rgba(255,255,255,0.42) 50%, transparent 64%);
  mix-blend-mode: screen; opacity: 0.9; transform: translateX(-130%);
}
.cf-card[data-center="true"] .cf-card__media {
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.26), var(--shadow-card-center),
              0 0 72px -16px color-mix(in srgb, var(--photo-accent) 55%, transparent);
}
@media (hover: hover) and (pointer: fine) {
  .cf-card[data-visible="1"]:hover:not([data-center="true"]) .cf-card__media { filter: brightness(1.1); }
  body[data-state="idle"] .cf-card[data-center="true"]:hover .cf-card__media { transform: scale(1.02); transition: transform 200ms var(--ease-out); }
}

/* 倒影：镜像 <img> + 渐隐遮罩（随卡片一起旋转/缩放/淡出；旋转中可隐藏省性能） */
.cf-card__reflection {
  position: absolute; left: 0; right: 0; top: calc(100% + 10px); height: 42%; overflow: hidden;
  pointer-events: none; border-radius: var(--r-card);
  transform: scaleY(-1); transform-origin: 50% 50%;
  opacity: var(--refl-opacity, 0); filter: blur(1px) saturate(1.1) brightness(0.92);
  -webkit-mask-image: linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.35) 45%, transparent 82%);
          mask-image: linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.35) 45%, transparent 82%);
  transition: opacity 200ms var(--ease-hover);
}
.cf-card__reflection img { width: 100%; height: auto; display: block; transform: translateY(-58%); border-radius: var(--r-card); }
.cf-card[data-center="true"] { --refl-opacity: 0.30; }           /* 移动 0.22 */
.cf-card[data-center="false"][data-near="true"] { --refl-opacity: 0.20; } /* 移动 0.15 */
body[data-state="spinning"] .cf-card__reflection,
body[data-state="landing"] .cf-card__reflection { opacity: 0; }  /* 旋转/落定阶段省性能 */
@media (max-width: 899px) {
  .cf-card[data-center="true"] { --refl-opacity: 0.22; }
  .cf-card[data-center="false"][data-near="true"] { --refl-opacity: 0.15; }
}
```

说明：`data-center="true"` 由 `app.js` 在 `layoutPool()` 后写到 `|d| < 0.5` 的槽；`data-near="true"` 写到 `0.5 ≤ |d| < 1.5` 的槽。中心卡 hover 的 `scale(1.02)` 作用在 `.cf-card__media`，与 JS 写在 `.cf-card__media` 上的落定回弹 inline `transform` 互斥（落定期间 `body[data-state]` 为 `landing/collecting`，hover 规则不生效）。

### 3.7 落定光晕 `#halo`

```css
#halo {
  position: absolute; left: 50%; top: var(--card-top); z-index: 95; pointer-events: none;
  width: calc(var(--card-size) * 1.18); aspect-ratio: 1; border-radius: calc(var(--r-card) + 20px);
  translate: -50% -50%; opacity: 0; transform: scale(1.06);
  box-shadow:
    0 0 0 1.5px color-mix(in srgb, var(--photo-accent) 70%, white),
    0 0 60px 6px color-mix(in srgb, var(--photo-accent) 55%, transparent),
    0 0 140px 24px color-mix(in srgb, var(--photo-accent) 32%, transparent);
  transition: opacity 120ms var(--ease-out), transform 120ms var(--ease-out);
}
#stage[data-halo="on"] #halo { opacity: 1; transform: scale(1); }
#stage[data-halo="out"] #halo { opacity: 0; transform: scale(1.10); transition: opacity 250ms var(--ease-hover), transform 250ms var(--ease-hover); }
```
（`#halo` 是 `#stage` 内、`#carousel` 之后的兄弟节点，`z-index: 95` 位于中心卡 `z-index: 100` 之下，只露出环与辉光；`@supports not (color: color-mix(...))` 回退用 `rgb(var(--photo-rgb) / .55)`。）

### 3.8 环境背景 `#ambient`、暗角 `#vignette`、颗粒 `#grain`

```css
#ambient { position: fixed; inset: 0; z-index: var(--z-backdrop); overflow: hidden; background: var(--canvas-0); pointer-events: none; }
.ambient__layer {
  position: absolute; inset: -8%; background: center / cover no-repeat;
  filter: blur(36px) saturate(1.4) brightness(0.55); transform: scale(1.12);
  opacity: 0; transition: opacity var(--dur-ambient) cubic-bezier(0.4, 0, 0.2, 1);
}
.ambient__layer.is-active { opacity: 1; }
.ambient__glow {
  position: absolute; inset: 0; pointer-events: none; opacity: 0.55;
  background: radial-gradient(60% 50% at 50% 42%, rgb(var(--photo-rgb) / 0.42), transparent 70%);
  mix-blend-mode: screen;
}
#ambient::after { /* 调色：上/下压暗，保证 chrome、dock、托盘文字对比 */
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background:
    linear-gradient(180deg, rgba(5,6,8,0.74) 0%, rgba(5,6,8,0.18) 22%, rgba(5,6,8,0) 38%),
    linear-gradient(0deg, rgba(5,6,8,0.82) 0%, rgba(5,6,8,0.34) 20%, rgba(5,6,8,0) 40%);
}
#vignette { position: fixed; inset: 0; z-index: var(--z-backdrop); pointer-events: none;
  background: radial-gradient(120% 100% at 50% 46%, transparent 52%, rgba(2,3,5,0.62) 100%); }
#grain {
  position: fixed; inset: 0; z-index: var(--z-grain); pointer-events: none;
  opacity: var(--grain-opacity); mix-blend-mode: overlay;
  background-image: var(--grain-url);
  --grain-url: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='2' stitchTiles='stitch' seed='7'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23g)'/%3E%3C/svg%3E");
  background-size: 160px 160px;
}
```
`--grain-url` 写在 `:root`（`liquid-glass.css`）；颗粒是静态的，永不动画、永不拦截点击。`#ambient` 图层背景由 `app.js` 写入 `photo.ambient`（64×64 小图 data URL 或降级为 `photo.src`），只切换 `.is-active`（opacity 900ms）。`#ambient::after` 的 `z-index` 默认在 `.ambient__layer` 之上（同属 stacking context，后绘制）。

### 3.9 偏好与降级（写进 `liquid-glass.css`；媒体块各自独立）

```css
/* 减弱透明：OS 媒体查询 或 应用内开关（html[data-solid="true"]） */
@media (prefers-reduced-transparency: reduce) {
  .glass { -webkit-backdrop-filter: none; backdrop-filter: none; background: #131318;
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 12px 36px rgba(0,0,0,0.45); }
  .glass::before { background: rgba(255,255,255,0.16); }
  .glass::after, #grain, .ambient__glow { display: none; }
  #ambient .ambient__layer { filter: none; opacity: 0; }
  #ambient::after { display: none; }
  body { background: #08080b; }
  :root { --refl-opacity: 0; }
}
html[data-solid="true"] .glass { -webkit-backdrop-filter: none; backdrop-filter: none; background: #131318;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 12px 36px rgba(0,0,0,0.45); }
html[data-solid="true"] .glass::before { background: rgba(255,255,255,0.16); }
html[data-solid="true"] .glass::after,
html[data-solid="true"] #grain,
html[data-solid="true"] .ambient__glow,
html[data-solid="true"] #ambient::after,
html[data-solid="true"] #vignette { display: none; }
html[data-solid="true"] #ambient .ambient__layer { filter: none; opacity: 0; }
html[data-solid="true"] { --refl-opacity: 0; }
html[data-solid="true"] body { background: #08080b; }

/* 增强对比（比减弱透明更强） */
@media (prefers-contrast: more) {
  .glass { -webkit-backdrop-filter: none; backdrop-filter: none; background: #050507; color: #fff;
    box-shadow: inset 0 0 0 1.5px rgba(255,255,255,0.88), 0 10px 30px rgba(0,0,0,0.6); }
  .glass::before, .glass::after, #grain, #vignette, .ambient__glow, #ambient::after { display: none; }
  #ambient .ambient__layer { display: none; }
  .cf-card__gloss { display: none; }
  .cf-card__media { box-shadow: 0 20px 44px rgba(0,0,0,0.85), inset 0 0 0 2px rgba(255,255,255,0.75); }
  .cf-card__reflection { display: none; }
  :root { --text-secondary: #E6E8EE; --text-tertiary: #C9CDD6; --scrim: rgba(2,3,5,0.74); }
  :where(button, [href], input, select, textarea, [tabindex]):focus-visible { outline-width: 3px; }
  body { background: #050507; }
}

/* Windows 高对比（Safari 永不触发；仅兜底） */
@media (forced-colors: active) {
  .glass { background: Canvas; color: CanvasText; border: 1px solid CanvasText; box-shadow: none;
    -webkit-backdrop-filter: none; backdrop-filter: none; }
  .glass::before, .glass::after, #grain, #vignette, #ambient, .cf-card__gloss, .cf-card__reflection { display: none; }
  .cf-card__media { border: 2px solid CanvasText; box-shadow: none; }
  :where(button, [href], input, select, textarea, [tabindex]):focus-visible { outline: 2px solid Highlight; outline-offset: 3px; box-shadow: none; }
}

/* 减弱动态：CSS 兜底（JS 另行停止轮播/旋转/模糊） */
@media (prefers-reduced-motion: reduce) {
  .glass::after, .ambient__layer { transition: none; }
  .lg-btn:active, .btn-solid:active, .draw-btn:active, .switch:active, .cf-card__media { transform: none !important; }
  .cf-card__reflection { display: none; }
  .draw-btn::after { display: none; }
  .draw-btn[data-state="spinning"] .icon-sparkle { animation: none; }
}
```

JS 同步（`app.js` 启动时 + `matchMedia(...).addEventListener('change')` 实时响应，无需刷新）：
- `html.dataset.reducedMotion = String(mqMotion.matches || override)`（QA `setReducedMotion` 可覆盖）
- `solid = mqTransparency.matches || localStorage('luckyflow.solid.v1') === '1'` → `html.dataset.solid`
- `html.dataset.contrast = mqContrast.matches ? 'more' : 'normal'`
- `is-lite`（低性能）→ `html.classList.add('is-lite')`：见 §6.8。
- **减弱动态的绘制**：无自动轮播；抽取走 §6.5 的淡出-替换-淡入路径；拖拽仍 1:1 跟手但松手直接吸附最近整数（无投影、无弹簧）；toast/sheet 只做 opacity；无落定回弹、无扫光、无 clone 飞行（直接插入 chip）；环境背景淡入保留 900ms（颜色过渡，有助定位）。

---

## 4. 最终布局规格

单屏、不滚动：`html, body { height: 100%; overflow: hidden; }`，`#app { position: fixed; inset: 0; height: 100dvh; overflow: hidden; }`。所有底部元素加 `env(safe-area-inset-bottom)`，顶部元素加 `env(safe-area-inset-top)`。

### 4.1 桌面 1440×900

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ [* Lucky Flow 幸运封面]                              [[图] 图片库 20 | [音] 音效]   │ top 20..68, 左右 24
│                                                                              │
│         ▁▂▃    ┌──────────────────────┐    ▃▂▁                               │
│        d=±3   │     中心卡 340×340    │   d=±3      y = 244..584 (top 46%)    │
│      (±2/±1 内收倾斜、缩小、变暗)                                            │
│                │░░ 倒影 142px 渐隐 ░░ │    y = 594..736                      │
│                                                                              │
│                    [ 本轮抽到  ■ ■ ■  ……  清空 ]   y = 736..796 (空时隐藏)    │
│               (1 张│3 张│5 张)  [不重复 (o)]  [* 抽取]   y = 808..876           │
│  ← → 翻看 · 空格 抽取 · 拖动 旋转 · 点击 跳过          (hint-bar，≥1024 显示)  │
└──────────────────────────────────────────────────────────────────────────────┘
```

| 区块 | 位置与尺寸 | 要点 |
| --- | --- | --- |
| Header | `fixed; top: 20px; left: 24px; right: 24px; height: 48px; z: 50`；`display: flex; justify-content: space-between; align-items: center; pointer-events: none`（子项 `pointer-events: auto`） | 不占文档流 |
| 品牌胶囊 `#brand` | `height: 48px; padding: 0 18px 0 14px; gap: 10px; radius: pill`；`.glass.glass--pill`；左侧 24px 实心星标 `sparkle-filled`（琥珀渐变描边/填充），右侧两行：`Lucky Flow`（21px/600/`--track-brand`）+ `幸运封面`（12px/500/`--text-secondary`） | 不可聚焦、`pointer-events: none`、`aria-label="Lucky Flow 幸运封面"` |
| 操作胶囊 `#headerActions` | `height: 48px; padding: 4px; display: flex; gap: 2px; radius: pill`；`.glass.glass--pill` | 内含两个 `.lg-btn`：图片库按钮（高 40，`padding 0 12px`，图标 20 + 文案「图片库」15px/600 + 计数徽标 28×22 圆角 pill，`--canvas-3` 实底、12px rounded 数字）、音效按钮（高 40，`padding 0 12px`，图标 20 + 文案「音效/静音」15px/600） |
| Stage `#stage` | `fixed; inset: 0; z: 10; perspective: 1100px; perspective-origin: 50% 46%; overflow: hidden; touch-action: pan-y; user-select: none`；焦点宿主 `tabindex="0"` | 卡片池 `#carousel` 与 `#halo` 在内部；`#btnPrev/#btnNext` 可选（本版不做，键盘/拖拽/滑动足够） |
| 轮播圆心 | `left: 50%; top: 46%` → (720, 414)；中心卡 x 550..890，y 244..584；倒影到 y≈736 | 与 tray 顶边 736 相接，倒影 82% 已透明 |
| 托盘 `#trayDock` | `fixed; left: 50%; translateX(-50%); bottom: calc(24px + 68px + 12px) = 104px; height: 60px; max-width: min(720px, calc(100vw - 48px)); padding: 0 8px 0 16px; gap: 10px; radius: pill; z: 40`；`.glass.glass--tray` | 空时 `visibility: hidden; opacity: 0; pointer-events: none; aria-hidden="true"; data-empty="true"`（保留节点）；非空 280ms 淡入上移 12px |
| 托盘内容 | 眉标「本轮抽到」（11px/600/`0.09em`/`--text-tertiary`，可不上大写）；chip 48×48 radius 14 gap 6（超出横向滚动 + 两端渐隐）；「清空」`.lg-btn` 高 40 `padding 0 14px` 13px/600 `--text-secondary` | chip = `<button class="tray-chip">` 内 `<img>` + 左上 14px 序号徽标（`--canvas-0` 底 80%、白字 10px rounded）；新 chip 360ms `--ease-spring` scale .6→1 + 琥珀描边闪一下 |
| Dock `#dock` | `fixed; left: 50%; translateX(-50%); bottom: calc(24px + env(safe-area-inset-bottom)); height: 68px; padding: 10px 12px; gap: 8px; radius: pill; z: 45; width: max-content`；`.glass.glass--dock` | 内含：分段控件 + 开关 + 抽取按钮，共约 500px 宽 |
| 分段控件 `#segCount` | `display: grid; grid-template-columns: repeat(3, 64px); height: 48px; padding: 2px; radius: pill; background: var(--glass-well); box-shadow: inset 0 1px 3px rgba(0,0,0,.62), inset 0 0 0 1px rgba(255,255,255,.06), 0 1px 0 rgba(255,255,255,.06)` | 白色滑块 `.seg__thumb` 绝对定位，宽 `calc((100% - 4px)/3)`，`translateX(0/100%/200%)`，`transition: transform 320ms var(--ease-drawer)`；按钮高 44，14px/600 rounded 数字，文字「1 张 / 3 张 / 5 张」，未选 `--text-secondary`，选中 `--text-on-light` + 700；整个 radiogroup 只占 1 个 Tab 停靠点 |
| 开关 `#toggleNoRepeat` | `.switch`，高 44 | 见 §3.5 |
| 抽取按钮 `#btnDraw` | `.draw-btn`，高 48；内部：`sparkle` 20px + `.draw-btn__label`（16px/600）+ `.draw-btn__progress`（13px/600，tabular，默认 `hidden`，多抽时显示 `2/3`） | 文案「抽取」；旋转中「抽取中」；落地/收集阶段视觉可保持「抽取中」并显示进度，至 `landing+560ms` 恢复 |
| Toast `#toastRegion` / `.toast` | `fixed; top: 84px; left: 50%; translateX(-50%); z: 95; min-height: 44px; max-width: min(460px, calc(100vw - 32px)); padding: 10px 14px 10px 12px; radius: pill`；`.glass.glass--pill` | 单实例；图标 18px + 文案 15px/500 + 可选 `toast-action`（琥珀文字按钮，高 32，右侧） |
| Hint-bar `#hintBar` | `fixed; left: 24px; bottom: 24px; height: 36px; z: 20`；`display: flex; gap: 16px; align-items: center; font: 500 12px/1 var(--font-sans); color: var(--text-tertiary)`；`pointer-events: none; aria-hidden="true"` | ≥1280 显示 4 组（`← → 翻看` / `空格 抽取` / `拖动 旋转` / `点击 跳过`）；1024–1279 仅 `← → 翻看 · 空格 抽取`；<1024 隐藏。`kbd` 22px 高圆角 6 |
| Onboarding `#onboarding`（P1） | `fixed; left: 50%; translateX(-50%); bottom: 176px`（有托盘时：托盘顶 164 + 12；无托盘 `106px`：dock 顶 92 + 14）；宽 `min(320px, calc(100vw - 32px))`；`padding: 14px 16px`；`class="glass glass--card"`（§3.3，圆角 20） | 内含小尖角指向 dock；`z: 25` |
| Sheet 遮罩 `#sheetScrim` | `fixed; inset: 0; z: 70; background: var(--scrim)`（无 backdrop-filter） | 打开淡入 240ms `--ease-out`，关闭 220ms `--ease-hover`（面板关闭后 20ms 开始） |
| Sheet 面板 `#sheetPanel` | `fixed; left: 50%; top: 50%; translate(-50%, -50%); width: min(760px, calc(100vw - 48px)); height: min(760px, calc(100dvh - 96px)); z: 80; border-radius: var(--r-sheet); display: flex; flex-direction: column; overflow: hidden`；`.glass.glass--sheet` | 见 §4.3 |
| Drop overlay `#dropOverlay` | `fixed; inset: 0; z: 90; background: rgba(8,9,12,0.72)`；无 backdrop-filter；内部卡片 `max-width: 400px; padding: 36px 32px; border-radius: 28px; background: #12141A; box-shadow: inset 0 0 0 2px var(--accent-line), var(--shadow-sheet)`，图标 32px + 标题 17px/600 + 副文 13px 两行 | `pointer-events: none`；监听挂在 `window` |
| 空状态 `#emptyState` | `absolute` 于 `#stage` 中央（`left 50%; top 46%; translate(-50%,-50%)`）；宽 `min(440px, calc(100vw - 32px))`；内边距 32px；`border-radius: 28px`；`background: rgba(16,18,24,0.72); box-shadow: inset 0 0 0 1px var(--hairline), var(--shadow-sheet)`（无 blur，做实底卡片） | 见 §8.2 文案；`z` 在 stage 内高于卡片池 |

### 4.2 移动 390×844（< 900px；含安全区）

```
┌──────────────────────────────────────┐
│ [* Lucky Flow 幸运封面] [[图] 20 | [音]]   │ top max(12, safe); 左右 12; 高 44
│                                      │
│     ▁▂ ┌──────────────┐ ▃▁          │ 中心卡 265×265，圆心 (195, 371)  y=239..504
│        │  中心卡 265   │             │
│        └──────────────┘             │
│           ░ 倒影 111px 渐隐 ░        │ y≈514..625
│              左右滑动翻看             │ y≈592 居中，12px，--text-tertiary
│                                      │
│      [ 本轮抽到  ■ ■ ■   清空 ]       │ 高 56，bottom = 12+126+10 = 148 + safe
│   [ 1 张│3 张│5 张 ]  [不重复 (o)]      │ 第一行 高 48
│   [        * 抽取（通栏）        ]    │ 第二行 高 50；整块高 126，bottom 12 + safe
└──────────────────────────────────────┘
```

| 区块 | 位置与尺寸 |
| --- | --- |
| Header | `top: max(12px, env(safe-area-inset-top)); left: 12px; right: 12px; height: 44px`；品牌胶囊 `height: 44px; padding: 0 14px 0 12px; gap: 8px`：星标 20px + `Lucky Flow` 16px/600 + `幸运封面` 12px（两行）；操作胶囊 `height: 44px; padding: 0`，内含两个 44×44 `.lg-btn`（仅图标 20px；图片库按钮右上角 18px 圆形数字徽标，10px rounded，`--canvas-0` 底 + 1px 琥珀描边）。总宽：品牌 ≈ 168 + 操作胶囊 88 + 间距 = 268 < 366。视口 < 360px 时隐藏「幸运封面」副标 |
| Stage | `perspective: 900px; perspective-origin: 50% 44%`；圆心 (195, 371.4)；中心卡 265.2 → x 62.4..327.6，y 238.8..504；±1 中心 x≈98.8 / 291.2；±2 中心 x≈11.6 / 378.4（只露窄边）；可见 5 张 |
| 倒影 | 随卡片；中心卡 0.22、邻卡 0.15；旋转/落定隐藏 |
| Hint-bar | `left: 0; right: 0; top: calc(44% + var(--card-size) * 0.78 + 12px)`（390 宽 ≈ 591px）；居中 12px `--text-tertiary`；文案 `左右滑动翻看`；`data-mode="mobile"` |
| 托盘 `#trayDock` | `left: 12px; right: 12px; translateX(0); bottom: calc(12px + 126px + 10px + env(safe-area-inset-bottom)) = 148px + safe; height: 56px; padding: 0 8px 0 14px; gap: 8px`；chip 42×42 radius 12；眉标 11px；清空按钮高 36 `padding 0 12px` |
| Dock `#dock` | `left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom)); height: 126px; padding: 10px; gap: 8px; border-radius: 34px; flex-wrap: wrap; width: auto; translateX(0)`；第一行：分段 `flex: 1 1 auto; height: 48px; padding: 2px`（3 列等宽、按钮高 44、字号 14px、文案 `1 张 / 3 张 / 5 张`）+ 开关 `flex: 0 0 auto; height: 48px; padding: 0 12px 0 10px`（标签 13px）；第二行：`.draw-btn { flex: 1 0 100%; height: 50px; min-width: 0 }`，字号 16px |
| Toast | `top: calc(max(12px, env(safe-area-inset-top)) + 54px); max-width: calc(100vw - 24px)`；文案可 2 行，操作按钮在右不换行 |
| Sheet 面板 | 底部抽屉：`left: 8px; right: 8px; bottom: 8px; top: auto; translate: none; width: auto; height: min(88dvh, 720px); border-radius: var(--r-sheet) var(--r-sheet) 0 0`（28px 顶部圆角）；顶部居中有 36×4 拖拽把手（装饰）；`padding-bottom: env(safe-area-inset-bottom)` |
| 空状态 | 宽 `min(340px, calc(100vw - 32px))`；垂直居中于 44% 处；`empty-state` 按钮高 ≥ 44 |
| Onboarding（P1） | 位于托盘/dock 上方居中，宽 `min(320px, calc(100vw - 32px))` |

### 4.3 Sheet 内部结构（桌面浮层 / 移动抽屉共用 DOM）

| 区 | 桌面 | 移动 |
| --- | --- | --- |
| 头部 `sheet__head` | `padding: 24px 28px 12px`；标题「图片库」24px/600/`--track-title`（视觉文档的 eyebrow `PHOTO LIBRARY` 不显示，避免多余英文） | `padding: 18px 16px 10px`；标题 21px/600 |
| 副标题 `#sheetSubtitle` | 13px/500 `--text-secondary`，紧跟标题；文案见 §8.2 | 12.5px，最多 2 行 |
| 关闭 `#btnSheetClose` | 右上 40×40 `.lg-btn`（热区 44），`xmark` 20px，`aria-label="关闭图片库"` | 44×44 |
| 工具栏 `.sheet__toolbar` | `padding: 0 28px 12px; display: flex; align-items: center; gap: 10px`；主按钮「添加照片」（琥珀，高 40，`padding 0 16px 0 12px`，`plus` 18px + 15px/600 `--accent-ink`，与 `.draw-btn` 同色系但实心无扫光）；计数 `#sheetCount` 13px `--text-tertiary`（`margin-left: auto`）；「恢复示例图片（k）」`.btn-solid` 高 36 | `padding: 0 16px 10px`；计数只显示「共 N 张」；恢复按钮文字同 |
| 滚动区 `#sheetBody` | `flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 4px 28px 24px; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.18) transparent`；顶部/底部 24px 渐隐遮罩（`mask-image`） | `padding: 4px 16px 20px` |
| >50 张提示 | `sheet-hint-many`：12px `--text-tertiary`，「照片有点多，慢慢挑。」 | 同 |
| 分组标题 | 「示例照片」+ 计数 `s`；「我的照片」+ 计数 `u`（u=0 不显示）；12px/600 `--text-secondary`，上边距 12，下边距 8 | 同 |
| 网格 | `display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px`；磁贴 `aspect-ratio: 1; border-radius: 16px; overflow: hidden; background: var(--canvas-3)` | `repeat(3, 1fr); gap: 10px; border-radius: 14px` |
| 添加磁贴 `add-tile` | 网格第一格（示例分组之前）：`border-radius: 16px; background: rgba(255,255,255,0.05); box-shadow: inset 0 0 0 1.5px rgba(255,255,255,0.16)`；中央 36px 圆形 plus 按钮（`--glass-solid-fill-hover`）+ 「添加照片」14px/600 + 副字「点这里选照片，或直接拖进来」11.5px `--text-tertiary` | 同，副字可换行 |
| 照片磁贴 `photo-item` | `photo-hit` 铺满整格（`img` cover，`loading="lazy" decoding="async"`，`alt=""`）；`photo-remove` 右上 28×28 圆钮（`xmark` 14px，描边 2.1；`background: rgba(10,11,15,.72)`，白字），桌面 hover/`:focus-within` 才出现，移动常显 30×30；示例磁贴左下 11px 标签「示例」（`rgba(0,0,0,.55)` 底，圆角 6，padding 2px 6px）。hover：磁贴轻微上浮（`translateY(-2px)`，160ms `--ease-out`，仅细指针）+ 1.5px 琥珀描边 | 同，移除钮常显 |
| 空态 `sheet-empty` | `padding: 56px 0; text-align: center`；`photo-stack` 线稿 40px；标题「图片库是空的」17px/600；正文 13px；主按钮「添加照片」；次按钮「恢复示例图片」（有隐藏示例时）；`photo-grid` 与分组标题隐藏 | 同 |
| 底部显示开关（新增，解决 Safari 不支持减弱透明） | 滚到列表末尾或固定在滚动区底部一行：`[switch] 减弱透明效果`（`role="switch"`，`data-testid="solid-toggle"`，12px `--text-secondary`，右侧小号胶囊开关；系统已开启减弱透明时显示为开启且 `disabled`） | 同 |

**Sheet 进出场**：
- 桌面：进入 `opacity 0→1` + `transform: translate3d(0, 12px, 0) scale(0.96) → none`，**420ms `--ease-drawer`**；退出 `opacity→0, translate3d(0, 8px, 0) scale(0.97)`，**260ms `--ease-exit`**；`transform-origin: 50% 50%`。
- 移动：进入 `transform: translate3d(0, 100%, 0) → 0` + opacity 0→1（前 60%）**420ms `--ease-drawer`**；退出 `translate3d(0, 100%, 0)` + opacity 在最后 40% 淡出，**260ms `--ease-exit`**。
- Scrim：进 240ms `--ease-out`；出 220ms `--ease-hover`，晚 20ms 开始。
- 减弱动态：只做 opacity（进 200ms / 出 160ms），无位移、无缩放。
- 关闭后再打开（在关闭动画中）：从当前计算值反向，直接切 class 由 CSS transition 自动重定向。
- 焦点：打开时记住 `lastFocused`，rAF 后聚焦 `#btnSheetClose`；主视图兄弟节点（header、stage、tray、dock、hint、onboarding）设 `inert`；Tab 陷阱循环（含 toast 的 `toast-action`）；Esc / 点遮罩（mousedown 与 click 都在遮罩上）/ 关闭按钮关闭；关闭后焦点回到 `lastFocused`（不存在则回 `#btnLibrary`）。旋转中打开 Sheet：先 `skipSpin()`（落定当前张、取消剩余），落定后再打开（延迟 ≤200ms + 落定 0ms 打开）。
- 点击照片（`photo-hit`）：关闭 Sheet → 把该张转到中心（弹簧）→ 播报「已放回中间：第 {i} 张，共 {n} 张」。

### 4.4 断点与层序

| 视口 | 几何档 | 卡片 | 可见 | Dock | 托盘 | Sheet | 其他 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ≥ 1280（含 1440×900） | 桌面 | 340 | 7（±3 为 ~31px 侧立窄边） | 单行 68，居中，底 24 | 居中，底 104，高 60 | 居中 760 浮层 | hint-bar 完整 4 组；品牌副标显示 |
| 1024–1279 | 桌面 | 220–340（随 vw/vh） | 7 | 单行 | 同上 | 同 | hint-bar 简版 |
| 900–1023 | 桌面 | 220–340 | 7 | 单行 | 同上 | `min(760px, 100vw-48px)` | hint-bar 隐藏 |
| < 900（含 390×844、768×1024） | 移动 | `min(68vw, 300px)` | 5 | 两行 126 | 左右 12，底 148+safe，高 56 | 底部抽屉 `min(88dvh, 720px)` | 移动几何：P=900、top 44%、g=0.38S |
| 宽 < 360（如 320×568） | 移动 | `min(64vw, 248px)`（`@media (max-width:359px)` 覆盖 `--card-size`） | 5 | 两行；开关只留图标 + 圆点（label 视觉隐藏，aria 保留） | chip 38×38 | 同 | 不横向溢出 |
| 高度 < 640 | 桌面/移动同 | 桌面再受 `38vh` 限制 | 同上 | 同上 | 同上 | `min(92dvh, 720px)` | hint-bar 隐藏；倒影 30% 高 |

**层序（z-index，全部用 token）**：`ambient 0 → stage 10（halo 95 < center card 100 < 卡片 zIndex 100−10u）→ hint/onboarding 20/25 → tray 40 → dock 45 → header 50 → sheet scrim 70 → sheet 80 → drop overlay 90 → toast 95 → grain 100`。`#flyLayer` 是 `#app` 的直接子元素，`position: fixed; inset: 0; z-index: 85; pointer-events: none`（在 sheet 之下、drop 之上；clone 飞行只在主舞台发生）。

---

## 5. Carousel 几何与变换（纯函数 + 9 槽池化）

### 5.1 状态与帮助函数

```js
N      // 可见照片数 = LuckyLibrary.getAll().length
pos    // 浮点，单位「卡片」；照片 idx 在中心时 pos ≡ idx (mod N)。前进 = pos 增大；无限环形，无边界。
facing // 'desktop' | 'mobile'，由 matchMedia('(min-width: 900px)') 决定，resize 时重算
speed  // 本帧带符号速度（卡片/秒），来自解析解或指针速度
const mod = (a, n) => ((a % n) + n) % n;
const wrapDelta = (x, N) => mod(x + N / 2, N) - N / 2;   // 结果 ∈ [-N/2, N/2)
// 对照片 idx：d = wrapDelta(pos - idx, N)。|d|<0.5 = 居中；d>0 = 在中心左侧；d<0 = 在右侧。
```

### 5.2 几何参数（唯一值）

| 参数 | 桌面（≥ 900px，1440×900） | 移动（< 900px，390×844） |
| --- | --- | --- |
| 卡片边长 `S` | `clamp(220px, min(23.6vw, 38vh), 340px)` → **340px** | `min(68vw, 300px)` → **265.2px**（<360px 宽：`min(64vw, 248px)`） |
| 基准间距 `g` | `0.585 × S` → **198.9px** | `0.38 × S` → **100.8px** |
| 压缩系数 `c` | `0.03` | `0.045` |
| 最大俯仰 `θmax` | `88°` | `84°` |
| 俯仰衰减 `λ` | `0.45` | `0.42` |
| 后退步长 `zStep` | `62px` | `52px` |
| 透视 `P`（挂在 `#stage`） | `1100px`，`perspective-origin: 50% 46%` | `900px`，`perspective-origin: 50% 44%` |
| 圆心（`#carousel` 内 `.cf-card` 定位） | `left: 50%; top: 46%`（720, 414） | `left: 50%; top: 44%`（195, 371.4） |
| 可见半窗 `W` | `3.5`（7 张） | `2.5`（5 张） |
| 池大小 | `9` 槽（`k = -4..+4`），`N < 9` 时重复槽隐藏 | 同（9 槽，resize 不重建） |
| 倒影不透明度（中心 / ±1 邻卡） | `0.30 / 0.20` | `0.22 / 0.15` |
| 硬编码兜底（<360px） | — | `S = 236`（可用 `--card-size` 运行时读取，推荐 `parseFloat(getComputedStyle` 缓存，仅在 boot/resize 时读） |

`S` 运行时取值：resize/boot 时读一次 `getComputedStyle(document.documentElement).getPropertyValue('--card-size')` 换算 px（或直接读 `#carousel` 对应 CSS 变量的计算值），写入 `geo.S` 与 `pitchPx = g`；**不在 rAF 循环里读布局**。

### 5.3 每张卡的变换（`d` 的纯函数）

`u = |d|`，`sgn = d < 0 ? -1 : d > 0 ? 1 : 0`（`d>0` 左卡取 +）。

```
x(u)       = sgn * g * (u - c * u²)                        // px；|d|=1..4 时相邻间隙 ≈ 0.97g, 0.91g, 0.85g, 0.79g
rot(u)     = sgn * θmax * (1 - λ^u)                        // deg；左卡 +，右卡 −（凹弧，内缘后收）
scale(u)   = 1 - 0.15 * u^0.9                              // 1, .85, .72, .61, .52
z(u)       = -zStep * u                                    // px
opacity(u)= clamp(1 - 0.10*u - 0.06*max(0, u-1), 0.55, 1)
bright(u) = clamp(1 - 0.28*min(u, 2.5), 0.55, 1)           // filter brightness
edge(u)   = 1 - smoothstep(W - 0.45, W, u)                 // smoothstep(a,b,x)= clamp((x-a)/(b-a),0,1)^2*(3-2t)
visible   = edge(u) > 0.001
finalOp   = opacity(u) * edge(u)
zIndex(d) = Math.floor(100 - 10*u) - (d < 0 ? 1 : 0)       // 中心 100；左侧 ±1 = 90，右侧 ±1 = 89（并列时左侧压前）
```

**每帧写入**（写到 `.cf-card` 本身；`#carousel { position: absolute; inset: 0; transform-style: flat; }`，深度来自 `#stage` 的 `perspective`）：

```js
function placeCard(card, d, geo, spinning, speed) {
  const u = Math.abs(d), sgn = d < 0 ? -1 : d > 0 ? 1 : 0, g = geo.gK * geo.S;
  const x = sgn * g * (u - geo.c * u * u);
  const rot = sgn * geo.thetaMax * (1 - Math.pow(geo.lambda, u));
  const scale = 1 - 0.15 * Math.pow(u, 0.9);
  const z = -geo.zStep * u;
  const opacity = Math.min(1, Math.max(0.55, 1 - 0.10 * u - 0.06 * Math.max(0, u - 1)));
  const bright = Math.min(1, Math.max(0.55, 1 - 0.28 * Math.min(u, 2.5)));
  const edge = 1 - smoothstep(geo.W - 0.45, geo.W, u);
  const v = Math.abs(speed);
  const spinBlur = spinning ? Math.min(6.0, Math.max(0, (v - 2.5) * 0.42)) * (isLite ? 0.55 : 1) : 0;
  const cardBlur = spinBlur * (1 - 0.35 * Math.min(1, u / 2));
  const el = card.el;
  if (edge <= 0.001) { el.style.visibility = 'hidden'; el.dataset.visible = '0'; el.dataset.center = 'false'; return; }
  el.style.visibility = 'visible'; el.dataset.visible = '1';
  const zi = Math.floor(100 - 10 * u) - (d < 0 ? 1 : 0);
  if (card._z !== zi) { card._z = zi; el.style.zIndex = String(zi); }
  el.style.opacity = (opacity * edge).toFixed(3);
  el.style.transform =
    `translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})` +
    (spinBlur > 0.05 ? ` scaleX(${(1 + 0.022 * spinBlur).toFixed(4)})` : '');
  el.style.filter = `brightness(${bright.toFixed(3)})${cardBlur > 0.1 ? ` blur(${cardBlur.toFixed(2)}px)` : ''}`;
  el.dataset.center = u < 0.5 ? 'true' : 'false';
  el.dataset.near = (u >= 0.5 && u < 1.5) ? 'true' : 'false';
  el.dataset.index = String(card.idx);
  if (cardBlur > 0.1) el.classList.add('is-blurring'); else el.classList.remove('is-blurring');
}
```

（模糊直接写在 `.cf-card` 的 `filter` 上——视觉文档把 blur 拆到 `.cf-card__img` 的方案**不采用**，避免两套 blur 叠加；倒影/边框的轻微模糊由 6px 上限约束，可接受。`is-blurring` 用于 `will-change: transform, filter`，落定 +50ms 后移除。）

**结果核对表（由公式算出，实现后必须与实测一致）**

桌面 1440×900（`S=340, g=198.9, P=1100`）：

| `d` | x (px) | rotateY | scale | z (px) | 不透明度（含 edge） | brightness | zIndex |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 0° | 1.000 | 0 | 1.000 | 1.000 | 100 |
| ±1 | ±193.0 | ±48.4° | 0.850 | −62 | 0.900 | 0.720 | 90 / 89 |
| ±2 | ±373.8 | ±70.2° | 0.720 | −124 | 0.740 | 0.550 | 80 / 79 |
| ±3 | ±543.0 | ±80.0° | 0.597 | −186 | 0.580 | 0.550 | 70 / 69 |
| ±4 | ±700.1 | ±84.4° | 0.478 | −248 | edge=0 → 隐藏 | — | — |

7 张可见（`d=-3..+3`）：±3 的投影外缘约在 ±653px 内（1440 半宽 720），完整可见；±4 仅作池槽保留，在进入屏幕前已由 `edge` 淡出。中心卡压住 ±1 的内缘约 68px。

移动 390×844（`S=265.2, g=100.78, P=900`）：`d=±1` → x=±96.2px, rotY ±48.7°, scale 0.85, z −52；`d=±2` → x=±183.4px, rotY ±69.2°, scale 0.72, z −104；`|d| ≥ 2.5` 隐藏（edge 从 2.05 淡到 2.5）。中心卡 x −132.6..+132.6；±1 外露约 34px，±2 再露约 28px 窄边 → 5 张可见。

**少量照片规则**：`wrapDelta` 对 `N=2/3/4` 天然正确（`N=2` 时两张卡分别在 `d=0` 与 `d=-1` 或 `+1`，不会出现双影；`N=1` 时只有 `d=0`）；`N=1` 禁用拖动位移与自动轮播；`N=0` 时 `layoutPool` 隐藏全部槽并显示空态。

### 5.4 池映射与复用

```js
const H = 4; // 9 槽：k = -4..+4
function layoutPool() {
  const base = Math.round(pos); const used = new Set();
  for (let k = -H; k <= H; k++) {
    const slot = k + H, idx = mod(base + k, N), c = slots[slot];
    if (N === 0 || used.has(idx)) { c.el.style.visibility = 'hidden'; c.el.dataset.visible = '0'; c.el.dataset.center = 'false'; continue; }
    used.add(idx);
    if (c.idx !== idx) bindSlot(c, idx);   // 换 thumbSrc + 倒影 src + data-index + data-photo-id
    placeCard(c, wrapDelta(pos - idx, N), geo, isSpinning(), speed);
  }
  syncCenterCard();                        // 唯一 data-testid="center-card" 迁移 + aria 播报（仅落定时）
}
```

- `bindSlot`：`.cf-card__img.src = photo.thumbSrc || photo.src`；倒影 `img.src` 同；`data-photo-id`、`data-index`；`img.alt = ""`（卡片整体 `aria-hidden="true"`）。
- 所有照片在 `LuckyLibrary.init()` 时预载/`decode()`，切槽不闪白。
- `center-card` testid 迁移规则：`|d| < 0.5` 的槽设 `data-testid="center-card"` + `data-center="true"`；其余槽 `data-testid="carousel-card"` + `data-center="false"`；空态时 0 个。只在 `round(pos)` 变化且不在 spinning 中时更新（旋转中保持上一次），保证任意时刻 `document.querySelectorAll('[data-testid="center-card"]').length` 为 0 或 1。

### 5.5 倒影、运动模糊、舞台速度光带

- **倒影**：见 §3.6。每张卡内一个镜像 `<img>`，随卡片的 `rotateY / scale / opacity / z` 一起扇动；旋转与落定阶段 `opacity: 0`；`is-lite` / solid / contrast / reduced-motion 下隐藏。
- **运动模糊（仅 spinning / 快速拖动）**：`spinBlur = clamp((|speed| − 2.5) × 0.42, 0, 6.0) × (is-lite ? 0.55 : 1)`；每卡 `cardBlur = spinBlur × (1 − 0.35 × min(1, u/2))`；峰值 16 卡/秒 → 中心 ≈ 5.7px；`|speed| < 2.5` 时精确为 0（最后约 300ms 落定是清晰的）。跳过期间 speed 可达 ~60 卡/秒 → 模糊上限 7.5px（`clamp(..., 0, 7.5)`）。拖拽时若 `|speed| > 6` 给 `clamp((|speed|−6)×0.35, 0, 2.5)` 的轻微拖影。
- **舞台速度光带** `#stage::after`：两条柔和的水平渐变光带（位于卡片带的上/下 1/3），`mix-blend-mode: screen`，`opacity: clamp((|speed| − 5) / 14, 0, 0.55)`（只写 opacity）；`speed < 5` 时 140ms 内归零；`is-lite` / solid / contrast / reduced-motion 下隐藏。
- **光标**：`#stage` 默认 `grab`；`body[data-state="dragging"]` 时 `grabbing`；`spinning` 时 `pointer`；`#btnDraw` 等按钮 `pointer`。

### 5.6 环境背景同步（只在落定时）

`app.js` 维护 `ambientIndex`（最后一次**落定**的居中索引）。当自动推进结束、拖拽/键盘吸附完成、抽取落定、或淡入替换落定，且 `mod(round(pos), N) !== ambientIndex` 时执行 `setAmbient(photo)`：

1. `ambientIndex = idx`；取 `photo.ambient`（data URL；若为空用 `photo.src`）。
2. 写入**非活动**图层的 `backgroundImage`，加 `.is-active`；旧图层移除 `.is-active`（两层同时 900ms `cubic-bezier(0.4,0,0.2,1)` 交叉淡化，中间无暗坑）；950ms 后可清空旧层背景。
3. 写 `document.documentElement.style.setProperty('--photo-rgb', photo.rgb)` 和 `'--photo-accent'`；`#ambient .ambient__glow` 的 `background` 用 `rgb(var(--photo-rgb) / .42)`（颜色随 CSS 变量过渡不可靠时，用两层 glow 交叉淡化，同 900ms）。
4. **`spinning / dragging / settling / autoAdvance` 期间绝不调用**。初始加载完成时调用一次（默认暖琥珀先兜底，避免首帧闪白）。
5. `photo.rgb`（`"r g b"`）与 `photo.hue`（0–360）由 `library.js` 算好；失败回退 `"255 190 110"` / `30`。

---

## 6. 动效与交互引擎（`js/app.js`）

### 6.1 唯一 rAF 循环与 DOM 状态

- **Single rAF loop**：`app.js` 只拥有一个 `requestAnimationFrame` 循环 `tick(now)`；`dt = min((now − last)/1000, 0.05)`。每帧顺序：推进空闲计时 → 推进当前活动（auto 缓动 / 吸附弹簧 / 转轮 / 跳过 / 落定回弹与光带）→ 写 9 个槽的 transform/opacity/filter → 触发本帧音效。**循环里不读布局**（`getBoundingClientRect` 只在起转、开 sheet、拖拽起点、落定 +180ms 各测一次；resize 用防抖 100ms 的 `ResizeObserver`）。`document.hidden` 时 `cancelAnimationFrame` 并缓存 `spin.t`，恢复时 `last = now`，不追帧；同时 `LuckyAudio.stopAll()`、暂停 toast 计时。
- **`<body>` 状态属性**：`data-state = "boot | idle | autoAdvance | dragging | settling | spinning | landing | collecting"`（唯一主状态）；正交属性：`data-sheet-open="true|false"`、`data-drop-active="true|false"`、`data-sound="on|off"`、`data-count="1|3|5"`、`data-norepeat="true|false"`、`data-empty="true|false"`、`data-processing="true|false"`。`<html>`：`data-reduced-motion`、`data-solid`、`data-contrast="normal|more"`、`class="is-lite"`。
- **状态类**：`body.is-spinning`、`body.is-dragging`、`#stage.is-dragging`、`#stage[data-halo="on|out"]`、`#btnDraw[data-state]`（= `data-mode` 别名，二者同步，供 testid 与样式）、`.cf-card.is-blurring`、`.is-open`（`#sheetLibrary`）、`.is-visible`（`#dropOverlay`）、`.toast--in / .toast--out`、`.is-sheet`（按压高光）。`#btnDraw` 另有 `data-mode = idle | spinning | landing | collecting | disabled`，`data-progress="2/3"`。
- 状态切换统一走 `setState(next)`：写 `body.dataset.state`、触发 `__lucky` 的 `statechange` 事件。

```
boot ──(照片库就绪, N≥1)──▶ idle
  │                            ├─(空闲计时到)──▶ autoAdvance ──(1000ms 结束)──▶ idle
  │                            ├─(pointerdown+移动)──▶ dragging ──(松手)──▶ settling ──(弹簧落定)──▶ idle
  │                            ├─(抽取/空格/Enter)──▶ spinning ──(t≥D 或 skip)──▶ landing
  │                            │       ▲                                             │ +180ms
  │                            │       │ (还有 picks 且未 skip)                       ▼
  │                            │       └──────────────── collecting ──(+560ms 无剩余)──▶ idle
  │                            └─(键盘吸附 / 邻卡点击: 直接进入 settling)
  └─(N=0)──▶ idle + data-empty=true（空态可见，无卡片）
```

### 6.2 空闲自动轮播

| 常量 | 值 |
| --- | --- |
| 首次延迟 `IDLE_DELAY_FIRST` | boot 入场（首屏淡入 600ms）结束后 2600ms |
| 间隔 `IDLE_DELAY` | 3200ms（上一段推进结束 → 下一段开始） |
| 抽后延迟 `IDLE_DELAY_AFTER_DRAW` | 4200ms（末张落定后） |
| 用户操作后 `IDLE_DELAY_AFTER_USER` | 3200ms（拖动吸附、键盘翻页、关 sheet、点邻卡） |
| 推进时长 / 缓动 | 1000ms / `--ease-in-out`，`pos: round(pos) → round(pos)+1` |
| 轻 tick | 推进到 t=500ms 时一次，900Hz，gain 0.015（音效开启才响） |

**暂停条件 `isIdlePaused()`（任一为真即暂停）**：① `state !== 'idle'`；② 指针悬停在 `#stage`、`.header`、`#dock`、`#trayDock` 上（`pointerenter/leave` 维护）；③ 焦点在 `#stage` 或 `#dock` 内；④ `sheetOpen`；⑤ `document.hidden`；⑥ `N < 2`；⑦ `reducedMotion`；⑧ `dropActive` 或 `processing`。恢复时：若暂停不是刚由一次推进结束造成，`idleNextAt = now + delay`（永不立刻跳）。推进结束：recompute `pos = Math.round(pos)`（精确整数）、`ambient` 交叉淡化、`a11y` 不播报。推进可被 pointerdown / wheel / 方向键 / 抽取打断（保持当前 `pos`，不跳）。

### 6.3 抽取决策 `planDraw()`（UX 语义 + 动效前向距离）

```js
function planDraw() {
  const N = photos.length; if (!N) return null;
  const C = state.count;                 // 1 | 3 | 5（用户选择，不因夹紧而改变）
  let effective = C, notices = [], resetTray = false;
  if (N < C) { effective = N; notices.push('clamp'); }          // 「只有 N 张图片，这次抽 N 张」；不触发重置
  let pool = photos.map(p => p.id);
  if (state.noRepeat) {
    const picked = new Set(tray.map(t => t.photoId));           // 本轮已抽 == 托盘内容
    const remaining = pool.filter(id => !picked.has(id));
    if (remaining.length < effective && N >= effective) {       // 含 remaining.length === 0
      notices.push(remaining.length === 0 ? 'reset-exhausted' : 'reset-partial');
      resetTray = true; pool = photos.map(p => p.id);
    } else pool = remaining;
  }
  const picks = shuffle(pool).slice(0, effective);              // Fisher-Yates；单次抽取内永不放回
  return { picks, notices, resetTray, effective };
}
```

- **随机源**：`rng` 默认 `() => crypto.getRandomValues(new Uint32Array(1))[0] / 2**32`（无 crypto 时 `Math.random`）；`__lucky.setRandom(fn)` 可替换为确定性序列。`shuffle` 用真实 Fisher-Yates（索引用 `Math.floor(rng() * pool.length)`，保证 QA 可推演）。
- **开抽前**：`resetTray === true` → 立即清空 `tray`（带 220ms 收起）→ toast info（`toast.reset.exhausted` 或 `toast.reset.partial`）；`notices` 含 `clamp` 时 toast info（`toast.clamp`）。若同时出现（例如 N=5、选 5、本轮剩 2）：不会同时出现——`N < C` 时 `effective = N` 且 `remaining = N ≥ effective` → 不重置；`N ≥ C` 时 `remaining < C` → 只发 reset toast。最多一条 toast，合法。
- **本轮记录**：`roundPickedIds` 恒等于托盘里的照片 id 集合。清空托盘、移除照片（若在托盘）、关闭不重复开关（仅停止累计，不清托盘）、撤销清空（恢复快照）时同步。
- **`noRepeat` 关闭**：`picks` 只保证本次动作内互不相同；可与托盘重复；托盘继续追加。
- **`N === 1`**：跳过转轮，走 §6.5 的「原位脉冲」路径（160ms 压暗 → 落定 → 180ms 后 chip 直入托盘；正常动效下加一次回弹 + 光环 + chime，无位移）。
- **`N === 0`**：不进入抽取；error toast `toast.draw.empty` + `LuckyAudio.error()`。

### 6.4 转轮速度曲线（固定加速、自适应巡航、固定长减速）

对每个 pick：`c = mod(Math.round(pos), N)`；`r = mod(target − c, N)`；档位：`drawsThisSession === 0 || now − lastLandAt > 8000` → **first**，否则 **subsequent**（同一多抽的后续 pick 一律 subsequent）。

| 常量 | first | subsequent |
| --- | --- | --- |
| `tA` 加速 | 620ms | 520ms |
| `tD` 减速 | 1500ms | 1200ms |
| `tCmax` 最大巡航 | 1150ms | 1000ms |
| `V0` 理想峰值 | 14.0 卡/秒 | 12.5 卡/秒 |
| `Vmax` 峰值上限 | 28 卡/秒 | 28 卡/秒 |
| `T0` 最小前进距离 | 12 卡 | 9 卡 |
| `T` | `T0 + mod(target − c − T0, N)`（整数，至少 ~0.7 圈） | 同 |

```js
// 从非整数 pos 起转：endPos 必须落在精确整数
const c = Math.round(pos);                       // 参考整数
const T = T0 + mod(target - c - T0, N);
const startPos = pos, totalTravel = T - (pos - c); // pos + totalTravel = c + T ≡ target
const A = (2 / 3) * tA + (1 / 4) * tD, Cmax = A + tCmax;
const V = clamp(V0, totalTravel / Cmax, totalTravel / A);
const dA = V * (2 / 3) * tA, dD = V * (1 / 4) * tD;
const tC = (totalTravel - dA - dD) / V;          // 0 .. tCmax
const D  = tA + tC + tD;                         // 秒

function evalSpin(spin, t) {                     // t = 本 pick 起转后的秒数（暂停时从 spin.t 恢复）
  const { V, tA, tC, tD, D, startPos, totalTravel } = spin; let s, v;
  if (t < tA) { const u = t / tA; s = V * tA * (u*u - u*u*u/3); v = V * (1 - (1-u)*(1-u)); }
  else if (t < tA + tC) { const τ = t - tA; s = V*(2/3)*tA + V*τ; v = V; }
  else { const x = clamp((t - tA - tC) / tD, 0, 1); s = V*(2/3)*tA + V*tC + V*tD/4*(1 - Math.pow(1-x,4)); v = V * Math.pow(1-x,3); }
  spin.pos = startPos + Math.min(s, totalTravel); spin.speed = v; spin.progress = Math.min(s, totalTravel) / totalTravel;
  spin.phase = t < tA ? 'accel' : t < tA + tC ? 'cruise' : 'decel';
  return t >= D;                                 // 落定帧
}
```

- 速度处处连续，`t = D` 时 `s = totalTravel`、`v = 0`，位置无过冲；落定「弹一下」是独立于 `pos` 的 scale 弹簧（§6.6）。
- 时长（20 张示例库）：first `T ∈ [12, 31]` → `D ∈ [2.19s, 3.27s]`；subsequent `T ∈ [9, 28]` → `D ∈ [1.79s, 2.72s]`；峰值 12.5–17.0 卡/秒（`N > 52` 时钳在 28，`tC` 变长，可接受）。整次抽完到「落定」之间 `pos` 永不回头。
- **起转帧**：若当前是 `autoAdvance` 或 `settling`，直接从当前 `pos` 起转（上面公式已处理非整数）；`body.classList.add('is-spinning')`；`LuckyAudio.unlock()` 必须在用户手势调用栈里先执行。
- **过卡 tick**：每当 `Math.floor(spin.pos)` 变化且 `spin.speed ≥ 1.2`，且距上次 tick ≥ 28ms：`LuckyAudio.tick(clamp(spin.speed / 18, 0, 1), { speed: spin.speed, strong: spin.speed >= V0 * 0.9, frac: spin.pos - Math.floor(spin.pos) })`。落定帧跳过最后一次 tick（由 chime 接管）；跳过期间不 tick。
- **whoosh**：起转帧 `LuckyAudio.startSpin({ tA, gain: pickIndex === 0 ? 1 : 0.8 })`；每帧 `LuckyAudio.updateSpin(clamp(spin.speed / 18, 0, 1))`；进入 decel 的第一帧 `LuckyAudio.stopSpin({ dur: 420 })`；自然落定或跳过落定帧 `LuckyAudio.land({ hue, pickIndex })`（同时结束 whoosh 声部）。

### 6.5 跳过与减弱动态

**跳过 `skipSpin()`**（触发：`state === 'spinning'` 时 `pointerdown` 在 `#stage` 任意处（含卡片/侧卡/箭头，按钮除外）、点击 `#btnDraw`、`Space`/`Enter`、`Esc`（无 toast / 无 sheet 时））：

```js
function skipSpin(now) {
  const sp = spin; if (!sp || sp.skipped) return;
  if (now - sp.t0 >= sp.D - 0.06) return;              // 距自然落定 < 60ms：忽略
  sp.skipped = true;
  const remaining = sp.totalTravel - (pos - sp.startPos);   // 剩余卡数 ≥ 0
  const fin = clamp(remaining / (sp.V * 2.6), 0.12, 0.20);  // 120–200ms
  sp.skip = { t0: now, from: pos, to: pos + remaining, dur: fin };  // ease = 1-(1-x)^3；speed 取导数；x≥1 → land()
  // 取消本次尚未开始的 picks：draw.plan = draw.plan.slice(0, draw.j + 1); draw.skipped = true;
  LuckyAudio.stopSpin({ dur: 140, gain: 0.7 });        // 替换常规降速 whoosh
}
```

- 跳过落定在 `≤ 200ms` 内到达**同一目标整数**，走完全相同的 `land()`（chime、halo、bounce、扫光、clone 飞入、chip 插入）。多抽时跳过后**不再起下一张**；`landing + 560ms` 回到 `idle`；播报「已跳过，抽到第 X 张，共 K 张」；不弹 toast。
- 跳过期间 `speed` 由导数给出（最高 ~60 卡/秒，模糊钳到 7.5px），落定帧精确为 0。
- 转轮中点击 `#btnLibrary`：先 `skipSpin()`（最多 200ms），落定后打开 Sheet。转轮中点击 `#btnDraw` 同样是跳过（不是二次抽取）；分段与开关在 spinning 时 `aria-disabled="true"` 不响应（当前 spin 保持已计划的 picks）。
- 转轮中点击「音效」仍生效（立即静音/恢复）。

**减弱动态抽取（`reducedMotion === true`）**：无自动轮播、无位移、无模糊、无 whoosh/tick、无回弹、无扫光、无 clone 飞行。每个 pick：

| 时刻（自 pick 开始） | 事件 |
| --- | --- |
| 0 | `state='spinning'`（`spin.reduced = true`）；中心卡 `.cf-card__media` `opacity 1→0`（160ms `--ease-hover`）；`pos = target` 在 t=160ms 才生效；`LuckyAudio.tick` 不响 |
| 160ms | `pos = target; layoutPool()`；中心卡 `opacity 0→1`（200ms `--ease-out`）；`state='landing'`；halo（静态、无扫光、无扩张）160ms 淡入；`LuckyAudio.land()`；1.5px 琥珀描边 160ms 淡入、随后 420ms 淡出；无回弹/无扫光 |
| landing + 180ms | 直接插入 tray chip（scale .94→1 + opacity 160ms `--ease-out`，无幽灵占位、无飞行）；`LuckyAudio.collect(j)` |
| landing + 480ms | 还有 picks → 下一 pick；否则 `state='idle'`（`IDLE` 停用） |
| landing + 520ms | 清理描边 |

单 pick 总时长 640ms（首次/后续相同）；3 张 ≈ 2.5s。拖拽：仍 1:1 跟手，松手直接吸到 `Math.round(pos + 0.3 * vCards)` 的最近候选（忽略动量投影），无弹簧，120ms 内到位；方向键：直接跳 `pos = target`（100ms 内 opacity 轻脉冲可选），不播报额外内容。

### 6.6 多抽时间表与落定庆祝

`picks.length = K`（≤ 5；被夹紧时 = N）。`j = 0..K−1`，`L_j` = 第 j 张落定时刻（`land()` 帧；rAF 时钟里比较 `now >= L_j + offset`，**不用 setTimeout**，保证音画同帧、切后台/跳过不脱同步）。

| 相对 `L_j` | 事件 |
| --- | --- |
| +0ms | `land()`：`state='landing'`；`LuckyAudio.land({ hue, pickIndex: j })`（同帧）；`#stage[data-halo="on"]`；`--photo-accent` 更新；`.cf-card.is-landed`（可省，状态以 CSS/JS 为准）；`#btnDraw` 保持「抽取中」+ 进度 `（j+1)/K`；开始回弹弹簧 |
| +0 → +120ms | halo：opacity 0→1、scale 1.06→1.00（`--ease-out`） |
| +0 → +620ms | 回弹：`landingBounce(t)` 写在 **`.cf-card__media` 的 inline `transform: scale(...)`**（每张落定只跑一次，中途重触发从当前值重置 `t`） |
| +40 → +560ms | 扫光：`.cf-card__sheen` `translateX(-130%) → 130%`，520ms `--ease-swift` |
| +280 → +530ms | halo 淡出：`data-halo="out"`，opacity→0、scale→1.10（250ms `--ease-hover`） |
| +180ms | `state='collecting'`；读一次中心卡 rect 与托盘目标槽 rect；`#flyLayer` 创建 clone（`<img>`，圆角 30→10，`scale 1→0.20`，opacity 1→0.9，360ms `--ease-swift`）；托盘插入「幽灵占位」（虚线 1.5px 描边，同尺寸，180ms 淡入 + scale .9→1）；`trayList.scrollTo({ left: scrollWidth, behavior: reduced ? 'auto' : 'smooth' })`；若托盘原本为空，此时显示托盘（280ms 进入） |
| +180 → +540ms | clone 飞行（WAAPI 或 rAF，不可被指针命中；完成时以 rAF 时钟 `L_j + 540` 为准，若 WAAPI 早/晚到则吸附终帧） |
| +540ms | 移除 clone 与幽灵占位；插入真实 `.tray-chip`：`opacity 0→1, scale(0.6)→1`，360ms `cubic-bezier(0.34, 1.56, 0.64, 1)`；chip 环闪 `::after` opacity .9→0（320ms `--ease-out`）；`tray` 数组 push；`LuckyAudio.collect(j)`（同帧）；`result-tray[data-count]` 更新；播报「抽到第 i 张，已放进结果（{j+1}/{K}）」 |
| +560ms | 若 `j+1 < K` 且未跳过：`startSpin(plan[j+1], 'subsequent')` → `state='spinning'`；否则：`state='idle'`，`idleNextAt = now + 4200`，恢复按钮「抽取」，触发 `drawcomplete` 与播报「抽完了，共抽到 K 张」（可选、间隔 300ms） |
| +620ms | 清理：移除 `data-halo`，清除 `.cf-card__media` inline transform，`.cf-card__sheen` 复位 `translateX(-130%)`（无过渡） |

- **回弹解析式**（ζ = 0.55、ω₀ = 2π/0.45）：`landingBounce(t) = 1 + 0.179 * Math.exp(-7.68 * t) * Math.sin(11.66 * t)`（`t ≥ 0.62` 返回 1）。峰值 1.078 @85ms，谷值 0.990 @354ms，620ms 回到 1.000。
- **`land()` 同帧规则**：先写 DOM/状态，再在同一帧调用 `LuckyAudio.land(...)`；`collect` 同样在 chip 插入帧调用。绝不提前或延后。
- **背景**：每次 `land()` 时（包括多抽的每一张）才把 `setAmbient(photo)` 排入队列（900ms 交叉淡化）；下一张起转后背景继续淡到已落定的那张，不再变化。
- **托盘出现/隐藏**：首次 chip 占位时显示（`opacity 0→1, translateY(12px)→0`，280ms `--ease-out`，并去掉 `hidden`/`aria-hidden`）；清空或最后一张被移除后 220ms `--ease-hover` 淡出，然后 `visibility: hidden; aria-hidden="true"; data-empty="true"`（保持节点，`data-testid="result-tray"` 始终可查）。出现时托盘**预占**固定高度（托盘是 fixed 定位，不挤压舞台）。
- **清空 + 撤销**：点 `#btnClearTray` → 托盘 chips 从右到左每 25ms 淡出（总 ≤ 220ms）→ 托盘隐藏 → `traySnapshot = tray.slice()`，`tray=[]`，`roundPickedIds` 清空 → toast（variant `undo`，6000ms，按钮「撤销」`data-action="undo-clear"`，aria「撤销清空」）；点撤销 → 托盘恢复（chip 逐一弹入，不重播 collect 音）并恢复 `roundPickedIds` → 隐藏 toast，播报「已恢复本轮结果」。超时/新 toast 替换 → 丢弃快照。
- **移除托盘里的照片**（在 Sheet 中移除）→ 同步从托盘与 `roundPickedIds` 移除；托盘空则隐藏（不弹额外 toast）。

### 6.7 拖拽、滚轮、点击与键盘

**常量**

| 项 | 值 |
| --- | --- |
| 起拖阈值 | 鼠标 4px（水平且 `abs(dx) ≥ abs(dy)`）；触摸/笔 8px 且 `abs(dx) > abs(dy) × 1.2`；若先满足 `abs(dy) > 8 且 abs(dy) > abs(dx)×1.2` → 取消拖拽（交给页面） |
| 点击判定 | 未进入拖拽且按下到抬起 < 600ms；`click` 在拖拽后 50ms 内抑制 |
| 1:1 间距 | `pitchPx = g`（桌面 198.9px，移动 100.8px）；`pos = posStart − (clientX − startX) / pitchPx` |
| 速度窗口 | 最近 100ms 指针样本，`vPx = clamp(Δx/Δt, ±4000)`，`vCards = clamp(−vPx / pitchPx, ±20)` |
| 衰减率 `DR` | `0.997`；投影 `project(vCards) = (vCards/1000) × DR/(1−DR) = vCards × 0.3323` 卡，钳 `±4.65` |
| 吸附目标 | `clamp(Math.round(pos + proj), round(pos) − 5, round(pos) + 5)` |
| 吸附弹簧 | `response = 0.38s`（ω₀ = 16.53）；`abs(vCards) > 0.6` → ζ = 0.78（~2% 过冲）；否则 ζ = 1.0（临界，无过冲）；`abs(x) < 0.002 且 abs(v) < 0.02` 或 `t > 0.9s` 时锁 `pos = target` |
| 键盘 / 邻卡点击弹簧 | 方向键 `{response: 0.34, damping: 0.86}`；点邻卡 `{response: 0.42, damping: 0.86}` |
| 滚轮/触控板 | 仅水平：`abs(deltaX) > abs(deltaY)` 或 `shiftKey && deltaX===0`（用 deltaY 当水平）；`deltaMode` 归一（line×16, page×400）；单事件钳 ±240px；`pos += dx/pitchPx`；140ms 防抖后按累计速度吸附（速度钳 ±14）；竖向滚轮一律忽略 |
| 抓取即停 | autoAdvance / settling 中 pointerdown：保留 `pos`，速度清零；**从当前呈现值继续，不跳** |
| 光标 | `#stage { cursor: grab }`；`body[data-state="dragging"] * { cursor: grabbing }`；spinning 时 `#stage { cursor: pointer }`；卡片可见时 `cursor: pointer` |

**指针流程要点**（`pointerdown/move/up/cancel` 挂在 `#stage`，`setPointerCapture`，`touch-action: pan-y`，`-webkit-user-drag: none`，`user-select: none`，`-webkit-touch-callout: none`）：
- `pointerdown`：只接受主键鼠标；`sheetOpen` 时忽略；`spinning` → `skipSpin()`；`landing/collecting` → 忽略；已有 drag → 忽略第二根指针；`LuckyAudio.unlock()`；取消 auto/settle（保留 `pos`）；记录起点与样本；`idleNextAt = Infinity`。
- 进入 `dragging` 后每次 move：更新 100ms 样本窗口，`pos = posStart − dx/pitchPx`，`centerIndexLive = Math.round(pos)`（仅内部）；**不更新 ambient**。
- `pointerup`：未进入拖拽 → `handleTap`；否则计算 `vCards` → `releaseToSnap(vCards)`：`target = clamp(round(pos + proj), round(pos)−5, round(pos)+5)`；`ζ = |vCards| > 0.6 ? 0.78 : 1.0`；`state='settling'`；落定后 `state='idle'`、`idleNextAt = now + 3200`、`setAmbient`、播报「现在居中：第 i 张，共 n 张」（去抖 250ms）、`LuckyAudio.ui('snap', { strength: clamp(|target − pos|/2, 0, 1) })`。
- 弹簧解析式（rAF 内求值）：`ω₀ = 2π/response`；`ω_d = ω₀√(1−ζ²)`；`σ = ζω₀`；`x₀ = pos − target`；`x(t) = e^(−σt)[x₀ cos(ω_d t) + ((v₀ + σx₀)/ω_d) sin(ω_d t)]`；`pos = target + x`；速度用中心差分 `(x(t+h)−x(t−h))/(2h)`（h=1e-4）。ζ=1 时退化为 `x(t) = e^(−ω₀t)(x₀ + (v₀+ω₀x₀)t)`。
- `pointercancel` / `lostpointercapture` / 窗口 `blur`：按 `vCards = 0` 吸附。
- `handleTap`：点到可见侧卡（`|wrapDelta(idx − pos, N)| > 0.5`）→ 弹簧到 `pos + dlt`（`{response: 0.42, damping: 0.86}`），`state='settling'`，`LuckyAudio.ui('tap')`；点到中心卡 → 中心卡 `.cf-card__media` scale 0.985→1（200ms `--ease-out`）+ `LuckyAudio.ui('tap')`；`idleNextAt = now + 3200`。
- 滚轮期间 `pos` 被钳在 `[round(pos)−5, round(pos)+5]` 内由吸附实现（无硬边，环形无界）。

**键盘映射**

| 按键 | 焦点/状态 | 行为 |
| --- | --- | --- |
| `←` / `→` | 焦点在 `#segCount` 内 | 切换 1/3/5（不转轮播） |
| `←` / `→` | 其他（非输入框、非 sheet） | `browseBy(−1/+1)`：`target = round(pos) ± 1`，弹簧 `{0.34, 0.86}`，`state='settling'`；`LuckyAudio.ui('nav', {dir})`；spinning 时先跳过再执行；降落播报「第 i / N 张」 |
| `Space` / `Enter` | 焦点在 `#stage` 或 `body`，`idle` | `requestDraw()` |
| `Space` / `Enter` | 焦点在 `#stage` 或 `body`，`spinning` | `skipSpin()` |
| `Space` / `Enter` | 焦点在任意按钮/radio/switch 上 | 交给原生（不拦截）；`#btnDraw` 的 click 在 spinning 时调用 `skipSpin()` |
| `Esc` | 有带操作按钮的 toast | 关闭 toast |
| `Esc` | 否则 Sheet 打开 | 关闭 Sheet，焦点回归 |
| `Esc` | 否则 spinning | `skipSpin()` |
| `1` / `3` / `5`（增强，P1） | 非输入框 / 非 sheet，idle | 设置张数 |
| `M`（增强，P1） | 全局（非输入框） | 切换音效 |
| `Tab` / `Shift+Tab` | Sheet 打开 | 焦点陷阱内循环 |

全局 `keydown` 守卫：`if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return; if (isEditable(e.target)) return;` 焦点在 `#segCount` 内的 ←/→ 由分段自己处理并 `stopPropagation`；焦点在按钮上的 Space/Enter 不拦截。`browseBy` 在 `state === 'settling'` 时从当前 `pos` 重定向目标（不排队）。

**Interruptibility 矩阵**

| 当前状态 | 舞台 pointerdown | 抽取按钮 | 滚轮 | 方向键 | Esc |
| --- | --- | --- | --- | --- | --- |
| `idle` | 开始拖拽候选 | 抽取 | 滚轮浏览 | 浏览 | — |
| `autoAdvance` | 取消缓动于当前 `pos`，开始拖拽 | 从当前 `pos` 起转（§6.4 修正） | 取消 → 滚轮 | 取消并吸到最近整数 → 浏览 | — |
| `settling` | 抓起：保留 `pos`、速度清零，开始拖拽 | 从当前 `pos` 起转 | 忽略 | 重定向目标 | — |
| `dragging` | 第二指针忽略 | 先以速度 0 落定再抽 | 忽略 | 忽略 | — |
| `spinning` | `skipSpin()` | `skipSpin()` | 忽略 | 忽略 | `skipSpin()` |
| `landing` / `collecting` | 忽略（≤ 180ms / ≤ 380ms） | 忽略（视觉进度） | 忽略 | 忽略 | — |
| Sheet 打开 | 由 Sheet 处理 | — | — | Sheet 内导航 | 关闭 Sheet / toast |

### 6.8 微交互、无障碍偏好与性能

| 交互 | 规格 |
| --- | --- |
| 按压反馈 | `.lg-btn / .btn-solid / .draw-btn / .switch / #segCount button / .tray-chip / .add-tile`：`:active { transform: scale(.96) }`（draw `.955`，chip `.94`），`transition: transform 140ms var(--ease-out)`；`touch-action: manipulation`；reduced-motion 下改为背景加深 8%，无缩放 |
| 分段滑块 | 3 列等宽；`.seg__thumb` `translateX(0/100%/200%)`，`320ms var(--ease-drawer)`；选中文字 220ms 变色；切换即 `LuckyAudio.ui('segment')`；点选即时生效（旋转中切换只影响下一次抽取） |
| 开关 | `.switch`；点击/空格/回车切换；`aria-checked` + `data-state`；`LuckyAudio.ui('toggle', { on })`；托盘非空时从关→开弹 info toast「已开启不重复，这一轮抽过的会跳过」；关→开且托盘空、或关→关不弹 |
| 抽取按钮文字切换 | `.draw-btn__label` 与 `.draw-btn__progress` 绝对叠放在固定 min-width 内：旧字 opacity 1→0 + blur(0→3px) 140ms；新字 opacity 0→1 + blur(3→0) 180ms（延后 60ms）；进度 span 在 `K > 1` 时显示 `（j+1)/K`（13px，opacity .8）；「轻点跳过」提示**不放在按钮里**，用独立 `#skipHint`（见 §8.2）；reduced-motion：仅 opacity 120ms、无 blur、图标不转 |
| `#skipHint` | `#stage` 内绝对定位、水平居中：`left: 50%; top: calc(var(--card-top) + var(--card-size) * 0.78 + 12px); translate: -50% 0`（桌面 y≈691，移动 y≈590；始终在倒影下方、托盘上方）；实底小胶囊（`rgba(10,11,15,.78)` + 1px `--hairline` + 圆角 pill，高 36，padding 0 16px，13px/500 `--text-primary`，`aria-hidden="true"`，不加 `backdrop-filter`）；单抽显示「点一下，直接看结果」，多抽（还有 >1 张待抽）显示「点一下，跳过剩下的」；进入 opacity + translateY(6px→0) 180ms `--ease-out`（起转 350ms 后出现）；跳过/落定后 120ms 淡出 |
| 托盘 chip 入场 | 见 §6.6（+540ms 插入，360ms spring；hover 细指针 scale 1.04；press .94） |
| 托盘撤销清空 | 见 §6.6 |
| Sheet 磁贴 | 新增用户照片依序入场：`opacity 0, scale(.94)→1` 260ms `--ease-out`，35ms 间隔（最多 8 个）；删除：磁贴 scale .92 + opacity 0 140ms，其余补位（FLIP 或直接重排；reduced-motion 不做 FLIP） |
| Toast | 进入：opacity 0→1 + `translate3d(0,-10px,0) scale(.96) → none`，260ms `--ease-out`；退出：opacity→0 + `translate3d(0,-6px,0) scale(.97)`，180ms `--ease-hover`；reduced-motion 仅 opacity（160/140ms）；悬停或焦点在 toast 内暂停计时；新 toast 原位替换旧 toast（同位置重播进入动画，旧撤销失效） |
| Drop overlay | `window` 上 `dragenter/dragover` 且 `dataTransfer.types` 含 `'Files'` → `preventDefault()`，深度计数器；depth 1 时显示：`opacity 0→1` 160ms，卡片 `scale(.98)→1` 200ms `--ease-out`，`data-active="true"`，去掉 `hidden`；`dragleave` 归零 / `drop` / `window.blur` → 隐藏 180ms；非 Files 拖拽不显示；拖拽处理期间新 drop → toast `toast.add.busy` |
| 空状态 | `#emptyState` 显示（渐显 240ms）；`#carousel` 隐藏；`#btnDraw` `aria-disabled="true"` + `data-state="disabled"`（可聚焦，按下 toast + error 音）；`hint-bar` 隐藏；第一张照片加入后反转 |
| Onboarding（P1） | 首次且 `N ≥ 1` 且 `localStorage['luckyflow.onboard.v1'] !== '1'`：boot 后 900ms 淡入；点「知道了」/ 第一次成功抽取 / 第一次进入 dragging → 永久关闭并写 key |

**低性能模式 `html.is-lite`**（自动进入：`spinning/dragging` 期间最近 45 帧平均帧间隔 > 24ms，且需连续 180 帧 < 18ms 才退出；或 `hardwareConcurrency ≤ 4` / `deviceMemory ≤ 2` / `matchMedia('(update: slow)')`；QA 可 `__lucky.setLite(true)` 强制）：可见池限制 7/5 张（其余 `visibility: hidden`）；倒影隐藏；环境模糊降到 `blur(24px)`；旋转模糊 ×0.55（≤3.3px）；舞台光带隐藏；tick 最少间隔 36ms；halo 只留一层阴影。**不关闭**：chime、halo 透明度、chip 回弹。

**性能规则**：每帧只写 `transform / opacity / filter`（以及速度光带 opacity）；`z-index` 只在整数变化时写；`will-change: transform` 常驻 9 张 `.cf-card`，`is-blurring` 时临时加 `filter`；不给 `#ambient`、`.glass`、`#halo` 加 `will-change`；`#ambient` 在旋转中不动；`--mx/--my` 经 rAF 节流；托盘 chips 上限 30（超过时最旧 chip 折叠为「+n」计数 chip，160ms 淡入）。

---

## 7. 音效（`js/audio.js`，纯 WebAudio 合成，零音频文件）

### 7.1 API 契约 `window.LuckyAudio`

```js
window.LuckyAudio = {
  init(),                       // 幂等；脚本加载后调用一次（只建状态，不建 AudioContext）
  unlock(),                     // 在用户手势调用栈内调用：创建/恢复 AudioContext；返回 Promise<boolean>；之后每次手势都可再调
  setEnabled(on), isEnabled(),  // master 在 80ms 内 ramp 到 0 / 0.9；不销毁 context
  toggle(),                     // 切换并返回新状态 bool；持久化 localStorage "luckyflow.sound"（"1"/"0"，缺省 "1"）
  play(name, opts),             // 通用入口；name 见下方表；未知 name 静默忽略
  // 便利方法（内部全部转发 play）：
  ui(kind, opts),               // 'tap'|'nav'|'segment'|'toggle'|'remove'|'clear'|'snap'|'sheetOpen'|'sheetClose'|'toast'
  toggleClick(on),              // = ui('toggle', { on })
  tick(intensity, opts),        // intensity 0..1（= clamp(speed/18,0,1)）；opts { speed, strong, frac, pan? }
  startSpin(opts),              // opts { tA: 秒(0.62/0.52), gain: 1 或 0.8 } → 启动 whoosh 循环声部并做上行扫频
  updateSpin(intensity),        // 每帧：按 intensity 0..1 调整 whoosh 带通中心频率与音量
  stopSpin(opts),               // opts { dur: 420|140, gain } → 下行扫频并结束循环声部（dur=140 即 skip 音）
  land(opts),                   // opts { hue: 0..360, pickIndex: 0..4 } → chime（同帧调用）
  collect(j),                   // j = 本次多抽序号 → 660→990Hz 短音
  error(),                      // 无效操作提示音
  stopAll()                     // 页面隐藏 / 抽取消：master 40ms ramp 到 0，取消已排程的源；恢复可见时回到 0.9
};
```

- **永不抛错、永不阻塞视觉**：未解锁、被静音、`AudioContext` 不可用或被自动播放策略拦截时，所有方法立即返回 `undefined/false`；每次调用（无论是否静音）都记入内部日志（最多 200 条：`{ t, name, args, spinT }`），供 `__lucky.getAudioLog()` 读取。
- **解锁时机**：任意 `pointerdown` / `keydown` 的捕获阶段调用 `unlock()`（含拖拽起点、抽按钮、键盘、开关）。`AudioContext` 只在第一次 `unlock()` 时创建（`new (window.AudioContext || window.webkitAudioContext)()`），并 `resume()`。
- **信号链**：`sources → 每音效 gain → masterGain（0.9）→ DynamicsCompressor（threshold −18dB, knee 12, ratio 6, attack 0.003, release 0.15）→ outputGain（0.55）→ destination`。缓存一段 1s 白噪声 `AudioBuffer`（懒创建一次）。所有音效用 `ctx.currentTime` 作为起点，**在驱动视觉变化的同一个 rAF 回调里同步调用**，绝不用 `setTimeout` 排音。
- **whoosh 循环声部**（每次转轮一个）：`startSpin` 在 `tA` 内把带通从 280Hz 指数扫到 2200Hz（Q 1.1），叠加 110→170Hz 正弦 sub，音量 0 → 0.10（前 35%）→ 0.03；`updateSpin(intensity)` 按强度把增益提到 0.10、中心频率提到 2200Hz；`stopSpin({dur})` 把中心频率扫到 260Hz（Q 1.3）并淡出，结束后停止噪声源。跳过用 `dur: 140`、`gain: 0.7`（替换常规降速）。

### 7.2 声音事件表（与视觉同帧）

| 事件 | 调用（app.js → audio.js） | 合成配方 | 备注 |
| --- | --- | --- | --- |
| 起转 whoosh | `startSpin({tA, gain})`（起转帧） | 见上；后续 pick `gain 0.8` | 减弱动态不响 |
| 降速 whoosh | `stopSpin({dur: 420})`（进入 decel 首帧） | 1900→260Hz，420ms | 自然落定走这里 |
| 跳过 whoosh | `stopSpin({dur: 140, gain: 0.7})`（skip 帧） | 1500→320Hz + 小 click | 替换降速 |
| 过卡 tick | `tick(intensity, {speed, strong, frac})`（每跨一张卡，≥28ms 间隔，speed ≥ 1.2） | 三角波 + 正弦 `f = 1350 + 32×min(speed, 24)` Hz（≈1780–1860Hz）；+ 4ms 噪声经 highpass 2500Hz；attack 2ms，decay 38ms 指数；峰值 `(0.05 + 0.006×min(speed,20)) × (strong ? 1.25 : 1)`；`frac` 可加 `+40×frac` Hz；左右声像交替 ±0.18 | 速度越高越密；落定帧不响；跳过不响 |
| 落定 chime | `land({hue, pickIndex})`（`land()` 同帧） | 正弦 `f` = C 五声音阶 `[523.25, 587.33, 659.25, 783.99, 880.00][floor(hue/72) % 5]`；`pickIndex` 每多一张升一个音阶（最多 +2 阶）；`f` 之后 +55ms 叠 `1.5f`（纯五度）；`2f` 微光 gain 0.025；每个音 attack 6ms、decay 到 −60dB 620ms（第二音 480ms）；峰值 0.14；过一个 5200Hz 低通保持「玻璃感」 | 同帧因果；减弱动态照常响 |
| 放入托盘 | `collect(j)`（chip 插入帧） | 正弦 660→990Hz（70ms 指数）+ 3kHz 带通噪声 12ms；attack 3ms，decay 90ms；gain 0.08；音高 × `(1 + 0.06×j)` | 同帧因果 |
| 点击中心卡 / 轻触 | `ui('tap')` | 240Hz 闷响 + 900Hz 短音，50ms，gain 0.05 | |
| 方向键 / 箭头 | `ui('nav', {dir})` | 右：1100Hz；左：980Hz；22ms，gain 0.035 | 轻如耳语 |
| 拖拽吸附落定 | `ui('snap', {strength})` | 320Hz 45ms + 噪声 click；gain `0.03 + 0.04×strength` | 仅在落定帧，一次 |
| 分段切换 | `ui('segment')` | 1800Hz 18ms，gain 0.04 | |
| 开关切换 | `toggleClick(on)` | 开：600→900Hz 70ms；关：900→600Hz；gain 0.05 | |
| 清空托盘 | `ui('clear')` | 3 个下行短音 800/680/560Hz，间隔 25ms；gain 0.04 | |
| 打开 / 关闭 Sheet | `ui('sheetOpen')` / `ui('sheetClose')` | 滤波噪声涌动 240ms / 180ms + 正弦 180↔260Hz；gain 0.03 / 0.025 | 材质「到场」感 |
| 信息 toast | `ui('toast')` | 740Hz 30ms，gain 0.03 | 仅 info/success；带 error 的 toast 用 `error()` |
| 错误 | `error()` | 两个正弦 220Hz + 233Hz（拍频），各 70ms，间隔 50ms；gain 0.07 | 温和，不是蜂鸣器；空库抽取、不支持的 drop 等 |
| 空闲自动推进 | `ui('idleTick')`（推进 t=500ms） | 900Hz 24ms，gain 0.015 | 几乎听不见 |

**规则**：① 因果：声名对应视觉事件（tick=过卡，chime=锁定，collect=入托盘，whoosh=加/减速）。② 同帧：chime/collect/toggle/segment 零延迟。③ 克制：拖拽跟手、hover、滚轮、自动轮播的每帧都不出声；整次拖拽结束时只响一次轻 snap。④ 减弱动态：不响 whoosh/tick，只响 chime、collect、ui、error。⑤ 页面隐藏或 `stopAll()`：master 40ms 归零并取消已排程源；回到页面恢复。

---

## 8. UX 流程、中文文案全集、边界与持久化

### 8.1 核心流程

- **启动**：`boot`（骨架 5 张卡片 + header/dock 就位禁用）→ `LuckyLibrary.init()`（读设置 → 读 hidden → 打开 IDB → 合并列表 → 建 blob URL → 预载并计算 ambient/accent/hue）→ 有照片：`idle`，首屏 600ms 淡入，背景设为第 1 张，`IDLE_DELAY_FIRST` 后开始自动轮播；0 张：空态；1200ms 仍未就绪：按 0 张处理 + error toast `toast.boot.timeout`；manifest 全部缺失：error toast `toast.boot.error`。
- **抽取**：`requestDraw()`（守卫：`N===0` → toast + error；`sheetOpen` 忽略；`state!=='idle'` 忽略）→ `unlock()` → `planDraw()` → 处理 reset/clamp toast → 若 `N===1` 走原位脉冲；否则按 picks 顺序 `spinning → landing → collecting`，可随时跳过（取消剩余）；末张后 560ms 回 `idle`。
- **托盘**：非空显示；点 chip → 该张弹簧回中心；点「清空」→ 淡出隐藏 + undo toast（6000ms）；撤销 → 原样恢复；下一轮自动重置或撤销超时 → 丢弃快照。
- **图片库**：入口 = header 图片库按钮 / 空态「添加照片」（直接开文件选择器）/ sheet 内「添加照片」/ 添加磁贴 / 拖放任意位置。打开 sheet 暂停轮播与所有舞台输入（`inert`）；点照片 = 关闭 sheet + 转到中心；移除 = 立即消失 + undo toast；「恢复示例图片（k）」= 全部恢复 + toast；「减弱透明效果」在 sheet 底部；关闭后焦点回触发元素。
- **空状态**：0 张时主舞台显示 `#emptyState`（标题 + 正文 + 添加照片 +（有隐藏示例时）恢复示例图片 + 小字拖入提示）；`#btnDraw` 禁用样式可聚焦，按下 toast；`hint-bar` 隐藏；0 张时不显示 onboarding。
- **首次引导（P1）**：`N ≥ 1` 且未看过 → boot 后 900ms 气泡淡入；点「知道了」/ 首次成功抽取 / 首次进入 dragging → 写入 `luckyflow.onboard.v1="1"` 并永久关闭。
- **切后台**：停 rAF、`stopAll()`、暂停 toast 计时、缓存 `spin.t`；回来 `last=now`、不补帧，`idleNextAt=now+delay`。
- **resize / 旋转屏幕**：重算 `--card-size`、`geo`、`pitchPx`；`pos` 取整到最近中心（拖拽中保留 `pos`）；转轮中继续（`T/startPos` 不变，仅视觉参数变）。

### 8.2 中文文案全集（Copy Deck，唯一写法）

> 规则：短句、具体、不煽情、不堆感叹号；无 emoji、无 em-dash；品牌 `Lucky Flow` 与 `幸运封面` 之间用空格；同一意图只用同一个词（打开=图片库，添加=添加照片，单张=移除，整轮=清空，恢复=恢复示例图片）。

**A. 品牌与页面**

| Key | 文案 | 位置 |
| --- | --- | --- |
| brand.en / brand.zh / brand.aria | `Lucky Flow` / `幸运封面` / `Lucky Flow 幸运封面` | 品牌胶囊；`aria-label` |
| doc.title | `Lucky Flow · 幸运封面` | `<title>` |
| doc.description | `让运气帮你从照片里挑一张封面。` | `<meta name="description">` |
| tagline.en | `Let luck choose the cover.` | 仅 onboarding 小字上行 |
| loading.label | `正在打开你的图片库` | `#a11y-status`（仅 boot） |

**B. Header**

| Key | 文案 | 备注 |
| --- | --- | --- |
| header.library | `图片库` | 桌面可见文字；移动端仅图标 |
| header.library.aria | `打开图片库，当前 {n} 张照片` | `aria-haspopup="dialog"`，`aria-expanded` 同步 |
| header.library.count | `{n}`；`> 99` 显示 `99+`（`data-count` 保留真实值） | 计数徽标，`aria-hidden="true"` |
| header.sound.on / off | `音效` / `静音` | 桌面可见文字；移动端仅图标 |
| header.sound.aria | `音效` | 固定 `aria-label="音效"`，状态由 `aria-pressed` + 图标表达 |

**C. 舞台、Dock、托盘、提示**

| Key | 文案 | 备注 |
| --- | --- | --- |
| stage.aria | `幸运封面轮播，共 {n} 张照片` | `#stage` `aria-label`；`aria-roledescription="封面轮播"` |
| dock.segment.group | `抽几张` | 分段 `aria-label`；桌面可在分段左侧加 12px 小标签，移动端不加 |
| dock.segment.1 / 3 / 5 | 可见 `1 张` / `3 张` / `5 张`；`aria-label` `抽 1 张` / `抽 3 张` / `抽 5 张` | `role="radio"` |
| dock.norepeat | `不重复` | 可见文字；`aria-label="本轮不重复抽取"`；默认 `aria-checked="true"` |
| dock.norepeat.on.toast | `已开启不重复，这一轮抽过的会跳过` | 仅「托盘非空且关→开」时 info；关闭不弹 |
| dock.draw.idle | `抽取` | `aria-label` = `抽取 {C} 张封面`（C 为当前选择 1/3/5） |
| dock.draw.spinning | `抽取中`（多抽时按钮内进度 `{k}/{K}`，如 `2/3`） | `aria-label` = `正在抽取第 {k} 张，共 {K} 张，点击或按 Esc 可跳到结果` |
| dock.draw.disabled.aria | `没有可抽的图片，请先添加图片` | 0 张时；`aria-disabled="true"`，`data-state="disabled"` |
| skip.hint.single | `点一下，直接看结果` | `#skipHint`（`aria-hidden="true"`） |
| skip.hint.multi | `点一下，跳过剩下的` | 多抽且待抽 > 1 |
| tray.label | `本轮抽到` | 托盘眉标 |
| tray.aria | `本轮抽到的封面，共 {m} 张` | 托盘 `aria-label` |
| tray.item.aria | `第 {k} 张抽中的封面，点击放回中间` | 第 k 张（1 起） |
| tray.clear | `清空` | `aria-label="清空本轮抽到的封面"` |
| tray.undo.aria | `撤销清空，恢复本轮结果` | toast 操作按钮的 aria |
| hint.desktop | `← → 翻看` · `空格 抽取` · `拖动 旋转` · `点击 跳过`（4 组，`aria-hidden="true"`） | 1024-1279px：`← → 翻看 · 空格 抽取` |
| hint.mobile | `左右滑动翻看` | 移动端 hint-bar |
| onboarding.tagline / title / body / dismiss | `Let luck choose the cover.` / `把下一张封面，交给运气` / `左右拖动翻看照片，点「抽取」让它停在中间。` / `知道了`（`aria-label="关闭新手提示"`） | P1 |

**D. Sheet（图片库）**

| Key | 文案 | 备注 |
| --- | --- | --- |
| sheet.title / sheet.close | `图片库` / （图标）`aria-label="关闭图片库"` | |
| sheet.subtitle.default | u > 0：`共 {N} 张，示例 {s} 张，你添加的 {u} 张。都只存在这台电脑上，不会上传。`；u = 0：`共 {N} 张示例照片。都只存在这台电脑上，不会上传。` | `#sheetSubtitle` |
| sheet.subtitle.zero | `还没有照片。添加几张，或者恢复示例图片。` | 0 张时 |
| sheet.add / sheet.add.aria | `添加照片` / `添加照片，可一次选择多张` | 工具栏主按钮 |
| sheet.add.processing | `正在处理 {k}/{total}` | 处理中（按钮 disabled） |
| sheet.add.tile | `添加照片` + 副字 `点这里选照片，或直接拖进来`；`aria-label="添加照片，可一次选择多张，也可以把照片拖进窗口"` | 网格第一格 |
| sheet.count | 桌面 `共 {N} 张（示例 {s}，我的 {u}）`；移动 `共 {N} 张` | `#sheetCount` |
| sheet.group.samples / mine | `示例照片` + `{s}` / `我的照片` + `{u}`（u=0 不显示） | 分组标题 |
| sheet.sample.tag | `示例` | 示例磁贴左下标签 |
| sheet.item.aria.sample / user | `第 {i} 张照片，示例，点击放到中间` / `第 {i} 张照片，你添加的，点击放到中间` | `photo-hit` 的 aria |
| sheet.remove.aria | `移除第 {i} 张照片` | `photo-remove` |
| sheet.restore | `恢复示例图片（{k}）`；`aria-label="恢复 {k} 张被移除的示例图片"`；k=0 时隐藏 | 工具栏右侧 |
| sheet.hint.many | `照片有点多，慢慢挑。` | N > 50 |
| sheet.empty.title / body / restore | `图片库是空的` / `点「添加照片」，或者把照片从桌面拖进窗口。` / `恢复示例图片` | 面板内 0 张 |
| sheet.solid | `减弱透明效果` | 开关可见文字与 `aria-label`（`role="switch"`） |

**E. 空状态、拖放、Toast**

| Key | 文案 | 变体 / 时长 |
| --- | --- | --- |
| empty.title / body / add / restore | `还没有照片` / `先放几张照片进来，再让运气帮你挑一张。` / `添加照片` / `恢复示例图片（{k}）`（无隐藏示例时隐藏） | 空态；小字 `也可以把照片直接拖进窗口` |
| drop.title / body | `松手，把照片放进图片库` / `JPG、PNG、WebP、GIF、AVIF、HEIC 都可以，一次放多张也行` | 拖放遮罩 |
| toast.added.1 / n | `已添加 1 张照片` / `已添加 {n} 张照片` | success，2600 |
| toast.added.mixed | `已添加 {n} 张，{m} 张没有加进来` | info，2600 |
| toast.added.limit | `已添加 {n} 张，最多能放 300 张` | info，2600 |
| toast.duplicate.1 / n | `这张照片已经在图片库里了` / `有 {m} 张照片已经在图片库里了，没有重复添加` | info，2600 |
| toast.notimage.n | `有 {m} 个文件不是图片，没有添加` | error，4200 |
| toast.heic.n | `有 {m} 张照片这个浏览器打不开，可以先用「预览」导出成 JPG 再试` | error，4200 |
| toast.unreadable.n | `有 {m} 张照片读不出来，换一张试试` | error，4200 |
| toast.toobig.n | `有 {m} 张照片超过 50 MB，没有添加` | error，4200 |
| toast.storage.full | `这台电脑的浏览器存储满了，新照片没保存上。先移除几张旧照片再试`；部分成功时 `已保存 {added} 张，后面的没保存上：浏览器存储满了` | error，4200 |
| toast.storage.unavailable | `浏览器没开放本地存储，这次添加的照片关掉页面后会消失` | error，4200 |
| toast.limit.full | `最多能放 300 张，先移除一些再添加吧` | info，2600 |
| toast.removed | `已移除这张照片`（示例：`已移除这张示例照片`） | undo，6000；按钮 `撤销` aria `撤销移除`；live 播报 `已移除第 {i} 张照片，可以撤销` |
| toast.cleared | `已清空本轮结果` | undo，6000；按钮 `撤销` aria `撤销清空` |
| toast.restored.k | `已恢复 {k} 张示例图片` | success，2600 |
| toast.reset.exhausted | `这一轮都抽过啦，已重新开始` | info，2600 |
| toast.reset.partial | `剩下的不够抽 {effective} 张，已重新开始这一轮` | info，2600 |
| toast.clamp | `只有 {N} 张图片，这次抽 {N} 张` | info，2600 |
| toast.add.busy | `上一批还在处理，稍等一下` | info，2600 |
| toast.boot.timeout | `加载有点慢，先显示空图片库` | error，4200 |
| toast.boot.error | `图片没加载出来，先试着恢复示例图片吧。` | error，4200 |
| toast.draw.empty | `图片库是空的，先添加照片吧` | error，4200（0 张时按抽取） |
| toast.draw.none | `图片都被移走了，先去图片库加几张吧` | error，4200（旋转中图库被清空） |
| toast.action.undo | `撤销` | 唯一操作按钮文案；aria 按上文 `撤销移除` / `撤销清空` |

**Toast 合并规则（`addFiles` 返回后只出一条）**：① `storageFull > 0` → `toast.storage.full`（added>0 用部分成功文案）；② `added > 0 && limitCut > 0` → `toast.added.limit`；③ `added > 0 && 其他合计 m > 0` → `toast.added.mixed`；④ `added > 0` 且无其他 → `toast.added.(1|n)`；⑤ `added === 0`：按 `heic > unreadable > tooBig > notImage > duplicate > limitCut` 选一类出文案（duplicate 用 info，其余 error；limitCut 用 `toast.limit.full`）；⑥ 用户取消文件选择（0 个文件）→ 无任何提示。

**F. 屏幕阅读器播报（`#a11y-status` polite；错误类同时写 `#a11y-alert` assertive）**

| 时机 | 播报字符串 |
| --- | --- |
| 加载开始 / 完成 | `正在打开你的图片库` / `图片库已就绪，共 {n} 张照片`；0 张：`图片库是空的，点「添加照片」或把照片拖进窗口` |
| 手动翻页 / 拖动 / 键盘 / 点邻卡落定（去抖 250ms，自动轮播不播） | `现在居中：第 {i} 张，共 {n} 张` |
| 抽取开始 | 单抽 `正在抽 1 张`（延迟 150ms，若已跳过则不播）；多抽 `正在抽 {K} 张，第 1 张` |
| 每次落定 | 单抽 `抽到第 {i} 张，已放进结果（共 {m} 张）`；多抽 `抽到第 {i} 张，已放进结果（{k}/{K}）` |
| 多抽完成（间隔 300ms，可选） | `抽完了，共抽到 {K} 张` |
| 跳过 | `已跳过，抽到第 {i} 张，共 {K} 张` |
| 撤销移除 / 恢复示例 | `已恢复第 {i} 张照片` / `已恢复 {k} 张示例图片` |
| Sheet 打开 / 关闭 / 放回中间 | `已打开图片库，共 {n} 张照片` / `已关闭图片库` / `已放回中间：第 {i} 张，共 {n} 张` |
| 处理开始 | `正在处理 {total} 张照片` |
| 错误类 toast | 同一文案写入 `#a11y-alert` |
| toast 文案 | toast 的 `role="status"` 自带播报，`#a11y-status` 不重复写（撤销移除的较长版本除外） |

防重复：同一字符串 1s 内不重复写入；写入前先清空、下一帧再写，保证读屏感知相同文本。

### 8.3 图片库处理、文件格式与持久化

**接受类型**：`accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.gif,.avif,.heic,.heif"`，`multiple`。判定：MIME 以 `image/` 开头或在允许扩展名列表内（HEIC/AVIF 可能空 MIME）。**SVG / BMP / TIFF / ICO / PDF / 视频 / 文件夹** → `notImage`。以浏览器能否解码为准；解码失败且扩展名 `.heic/.heif` → `heic`，否则 `unreadable`。单文件 > 50 MB → `tooBig`（不读入内存）。文件夹拖动得到 0 文件 → 忽略。

**处理流程（每批，顺序逐张；同一时刻只允许一批；处理中再选/再拖 → `toast.add.busy`）**：
1. 立即隐藏 drop overlay；`data-processing="true"`；进度回调 `{done, total}`（UI 显示 `正在处理 {k}/{total}`，按钮 disabled，添加磁贴转 20px 环，reduced-motion 显示静态「处理中」）；`#a11y-status` 播报开始。
2. 过滤体积与类型 → 逐个处理；每张之间 `await new Promise(r => setTimeout(r, 0))` 让出主线程。
3. 指纹 `fp = name + "|" + size + "|" + lastModified`，与已有用户照片比较 → 命中即 `duplicate`（不读文件）。
4. 解码：`createImageBitmap(file, { imageOrientation: 'from-image' })`；失败降级 `URL.createObjectURL + Image + decode()`（`image-orientation: from-image`）。
5. 尺寸：最大边 1600，等比缩放，不放大。**直存原文件**条件：`长边 ≤ 1600 && size ≤ 900KB && type ∈ {jpeg,png,webp,gif,avif}`（保留透明与 GIF 动画）。否则画到离屏 canvas（`OffscreenCanvas` 优先，否则 `<canvas>`），有 alpha 先铺 `#0B0C10`，`toBlob('image/jpeg', 0.86)`；`toBlob` 返回 null/抛错 → 原文件 ≤ 12MB 直接存原文件，否则 `unreadable`。
6. 内容去重：最终 blob 的 64-bit FNV-1a（两个 32 位，不依赖 `crypto.subtle`）→ `contentHash`，与已有用户照片比较 → `duplicate`。用户照片与示例照片**不**互相去重。
7. 名额：总数上限 300（含示例）；超出名额的成功项 → `limitCut`（名额 0 时不写库直接 `limitCut`）。
8. 入库：IDB `put {}`；`QuotaExceededError/AbortError` → `storageFull`，停止本批后续写入（已写入保留）。
9. 生成展示用 URL：`URL.createObjectURL(finalBlob)` → `src = thumbSrc`；用同一个 blob 生成 `ambient`（64×64 居中裁剪 JPEG dataURL，0.7）、`rgb`（平均色 `"r g b"`）、`accent`（按平均色提高饱和/亮度得到的 hex，夹在暖色可读范围）与 `hue`（0–360）；canvas 被污染/失败 → `ambient = src`、`rgb = "255 190 110"`、`accent = "#FFC66D"`、`hue = 30`。全部 `try/catch`。
10. 结束：刷新内存列表 → emit `onChange` → app 更新舞台/Sheet/计数/托盘（移除已不存在的托盘项）→ toast（§8.2 合并规则）；`data-processing="false"`；IDB 打开失败时进入内存降级模式（照片仅本次会话可用），`added>0` 时 toast 用 `toast.storage.unavailable` 替代成功文案。

**IDB**：db `luckyflow`，version `1`，store `photos`，`keyPath: "id"`，无索引。记录：`{ id: "u_" + Date.now().toString(36) + "_" + random, name /* 原文件名，仅用于指纹与调试，永不显示在 UI */, blob, createdAt, size, lastModified, width, height, fingerprint, contentHash, kind: "user" }`（brief 要求的 6 个基础字段 `id/name/blob/createdAt/size/lastModified` 必须存在，其余为去重与展示所需）。示例不写入 IDB。读取时校验 `blob instanceof Blob && blob.size > 0`，坏记录跳过并删除。**撤销移除**：`LuckyLibrary.undoRemove(snapshot)` 把原记录 `put` 回 IDB 并重建 blob URL（示例则从 hidden 列表移除）。blob URL 在移除/替换时 `revokeObjectURL`。`file://` 与 `http://localhost` 存储互不相通：`启动.command` 起 `python3 -m http.server`（端口 8787 起，被占用自动 +1，`--bind 127.0.0.1`，自动 `open`）。

**持久化键**

| 位置 | Key | 值 | 缺省 | 说明 |
| --- | --- | --- | --- | --- |
| IndexedDB `luckyflow/photos` | — | 见上 | 空 | 仅用户照片 |
| localStorage | `luckyflow.sound` | `"1"` / `"0"` | `"1"` | 音效（`LuckyAudio` 读写） |
| localStorage | `luckyflow.settings.v1` | `{"count":1,"noRepeat":true}` | 同 | 分段张数、不重复开关（`app.js` 读写） |
| localStorage | `luckyflow.hiddenSamples` | JSON 数组，如 `["sample-04","sample-11"]` | `[]` | 被移除的示例 id（仅示例） |
| localStorage | `luckyflow.onboard.v1` | `"1"` | 未设置 | 首次引导已看过（P1） |
| localStorage | `luckyflow.solid.v1` | `"1"` / `"0"` | `"0"` | 应用内「减弱透明效果」 |
| memory | `undoRemoval` / `traySnapshot` | 快照 | null | 单次撤销，6s 过期；新 toast 替换即失效 |

所有 localStorage 读写 `try/catch`；不可用时静默降级（功能不坏，重载后不保留）。

**排序**：示例（manifest 顺序，过滤 hidden）在前；用户照片按 `createdAt` 降序在后。抽取池、托盘、Sheet 网格共用这个合并列表。

**移除 / 撤销 / 恢复**：移除无确认弹窗（可撤销）。点 `photo-remove` → 立即从内存、IDB 或 hidden、舞台、托盘移除；若托盘因此变空则隐藏；若当前居中卡被移除，`pos` 对齐到相邻现存照片；删到 0 张进入空态。快照 `{ photo, index, source, prevTray? }` 6s；点撤销恢复原索引位置（示例回原顺序，用户回原时间位置）与托盘快照。连续移除/清空：后一条替换前一条，前一条撤销失效。恢复示例：清空 hidden → 合并列表 → toast `已恢复 {k} 张示例图片`；没有隐藏示例时按钮隐藏/禁用。

**Sheet 打开时的随机事件**：旋转中把照片删光 → 终止旋转、清托盘对应项、进入空态 + error toast `toast.draw.none`；删掉正在转的目标 → 安全落定到相邻现存照片、取消剩余 picks、不报错。

### 8.4 边界矩阵（精选，实现逐条核对）

| # | 场景 | 处理 / 用户看到 |
| --- | --- | --- |
| 1 | 首次打开 | 20 张示例，idle，2.6s 后自动推进；首次引导（P1） |
| 2 | 0 张 | 空态卡 + dock 抽取禁用（可聚焦，按下 toast）；计数 0；背景默认暖琥珀 |
| 3 | 1 张 | 居中无邻居，无自动轮播，拖动/方向键无效；抽取 = 原位脉冲 + 光环 + chime + 进托盘；选 3/5 → clamp 提示 |
| 4 | 选 5 张，只有 2 张 | 分段仍显示 5；toast `toast.clamp`；只转 2 次；托盘 2 张 |
| 5 | 不重复开启：剩 2 张，再抽 3 张 | 开抽前清空托盘 + toast `toast.reset.partial` + 抽 3 张互不相同 |
| 6 | 不重复开启：20 张全抽过，再抽 1 张 | 开抽前清空托盘 + toast `toast.reset.exhausted` + 正常旋转 |
| 7 | 不重复关闭 | 可跨次重复；单次多抽内部仍互不相同；无提示 |
| 8 | 旋转中连点抽取 / 空格 | 只跳过当前并取消剩余；不会启动第二次抽取 |
| 9 | 旋转中打开图片库 | 先跳过（≤200ms）落定再开 Sheet |
| 10 | 旋转中切后台再回来 | 停表不补帧，从 `spin.t` 继续，无跳变 |
| 11 | 旋转中改窗口大小 | 重算几何，`pos` 连续，不中断 |
| 12 | 托盘里照片在 Sheet 被移除 | 托盘同步移除；空则隐藏；不额外 toast |
| 13 | 清空后 6s 内撤销 | 托盘与 `roundPickedIds` 原样恢复；超时后按钮消失 |
| 14 | 混合添加（2 好 + 1 pdf + 1 重复） | 入库 2；toast `已添加 2 张，2 张没有加进来` |
| 15 | 纯非图片 / 超大 / 损坏 / HEIC（Chrome） | 对应 `notImage / tooBig / unreadable / heic` toast，各带具体数量 |
| 16 | 同一张选两次 | 第二次 duplicate；提示已在图片库 |
| 17 | 已有 298 张再选 5 张 | 加 2 张，3 张计入 limitCut；toast `已添加 2 张，最多能放 300 张`；已满 300 再添加 → `toast.limit.full` |
| 18 | 大 JPG（4000×3000, 6MB） | 缩到长边 1600 JPEG 0.86，EXIF 方向已纠正，体积显著变小 |
| 19 | ≤1600px 且 ≤900KB 的 PNG/GIF | 直存原文件；GIF 保留动画；大 GIF 转静态首帧；大透明 PNG 铺 `#0B0C10` 后转 JPEG |
| 20 | 刷新后 | 用户照片、顺序、计数、设置（音效/张数/不重复/减弱透明）保持；示例按 hidden 过滤 |
| 21 | IDB 不可用 / 配额满 | 内存降级 / 保留已写项 + `toast.storage.unavailable` / `toast.storage.full`；页面不崩 |
| 22 | 拖入非文件（选文字/卡片） | 不显示 drop overlay；无变化 |
| 23 | 拖入几十个文件 | 顺序处理，进度 `正在处理 3/40`；处理中再拖 → `toast.add.busy` |
| 24 | 处理中关闭 Sheet | 面板关闭，处理继续，完成后 toast 结果 |
| 25 | 示例文件缺失 | 单个缺失静默跳过不显示裂图；全部缺失 → 空态 + `toast.boot.error` |
| 26 | WebAudio 不可用 / 自动播放拦截 | 静默，无提示；视觉正常；开关仍可切换图标 |
| 27 | 音效关闭 | 所有音不响；状态照常记录在音频日志；`__lucky.getAudioLog()` 仍可查 |
| 28 | 减弱动态 | 无自动轮播/无高速旋转/无模糊/无飞行/无回弹；抽取 160+200ms 淡入替换；chime + collect 照常 |
| 29 | 减弱透明（媒体查询或应用内开关） | 玻璃实色、无模糊、无颗粒/高光/倒影；文字清晰 |
| 30 | 增强对比 | 近黑实底、1.5px 亮边、文字近白、焦点环 3px、无颗粒/倒影 |
| 31 | 触屏误触纵向滚动 / 双击放大 | `touch-action: pan-y` + 纵向优先取消拖拽；禁用 `user-select` / `-webkit-touch-callout`；不做双击操作 |
| 32 | 快速连按方向键 | 每次重定向目标（从当前 `pos` 重算），不排队；250ms 内只播报最后一次 |
| 33 | 320px 宽 / 高度 < 640 | 卡片 `min(64vw, 248px)`；开关只留图标+圆点；hint 隐藏；无横向滚动 |
| 34 | 浏览器字体放大到 200% | 关键控件用 `min-height` + padding 撑开；dock 随内容增高；不裁文字 |

---

## 9. 文件与模块架构契约（实现者严格照此）

### 9.1 文件、加载顺序与全局

```
lucky-flow/
├── index.html
├── css/liquid-glass.css     # §2 tokens + §3 材质 + §3.9 偏好回退 + 焦点环 + 颗粒 + @property 等
├── css/app.css              # §4 布局 + 组件样式 + 过渡/关键帧 + 响应式断点
├── js/library.js            # window.LuckyLibrary（IIFE；无依赖）
├── js/audio.js              # window.LuckyAudio（IIFE；无依赖）
├── js/app.js                # 交互引擎 + window.__lucky（依赖前两者；DOMContentLoaded 后启动）
├── assets/samples/manifest.js   # window.LUCKY_SAMPLES（已存在，不改）
├── assets/samples/sample-01..20.jpg + CREDITS.md（已存在，不改）
├── 启动.command              # 已存在：python3 http.server 8787+，自动打开浏览器
└── docs/                    # 设计文档（本文件 = SSOT）
```

- `index.html` 的 `<head>`：`<meta charset="utf-8">`、`<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`、`<title>Lucky Flow · 幸运封面</title>`、description、`<link rel="stylesheet" href="css/liquid-glass.css">`、`<link rel="stylesheet" href="css/app.css">`。`<html lang="zh-CN">`。
- `<body>` 末尾**按此顺序**：
  ```html
  <script defer src="assets/samples/manifest.js"></script>
  <script defer src="js/library.js"></script>
  <script defer src="js/audio.js"></script>
  <script defer src="js/app.js"></script>
  ```
- **禁止**：`type="module"`、`import/export`、顶层 `await`、`fetch()` 读本地 JSON、`new Worker`（file:// 受限）、任何外链（字体/CSS/JS/图片/音频）、任何 `.mp3/.wav/.ogg`。图标全部内联 `<svg>`；颗粒为 CSS 内联 data URI。
- 全局：`window.LUCKY_SAMPLES`（manifest 提供）、`window.LuckyLibrary`、`window.LuckyAudio`、`window.__lucky`。`app.js` 末尾可选挂 `window.LuckyFlow = { Library: window.LuckyLibrary, Audio: window.LuckyAudio, App: { version: '1.0' } }`。
- 所有动态文本用 `textContent`；禁止把文件名/用户输入拼进 `innerHTML`。

### 9.2 DOM 契约：`id`、`data-testid`、状态属性

**初始 DOM 必须存在的 `data-testid`（即使 `hidden`）**：

| testid | 元素 / id | 关键属性与说明 |
| --- | --- | --- |
| `header` | `<header id="header" class="header">` | 透明 flex 容器，不承载玻璃 |
| `brand` | `#brand.glass.glass--pill` | `aria-label="Lucky Flow 幸运封面"`，`pointer-events: none`，不可聚焦 |
| `library-button` | `#btnLibrary.lg-btn`（在 `#headerActions.glass.glass--pill` 内） | `aria-haspopup="dialog"` `aria-controls="sheetLibrary"` `aria-expanded` `aria-label="打开图片库，当前 {n} 张照片"`；图标 + `.pill-btn__label`「图片库」+ `library-count` |
| `library-count` | `#libraryCount` | 纯数字文本（>99 → `99+`），`data-count="{n}"`，`aria-hidden="true"` |
| `sound-toggle` | `#btnSound.lg-btn` | `aria-pressed="true\|false"`，`aria-label="音效"`，`data-state="on\|off"`；两个 SVG 用 CSS 按 `aria-pressed` 切换，可见文字「音效/静音」 |
| `stage` | `<main id="stage" class="stage" tabindex="0">` | `role="region"` `aria-roledescription="封面轮播"` `aria-label="幸运封面轮播，共 {n} 张照片"` `data-count="{n}"` `data-halo` |
| `loader` | `#loader` | boot 骨架；就绪后 `hidden` |
| `center-card` | 当前居中 `.cf-card`（动态迁移） | `data-center="true"` `data-photo-id` `data-index`；同一时刻 0 或 1 个 |
| `carousel-card` | 其余 `.cf-card` | `data-center="false"`；共 9 个槽 |
| `empty-state` | `#emptyState` | `hidden` 默认；含 `empty-add`、`empty-restore` |
| `empty-add` / `empty-restore` | `#btnEmptyAdd` / `#btnEmptyRestore` | 主按钮「添加照片」/ 次按钮「恢复示例图片（k）」 |
| `skip-hint` | `#skipHint` | `aria-hidden="true"`，`hidden` 默认，`data-mode="single\|multi"` |
| `result-tray` | `#trayDock.glass.glass--tray` | `aria-label="本轮抽到的封面，共 {m} 张"`，`data-count="{m}"`，`data-empty="true\|false"`；空时 `visibility: hidden; opacity: 0; aria-hidden="true"`（不放 `hidden` 属性，保留过渡与可查询） |
| `tray-clear` | `#btnClearTray.lg-btn` | `aria-label="清空本轮抽到的封面"`；可见 `trash` 图标 + 「清空」 |
| `tray-item` | `.tray-chip`（动态） | `data-photo-id` `data-order="{k}"`；`aria-label="第 {k} 张抽中的封面，点击放回中间"` |
| `draw-button` | `#btnDraw.draw-btn` | `data-state="idle\|spinning\|disabled"`，`data-mode="idle\|spinning\|landing\|collecting\|disabled"`，`data-progress="{k}/{K}"`；`aria-label` 见 §8.2；`aria-disabled="true"` 于 spinning / disabled |
| `count-segmented` | `#segCount` | `role="radiogroup"` `aria-label="抽几张"` `data-value="1\|3\|5"`；内含 `.seg__thumb` + 3 个按钮 |
| `count-option-1` / `count-option-3` / `count-option-5` | `#segCount > button[data-count]` | `role="radio"` `aria-checked` `aria-label="抽 {n} 张"` `tabindex` 仅选中项为 0；spinning 时 `aria-disabled="true"` |
| `norepeat-toggle` | `#toggleNoRepeat.switch` | `role="switch"` `aria-checked` `data-state="on\|off"` `aria-label="本轮不重复抽取"`；spinning 时 `aria-disabled="true"` |
| `hint-bar` | `#hintBar` | `aria-hidden="true"`，`data-mode="desktop\|compact\|mobile"` |
| `onboarding-hint` / `onboarding-dismiss` | `#onboarding` / `#btnOnboardDismiss` | P1；`hidden` 默认 |
| `library-sheet` | `#sheetLibrary`（`role="dialog" aria-modal="true" aria-labelledby="sheetTitle" aria-describedby="sheetSubtitle"`） | `hidden` 于关闭时；内部含 `#sheetScrim` 与 `#sheetPanel.glass.glass--sheet` |
| `sheet-scrim` | `#sheetScrim` | 点击关闭（mousedown 与 click 都在遮罩上才算） |
| `sheet-close` | `#btnSheetClose.lg-btn` | `aria-label="关闭图片库"` |
| `sheet-title` / `sheet-subtitle` | `#sheetTitle` / `#sheetSubtitle` | h2「图片库」/ 副标题 |
| `sheet-add-button` | `#btnSheetAdd` | `data-state="idle\|processing"`，处理中 `disabled` |
| `sheet-count` | `#sheetCount` | 计数文本 |
| `restore-samples` | `#btnRestoreSamples.btn-solid` | k=0 时 `hidden`；`aria-label="恢复 {k} 张被移除的示例图片"` |
| `photo-grid` | `#photoGrid[role="list"]` | `data-count="{n}"`；0 张时 `hidden`；由 `library.js` 或 `app.js` 渲染（约定：`app.js` 渲染，数据来自 `getAll()`） |
| `add-tile` | `#addTile` | 网格第一格按钮；触发 `#addPhotosInput` |
| `photo-item` | `.photo-item[role="listitem"]`（动态） | `data-photo-id` `data-source="sample\|user"` `data-index`；内含 `photo-hit` 与 `photo-remove`（兄弟，不嵌套） |
| `photo-hit` / `photo-remove` | `.photo-item__hit` / `.photo-item__remove`（动态） | `aria-label` 见 §8.2；移除按钮 `data-photo-id` |
| `sheet-empty` | `#sheetEmpty` | 0 张时显示；含 `sheet-empty-add`、`sheet-empty-restore` |
| `sheet-hint-many` | `#sheetHintMany` | N > 50 显示 |
| `solid-toggle` | `#toggleSolid` | `role="switch"` `aria-checked`；可见文字「减弱透明效果」；系统媒体查询为真时 `aria-checked="true"` 且 `disabled` |
| `add-photos-input` | `#addPhotosInput` | `type="file" multiple accept=...`，`tabindex="-1" aria-hidden="true"`，视觉隐藏但保留 DOM；每次选完 `value = ""` |
| `toast` | `#toast`（在 `#toastRegion` 内） | 常驻单实例，`role="status" aria-live="polite" aria-atomic="true"`，`data-variant="success\|info\|error\|undo"`，`data-visible="true\|false"`，`data-toast-id`；不可见时 `visibility: hidden`；内含 `.toast__msg` 与可选 `toast-action` |
| `toast-action` | `#toastAction`（有操作时出现） | `data-action="undo-remove\|undo-clear"`，可见「撤销」 |
| `drop-overlay` / `drop-title` | `#dropOverlay` / `#dropTitle` | `aria-hidden="true"`，`hidden` 默认，`data-active="true\|false"`；`pointer-events: none` |
| `a11y-status` / `a11y-alert` | `#a11yStatus` / `#a11yAlert` | `class="sr-only"`；`role="status" aria-live="polite" aria-atomic="true"` / `role="alert" aria-live="assertive" aria-atomic="true"` |

**关键 `id`（非 testid，但 JS/CSS 契约）**：`#app`、`#ambient`（`.ambient__layer[data-layer="a"]`、`[data-layer="b"]`、`.ambient__glow`）、`#grain`、`#vignette`、`#header`、`#brand`、`#headerActions`、`#btnLibrary`、`#libraryCount`、`#btnSound`、`#stage`、`#carousel`、`#halo`、`#emptyState`、`#skipHint`、`#loader`、`#flyLayer`、`#trayDock`、`#trayTitle`、`#trayList`、`#btnClearTray`、`#dock`、`#segCount`、`#toggleNoRepeat`、`#btnDraw`、`#hintBar`、`#onboarding`、`#btnOnboardDismiss`、`#sheetLibrary`、`#sheetScrim`、`#sheetPanel`、`#sheetTitle`、`#sheetSubtitle`、`#btnSheetClose`、`#btnSheetAdd`、`#sheetCount`、`#btnRestoreSamples`、`#sheetBody`、`#sheetHintMany`、`#photoGrid`、`#sheetEmpty`、`#toggleSolid`、`#addPhotosInput`、`#toastRegion`、`#toast`、`#toastAction`、`#dropOverlay`、`#dropTitle`、`#a11yStatus`、`#a11yAlert`。

**池化卡片结构（`app.js` 建 9 个）**：
```html
<article class="cf-card" data-slot="0..8" data-visible="0" data-center="false" data-near="false" data-testid="carousel-card" aria-hidden="true">
  <div class="cf-card__media">
    <img class="cf-card__img" alt="" draggable="false" decoding="async">
    <div class="cf-card__gloss" aria-hidden="true"></div>
    <div class="cf-card__sheen" aria-hidden="true"></div>
  </div>
  <div class="cf-card__reflection" aria-hidden="true"><img alt="" draggable="false"></div>
</article>
```

**`<body>` 骨架顺序**（DOM 顺序即 Tab 顺序）：`#ambient` → `#grain` → `#vignette` → `#header` → `#stage`（含 `#loader`、`#carousel`、`#halo`、`#emptyState`、`#skipHint`）→ `#flyLayer` → `#trayDock` → `#dock` → `#hintBar` → `#onboarding` → `#sheetLibrary`（含 `#sheetScrim`、`#sheetPanel`）→ `#addPhotosInput` → `#toastRegion` → `#dropOverlay` → `#a11yStatus` → `#a11yAlert` → 4 个 `<script defer>`。

Tab 顺序：`#stage` → `#btnLibrary` → `#btnSound` → 分段（1 个停靠点，内部 roving）→ `#toggleNoRepeat` → `#btnDraw` → `#trayList` 内各 chip → `#btnClearTray` →（空态时）`#btnEmptyAdd` → `#btnEmptyRestore` → `#btnOnboardDismiss` → toast 操作按钮。Sheet 打开时焦点陷阱：`#btnSheetClose` → `#btnSheetAdd` → `#btnRestoreSamples`（可见时）→ `#addTile` → 每张 `photo-hit` → `photo-remove` → `#toggleSolid` →（toast 操作按钮）→ 回到 `#btnSheetClose`。

### 9.3 `window.LuckyLibrary`（`js/library.js`）

```js
window.LuckyLibrary = {
  async init(),                    // 幂等；→ photo[]。读 localStorage(sound 不归它，读 settings/hidden)、打开 IDB（失败→内存模式）、
                                   // 合并示例+用户、预载/解码、计算 ambient/rgb/accent/hue。1200ms 超时由 app.js 兜底。
  getAll(),                        // → photo[] 同步（示例在前按 manifest 顺序且过滤 hidden；用户按 createdAt 降序在后）
  getById(id),                     // → photo | null
  async addFiles(fileList),        // 接受 FileList | File[] → { added, skipped, errors:{ notImage, tooBig, duplicate, heic, unreadable, limitCut, storageFull } }
                                   // added=入库成功数；skipped=上述 errors 计数之和；规则与流程见 §8.3；处理中再次调用→立即返回 {added:0, errors:{busy:1}} 且不弹 toast（app.js 负责 toast.add.busy）
  async remove(id),                // → snapshot { photo, index, source:'sample'|'user', record? } | null；立即生效；示例→写 hidden；用户→IDB delete + revoke URL
  async undoRemove(snapshot),      // → boolean；示例：从 hidden 移除并回原 index；用户：put 回 IDB 并重建 URL、插回 index
  async restoreSamples(),          // → number（实际恢复张数）；清空 hidden
  getHiddenSampleIds(),            // → string[]
  onChange(cb),                    // cb({ type:'init'|'add'|'remove'|'undo'|'restore', photos, hiddenSampleIds }) → 返回取消订阅函数
  onProgress(cb),                  // cb({ done, total }) → 返回取消订阅函数
  isProcessing(),                  // → boolean
  storageMode(),                   // → 'idb' | 'memory'
  PHOTO_LIMIT: 300
};
```

**photo 对象（`getAll()` 返回，app.js 直接消费）**：

| 字段 | 类型 | 示例 | 用户照片 |
| --- | --- | --- | --- |
| `id` | string | `"sample-01"` | `"u_m1a2b3_x7k2"` |
| `name` | string | 标题，如 `"雪岭初晴"` | `"我的照片"`（永不渲染原文件名） |
| `src` | string | `"assets/samples/sample-01.jpg"` | blob URL |
| `thumbSrc` | string | = `src` | = `src`（v1 不额外生成缩略图） |
| `ambient` | string | 64×64 居中裁剪 JPEG data URL（失败=`src`） | 同 |
| `accent` | string | hex，如 `"#E8B56A"`（失败 `#FFC66D`） | 同 |
| `rgb` | string | `"r g b"`（失败 `"255 190 110"`） | 同 |
| `hue` | number | 0–360（由 accent 计算；失败 30） | 同 |
| `isSample` | boolean | `true` | `false` |
| `title` / `alt` | string? | 来自 manifest | 无；UI 用序号 |
| `width` / `height` / `createdAt` | number? | 900 / 900 / — | 压缩后尺寸 / 时间戳 |

`ambient/rgb/accent/hue` 计算：把图片画到 64×64 canvas（居中裁剪），读像素（`try/catch`，`file://` 下被污染则走失败回退）；平均色 `rgb`；`accent` = 平均色提亮/增饱和到 HSL 亮度 62–72%、饱和 55–75%（夹在可读范围）；`hue` = 平均色 HSL 色相；`ambient` = 同 canvas `toDataURL('image/jpeg', 0.7)`。**预计算不必落盘**：20 张示例在 `init()` 时并行计算（每次 `await img.decode()` 后同步画，单张 < 2ms），用户照片入库时计算一次并缓存在 photo 对象上（重载后从 blob URL 重新计算）。

**`onChange` 触发时机**：`init()` 完成、`addFiles` 结束、`remove`、`undoRemove`、`restoreSamples`。`app.js` 的响应：刷新照片池、若 `N===0` 进入空态、否则保持/对齐 `pos`（`pos = mod(Math.round(pos), N)`）、刷新 Sheet 网格、计数徽标、托盘（移除已不存在的 id）、设置 `#stage` aria-label。

### 9.4 `window.__lucky`（QA / 调试钩子，`js/app.js` 暴露，始终开启）

```js
window.__lucky = {
  version: '1.0',
  // —— 状态（只返回可 JSON 序列化的纯数据）——
  getState(),   // → {
                //   state: 'boot'|'idle'|'autoAdvance'|'dragging'|'settling'|'spinning'|'landing'|'collecting',
                //   index: number,                  // 当前居中照片索引 mod(pos, N)（N=0 时为 -1）
                //   pos: number,
                //   picked: string[],               // 托盘里的照片 id，按抽中顺序
                //   count: 1|3|5,                   // 用户选择（分段值）
                //   noRepeat: boolean,
                //   canRepeat: boolean,             // = !noRepeat || picked.length === 0 || (librarySize - picked.length) >= Math.min(count, librarySize)
                //   librarySize: number,
                //   autoRotatePaused: boolean,      // = isIdlePaused()
                //   reducedMotion: boolean, solid: boolean, contrast: boolean, lite: boolean,
                //   sheetOpen: boolean, dropActive: boolean, processing: boolean, soundOn: boolean,
                //   spin: null | { phase:'accel'|'cruise'|'decel'|'skip'|'reduced', t, duration, target, progress, speed, travel, skipped },
                //   draw: null | { count, effective, done, picks:[photoId...], j, skipped },
                //   idleNextInMs: number | null,
                // }
  getAudioLog(),        // → 最近 200 条 { t, name, args }
  getCardTransforms(),  // → [{ slot, photoId, visible, center, d, x, rot, scale, z, opacity, zIndex }]（9 项，按上次写入值）
  // —— 动作（与用户操作等价）——
  draw(n?),             // 同按抽取；n 可临时覆盖张数（不写入设置）
  skipSpin(),           // 同跳过；非 spinning 时 no-op
  forceSettle(),        // 立即完成当前生命周期（spinning→落定当前目标并取消剩余；landing→立即 collect；collecting→立即插入 chip 并清理），回到 idle；同步执行，保留 chime/collect 音效日志
  next(), prev(),       // 同方向键
  goTo(index, opts?),   // 把指定索引转到中心；opts { instant: true } 直接对齐
  setDrawCount(n), setNoRepeat(on), setSound(on), toggleSound(),
  openLibrary(), closeLibrary(), clearTray(), restoreSamples(),
  // —— 测试底座 ——
  setRandom(fn),        // fn: () => [0,1)；返回旧 fn（重置：setRandom(null)）
  setReducedMotion(bool|null), setLite(bool|null),   // null = 跟随系统/自动
  on(event, cb), off(event, cb),
  // events: 'statechange'{from,to} 'spinstart'{j,target,T,D,V,first} 'spinend'{j,target,skipped,duration}
  //         'land'{j,index} 'collect'{j,index} 'drawcomplete'{picks,totalMs} 'roundreset'{kind}
  //         'toast'{text,variant} 'sheetopen' 'sheetclose' 'settle'{index} 'import'{added,skipped}
};
```

- QA 断言示例：`__lucky.getState().state` 与 `body.dataset.state` 一致；`getState().index` 等于本次 `land` 事件的 `index`；`getState().picked` 等于 `#trayList .tray-chip` 的 `data-photo-id` 序列。
- 确定性：N=20，`pos=0`，`rng()` 恒返回 `0` → 首个 target=索引 0 → `T=12`，first 档 `D=2.19s`；target=索引 5 → `T=25`，`V=14.0`，`tC=0.997s`，`D=3.117s`。

---

## 10. 验收清单（合并版；[P0] 必须通过，[P1] 应当通过）

### A. 启动、离线与文件

1. [P0] 双击 `启动.command` 打开 `http://localhost:<port>/`，2 秒内出现 20 张示例的 3D 轮播，控制台零报错。
2. [P0] 断网刷新一切正常；Network 面板没有任何外部域名请求。
3. [P0] 直接 `file://` 打开 `index.html` 同样可用（无 ES module / fetch JSON / CORS 资源）。
4. [P0] 无构建步骤、无 `node_modules`、无 CDN；`js/ css/` 只含约定的 5 个文件 + 已存在的 `manifest.js`。
5. [P0] 四个 JS 文件均为经典脚本 IIFE；`window.LuckyLibrary / LuckyAudio / __lucky / LUCKY_SAMPLES` 均存在。

### B. 轮播与手动操作

6. [P0] 1440×900：同时可见 7 张；中心卡 340px 正面；左邻 rotateY +48.4°、右邻 −48.4°，scale 0.85，z −62，透明度 0.90；±2/±3 更斜更小更暗；中心卡压住邻卡内缘。
7. [P0] 390×844：可见 5 张；中心卡 265px；±1/±2 只露窄边；header/dock/托盘/提示不重叠、不溢出；无横向滚动。
8. [P0] 每张卡有 1.5px 渐变边缘光、顶部高光、底部内阴影、双层投影；中心卡有 `--photo-accent` 辉光；中心卡下方有镜像倒影（0.30/0.22），旋转中隐藏。
9. [P0] 空闲：首次 2.6s 后、其后每 3.2s 推进一张（1000ms `--ease-in-out`；抽后 4.2s 恢复）；悬停舞台/header/dock/托盘暂停；移出恢复；Sheet 打开暂停；拖动暂停；减弱动态下完全停用。
10. [P0] 指针拖动 1:1 跟手（不滞后不跳跃）；快速甩动按投影（DR 0.997，±4.65 卡）滑多张并轻微过冲吸附；慢速松手临界阻尼吸到最近一张，无过冲。
11. [P0] 点击任意可见侧卡，该卡弹簧转到中心；点击中心卡轻微回弹、不换图。
12. [P0] 键盘 ←/→ 切换居中卡；焦点在分段内时 ←/→ 只切张数；长按连按不卡死、不排队。
13. [P0] 背景只在**落定**时 900ms 交叉淡化到新居中图；快速连翻/转轮期间不频闪。
14. [P0] 水平滚轮/触控板双指滑动可浏览，140ms 后吸附；竖向滚动不拦截。

### C. 抽取与结果

15. [P0] 点击「抽取」：加速（620ms）→ 巡航 → 三次方减速（1500ms），单抽首次 2.19–3.27s、8 秒内再抽 1.79–2.72s；随机目标精确停在中心；`pos` 为整数。
16. [P0] 旋转中卡片有速度驱动模糊（中心峰值 ≤6px，`|speed|<2.5` 归零）与舞台光带；背景 0 次更换。
17. [P0] 落定帧同帧：chime + 光环（0→120ms 亮起，280→530ms 淡出）+ 回弹（峰值 1.078 @85ms，0.990 @354ms，620ms 结束）+ 扫光（40→560ms）；`__lucky.getAudioLog()` 中 `land` 与 `land` 事件同帧。
18. [P0] +180ms clone 飞向托盘（360ms），+540ms chip 插入（同帧 collect 音），+560ms 下一张或回 idle，+620ms 清理；托盘标签「本轮抽到」、序号 1,2,3… 正确、追加不覆盖。
19. [P0] 选 3/5 张：依次旋转，进度 `1/3..3/3`；开启不重复时互不相同。
20. [P0] 旋转中点击舞台 / 抽取按钮 / 空格 / Enter / Esc：≤200ms 落定当前张并**取消剩余**；托盘只含已落定的；按钮恢复「抽取」；无悬挂定时器；不弹 toast。
21. [P0] 旋转中连点抽取不会启动第二次；分段与开关不响应（`aria-disabled`）；音效按钮仍生效。
22. [P0] 「不重复」默认开启；一轮内不重复；开抽前剩余不足（含 0）→ 清空旧托盘 + 对应 toast + 正常抽满；关闭后允许跨次重复、单次多抽仍不重复。
23. [P0] 2 张选 5：只抽 2 次，toast「只有 2 张图片，这次抽 2 张」，分段仍显示 5。
24. [P0] 1 张：无邻居、无自动轮播、拖动/方向键无效；抽取＝原位脉冲 + 光环 + 铃音 + 进托盘。
25. [P0] 0 张点抽取：error toast + error 音，不进入旋转。
26. [P0] 「清空」立即隐藏托盘 + undo toast（6s）；撤销恢复全部 chip 与不重复记录；超时/被新 toast 替换后撤销失效；点 chip 把它转回中心。
27. [P0] 跳过后 `__lucky.getState().picked` 只含已落定的张；`forceSettle()` 使其立即回到 `idle` 且托盘完整。

### D. 图片库

28. [P0] 入口：header 图片库按钮、空态「添加照片」、Sheet 工具栏/添加磁贴、窗口任意位置拖放；旋转中点图片库 = 先跳过再打开。
29. [P0] 桌面居中 760px 浮层（5 列网格），移动底部抽屉（88dvh，28px 顶圆角，3 列）；进出场 420ms `--ease-drawer` / 260ms `--ease-exit` 对称；遮罩纯压暗无模糊。
30. [P0] 初始：添加磁贴 + 「示例照片」分组 20 张（左下「示例」小标）+ 副标题/计数正确；「恢复示例图片」隐藏。
31. [P0] 选 1 张/5 张 JPG：按钮显示「正在处理 k/N」；完成后进「我的照片」分组最前、计数 +1、可立即抽到；toast 正确。
32. [P0] 4000×3000 6MB JPG → 入库 blob ≤1600px、`image/jpeg`、方向正确、体积变小；≤1600px 且 ≤900KB 的 PNG/GIF 直存（GIF 仍动）；大透明 PNG 转 JPEG 无白边。
33. [P0] 重复添加同一张 → duplicate 不新增；.txt/.pdf → notImage；混合批次合并提示且好图入库；HEIC 解码失败给出「用预览导出」提示；>50MB → tooBig；损坏图 → unreadable。
34. [P0] 刷新（http 与 file 各一次）：用户照片、顺序、计数、设置（音效/张数/不重复/减弱透明）保持。
35. [P0] 移除：无确认、磁贴 140ms 消失、toast「已移除这张照片」+ 撤销（6s）；撤销恢复原位置；示例移除后「恢复示例图片（k）」出现并可一键恢复 + toast。
36. [P0] 移除到 0：Sheet 内空态 + 主舞台空态 + 抽取禁用 + 计数 0；「恢复示例图片」可救回。
37. [P0] 拖入文件：drop overlay 出现（文案正确、无全屏 backdrop-filter）；松手处理；拖出/非 Files 不显示；Sheet 打开时拖放同样生效；处理中再拖 → 「上一批还在处理，稍等一下」。
38. [P0] 300 张上限：已有 298 加 5 → 加 2 张 + 「已添加 2 张，最多能放 300 张」；已满再添加 → 提示上限。
39. [P1] IDB 不可用 → 内存降级 + 一致性提示；QuotaExceeded → 保留已保存项 + 存储满提示；页面不崩。
40. [P1] 60+ 张网格流畅，200+ 张轮播仍 ≥55fps。

### E. 文案、视觉与材质

41. [P0] 所有可见文案、toast、`aria-label` 与 §8.2 逐字一致；无 emoji、无 em-dash、无英文占位、无 TODO。
42. [P0] 暗色电影感：背景是当前中心图的 36px 虚化 + 上/下压暗 + 暗角 + 静态颗粒；颗粒不拦点击。
43. [P0] header 为两枚薄玻璃胶囊；dock/托盘为中厚玻璃；sheet 为最厚玻璃；每块玻璃有渐变边缘光、顶线高光、底焦散、指针镜面高光跟随、悬停提亮。
44. [P0] 静止时 `backdrop-filter` 元素 ≤4（不含临时 toast/sheet）；卡片、网格、dock 内按钮、sheet 内按钮零 `backdrop-filter`；无玻璃叠玻璃。
45. [P0] 全站唯一强调色暖琥珀：抽取按钮（琥珀着色、暖投影、悬停扫光一次）、开关开启态、命中光晕/辉光；冷蓝只出现在焦点环。
46. [P0] 图标全部内联 SVG（1.75 描边，删除小叉 2.1），无第三方图标/字体；字体栈以 `-apple-system / SF Pro / PingFang SC` 打头；数字用 rounded 等宽。
47. [P0] 主按钮文字对比度 ≥ 7:1；玻璃上正文 ≥ 4.5:1（在最亮与最暗示例图上抽查）；toast 在 sheet 之上可见（在图片库里移除照片时能看到撤销）。
48. [P1] 1440×900 与 390×844 截图与 §4 布局一致（偏差 ≤ 16px）；320×568 无溢出；按钮单行不换行。
49. [P1] 首次引导（P1）只在 `N ≥ 1` 且未看过时出现一次；「知道了」/首次抽取/首次拖动后永久消失。

### F. 音效

50. [P0] 首次手势后音效可用；抽取有起转 whoosh、过卡 tick（≥28ms 间隔）、降速 whoosh、落定 chime、入托盘 collect；拖拽吸附一次轻 snap；不刺耳。
51. [P0] 音效开关：图标、可见文字（音效/静音）、`aria-pressed` 同步；刷新保持（`luckyflow.sound`）；关闭后零声音；无任何音频文件。
52. [P0] `LuckyAudio` 全部 API 存在且被静音/未解锁时安全 no-op；`getAudioLog()` 在静音时仍记录调用。

### G. 键盘与无障碍

53. [P0] Tab 顺序按 §9.2；每个可交互元素有可见两色焦点环（冷蓝 + 深色外环），亮图背景上可见；聚焦 `#stage` 时中心卡有焦点环。
54. [P0] Sheet 打开：焦点移入 `#btnSheetClose`；Tab/Shift+Tab 在面板内循环（含 toast 操作按钮）；Esc/遮罩/关闭按钮关闭后焦点回到触发元素；主视图 `inert`。
55. [P0] Space/Enter 在 stage/body 上抽取、旋转中跳过；在按钮上触发按钮自身；Esc 优先级 = toast → sheet → skip。
56. [P0] `#a11y-status` / `#a11y-alert` 播报按 §8.2-F；自动轮播不播报；错误 toast 同时写 alert；同一字符串 1s 内不重复。
57. [P0] 分段 role/aria-checked/roving tabindex 正确；开关 `aria-checked` + `data-state` 正确；`#stage` 为 `role="region"` + `aria-roledescription`；`library-count` >99 显示 `99+` 而 `data-count` 为真实值。
58. [P1] 纯键盘完成：翻看 → 抽取 → 跳过 → 打开图片库 → 移除/撤销/恢复 → 关闭 → 清空托盘 → 撤销清空。

### H. 响应式、降级与性能

59. [P0] 320×568 / 390×844 / 768×1024 / 1024×768 / 1440×900 / 1920×1080 六档无重叠、无横向滚动、无裁切。
60. [P0] `prefers-reduced-motion: reduce`：无自动轮播、无高速旋转/模糊/飞行/回弹/扫光；抽取 640ms/张 淡入替换；chime + collect 正常；拖拽 1:1 但松手直接吸附；Sheet/toast 只做 opacity。
61. [P0] `prefers-reduced-transparency: reduce` 或应用内「减弱透明效果」开启：所有玻璃变 `#131318` 实色、`backdrop-filter: none`、无颗粒/高光/倒影/背景模糊；开关刷新保持；系统开启时开关置为开启且 disabled。
62. [P0] `prefers-contrast: more`：近黑实底、1.5px 亮边、文字近白、焦点环 3px、无颗粒/倒影/背景模糊。
63. [P0] 减弱动态 / 减弱透明 / 增强对比通过 `matchMedia` 实时切换，无需刷新。
64. [P1] 性能：1440×900 空闲与旋转 ≥55fps（无长任务 >50ms）；模拟移动 4× CPU 降速 ≥45fps；旋转期间只写卡片 `transform/opacity/filter`，不触发布局；无 blob URL 泄漏（移除后 revoke）；200 张时仍可用。
65. [P1] `html.is-lite` 生效时：池可见 ≤7/5、倒影隐藏、模糊 ×0.55、光带隐藏、tick 间隔 ≥36ms；核心反馈（chime/halo/chip）保留。

---

## 11. 风险与留给实现的提醒

| # | 风险 | 缓解 / 备注 |
| --- | --- | --- |
| 1 | `file://` 下 canvas 读取像素可能被判跨源污染 | `ambient/rgb/accent/hue` 计算全部 `try/catch`；失败回退默认暖琥珀，不影响任何功能；http 下正常 |
| 2 | 亮白照片导致玻璃文字对比不足 | 提高 `#ambient::after` 顶部/底部压暗 alpha（已给 0.74/0.82），或提高 `--glass-chrome-top/bot` +0.05；不要给文字加 glow |
| 3 | Safari 不支持 `prefers-reduced-transparency` | 应用内「减弱透明效果」开关（§4.3）；用户主浏览器若为 Safari，该开关是唯一途径 |
| 4 | HEIC 在 Chrome/Edge 多数环境无法解码 | 归入 `heic` 类，文案给出「用预览导出成 JPG」路径；不引入 wasm 解码器 |
| 5 | `file://` 与 `http://localhost` 存储互不相通 | 主推 `启动.command`（README 可注明二者独立）；UI 不提示 |
| 6 | 单 toast 单撤销：连续移除只能撤销最近一次 | 有意取舍（安静、不遮挡舞台、读屏不吵）；文案与 live 区已一致 |
| 7 | 移动端每帧 `filter: blur()` + 玻璃 `backdrop-filter` 可能掉帧 | 模糊上限 6px、运动模糊用 `is-lite` 自动减半；旋转中倒影隐藏；若仍掉帧可把移动端模糊上限降到 4px（`@media (max-width: 899px)` 内覆盖 `spinBlur` 的 6.0→4.0，不改变其他逻辑） |
| 8 | 300 张照片的内存（解码后位图） | `getAll()` 只保留 blob URL + 小 ambient；卡片仅 9 槽复用；Sheet 网格 `loading="lazy" decoding="async"` + `content-visibility: auto` |
| 9 | GIF 压缩为静态首帧 | 大 GIF（>900KB 或 >1600px）转 JPEG 首帧；小 GIF 直存保动画；不额外提示 |
| 10 | 旋转中删除照片 / 清空图库 | 按 §8.3 末段处理：目标消失 → 落定到相邻现存照片并取消剩余；0 张 → 终止 + 空态 + `toast.draw.none` |
| 11 | 减弱动态与实时切换 | `mqMotion` 变化时：若正在 spinning 立即 `skipSpin()`；关闭自动轮播计时；不改设置 |
| 12 | `canRepeat` / `planDraw` 的边界 | 先 clamp（`effective = min(C, N)`）再判 noRepeat 重置，保证「N < C 时永不触发重置」；`planDraw` 是唯一决策入口，`__lucky.getState()` 直接读其结果 |
| 13 | Onboarding、字母快捷键（`1/3/5/M`）、`corner-shape` | 均为 P1 / 可选增强；**不得**为它们牺牲 P0 项；`corner-shape` 必须包在 `@supports (corner-shape: squircle)` 内 |
| 14 | 示例图仅作演示（Lorem Picsum / Unsplash License） | 保留 `assets/samples/CREDITS.md`；不夹带用户个人照片；用户之后通过图片库添加或替换自己的照片 |

文档结束。实现顺序建议：① `index.html` 骨架 + testid 齐全 → ② `liquid-glass.css`（tokens/玻璃/偏好）→ ③ `app.css`（布局/卡片/dock/tray/sheet）→ ④ `library.js` → ⑤ `app.js` 静态扇面（§5.3 核对表）→ rAF 循环与 idle → 转轮/跳过/落定/多抽 → 拖拽/键盘 → 音效接入 → 微交互 → 偏好与 `__lucky` → ⑥ 按 §10 逐项验收并截图留档（1440×900 与 390×844 的首屏、旋转中、图片库、空态）。

