# Lucky Flow 「幸运封面」· 设计、文案与交互规格（design-ux）

Status: v1.0 契约文档。UX 行为、中文文案、状态、验收与 `data-testid` 以本文为准；视觉 token/材质见 `docs/design-apple-liquid-glass.md`，动效几何与时间轴见 `docs/design-motion.md`。三份文档冲突时的裁决见 §0.1。
Owner: product designer / UX writer。
Related files: `docs/design-apple-liquid-glass.md`、`docs/design-motion.md`、`js/library.js`、`js/audio.js`、`js/app.js`、`css/liquid-glass.css`、`css/app.css`。

---

## 0. 设计读法（Design Read）与取舍

**一句话读法**：这是给一位不会编程的 19 岁中国用户做的「本地抽签玩具 + 照片展示台」，语言是暗色电影感 + Apple Liquid Glass（iOS 26 风格）+ 经典 iPod Cover Flow 的空间感，全部用原生 CSS/JS 近似实现。

**三个旋钮**：`DESIGN_VARIANCE: 4`（舞台居中、对称、克制）/ `MOTION_INTENSITY: 8`（旋转与落定是产品本体）/ `VISUAL_DENSITY: 3`（一屏只做一件事：看照片、抽一张）。

**参考 skill 的取舍（冲突时以 brief 与 Liquid Glass 方向为准）**：

| 来源 | 采纳 | 不采纳（与 brief 冲突） |
|---|---|---|
| taste-skill | 零 em-dash、零 emoji、单强调色、完整交互态（loading/empty/error）、按钮对比度检查、token 化 z-index、grain 只放在 fixed 伪元素上 | 不许手写 SVG 图标（brief 要求 bespoke 内联 SVG）；不许渐变/玻璃（brief 要求 Liquid Glass）；「不用 Inter」（本项目用系统字体 SF Pro / PingFang SC，符合 Apple 原则） |
| minimalist-skill | 克制用色、文案说人话、无 AI 套话、动效只动 transform/opacity、reduced-motion 必须处理 | 暖白纸感浅色主题（brief 明确暗色电影感）；圆角 8-12px（本项目卡片 22px、控件胶囊，按 Apple 物理材质走）；禁渐变与玻璃（brief 要求） |
| apple-design | 点按即反馈（pointerdown 高亮）、拖动 1:1 跟手、动量投影 + 速度衔接、边界橡皮筋、弹簧默认临界阻尼、模态从触发处进出、材质越重模糊越强、反馈同帧、reduced-motion / reduced-transparency / increased-contrast 三信号、字距随字号变化、系统字体优先 | 直接使用 Motion 库（约束：无框架、无 CDN；用手写 rAF 弹簧与投影公式实现等价效果） |
| brief | 暗色电影感 Liquid Glass、Cover Flow 3D、WebAudio 合成音、IndexedDB 本地优先、纯静态离线可用、中文文案、英文品牌 | - |

**诚实标注**：网页端没有 Apple 官方 `liquid-glass.css`。本项目的玻璃是用 `backdrop-filter` + 多层内高光/描边 + 饱和度提升做出来的**网页近似**，注释中统一称为 `liquid-glass-web-approx`。不声称官方实现。

**不用 emoji、不用 em-dash、不用「赋能 / 无缝 / 极致 / 沉浸式体验 / 一键解锁」这类套话。**

---

## 0.1 跨文档对齐与优先级（与 `design-apple-liquid-glass.md`、`design-motion.md` 并读）

项目内另有 `design-apple-liquid-glass.md`（视觉 token / 材质 / 组件样式）与 `design-motion.md`（动效 / 几何 / 部分 DOM 契约）。三份文档在同一天并行产出，**存在少量数值与措辞差异**。为避免实现者卡住，按下面规则裁决：

- **文案、状态与行为规则、边界情况、验收清单、`data-testid` 名称**：以**本文**为准（本文负责 UX 与中文文案定稿）。
- **颜色 token 名与数值、材质配方、圆角、阴影、字体字阶、组件视觉细节**：以 `design-apple-liquid-glass.md` 为准（如 `--accent: #FFC66D`、`--focus: #86BDFF`、卡片圆角 30/24px、桌面抽屉圆角 36px）。本文 §2 给出的是设计意图与近似值，若与视觉文档有出入，实现用视觉文档的变量；**本文章节里的 `--lf-*` 名称都映射到视觉文档的同义 token**。
- **卡片几何公式、旋转曲线、时间轴微调度、音频合成 API、池化 9 槽位模型、`body[data-state]` 的取值**：以 `design-motion.md` 为准；本文 §3.3 的公式是设计侧近似说明，用动效文档 §1.2-1.3 的 `x(u)/rot(u)/scale(u)/z(u)` 公式替换。
- **layer 顺序（z-index）**：以 brief 规定的层次为准：`ambient → stage → tray → dock → header → sheet → toast`（外加 grain 最顶、drop overlay 在 sheet 之上）。`design-apple-liquid-glass.md` 把 chrome 放在 30（低于 tray 40 / dock 45）、并把 toast 拆成 60 / 95 两档；实现时请把 header 提到 dock/tray 之上（如 header 50），并始终让 toast 位于 sheet 之上。
- **`data-testid`**：另两份文档没有定义 testid，但 motion 文档定义了元素 `id`（`#stage`、`#btnDraw` 等）。**必须在 motion DOM 的对应元素上追加本文 §10 的 `data-testid`**，id 与 testid 并存即可。映射见 §10.5。

**需要特别对齐的差异清单（实现时按右列执行）**：

| 主题 | 其他文档写法 | 本文定稿 / 裁决 |
|---|---|---|
| 默认「不重复」 | motion DOM 示例 `aria-checked="true"` | **默认开启**（`noRepeat: true`）。一局抽完自动重置并清空托盘，语义与「本轮」一致 |
| 空闲自动轮播节奏 | idle 延迟 2.6s 首次 / 3.2s 间隔 / 4.2s 抽后；推进 1000ms | 采纳 motion 数值（比本文初稿的 4.5s/620ms 更活），本文 §2.6 表中的空闲节奏按此覆盖 |
| 旋转时长 | 首次 2.19-3.27s；后续 1.79-2.72s；多抽间隔 560ms | 采纳 motion §3.4 / §3.8 的曲线与时间轴；本文状态表的「约 2.2-3.3s / 1.8-2.7s」即由此而来 |
| 不重复自动重置 | motion：抽到池空时清空托盘并 toast「本轮已抽完，已自动重置」 | 定稿：**开始抽取前**若本轮未抽过的剩余 < 本次张数（且总数足够），就清空托盘与本轮记录、toast 后正常抽满；文案见 §5.5（`toast.reset.exhausted` / `toast.reset.partial`）。效果与 motion 在「池空」场景一致，且避免多抽中途托盘闪清 |
| 托盘标题 | motion DOM「本轮结果」 | 用本文「本轮抽到」 |
| 空态主标题 | motion「图片库是空的」 | 主舞台用「还没有照片」（更温和，且与面板内空态「图片库是空的」区分）；面板内空态保留「图片库是空的」 |
| Toast 条数与时长 | motion：最多 2 条，2600ms | 定稿单实例（更安静，屏幕阅读器不吵）；停留 2600ms（错误 4200ms，带撤销 6000ms）。若实现沿用 motion 两条，**最新一条**必须带 `data-testid="toast"` |
| 跳过提示位置 | motion 把「轻点跳过」放在抽取按钮内 | 两种都接受：独立 `skip-hint` 浮层，或按钮内的 `.draw-btn__hint` 加 `data-testid="skip-hint"`；文案优先「点一下，直接看结果」，短版「轻点跳过」允许 |
| 卡片尺寸 | 视觉文档 360px，motion 340px | 用 motion 的 340px（桌面）/ 265px（移动），与右侧几何校验表一致 |
| 托盘缩略图 | motion 64×64 / 56×56，但视觉 token `--tray-h: 60px` | 用 48×48（桌面，托盘高 60）与 42×42（移动，托盘高 56），避免 chip 高出托盘 |
| 焦点环颜色 | 视觉文档 `--focus: #86BDFF` 冷蓝（仅焦点） | 采纳视觉文档：全站暖琥珀 + 焦点冷蓝，二者职责不重叠 |
| `#stage` role | motion 写 `role="application"` | 用 `role="region"` + `aria-roledescription="封面轮播"` + `aria-label`；`application` 会吞掉读屏浏览键，风险高 |
| `body` 状态属性 | motion `body[data-state="boot\|idle\|autoAdvance\|dragging\|settling\|spinning\|landing\|collecting"]` | 采纳 motion 的 `data-state` 作为**唯一**状态属性；本文 §4.1 的 `data-app-state` 视为其语义别名，不再另写一套（映射：loading→boot，idle/hover→idle/autoAdvance，dragging→dragging，settling→settling，spinning→spinning，landed→landing/collecting，empty→idle 且 `#stage` 为空态） |
| 键盘映射 | motion 额外有 `1/3/5` 与 `M` | 本文不要求，但允许作为增强；不写入验收 |
| 卡片文字 alt | motion 卡片 `aria-hidden="true"` + 由 `#srLive` 播报 | 采纳：9 张池化卡均 `aria-hidden="true"`，`center-card` 的具体信息由 `#srLive` 与 `stage` 的 `aria-label` 承担 |

---

## 1. 信息架构（IA）与分层

单页应用，只有一个主视图（舞台）+ 一个覆盖层（图片库面板）+ 若干瞬时层（toast、拖放遮罩、首次引导）。没有路由、没有滚动页面（`html, body { height: 100%; overflow: hidden; }`，移动端 `100dvh`）。

```
Lucky Flow
├─ Header（浮动，顶部）
│   ├─ 品牌胶囊：Lucky Flow / 幸运封面（不可点，纯标识）
│   ├─ 图片库按钮（带数量 library-count，打开 Sheet）
│   └─ 音效开关（aria-pressed）
├─ Stage（主舞台，3D Cover Flow）
│   ├─ 环境背景层（当前居中照片的高斯模糊 + 调色，A/B 双缓冲）
│   ├─ 卡片轨道（所有照片，按距中心距离变换）
│   │   ├─ 左侧卡：rotateY(+38°~+52°) 向右转开
│   │   ├─ 居中卡 center-card（最大、正面、带光晕与弹簧落定）
│   │   ├─ 右侧卡：rotateY(-38°~-52°)
│   │   └─ 倒影层（居中卡正下方的镜面渐隐倒影）
│   └─ 空状态 empty-state（0 张照片时替换舞台内容）
├─ 结果托盘 result-tray（有抽中结果时出现，悬浮于 dock 上方）
│   ├─ 标题「本轮抽到」
│   ├─ 缩略图 tray-item × N（可横向滚动）
│   └─ 清空 tray-clear（带撤销 toast）
├─ 底部 Dock（浮动玻璃胶囊）
│   ├─ 抽几张：分段控件 1 张 / 3 张 / 5 张
│   ├─ 不重复：开关
│   └─ 抽取 draw-button（唯一主按钮，暖金色）
├─ Hint-bar（桌面左下快捷键提示 / 移动端轮播下短提示）
├─ 首次引导 onboarding-hint（首次访问出现一次）
├─ Sheet：图片库 library-sheet（模态，桌面居中浮层 / 移动端底部抽屉）
│   ├─ 头部：标题、副标题、关闭
│   ├─ 工具栏：添加照片（主按钮）、数量概览、恢复示例图片
│   ├─ 照片网格 photo-grid
│   │   ├─ 添加照片磁贴（第一格，虚线）
│   │   └─ photo-item × N（示例在前、我的在后；悬停/聚焦出现移除按钮）
│   └─ 网格空态（0 张）
├─ Toast（单实例，可带撤销/操作按钮）
├─ Drop Overlay（文件拖到窗口任意位置时覆盖全屏）
└─ 全局装饰：胶片颗粒 + 暗角（pointer-events: none，最顶层，不拦事件）
```

**核心循环**：看（空闲自动轮播）→ 抽（点「抽取」或空格）→ 落在中间并进托盘 → 再抽 / 清空 / 去图片库换照片。任何一步都不强制用户学命令行或看说明书。

---

## 2. 视觉系统 Token（设计意图；最终 CSS 变量名与数值以实现文档为准）

> 本节描述设计意图与近似值，方便评审与文案/布局推导。落地时 CSS 变量采用 `docs/design-apple-liquid-glass.md` §2 的最终值（例如 `--accent: #FFC66D`、`--focus: #86BDFF`、`--r-card: 30px`、玻璃 tint 与阴影变量）。两边的对应关系：暖琥珀强调色 = 本文 `--lf-accent`，冷蓝焦点 = 本文 `--lf-focus`，卡片圆角 = 本文 30px（移动 24px），桌面抽屉圆角 36px，移动底部抽屉 28px。

### 2.1 颜色

| Token | 值 | 用途 | 对比度备注 |
|---|---|---|---|
| `--lf-bg-0` | `#090A0D` | 最底层纯色（拒绝纯黑 #000） | - |
| `--lf-bg-1` | `#111319` | reduced-transparency 时玻璃的实色底 | - |
| `--lf-ink` | `#F5F5F7` | 主文字 | 对 `#111319` 约 16:1 |
| `--lf-ink-2` | `rgba(245,245,247,.74)` | 次要文字、副标题 | 对深底 ≥ 4.5:1 |
| `--lf-ink-3` | `rgba(245,245,247,.56)` | 提示、占位说明（不小于 13px） | 仅用于非关键辅助信息 |
| `--lf-accent` | `#FFB65C` | 唯一品牌强调色：抽中光晕、主按钮、选中态 | 作文字时仅用于深底大号 |
| `--lf-accent-hi` | `#FFD08A` | 主按钮渐变亮端、落定高光 | - |
| `--lf-accent-lo` | `#FF9E3D` | 主按钮渐变暗端 | - |
| `--lf-accent-ink` | `#251400` | 主按钮上的文字 | 对 `#FFB65C` 约 9.4:1 |
| `--lf-accent-soft` | `rgba(255,182,92,.16)` | 选中分段底、托盘高亮 | - |
| `--lf-danger` | `#FF8A7A` | 错误 toast、移除悬停 | 对深底 ≥ 5:1 |
| `--lf-ok` | `#8FE3C0` | 成功 toast 图标 | 对深底 ≥ 8:1 |
| `--lf-focus` | `#86BDFF` | 键盘焦点环（2px 实线 + 2px offset + 外圈深色 1px 描边）。全站唯一冷色，只用于焦点 | 对任何深底 ≥ 5:1 |
| `--lf-scrim` | `rgba(5,6,9,.58)` | Sheet 背后遮罩 | - |
| `--lf-glow` | `rgb(var(--lf-glow-rgb, 255 182 92))` | 从当前居中图片提取的平均色（动态） | 失败时回退 amber |

**单一强调色锁定**：暖金 `#FFB65C` 只用于「运气 / 抽中 / 主行动」。不使用 AI 紫、不使用蓝紫渐变。成功/错误只出现在 toast 图标与文案里，不做大面积色块。

### 2.2 玻璃材质（写在 `css/liquid-glass.css`，类名 `.lg`、`.lg--pill`、`.lg--sheet`、`.lg--tray`、`.lg--dock`）

网页近似三层结构（`isolation: isolate`，伪元素带 `pointer-events: none`）：

1. **底色层**：`linear-gradient(135deg, rgba(255,255,255,.14), rgba(255,255,255,.04)), rgba(18,20,27,.56)`
2. **折射层**：`backdrop-filter: blur(var(--lg-blur)) saturate(180%) brightness(1.06)`；`--lg-blur`：小胶囊 22px、dock/tray 28px、sheet 40px、toast 24px（材质越厚模糊越强）
3. **边缘层**：外描边 `1px solid rgba(255,255,255,.18)`；内顶高光 `inset 0 1px 0 rgba(255,255,255,.32)`；内底反光 `inset 0 -1px 0 rgba(255,255,255,.08)`；投影 `0 18px 48px rgba(0,0,0,.42)`（小胶囊用 `0 8px 24px rgba(0,0,0,.32)`）
4. **镜面流边（仅 dock、draw 按钮、sheet 顶边）**：一条 1px 的斜向高光渐变（`::before`，`linear-gradient(100deg, transparent 10%, rgba(255,255,255,.55) 38%, transparent 62%)`），悬停时缓慢平移 1 次（600ms），不做永久循环动画。

**降级**：
- `@media (prefers-reduced-transparency: reduce)`：`backdrop-filter: none`，底改为 `rgba(17,19,25,.94)`，描边 `rgba(255,255,255,.24)`，去掉折射层。
- `@media (prefers-contrast: more)`：底改为 `#0E1015`（不透明），描边 `rgba(255,255,255,.5)`，次要文字提到 `rgba(255,255,255,.9)`，卡片加 `2px solid rgba(255,255,255,.35)`。
- 不支持 `backdrop-filter`（`@supports not`）：按 reduced-transparency 的实色方案。

**禁止叠加**：不要在一个 `.lg` 上再叠第二个 `.lg`（sheet 里的按钮用实色或透明描边，不再开 backdrop-filter），避免可读性塌陷与性能开销。照片网格里的「移除」圆钮用 `rgba(10,10,14,.72)` 实底。

### 2.3 形状与圆角（形状一致性锁定）

| 元素 | 圆角 | 说明 |
|---|---|---|
| 轮播照片卡 | 30px（桌面）/ 24px（移动端，取视觉文档 `--r-card`） | 内描边 1px `rgba(255,255,255,.16)`，外投影 `0 30px 60px -18px rgba(0,0,0,.65)` |
| 居中卡 | 同卡片 | 落地瞬间加 1.5px 暖金环（`box-shadow: 0 0 0 1.5px rgba(255,198,109,.75), 0 0 48px rgba(var(--lf-glow-rgb),.35)`） |
| 托盘缩略图 | 14px | 桌面 48×48、移动 42×42 见方，不旋转 |
| Sheet（桌面） | 36px | 居中浮层 |
| Sheet（移动） | 28px 28px 0 0 | 底部抽屉，与屏幕底贴齐 |
| 所有按钮、胶囊、分段、开关 | 全圆角 `999px` | 物理按钮观感 |
| 网格照片磁贴 | 16px | 正方形 |

**规则**：可点击的控件一律胶囊/圆形；照片与内容卡一律圆角方块。全站不混用第三种语言。

### 2.4 字体与字号（系统字体，零网络字体）

```
--lf-font: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif;
--lf-font-mono: ui-monospace, "SF Mono", Menlo, monospace;  /* 仅 kbd 键帽 */
```

| 角色 | 桌面 | 移动 | 字重 | 字距 | 行高 |
|---|---|---|---|---|---|
| 品牌英文 `Lucky Flow` | 17px | 16px | 650（semibold） | -0.015em | 1.1 |
| 品牌中文 `幸运封面` | 13px | 12px | 500 | 0.02em | 1.1 |
| Sheet 标题 | 24px | 21px | 650 | -0.02em | 1.2 |
| Sheet 副标题 / 正文 | 14px | 13.5px | 400 | 0 | 1.55 |
| 按钮主文案（抽取） | 17px | 16px | 650 | 0.01em | 1 |
| 分段选项 / 开关标签 | 14px | 13.5px | 550 | 0.01em | 1 |
| 托盘标签 / 小标题 | 12px | 12px | 600 | 0.06em | 1.2 |
| Toast | 14px | 14px | 500 | 0 | 1.45 |
| 提示（hint-bar）/ 计数 | 12.5px | 12px | 450 | 0.01em | 1.4 |
| kbd 键帽 | 11px | 隐藏 | 600 | 0.04em | 1 |

- 所有文字 `-webkit-font-smoothing: antialiased`；中文不用斜体。
- 大标题收紧字距、正文接近 0（Apple 光学字号原则）。
- 数字用 `font-variant-numeric: tabular-nums`（计数、分段、进度不跳动）。
- 正文最小 12px；只有 kbd 与「示例」小标可到 11px。

### 2.5 间距、安全区、触控

- 4px 基准栅格：4 / 8 / 12 / 16 / 20 / 24 / 32 / 40。
- 桌面外边距 28px；移动端左右 12px；顶部 `max(12px, env(safe-area-inset-top))`；底部 `max(12px, env(safe-area-inset-bottom))`。
- 所有可点击目标 ≥ 44×44px（桌面可见高度可 36-40px，但热区用 `::after` 扩到 44px）；移动端所有按钮实际高度 ≥ 44px。
- 拖动手势阈值 10px；移动端禁用长按菜单（`-webkit-touch-callout: none`）与双击缩放（`touch-action: none` 仅加在 stage 上，页面本身不滚动）。

### 2.6 运动 Token

| 名称 | 值 | 用途 |
|---|---|---|
| `--lf-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | 休眠轮播步进、落定微调、托盘弹出 |
| `--lf-ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | 背景交叉淡化、光晕过渡 |
| `--lf-spring-land` | 阻尼比 0.72 / 响应 0.34s（近似：scale 1 → 1.045 → 1，带一次小回弹） | 抽中落定时居中卡 |
| `--lf-spring-snap` | 阻尼比 0.82 / 响应 0.38s | 拖动松手带速度吸附 |
| `--lf-dur-idle-step` | 1000ms（动效规格 §2）；首次延迟 2600ms，之后间隔 3200ms，抽取后 4200ms | 空闲自动轮播推进一步 |
| `--lf-dur-settle` | 约 520ms（速度衔接 + 弹簧） | 手动拖动吸附到位 |
| `--lf-dur-spin-first` | 约 2.2-3.3s（动效规格 §3.4：首次 / 距上次落定 > 8s 的抽取） | 单抽 / 多抽的第 1 张 |
| `--lf-dur-spin-next` | 约 1.8-2.7s（后续曲线，更快更脆） | 多抽的第 2..N 张 |
| `--lf-dur-spin-gap` | 560ms（落定 → 缩略图飞行 360ms → 落位 → 下一次起转） | 多抽两次之间 |
| `--lf-dur-tray-fly` | 360ms（自 `--ease-swift`） | 缩略图飞向托盘 |
| `--lf-dur-bg-fade` | 700ms | 背景与环境光只在落定后交叉淡化 |
| `--lf-dur-sheet` | 360ms | 桌面缩放淡入 / 移动底部抽屉上滑 |
| `--lf-dur-toast` | 进 260ms / 停 2600ms（错误 4200ms，带撤销 6000ms）/ 出 180ms | Toast（悬停或聚焦时暂停计时） |

**只有 transform 与 opacity 走动画**；`filter: blur()` 只在旋转期间作用于卡片，且离屏/静止时清零。

### 2.7 环境背景（ambient bg）

```html
<div class="ambient" aria-hidden="true">
  <div class="ambient__layer" data-layer="a"></div>
  <div class="ambient__layer" data-layer="b"></div>
  <div class="ambient__tint"></div>   <!-- 取色光斑 + 暗角 -->
  <div class="ambient__grain"></div>  <!-- SVG feTurbulence data URI，opacity .055，mix-blend-mode: overlay -->
</div>
```

- 每层放当前居中照片的 `<img>`（或 `background-image`），`filter: blur(64px) saturate(150%) brightness(.52); transform: scale(1.35)`，占满视口，`inset: -15%` 防边缘透底。
- 两层 A/B 交替：**只在轮播落定（settled）时**把新图片写入隐藏层并交叉淡化 opacity 700ms；**旋转中 0 次更换**（禁止频闪，避免光敏风险）。
- 动态光晕：居中美图加载后缩到 1×1 canvas 取平均色写入 `--lf-glow-rgb`（`computeAverageColor(img)`，try/catch，`file://` 下 canvas 被污染时回退 `255 182 92`）。卡片背后放一个 `radial-gradient(ellipse at center, rgba(var(--lf-glow-rgb), .30), transparent 68%)` 的光斑层，过渡 600ms，随落定一起变。
- 暗角：`radial-gradient(120% 90% at 50% 42%, transparent 48%, rgba(0,0,0,.55) 100%)`，固定在最底背景层之上、卡片之下。
- 胶片颗粒：固定定位、`pointer-events: none`、静态不闪烁；由 `.ambient__grain` 承担（避免额外覆盖层挡事件）。

### 2.8 图标（bespoke inline SVG，SF Symbols 风格）

- 统一 24×24 viewBox、`fill="none"`、`stroke="currentColor"`、`stroke-width="1.75"`、`stroke-linecap="round"`、`stroke-linejoin="round"`。全部写成 `<svg class="icon" aria-hidden="true" focusable="false">`，由 `index.html` 内联或 `<symbol>` 引用（不用外部文件，保 `file://`）。
- 需要 9 个图标：`sparkle`（抽取，四角星 + 小点）、`dice` 备选、`library`（叠放照片）、`volume-on`（喇叭 + 两弧）、`volume-off`（喇叭 + 斜杠）、`plus`（添加）、`close`（关闭/移除）、`trash`（清空托盘）、`arrow-left` / `arrow-right`（跳过提示或托盘滚动，可选）、`undo`（toast 撤销，可选）、`chevron-down`（移动抽屉关闭，可选）。
- 图标绝不单独承担唯一含义：旁边永远有文字或 `aria-label`。

---

## 3. 布局线框图（ASCII + 精确坐标）

坐标以 CSS 像素计，原点为视口左上角。桌面基准 1440×900；移动基准 390×844（iPhone 14/15/16 逻辑尺寸，含安全区占位说明）。

### 3.1 桌面 1440×900

```
x=0                                                                                                    x=1440
y=0   +-----------------------------------------------------------------------------------------------+
      | [24]                                                                                  [24]    |
y=24  | +---------------------------+                          +------------------+  +-----------+    |
      | | lucky mark  Lucky Flow    |                          | [library] 图片库 |  | [volume]  |    |  h=52
y=76  | |            幸运封面        |                          |           (20)   |  |   音效    |    |
      | +---------------------------+                          +------------------+  +-----------+    |
      |   x=24..280  w=256                                         x=1180..1316      x=1326..1416  |
      |                                                                                               |
      |         side3       side2      side1   +------------------+   side1      side2       side3     |
      |      center~108  center~258 center~452|  CENTER CARD     | center~988 center~1182 center~1332 |
      |        scale.46   scale.64  scale.82  |  340 x 340       |  scale.82  scale.64  scale.46     |
      |        rotY 52    rotY 48   rotY 38   |  x=550..890      |  rotY -38  rotY -48  rotY -52     |
y=240 |        op .34     op .72    op .92    |  y=240..580      |  op .92    op .72    op .34       |
      |                                       +------------------+                                     |
      |                                       | reflection 0.20  |  倒影 y=592..722，130px 渐隐，blur(1.5px) |
y=580 |                                       +------------------+                                     |
      |                                       :  (fade to 0)                                   :      |
      |                                                                                               |
      |                          +-----------------------------------------------------+              |
y=732 |                          | 本轮抽到  [1][2][3]                       [trash 清空] |  tray h=60     |
y=792 |                          +-----------------------------------------------------+  (空时隐藏)    |
      |                                       (12px gap)                                              |
y=804 |              +----------------------------------------------------------------+             |
      |              |  [ 1 张 | 3 张 | 5 张 ]  |  (o) 不重复  |   ( sparkle  抽取 )     |  dock h=72     |
y=876 |              +----------------------------------------------------------------+             |
      |              x=410..1030  w=620                                                               |
y=900 +-----------------------------------------------------------------------------------------------+
   [<-][->] 翻看   [空格] 抽取   [拖动] 旋转   [点击] 跳过        <- hint-bar x=28，垂直居中于 y=858（桌面左下）
```

> 图中坐标用于对齐与评审；如与 §3.3 公式或 §2.4/§2.6 的 token 有出入，以公式与 token 为准。

桌面精确规格：

| 区块 | 位置 / 尺寸 | 说明 |
|---|---|---|
| Header | `position: fixed; top: 24px; left: 24px; right: 24px; height: 52px; display: flex; justify-content: space-between; align-items: center; z-index: 50` | 不占文档流，浮在环境背景上 |
| 品牌胶囊 | 左对齐，宽自适应（约 256px），高 52px，左右内边距 18px | 左侧 28px 的「幸运光点」SVG 标记（圆 + 四角星，用 `--lf-accent` 渐变描边）；右侧两行：`Lucky Flow` 上、`幸运封面` 下；`aria-label="Lucky Flow 幸运封面"`；`pointer-events: none` 不可点，避免伪按钮 |
| 右侧按钮组 | 右对齐，间距 10px：`图片库` 胶囊（高 48，内边距 18，图标 20 + 文案 14.5px + 计数徽标 28×24），`音效` 胶囊（高 48，宽自适应，图标 + 文案；窄屏可只留图标） | 两个都是 `.lg--pill`；悬停提亮 8%，按下 `scale(.97)` 100ms |
| Stage | `position: fixed; inset: 0; z-index: 10; perspective: 1500px; perspective-origin: 50% 44%; overflow: hidden`；轮播圆心 `(720, 410)` | 中心卡顶边 y=240（410-170），底边 y=580；倒影 y=592..722；给 header（到 76）与 tray（从 732 起）留出安全距离 |
| 卡片尺寸 | 居中 340×340（桌面） | `--card-size: clamp(240px, min(23.6vw, 37.8vh), 340px)`；1440×900 时 min(339.8, 340.2) ≈ 340 |
| 卡片变换（按 `d = 索引 - 当前浮动位置`） | 见 §3.3 公式 | 桌面可见范围 `|d| <= 3`（共 7 张），`|d| > 3.35` 时 opacity 0 且 `visibility: hidden` |
| 倒影 | 贴居中卡正下方 12px，宽同卡片，高 130px，`transform: scaleY(-1)`，`mask-image: linear-gradient(to bottom, rgba(0,0,0,.55), transparent 78%)`，`opacity: .20`，`filter: blur(1.5px)`；随居中卡一起缩放/淡出，旋转期间隐藏（省性能） | 只给居中卡与 ±1 卡做倒影；±2、±3 不做 |
| 舞台外沿 | 两侧加 `mask-image: linear-gradient(90deg, transparent 0, #000 5%, #000 95%, transparent 100%)` 渐隐 | 防止最外侧卡露出硬边 |
| 托盘 result-tray | `position: fixed; left: 50%; bottom: 108px; transform: translateX(-50%); z-index: 30; height: 60px; max-width: min(720px, calc(100vw - 48px)); padding: 0 12px 0 18px` | dock 顶部在 y=804（底 24 + 高 72 + 间距 12 = `bottom: 108px`）；托盘占 y=732..792，与 dock 间距 12px；空时 `hidden` |
| Dock | `position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 40; height: 72px; padding: 10px 12px; width: fit-content`（约 620px） | 内部三段：分段控件（h=48，每项最小宽 62）+ 1px×24 竖分隔线 + 不重复开关（h=48，含 36×22 迷你拨动 + 文案）+ 竖分隔线 + 抽取按钮（h=52，宽 150，左侧 sparkle 图标） |
| Hint-bar | `position: fixed; left: 28px; bottom: 24px; z-index: 60; height: 36px; display: flex; gap: 18px; align-items: center` | 桌面显示 4 组 kbd 提示；`aria-hidden="true"`（键盘操作另有说明，不重复朗读）。只在宽度 ≥ 1240px 时完整显示；1024-1239px 缩成「← → 翻看 · 空格 抽取」 |
| Toast | `position: fixed; top: 92px; left: 50%; transform: translateX(-50%); z-index: 80; min-height: 44px; max-width: 460px` | 出现在 header 下方居中，不遮舞台中心 |
| Drop overlay | `position: fixed; inset: 0; z-index: 85` | 仅拖入文件时显示 |
| Grain / vignette | 见 §2.7；暗角在舞台之下，颗粒在 `z-index: 95`、`pointer-events: none` | 永不影响点击 |
| Sheet 遮罩 | `z-index: 70`，`background: var(--lf-scrim)` + `backdrop-filter: blur(10px)` | 遮罩盖住 header/dock，Sheet 在其上 |
| Sheet 面板 | 桌面居中：宽 760px，`max-height: min(760px, calc(100dvh - 96px))`，`border-radius: 30px`，`z-index: 75`；900 高下 y≈70..830 | 内部：头部 88px（含 32px 内边距），工具栏 52px，网格区可滚动（`overflow-y: auto; overscroll-behavior: contain`） |

### 3.2 移动端 390×844（含安全区）

```
x=0                                     x=390
y=0   +--------------------------------+
      | env(safe-area-inset-top)       |
y=12  | +---------------------+  +----+ +----+
      | | Lucky 幸运封面 (18)  |  | 库 | | 音 | |  品牌胶囊高 46；两枚 44x44 图标胶囊按钮
y=58  | +---------------------+  +----+ +----+
      |   x=12..208             x=282..326  x=334..378   (间距 8px)
      |                              图片库按钮右上角贴 18px 圆形数字徽标
      |     side2       side1    +------------+    side1       side2
      |  center~-3   center~59   |  CENTER    |  center~331  center~393
      |   scale.64    scale.82   | 236 x 236  |  scale.82    scale.64
      |   rotY 48     rotY 38    | x=77..313  |  rotY -38    rotY -48
y=212 |   op .72      op .92     | y=212..448 |  op .92      op .72
      |                          +------------+
      |                          | reflection |  90px 渐隐（y=460..550）
y=448 |                          +------------+
y=590 |              左右滑动翻看                  <- hint-bar（移动端精简文案，居中，12px 低对比）
      |                                            （长期保留，tray 出现时仍在 y=590 不动）
y=702 |           +----------------------------------+
      |           | 本轮抽到 [1][2][3]         清空  |   tray 高 56
y=758 |           +----------------------------------+   bottom = safe + 86（= dock 64 + 间距 10 + 底 12）
      |           (10px gap)
y=768 |           +----------------------------------+
      |           | [1|3|5] | (o)不重复 | ( sparkle 抽取 ) |   dock 高 64
y=832 |           +----------------------------------+   bottom = max(12, safe+12)
y=844 +--------------------------------+
      | env(safe-area-inset-bottom)    |
```

> 图中坐标用于对齐与评审；卡片位置以 §3.3 公式为精确值（移动端中心卡 236px、±1 中心约 59/331、±2 中心约 -3/393，因此 ±2 只在两侧露出约 65px 的边，正好形成 5 张可见）。

移动端精确规格：

| 区块 | 位置 / 尺寸 |
|---|---|
| Header | `top: max(12px, env(safe-area-inset-top)); left: 12px; right: 12px; height: 46px`。品牌胶囊：高 46，内边距 0 14px，左侧 20px 标记，`Lucky Flow` 16px + `幸运封面` 12px；宽约 196px。右侧两枚按钮 44×44（仅图标）：图片库（数字徽标 18px 圆点贴右上，`font-size: 10.5px`）、音效。间距 8px。若视口 < 360px，品牌副标「幸运封面」隐藏 |
| Stage | 圆心 `(195, 330)`；`perspective: 1100px`；`perspective-origin: 50% 40%` |
| 卡片 | 居中 236×236（`x=77..313, y=212..448`，圆心 `(195, 330)`）；可见 `|d| <= 2`（共 5 张）：±1 位移 136px、scale .82、rotateY ∓38°、opacity .92；±2 位移 198px、scale .64、rotateY ∓48°、opacity .72（只在屏幕两侧露出约 65px）；`|d| > 2.6` 隐藏 |
| 倒影 | 只做居中卡，高 90px，opacity .16（y=460..550） |
| Hint-bar | `position: fixed; left: 0; right: 0; top: 590px`（有 tray 时也不移动；tray 顶部在 y≈702，不冲突），文字 `左右滑动翻看`，12px，`--lf-ink-3`，居中 |
| Tray | `left: 12px; right: 12px`（或 `width: fit-content; max-width: calc(100vw - 24px); left: 50%; translateX(-50%)`），`bottom: calc(max(12px, env(safe-area-inset-bottom)) + 86px)`，高 56px，内边距 `0 8px 0 14px`；缩略图 42×42；超过 4 张时内部横向滚动（`overflow-x: auto; scrollbar-width: none`），右缘渐隐 |
| Dock | `left: 12px; right: 12px; bottom: max(12px, env(safe-area-inset-bottom)); height: 64px; padding: 8px 8px 8px 8px`；内部：分段（三段各 38×44，文字 13px，合计 114px）、开关（图标 + 文案「不重复」紧凑版，高 44，宽约 86，文案 12.5px）、抽取按钮（高 48，`flex: 1`，最小 104px，文案 16px + 16px 图标）。合计最小 114+6+86+6+104+16=332 < 366 |
| Toast | `top: calc(max(12px, env(safe-area-inset-top)) + 54px)`；`max-width: calc(100vw - 24px)`；带操作按钮时按钮在右，整行不换行（文案最多 2 行） |
| Sheet | 从底部上滑：`left: 0; right: 0; bottom: 0; height: min(88dvh, 720px); border-radius: 28px 28px 0 0`；顶部居中有 36×4 拖拽把手（纯装饰）；头部 `padding: 18px 16px 10px`；网格 3 列（`repeat(3, 1fr)`, gap 10px, 左右内边距 16px）；关闭按钮 44×44 在右上；底部内边距含 `env(safe-area-inset-bottom)` |
| 键盘提示 | 移动端隐藏 kbd，hint-bar 只显示触控提示 |

### 3.3 Cover Flow 卡片变换公式（桌面 / 移动同一套，参数不同）

设 `pos` 为当前连续位置（浮点，表示「哪张索引位于中心」），卡片 `i` 的偏移 `d = wrap(i - pos, N)`，取最短环形距离（`d ∈ [-N/2, N/2)`）。设 `a = |d|`：

```
位置系数   p = clamp(a, 0, 3)
位移       tx = sign(d) * (p * X1 + max(0, p - 1) * (X2 - X1) + max(0, p - 2) * (X3 - X2))
缩放       scale = 1 - 0.18 * min(a, 1) - 0.18 * clamp(a - 1, 0, 1) - 0.18 * clamp(a - 2, 0, 1)
旋转       ry = -sign(d) * (38° * min(a, 1) + 10° * clamp(a - 1, 0, 1) + 4° * clamp(a - 2, 0, 1))
透明度     op = 1 - 0.08 * min(a, 1) - 0.20 * clamp(a - 1, 0, 1) - 0.38 * clamp(a - 2, 0, 1)
Z 轴       tz = -120 * p
层级       z-index = 100 - round(a * 10)
```

- 桌面参数：`X1 = 268, X2 = 462, X3 = 612, X4(隐藏阈值) = 3.35`（`X4` 用于透明度渐隐系数：`op *= clamp((X4 - a) / (X4 - 3), 0, 1)`，`a >= X4` 时 `visibility: hidden`）。
- 移动参数：`X1 = 136, X2 = 198, X3 = 258, X4(隐藏阈值) = 2.6`。
- 变换顺序：`translate3d(tx, 0, tz) rotateY(ry) scale(scale)`，结合 stage 的 `perspective` 得到自然透视压缩（越靠边越窄，如经典 Cover Flow）。翻转方向：右侧卡 `d > 0` 时 `ry` 为负，卡面朝向左前方；左侧卡镜像。`transform-origin: center center`。
- 卡片本身 `backface-visibility: hidden; will-change: transform, opacity`（仅当 `|d| <= 4` 时挂载/保留）。
- 拖动/空闲/落定期间 `pos` 连续变化，卡片跟手；空闲时首次 2.6s、之后每 3.2s（抽取后 4.2s）`pos` 平滑 +1（推进 1000ms，具体曲线以 `design-motion.md` §2 为准）。
- 旋转期间（spin）每帧根据速度给卡片加 `filter: blur(min(4px, v * 1.15px))`，并给居中通道上的卡加 `scaleX(1 + min(.06, v * .018))` 做轻微运动拖影；速度 `v < 0.3 张/帧` 时立即移除 filter。只对可见 7/5 张加。
- **环形距离与少量照片的规则**（防同卡双影、防空位）：
  - `N >= 5`：`d = ((i - pos + N/2) mod N + N) mod N - N/2`，取 `[-N/2, N/2)` 最短距离；每张卡只有一个 DOM 节点。
  - `N = 4`：同上，允许 `|d| = 2` 一侧出现一张（对面位置空出）。
  - `N = 3`：`d = i - pos`（不取环形最短以外的映射，允许 `|d| = 2` 时由渐隐收尾）；拖动范围限制在 `[-0.5, N-0.5]` 并橡皮筋回弹，不无限循环。
  - `N = 2`：只显示两个位置 `d = 0`（居中）与 `d = sign`（拖动时随方向在左或右）；不能同时出现两张邻卡。
  - `N = 1`：`d = 0`，禁用旋转与拖动位移。
  - 通用实现：`d = i - pos`，再对 `N >= 4` 做环形折返（将 `d` 折算到最短）；`N <= 3` 时 `pos` 只在 `[0, N-1]` 内活动，越界用橡皮筋。

### 3.4 层叠顺序（z-index 表，写死不用魔法数）

| z | 层 | 备注 |
|---|---|---|
| 0 | 环境背景 ambient（模糊图 A/B、色调、暗角） | fixed, pointer-events none |
| 10 | 舞台 stage 与卡片 carousel | 拖动/点击捕获区 |
| 15 | 中心光晕 / 落定光环 | 在卡片之下或同一层伪元素 |
| 30 | 结果托盘 result-tray | 空时 `hidden` |
| 40 | 底部 Dock | - |
| 50 | Header | 永远可点（但 Sheet 打开后被遮罩盖住） |
| 60 | Hint-bar / 首次引导 onboarding-hint | 引导 z=62 |
| 70 | Sheet 遮罩 sheet-scrim | - |
| 75 | Sheet 面板 library-sheet | - |
| 80 | Toast | 必须在 Sheet 之上，图片库里删除照片时也能看到 |
| 85 | 拖放遮罩 drop-overlay | 必须盖过 Sheet，因为拖到窗口任何位置都要能添加 |
| 95 | 胶片颗粒 grain / 暗角点缀 | pointer-events: none |

`html` 不滚动；Sheet 内部列表独立滚动。焦点顺序与 z 顺序无关，遵循 DOM 顺序（见 §7）。

---

## 4. 交互模型与完整状态表

### 4.1 应用状态机（`<body data-app-state>`）

```
loading ──(照片列表就绪)──> ready
   │                          ├─ 0 张 ──> empty ──(添加/恢复 >=1)──> idle
   │                          ├─ idle ──(自动轮播 3.2s 一步，首次 2.6s / 抽后 4.2s)
   │                          ├─ hover-center ──(移出)──> idle
   │                          ├─ dragging ──(松手)──> settling ──> landed ──(4.2s)──> idle
   │                          ├─ spinning ──(单张/多张序列，可点击或 Esc 跳过)──> landing ──> landed
   │                          └─ sheet-open / drop-active 都是正交布尔，不改主状态
   └─(初始化失败，例如 manifest 缺失)──> ready（0 张）或 error（显示空态 + toast）
```

正交标志（可同时存在）：
- `data-sheet-open="true|false"`
- `data-drop-active="true|false"`
- `data-sound="on|off"`
- `data-count="1|3|5"`
- `data-norepeat="true|false"`
- `data-reduced-motion="true|false"`（由 `matchMedia('(prefers-reduced-motion: reduce)')` 同步，同时用媒体查询做 CSS 兜底）

**旋转期间互斥规则（写死，避免竞态）**：
1. `spinning` 时：拖动禁用、自动轮播暂停、分段控件与「不重复」开关置为 `aria-disabled="true"` 并停止响应（不弹 toast，点了没反应也不改变状态）、图片库按钮可点（打开 Sheet 会立刻 `skipSpin()` 结束当前旋转并落定，然后打开 Sheet；这是「打开图片库」的合理优先）。更简单且推荐：旋转中打开图片库 = 先跳过落定再开面板。
2. 旋转中点击舞台任意处（非按钮）、按 Esc、按空格或 Enter：立即跳到当前这张的最终结果（`skipSpin()`），已抽中的保留，未抽的本次取消（记为部分完成，toast 不报错）。多抽时跳过 = 只落定当前正在转的这张，并**停止后续未开始的抽取**，托盘里保留已经落定的；`aria-live` 播报「已跳过，抽到第 X 张，共 M 张」。
3. 旋转中再次点「抽取」按钮无效（按钮显示「抽取中」，`aria-disabled="true"`，但保持可聚焦且不触发逻辑）。
4. 照片在旋转中被移除：若移除的是本次已抽中或正在转的目标，先把托盘里对应项移除；若正在转的目标已不存在，立刻安全落定到相邻的现有照片并停止后续抽取。若 0 张，终止旋转并显示空态。
5. 页面切到后台（`visibilitychange: hidden`）：暂停 rAF 与自动轮播，恢复时用时间戳差值（`dt = min(now - last, 50ms)`），不补帧。
6. 窗口尺寸变化 / 横竖屏切换：重算 `--card-size`、卡距参数、`pos` 取整到最近中心，不丢状态；旋转中则重算后继续。

### 4.2 完整状态表

| # | 状态 | 触发条件 | 画面（视觉） | 可操作 / 行为 | 文案与无障碍 |
|---|---|---|---|---|---|
| 1 | **loading 加载中** | 页面打开后、IndexedDB 读取与 manifest 校验完成前（通常 < 300ms） | 环境背景为默认深色径向微光；舞台中央出现 5 个骨架卡片（居中卡 340px 圆角 22 玻璃灰，左右各 2 张缩小、无图），整体 `opacity .6` 带极轻呼吸（1.8s，reduced-motion 下静止）；header 与 dock 已就位但 `aria-disabled`，计数徽标显示 `…` 或空 | 不接受交互；不显示空态；兜底：若 1200ms 后仍未就绪，直接进入可用的空态并 toast 提示（见 §7） | 骨架 `aria-hidden="true"`；`#a11y-status` 播报「正在打开你的图片库」；`body[data-app-state="loading"]` |
| 2 | **empty 图片库 0 张** | 加载完成且可见照片数 = 0（用户删光，或示例被移除且未添加自己的照片） | 舞台卡片清空，中央显示 `empty-state` 玻璃卡（宽 440 桌面 / 340 移动，居中）：顶部小插画（叠放照片线稿 SVG，`--lf-ink-3`），标题「还没有照片」，正文「先放几张照片进来，再让运气帮你挑一张。」；主按钮「添加照片」；文字按钮「恢复示例图片」（仅当存在被隐藏的示例时显示，否则不显示）。环境背景保留默认暖金光斑 | 点「添加照片」= 打开文件选择器（同时打开图片库面板？不：直接打开文件选择器，添加成功后留在主舞台）；点「恢复示例图片」= 恢复全部示例并 toast；拖文件到窗口任意处可用；Dock 的「抽取」禁用、分段与开关仍可调但无实际作用；`←/→/空格` 均无效（不报错） | 状态播报：「图片库是空的，点「添加照片」或把照片拖进窗口」；draw-button `aria-disabled="true"`，`aria-label="没有可抽的图片，请先添加图片"`；`empty-state` 内按钮 `data-testid="empty-add"` / `data-testid="empty-restore"` |
| 3 | **只有 1 张照片** | 可见照片数 = 1 | 该卡居中、正面、无邻居（不复制、不倾斜、不旋转），倒影正常；空闲**不自动旋转**（无处可转）；`pos` 恒为 0 | 拖动无效（或橡皮筋回弹后弹回）；`←/→` 无效（可播报「只有这一张」一次，限流）；点「抽取」合法：该卡原地快速脉冲 + 光环 + 铃音（不做整圈旋转，避免假转），视为抽中并飞入托盘；分段选 3/5 时按 §4.3 夹紧规则只抽 1 张并 toast | 落定播报：「现在居中：第 1 张，共 1 张」；抽中播报：「抽到第 1 张，已放进结果（共 1 张）」；`center-card` 存在且 `data-index="0"` |
| 4 | **idle 空闲** | 就绪、无悬停、无拖动、无旋转、无 Sheet、无拖放、可见照片 ≥ 2、页面可见 | 7 张（移动 5 张）Cover Flow 静置；首次 2.6s 后、其后每 3.2s 向下一张平滑推进 1 格（推进 1000ms，`--ease-in-out`；抽取后等待 4.2s 再恢复自动轮播），推进后背景在落定瞬间交叉淡化；居中卡有静态暖金/取色光斑与柔和投影；dock 的抽取按钮带非常克制的流光（悬停时触发 1 次，不永久循环）；第一次闲置 900ms 后浮现首次引导气泡（若未看过） | 拖动 / 点击左右卡 / 键盘 ←→ / 点「抽取」/ 空格；悬停舞台暂停自动轮播；悬停在居中卡上进入状态 5；悬停 dock 不暂停（只有悬停舞台区域才暂停） | 自动轮播**不播报**（避免屏幕阅读器被打断）；`stage` `aria-roledescription="封面轮播"`，`aria-label="幸运封面轮播，共 {n} 张"` |
| 5 | **hover-center 悬停居中卡** | 指针悬停在当前居中卡（非触摸） | 居中卡轻微上浮 `translateY(-6px) scale(1.018)`（220ms ease-out），投影略加深，边缘高光变亮；背景不动；自动轮播暂停；光标 `grab`（拖动时 `grabbing`） | 单击居中卡 = 轻微「确认」回弹（不改变照片，不抽取）；按住拖动 = 进入状态 6；移到邻卡：邻卡不发起点击（点击邻卡 = 将其转到中心）；移出舞台恢复 idle | 不播报悬停；卡片 `tabindex="-1"`（焦点不落到每张卡，由 stage 统一管理方向键） |
| 6 | **dragging 拖动中** | 在 stage 上 pointerdown 并移动超过 10px（或触摸横滑超过 10px 且横向位移 > 纵向） | `pos` 1:1 跟手：`pos = dragStartPos - dx / stepPx`（`stepPx` 桌面 268px、移动 152px，即一张中心卡的邻位位移）；卡片实时重排、实时倾斜；居中卡失去落定光环，背景保持上一次落定图不变；越界时对 `pos` 施加橡皮筋（`rubberband(overshoot, 1.2, 0.55)`，最多拖出 1.2 格，松手回弹）；自动轮播暂停 | 松手：读取最近 100ms 速度 `v`（张/秒），用投影公式 `end = pos + project(v)`（`decelerationRate = 0.998`，再按每张步长换算：`projectedCards = (v_px_per_s / 1000) * 0.998 / (1 - 0.998) / stepPx`，上限 ±6 张），吸附到 `round(end)`；以释放速度作为初速度做临界/轻微回弹弹簧（damping .82, response .38s），到位后进入 landed。`pointercancel` / `lostpointercapture` 按速度为 0 吸附。单击（位移 < 10px）视为点击：点到哪张就把哪张转到中心 | 播报仅在一次手动落定之后（去抖 250ms）：「现在居中：第 2 张，共 20 张」；拖动中不连播；`body[data-app-state="dragging"]` |
| 7 | **spinning 单抽**（抽取张数 = 1） | 点「抽取」/ 按空格（且可见照片 ≥ 1、不在 spinning） | 立刻把背景冻结在当前落定图；卡片进入高速旋转：`pos` 连续加速 0→满速（约 620ms）→ 匀速（中段 0-1.15s）→ 三次缓出减速（约 1500ms），总时长约 2.2-3.3s（首次或距上次落定超过 8s 时；之后 1.8-2.7s），至少转 12 张牌（约 0.7 圈以上）后精确停在随机目标卡（曲线以 `design-motion.md` §3.3-3.4 为准）；卡片有速度驱动模糊（≤ 4px）与轻微横向拉伸；dock 的抽取按钮变为「抽取中」并出现细进度环/脉冲；`skip-hint` 在舞台底部中央淡入「点一下，直接看结果」；居中卡的光晕暂时熄灭或随速度减弱；**背景 0 次更换**；WebAudio 播报启动 whoosh + 过卡 tick（限速 30ms 一次）+ 落定前的渐弱 | 点击舞台任意处 / 按 Esc / 空格 / Enter = 跳到结果；点 header 图片库 = 跳到结果后打开面板；其它控件（分段、开关、拖动）禁用；音效关闭时只有视觉 | 开始播报（polite，延迟 150ms）：「正在抽一张」；按钮 `aria-label="正在抽取，点一下可跳到结果"`，`data-state="spinning"`；`skip-hint` 可见且 `aria-hidden="true"`（避免重复） |
| 8 | **spinning 多抽**（抽取 3 或 5 张，按夹紧后的实际张数 K） | 点「抽取」且张数 = 3/5 且可见照片 ≥ 2 | 第 1 张：完整旋转（首次约 2.2-3.3s，若 8s 内抽过则 1.8-2.7s）并落定入托盘（飞行 360ms）；落定后 560ms 启动第 2 张：较短旋转（1.8-2.7s），落定；以此类推共 K 次。按钮文案固定「抽取中」+ 次级小字进度（如 `2/3`，桌面显示在按钮内右侧或按钮下方 6px，移动端显示为按钮内文案「抽取中 2/3」）；`skip-hint` 持续显示「点一下，跳过剩下的」；背景只在**每次落定那一刻**交叉淡化到该张（每张一次，不频闪）；旋转方向始终向前（+），不来回倒转 | 每次落定：光环 + 弹簧 + 铃音（音高按顺序略升，如第 1 张 C6、第 2 张 E6、第 3 张 G6，最多 5 个音阶梯，营造「连连中」的愉悦但不吵闹）；缩略图飞入托盘对应槽位；点击 / Esc 跳过：立即落定当前正在转的这一张，**取消尚未开始的抽取**，进入 landed；全部完成后进入 landed | 开始播报：「正在抽 3 张，第 1 张」；每次落定播报：「抽到第 2 张，已放进结果（2/3）」；跳过播报：「已跳过，抽到第 1 张，共 3 张」；按钮保持 `data-state="spinning"`，`data-progress="2/3"` |
| 9 | **landed 落定（刚抽中）** | 单抽/多抽最后一次完成，或手动吸附到位 | 抽中的那张居中：落定瞬间弹簧（scale 1 → 1.045 → 1，约 360ms）+ 中心暖金环脉冲（700ms 单次扩散，不做循环）+ 一张卡片光辉（中心图标 sparkle 小符号 0.9s 淡出，可选，不做彩带）；背景交叉淡化到该图（700ms）；托盘：新缩略图落位并做 1 次弹性放大；持续 900ms 后若状态未变，光环衰减为静态居中态（仍比 idle 略亮）；随后闲置 4.2s 重新进入 idle 自动轮播（若期间无交互） | 可立即再次拖动 / 键盘 / 再次抽取；`body[data-state]` 处于 `landing` / `collecting`，全部收尾后回到 `idle`；画面不阻塞任何操作（无锁） | 播报见上；`center-card` 上的 `data-picked="true"` 持续 1200ms 后清除；焦点保持在触发按钮（抽取按钮），不移走 |
| 10 | **托盘空 result tray empty** | 初始、已清空、或抽中的照片全被移除 | `result-tray` 带 `hidden`，完全不占位；Dock 仍浮在底部；hint-bar 不变 | 无 | `result-tray[hidden]`；清空按钮不存在 |
| 11 | **托盘有内容 result tray full** | 至少 1 次抽中 | 玻璃托盘浮现在 dock 上方 12px：左侧小标题「本轮抽到」，其后横排方形圆角缩略图（桌面 48×48、移动 42×42，间距 8px），每张左上角有 14px 圆形序号徽标（1、2、3…，深底白字）；右侧「清空」文字按钮（垃圾桶图标 + 文案）。缩略图 ≤ 5 张时完整展示；> 5 张时横向滚动 + 左右渐隐遮罩（桌面最大宽 720px，约显示 5-6 张）。托盘出现/消失用 260ms 上移淡入（reduced-motion：淡入） | 点缩略图 = 将该照片转回中心（若存在；已移除的不存在）；点「清空」= 立即清空并隐藏托盘 + toast 带「撤销」（6000ms 内可恢复全部）；继续抽 = 追加到托盘（不覆盖）；「本轮抽到」下的序号连续累加 | 托盘 `aria-label="本轮抽到的封面，共 {n} 张"`；每张缩略图 `aria-label="第 {k} 张抽中的封面"`（若有）：可聚焦按钮；`tray-clear` `aria-label="清空本轮抽到的封面"`；清空后播报「已清空本轮结果」 |
| 12 | **Sheet 打开：添加磁贴** | 点 header 图片库 / 空态 CTA / 面板内「添加照片」 | 遮罩淡入 + 面板进入（桌面 scale .96→1 + opacity，从图片库按钮方向 `transform-origin: top right`；移动端从底部上滑 360ms，关闭走同一路径下滑）。头部：标题「图片库」+ 副标题；工具栏：主按钮「添加照片」（plus 图标）；网格第一格为添加磁贴：虚线圆角框（`1.5px dashed rgba(255,255,255,.28)`），中央 plus 图标 + 「添加照片」，悬停提亮，拖拽悬停其上也高亮 | 点添加磁贴或工具栏按钮 = 打开系统文件选择器（`multiple`）；也可继续把文件拖进窗口（Drop overlay 盖在 Sheet 之上）；Tab 焦点被限制在面板内 | 面板 `role="dialog" aria-modal="true" aria-labelledby="sheet-title" aria-describedby="sheet-subtitle"`；打开时播报「已打开图片库，共 {n} 张照片」；添加磁贴 `aria-label="添加照片，可一次选择多张"` |
| 13 | **Sheet 打开：网格** | Sheet 打开且照片 ≥ 1 | 网格（桌面 5 列 / 移动 3 列，gap 12/10px，正方形磁贴圆角 16px，`object-fit: cover`，`loading="lazy"`）。排序：示例照片在前（按 manifest 顺序），用户照片按添加时间倒序在后。示例磁贴左下角有 11px 半透明「示例」小字标签（不是浮夸药丸，`rgba(0,0,0,.55)` 底，白字，圆角 6px，内边距 2px 6px）；用户磁贴无标签。超过 50 张正常网格滚动（见 §4.4），面板不卡顿：缩略图 `decoding="async"`；超过 120 张时启用超简单窗口化或 `content-visibility: auto` | 点照片本身 = 无操作（不导航、不选中；避免误触）或可选的「设为居中」：决定：点照片 = 关闭面板并把该张转到中心（有明确收益）；悬停 / 键盘聚焦到磁贴时，右上角出现 28×28（移动端常显 30×30）移除圆钮（close 图标），点它 = 立即移除（无确认框），toast「已移除这张照片」+「撤销」；被移除示例的磁贴从网格消失；点「恢复示例图片」= 全部回来 | 网格 `role="list"`；每项 `role="listitem"`，`aria-label="第 3 张照片，示例"` / `"第 21 张照片，你添加的"`；移除按钮 `aria-label="移除第 3 张照片"`；删除后焦点移到下一张磁贴的移除按钮（没有则移到添加磁贴），并播报 toast |
| 14 | **Sheet 打开：删除中** | 点击某张的移除圆钮 | 该磁贴在 140ms 内 scale .92 + opacity 0 消失，网格其余项平滑补位（可用 FLIP 或直接 CSS grid 重排）；如果删除的是最后一张，网格切换为网格空态；如果还有被隐藏的示例，底部出现/更新「恢复示例图片（{k}）」；若托盘里有该照片，同步从托盘移除 | toast 出现「已移除这张照片」+ 撤销按钮 6s；重复删除连续触发时，单 toast 队列：后一条替换前一条（前一条的撤销窗口关闭，这正是「单实例」的取舍，需在验收中确认可接受）；撤销 = 把记录原样放回原位（示例放回原顺序，用户照片放回原时间位置） | 播报：「已移除第 3 张照片，可以撤销」；撤销按钮 `aria-label="撤销移除"` |
| 15 | **Sheet 打开：网格空态（0 张）** | 图片库内删到 0 张 | 面板内不显示空网格，而是居中空态块（padding 48px 0）：叠放照片线稿 + 标题「图片库是空的」+ 正文「点「添加照片」，或者把照片从桌面拖进窗口。」+ 主按钮「添加照片」+ 次按钮「恢复示例图片」（有可恢复时） | 同状态 2 的入口；面板保持打开 | 同左，播报「图片库是空的，可以添加照片或恢复示例图片」 |
| 16 | **drop overlay 拖放激活** | `dragenter` 携带 `Files`（`dataTransfer.types` 含 `Files`）进入窗口任意位置；`dragleave` 计数归零或 `drop` 时关闭 | 全屏遮罩（z=85）：`rgba(9,10,13,.72)` + `backdrop-filter: blur(10px)`（reduced-transparency 实色）；中央一个大玻璃卡（400×240）：虚线描边 2px 暖金 `--lf-accent`，中央向上箭头托盘线稿 SVG，标题「松手，把照片放进图片库」，副文「支持 JPG、PNG、WebP、GIF、AVIF、HEIC，可一次放多张」；进入 160ms 淡入；拖动期间卡片微呼吸（reduced-motion：静止） | 继续拖 = 遮罩保持；松手（drop）= 关闭遮罩，立即开始处理文件；拖出窗口 = 关闭；拖动的若是页面内元素（非 Files），不显示遮罩；遮罩本身 `pointer-events: none`，不干扰 drop 事件（监听挂在 window） | 遮罩 `aria-hidden="true"`，不抢焦点；开始处理后通过 live region 播报「正在处理 5 张照片」 |
| 17 | **toast 变体** | 见 §5.4 文案表 | 单实例胶囊，位于顶部居中（桌面 top 92、移动 header 下）；左侧 18px 语义图标（成功：对勾圆；信息：感叹号圆或 sparkle；错误：警告三角或叉圆），中间文案最多 2 行，右侧可选操作按钮（「撤销」为暖金文字按钮，或「去恢复」等）。出现：向下 8px + 淡入 260ms；自动消失 2600ms（错误 4200ms，带操作 6000ms）；悬停或焦点在 toast 内时暂停计时；默认单实例（新 toast 替换旧 toast）。若沿用 motion 的两条上限，最新一条带 `data-testid="toast"`，旧条加 `data-testid="toast-old"` | 带操作按钮的 toast 可 Tab 聚焦；按 Esc 可关闭当前 toast（不关闭 Sheet；若 Sheet 打开则先关 toast？规定：Esc 优先关闭 toast，若无 toast 再关 Sheet）；点击操作按钮执行并立即收起 | 容器固定 `role="status" aria-live="polite"`；**错误类**额外把同一文案写入 `#a11y-alert[role="alert"]`（assertive），文案见 §5.4/§5.5；不自动聚焦 toast，避免打断键盘用户 |
| 18 | **图片库 > 50 张** | 可见照片数 51..300 | 与普通网格完全一致，不出现分页、不出现「加载更多」：面板内容区独立滚动（滚动条细样式，macOS 浮层滚动条）；工具栏右侧计数随滚动 sticky 在工具栏内（工具栏 `position: sticky; top: 0` 于面板滚动容器内，毛玻璃底用实色 `rgba(18,20,27,.86)`，不再叠 backdrop-filter）；当总数 > 100 时，计数文案变为「共 128 张（示例 20，我的 108）」。顶部工具栏保持可见。副标题补充「照片越多，抽中喜欢的概率越小，但不影响使用。」（仅 > 50 时出现在工具栏下方一行 12px 提示；≤ 50 不显示） | 删除后滚动位置保持不跳回顶部；添加新照片后滚动到新照片所在位置（用户照片按时间倒序在最前？冲突：示例在前。处理：添加成功后滚动到「我的」区第一张 = 示例区之后，并在该处插入一张 1px 分隔 + 小标题「我的照片（{m}）」；只有存在用户照片时才显示这个分组标题，示例分组标题「示例照片」同理。≤ 50 张也显示两个轻量分组标题，便于理解。修订状态 13：网格为两个分组：示例在前、我的在后，各有一个 12px 分组小标题） | 播报：「图片库共 128 张照片」；网格不一次性朗读全部（正常列表语义） |
| 19 | **不重复耗尽自动重置** | 开启「不重复」，本次请求张数 C（夹紧后 effective = min(C, N)），本轮未抽过的剩余池 `pool = 照片 - 本轮抽过的`，且 `pool.length < effective` 且 `N >= effective` | 在开始旋转前瞬间：**清空本轮托盘**（带 220ms 收起动画）与「本轮抽过」集合，即新的一轮开始；随后正常抽取 effective 张互不相同的照片；若 pool.length === 0 走同一路径 | 用户看到：旧托盘收起，抽取正常进行 + 一条信息 toast：「这一轮都抽过啦，已重新开始」（pool 为 0）或「剩下的不够抽 {effective} 张，已重新开始这一轮」（部分剩余）；新抽到的进托盘；「不重复」开关保持开启。若 N < C（照片总数本身不够）：先夹紧到 N，不触发重置条件（因为 pool 首次 = N >= effective），只 toast 夹紧提示 | 播报同 toast；`data-testid="toast"` 出现信息变体 |
| 20 | **请求张数 > 可用张数（夹紧）** | C = 5，但 N = 2（或 N = 3）；C = 3 且 N = 1 或 2 | 开始抽取前：`effective = min(C, N)`；分段控件视觉上**保持用户选的 5**（不擅自改用户设定），抽取按钮执行 effective 次旋转；托盘只增加 effective 张 | 用户看到：旋转 normal 进行 + 信息 toast：「只有 2 张图片，这次抽 2 张」（每次抽取都提示一次，不叠加）；单张 N=1 时走状态 3 的原位脉冲；抽取完成后分段仍是 5 | 按钮 `aria-label="抽取 5 张封面"`（保留用户意图），实际播报「只有 2 张图片，这次抽 2 张」「正在抽 2 张，第 1 张」 |
| 21 | **添加照片处理中（Sheet 或主舞台均可）** | 选中文件 / drop 后，压缩与入库期间 | 拖放或选择后立即：若在主舞台，呼出一个小型玻璃进度条（toast 位置或舞台底部）「正在处理 2 / 5」带 4px 线性进度；若在 Sheet 内，工具栏的添加按钮变为禁用并显示「正在处理 2 / 5」，添加磁贴显示 spinner 环 + 「处理中」；已有照片仍可浏览 | 处理期间禁止再次打开文件选择器与 drop 新批次（drop 新批次排队或忽略并 toast「正在处理上一批，稍等一下」）；可关闭 Sheet 吗？规定：处理期间关闭按钮仍可用，但处理继续在后台完成并 toast 结果；焦点管理不阻断 | 添加按钮 `disabled`，`aria-label="正在处理，第 2 张，共 5 张"`；live region 仅播报开始与结束，不逐张朗读 |

### 4.3 抽取算法与随机性（实现约定）

```
function planDraw() {
  const N = visiblePhotos.length;
  if (N === 0) return null;
  const C = state.count;                  // 1 | 3 | 5（用户选择）
  let notices = [];                       // 需要 toast 的提示
  let effective = C;
  if (N < C) { effective = N; notices.push('clamp'); }

  let pool = visiblePhotos.map(p => p.id);
  let resetTray = false;                          // true 时本次抽取开始前清空托盘（本轮重置）
  if (state.noRepeat && tray.length > 0) {
    const picked = new Set(roundPickedIds);       // 本轮已抽过 == 当前托盘里的照片 id
    const remaining = pool.filter(id => !picked.has(id));
    if (remaining.length < effective && N >= effective) {
      // 剩余的照片凑不够这次要抽的张数（含 0）=> 自动重置这一轮
      notices.push(remaining.length === 0 ? 'reset-exhausted' : 'reset-partial');
      resetTray = true;
      roundPickedIds.clear();
      pool = visiblePhotos.map(p => p.id);
    } else {
      pool = remaining;
    }
  }
  // 单次抽取内始终不重复（不放回抽样），即使「不重复」关闭
  const picks = shuffle(pool).slice(0, effective);
  if (state.noRepeat) picks.forEach(id => roundPickedIds.add(id));
  return { picks, notices, resetTray };
}
```

- 若 `resetTray === true`：在启动第一次旋转前先收起并清空托盘（`tray = []`），插入第一批新缩略图时托盘再出现；本轮记录只剩新 picks。
- 随机源用 `crypto.getRandomValues`（有则用）否则 `Math.random`；洗牌用 Fisher-Yates。QA 可用 `__lucky.setRandom(fn)` 替换成确定性序列（motion 规格 §3.2 已有此钩子）。
- 「不重复」关闭时：`roundPickedIds` 不启用/不累计，跨次可重复；单次多抽内部仍不放回（与 motion 规格 §3.2 一致）。
- `roundPickedIds` 在以下时刻清空：点「清空」托盘（清空后托盘为空，本轮自然结束）、关闭「不重复」开关、可见照片集合变化后对已不存在的 id 做清理、一轮重置时。清空托盘后「撤销」恢复托盘，同时恢复 `roundPickedIds` 快照。本轮 = 托盘内容，二者始终一致。
- 跳过（skip）时：当前正在转的目标视为已抽中并保留；尚未开始的 picks **不**计入 `roundPickedIds`、不进托盘。
- 旋转目标位置：采用 motion 规格 §3.3 的前进距离 `T = T0 + mod(target - c - T0, N)`（首次 `T0=12`，后续 `T0=9`），`pos` 结束在精确整数，不漂移；速度曲线用 §3.4（加速 620/520ms、减速 1500/1200ms、峰值 12.5-17 张/秒）。

### 4.4 大图库（> 50 张）呈现细节

- 照片数 51-300：网格保持 `repeat(5, 1fr)` / `repeat(3, 1fr)`，行高由 `aspect-ratio: 1` 决定；每张缩略图用 IndexedDB 里存储的压缩图（≤ 1600px JPEG），`loading="lazy"` + `decoding="async"`，滚动容器 `contain: layout paint` 或 `content-visibility: auto; contain-intrinsic-size: 120px`。
- 轮播本身：DOM 中始终保留全部 N 个卡片节点（300 个 img 均为已解码的本地 blob URL；为控制内存，超过 60 张时对 `|d| > 4` 的卡片 `img.loading="lazy"` 不必强制，因为 blob 已在内存）。卡片只对 `|d| <= 4` 的节点写 `transform/opacity`，其余设 `visibility: hidden` 且不更新（每帧循环只处理可见索引窗口 ±5，O(1)），保证 300 张也 60fps。
- 背景只取居中这一张，与总数无关。
- 采样 photos 20 张，用户可加至 300 张，总共上限 300（含示例）。工具栏计数文案：「共 {N} 张（示例 {s}，我的 {u}）」；当 N > 50 在工具栏下方显示一行说明：「照片有点多，滚动挑选就好。」（12px，`--lf-ink-3`）。

---

## 5. 中文文案全集（Copy Deck）

**语气**：像一个靠谱的朋友在旁边说话。短句、具体、不煽情、不用感叹号堆情绪、不用 emoji、不用 em-dash、不用夸张词（「极致」「震撼」「惊喜连连」）。品牌英文固定写法 `Lucky Flow`，中文名固定 `幸运封面`，中间用空格不用中点。

### 5.1 品牌与页面元信息

| Key | 文案 | 使用位置 / 备注 |
|---|---|---|
| `brand.en` | `Lucky Flow` | 品牌胶囊主行、`<title>` 前半 |
| `brand.zh` | `幸运封面` | 品牌胶囊副行 |
| `brand.aria` | `Lucky Flow 幸运封面` | 品牌胶囊 `aria-label` |
| `doc.title` | `Lucky Flow · 幸运封面` | `<title>` |
| `doc.description` | `让运气帮你从照片里挑一张封面。` | `<meta name="description">` |
| `tagline.en` | `Let luck choose the cover.` | 英文品牌口号。出现于：首次引导（小字上行）、空态可选、`<!-- 不放在 header，不占舞台 -->` |
| `tagline.zh` | `把下一张封面，交给运气。` | 首次引导正文标题 / 空态与文档说明。舞台上不常驻大标语，照片才是主角 |
| `loading.label` | `正在打开你的图片库` | `#a11y-status` live region，仅加载时 |
| `boot.error` | `图片没加载出来，先试着恢复示例图片吧。` | 初始化异常时 toast（error） |

### 5.2 Header

| Key | 文案 | 备注 |
|---|---|---|
| `header.library` | `图片库` | 桌面可见文字；移动端仅图标，文字放 aria-label |
| `header.library.aria` | `打开图片库，当前 {n} 张照片` | `aria-label`；`aria-haspopup="dialog"` |
| `header.library.count` | `{n}` | 仅数字（`library-count` textContent）；> 99 显示 `99+` 但 `aria-label` 仍读完整数字 |
| `header.sound.on.label` | `音效` | 桌面可见文字；图标为喇叭 + 声波 |
| `header.sound.off.label` | `静音` | 桌面可见文字；图标为喇叭 + 斜杠 |
| `header.sound.aria` | `音效` | 固定 `aria-label="音效"`，开/关只通过 `aria-pressed="true\|false"` 与图标变化表达（遵循 ARIA：pressed 控件的可访问名称不要随状态改写） |
| `header.sound.tooltip` | `音效开关` | 原生 `title`，可选 |
| `header.brand.tip` | 无 | 品牌胶囊不加 tooltip、不可聚焦 |

### 5.3 舞台、Dock、托盘、提示

| Key | 文案 | 备注 |
|---|---|---|
| `stage.aria` | `幸运封面轮播，共 {n} 张照片` | stage `aria-label`；`aria-roledescription="封面轮播"` |
| `card.alt` | `第 {i} 张封面，共 {n} 张` | 若实现沿用 motion 的池化卡（9 张 `.cf-card` 全部 `aria-hidden="true"`），则改用 `#srLive` 播报 `现在居中：第 {i} 张，共 {n} 张`；两种方案二选一，不暴露文件名隐私 |
| `dock.segment.group` | `抽几张` | 分段 `role="radiogroup" aria-label="抽几张"`。可见小标签可选：桌面在分段左侧显示 12px「抽几张」，移动端不显示文字标签，仅组 aria-label |
| `dock.segment.1` | `1 张` | 选项按钮；`aria-label="抽 1 张"` |
| `dock.segment.3` | `3 张` | `aria-label="抽 3 张"` |
| `dock.segment.5` | `5 张` | `aria-label="抽 5 张"` |
| `dock.norepeat` | `不重复` | 开关可见文字（桌面）；移动端可见文字同为「不重复」（12.5px）。**默认开启** |
| `dock.norepeat.aria` | `本轮不重复抽取` | `role="switch"`，默认 `aria-checked="true"`；开启时 `title="这一轮抽过的不再抽"` |
| `dock.norepeat.on.toast` | `已开启不重复，这一轮抽过的会跳过` | 仅在「托盘非空且开启」时点开开关触发一次；托盘为空时开/关不弹 toast（info） |
| `dock.norepeat.off.toast` | `已关闭不重复` | 可选；建议不弹，减少噪音。定：关闭不弹 toast，仅视觉与按下音反馈 |
| `dock.draw.idle` | `抽取` | 主按钮；`aria-label` 见下 |
| `dock.draw.idle.aria.1` | `抽取 1 张封面` | 按当前选择动态：`抽取 {C} 张封面` |
| `dock.draw.spinning` | `抽取中` | 桌面按钮内文字；多抽时按钮右侧（桌面）/按钮内（移动）显示进度 `{k}/{K}`，如 `2/3` |
| `dock.draw.spinning.aria` | `正在抽取第 {k} 张，共 {K} 张，点击或按 Esc 可跳到结果` | - |
| `dock.draw.disabled.aria` | `没有可抽的图片，请先添加图片` | 0 张时禁用态 |
| `dock.draw.skip.toast` | 无 | 跳过不弹 toast |
| `skip.hint.single` | `点一下，直接看结果` | `skip-hint` 桌面与移动同一句（移动端可点区域遍及舞台）；若按 motion 规格放进抽取按钮内（`.draw-btn__hint`），允许短版 `轻点跳过` |
| `skip.hint.multi` | `点一下，跳过剩下的` | 多抽进行中且 > 1 张待抽时；按钮内短版 `轻点跳过` |
| `skip.hint.aria` | 无（`aria-hidden="true"`） | 避免与 live region 重复 |
| `tray.label` | `本轮抽到` | 托盘左侧小标题；`aria-label="本轮抽到的封面，共 {n} 张"` |
| `tray.item.aria` | `第 {k} 张抽中的封面，点击放回中间` | 缩略图按钮 `aria-label`；照片已被移除时不存在 |
| `tray.clear` | `清空` | 桌面可见文字；`aria-label="清空本轮抽到的封面"`；移动端保留文字「清空」（宽度够，托盘右端） |
| `tray.clear.toast` | `已清空本轮结果` | 带操作按钮「撤销」，6000ms |
| `tray.undo.aria` | `撤销清空，恢复本轮结果` | - |
| `hint.desktop.parts` | `←` `→` `翻看` ｜ `空格` `抽取` ｜ `拖动` `旋转` ｜ `点击` `跳过` | 桌面左下 4 组；前两个键名渲染为 `<kbd>`，后两个为文字键帽；整条 `aria-hidden="true"` |
| `hint.desktop.compact` | `← → 翻看 ｜ 空格 抽取` | 1024-1239px 宽度 |
| `hint.mobile` | `左右滑动翻看` | 移动端轮播下方，12px，`--lf-ink-3`；`aria-hidden="true"` |
| `onboarding.tagline` | `Let luck choose the cover.` | 首次引导卡片小字（英文，10.5px，大写？不，正常大小写，字距 0.08em，`--lf-ink-3`） |
| `onboarding.title` | `把下一张封面，交给运气` | 首次引导标题 15px 600 |
| `onboarding.body` | `左右拖动翻看照片，点「抽取」让它停在中间。` | 正文 13px |
| `onboarding.dismiss` | `知道了` | 小胶囊按钮；点击或首次点「抽取」后永久关闭（localStorage `luckyflow.onboard.v1`）；`aria-label="关闭新手提示"` |
| `onboarding.position` | 桌面：dock 上方居中，托盘之上 12px（若无托盘在 dock 上方 14px）；移动：dock 上方（同理）。带指向 dock 的小尖角 | 不遮住居中卡；3 次交互后自动消失也可（定：仅点「知道了」/ 首次抽取 / 首次拖动后消失，不自动倒计时，避免用户没看完） |

### 5.4 图片库面板（Sheet）

| Key | 文案 | 备注 |
|---|---|---|
| `sheet.title` | `图片库` | 标题 24px |
| `sheet.subtitle.default` | `共 {N} 张，示例 {s} 张，你添加的 {u} 张。都只存在这台电脑上，不会上传。` | 当 u=0 时简化为：`共 {N} 张示例照片。都只存在这台电脑上，不会上传。` |
| `sheet.subtitle.zero` | `还没有照片。添加几张，或者恢复示例图片。` | 0 张时 |
| `sheet.close` | 无可见文字（图标） | `aria-label="关闭图片库"`，44×44（桌面 40×40 热区 44） |
| `sheet.add` | `添加照片` | 工具栏主按钮（plus 图标） |
| `sheet.add.aria` | `添加照片，可一次选择多张` | - |
| `sheet.add.processing` | `正在处理 {k}/{total}` | 处理中按钮状态 |
| `sheet.add.tile` | `添加照片` | 网格第一格磁贴文字；副字「点这里选照片，或直接拖进来」11.5px |
| `sheet.add.tile.aria` | `添加照片，可一次选择多张，也可以把照片拖进窗口` | - |
| `sheet.count` | `共 {N} 张（示例 {s}，我的 {u}）` | 工具栏右侧；N ≤ 50 时也可显示简版 `共 {N} 张`；定：始终用完整版，信息清楚且不占多少宽度（桌面）；移动端隐藏括号部分只显示 `共 {N} 张` |
| `sheet.group.samples` | `示例照片` | 分组标题 12px 600 `--lf-ink-2`，后跟计数 `{s}` |
| `sheet.group.mine` | `我的照片` | 同上，后跟计数 `{u}`；u=0 时不显示此分组 |
| `sheet.sample.tag` | `示例` | 示例磁贴左下角小标签 |
| `sheet.item.aria.sample` | `第 {i} 张照片，示例，点击放到中间` | 磁贴按钮语义：整格为一个「查看/居中」按钮，内部移除按钮独立可聚焦（避免按钮嵌套：磁贴用 `<div role="listitem">`，内含一个铺满的 `<button class="tile-hit">` 和右上角 `<button class="tile-remove">`，两者为兄弟） |
| `sheet.item.aria.user` | `第 {i} 张照片，你添加的，点击放到中间` | - |
| `sheet.remove.aria` | `移除第 {i} 张照片` | 移动端常显、桌面悬停/聚焦显示；`:focus-visible` 时必定显示 |
| `sheet.restore` | `恢复示例图片（{k}）` | k = 当前被隐藏的示例数；显示于工具栏右侧文字按钮（`undo` 图标）或面板底部 sticky 条；定：工具栏右侧，桌面「恢复示例图片（{k}）」，k=0 时隐藏；移动端同理 |
| `sheet.restore.aria` | `恢复 {k} 张被移除的示例图片` | - |
| `sheet.restore.all` | `恢复示例图片` | 空态里的同功能按钮（无数字时） |
| `sheet.hint.many` | `照片有点多，慢慢挑。` | N > 50 时显示在工具栏下一行（12px，`--lf-ink-3`） |
| `sheet.hint.drop` | `也可以把照片直接拖进这个窗口` | 副标题已说明可拖入；不重复 |
| `sheet.empty.title` | `图片库是空的` | 面板内 0 张 |
| `sheet.empty.body` | `点「添加照片」，或者把照片从桌面拖进窗口。` | - |
| `sheet.empty.restore` | `恢复示例图片` | 有隐藏示例时显示 |

### 5.5 空状态、拖放、Toast

| Key | 文案 | 备注 |
|---|---|---|
| `empty.title` | `还没有照片` | 主舞台 0 张 |
| `empty.body` | `先放几张照片进来，再让运气帮你挑一张。` | - |
| `empty.add` | `添加照片` | 主按钮 |
| `empty.restore` | `恢复示例图片（{k}）` | 有隐藏示例时显示；无数字版 `恢复示例图片` |
| `empty.drop.hint` | `也可以把照片直接拖进窗口` | 小字 12px |
| `drop.title` | `松手，把照片放进图片库` | 拖放遮罩主文案 |
| `drop.body` | `JPG、PNG、WebP、GIF、AVIF、HEIC 都可以，一次放多张也行` | 副文 |
| `toast.added.1` | `已添加 1 张照片` | success |
| `toast.added.n` | `已添加 {n} 张照片` | success |
| `toast.added.mixed` | `已添加 {n} 张，{m} 张没有加进来` | info/success 混合；细节看后面可选第二条？定：单 toast 合并，不排队 |
| `toast.duplicate.1` | `这张照片已经在图片库里了` | info |
| `toast.duplicate.n` | `有 {m} 张照片已经在图片库里了，没有重复添加` | info |
| `toast.notimage.n` | `有 {m} 个文件不是图片，没有添加` | error；示例：`.txt`、`.zip` |
| `toast.heic.n` | `有 {m} 张照片这个浏览器打不开，可以先用「预览」导出成 JPG 再试` | error；HEIC 解码失败专用，比通用「读不出来」更有帮助 |
| `toast.unreadable.n` | `有 {m} 张照片读不出来，换一张试试` | error；解码失败（损坏文件） |
| `toast.toobig.n` | `有 {m} 张照片超过 50 MB，没有添加` | error |
| `toast.storage.full` | `这台电脑的浏览器存储满了，新照片没保存上。先移除几张旧照片再试` | error，4200ms；数据一致性见 §6.6 |
| `toast.storage.unavailable` | `浏览器没开放本地存储，这次添加的照片关掉页面后会消失` | error，4200ms；IndexedDB 打开失败时，本次会话仍可用内存显示照片（降级） |
| `toast.limit.reached` | `最多能放 300 张，这次加到了上限` | info；本次添加了部分时用 `已添加 {n} 张，最多能放 300 张` |
| `toast.removed` | `已移除这张照片` | 带「撤销」；若移除的是示例：`已移除这张示例照片` |
| `toast.restored.k` | `已恢复 {k} 张示例图片` | success；k = 实际恢复数 |
| `toast.restored.0` | `示例图片都在图片库里` | info；不可恢复时不会触发 |
| `toast.cleared` | `已清空本轮结果` | 带「撤销」 |
| `toast.reset.exhausted` | `这一轮都抽过啦，已重新开始` | info |
| `toast.reset.partial` | `剩下的不够抽 {effective} 张，已重新开始这一轮` | info |
| `toast.clamp` | `只有 {N} 张图片，这次抽 {N} 张` | info |
| `toast.toast.action.undo` | `撤销` | 按钮可见文字；`aria-label` 更具体：`撤销移除` / `撤销清空` |
| `toast.toast.action.undo.remove` | `撤销移除` | aria-label |
| `toast.toast.action.undo.clear` | `撤销清空` | aria-label |
| `toast.skip.none` | 无 | 跳过不弹 toast |
| `toast.add.busy` | `上一批还在处理，稍等一下` | info；处理中再次 drop 时 |
| `toast.boot.timeout` | `加载有点慢，先显示空图片库` | error；1200ms 未就绪兜底 |
| `toast.draw.none` | `图片都被移走了，先去图片库加几张吧` | error；极端情况下旋转中图库被清空 |

### 5.6 图片库添加结果组合规则（toast 只出一条）

`processFiles()` 结束后统计：`added`（成功入库）、`duplicate`、`notImage`、`heic`、`unreadable`、`tooBig`、`limitCut`、`storageFull`。按优先级选一条：
1. `storageFull > 0` → `toast.storage.full`（error），已成功写入的保留；若 added>0 文案改为「已保存 {added} 张，后面的没保存上：浏览器存储满了」。
2. `added > 0` 且其它类别合计 > 0 → `已添加 {n} 张，{m} 张没有加进来`（m = 其余之和），info；细节不展开，用户能再试。
3. `added > 0` 且无其它 → `已添加 {n} 张照片`（success）。
4. `added === 0`：按数量最多/最需解释的一类选：`heic` 优先于 `unreadable` 优先于 `tooBig` 优先于 `notImage` 优先于 `duplicate` 优先于 `limitCut`。
5. 全部失败且只有 duplicate → `有 {m} 张照片已经在图片库里了，没有重复添加`（info，不是错误语气）。
6. 用户取消文件选择器（input 无文件）→ 什么都不发生，无 toast。

### 5.7 文案自查记录

- 全部中文均为短句，无「赋能 / 无缝 / 极致 / 一键 / 焕新 / 专属 / 沉浸」等套话。
- 全文无 emoji、无 em-dash（`—`/`–`）；范围与连接一律用普通连字符或分号。
- 标题与按钮不换行（已确认：`抽取`、`图片库`、`添加照片`、`清空`、`知道了`、`撤销` 均为 2-3 字）。
- 同一意图一个标签：打开面板统一叫「图片库」（按钮、标题、aria 一致）；添加统一叫「添加照片」；移除区别于清空：单张用「移除」，整轮结果用「清空」；恢复示例统一叫「恢复示例图片」。

---

## 6. 图片库 UX 流程（Photo Library）

### 6.1 入口

| 入口 | 位置 | 行为 |
|---|---|---|
| Header「图片库」按钮 | 桌面右上 / 移动右上图标 | 打开 `library-sheet`；旋转中先跳过当前旋转再打开 |
| 空态主按钮「添加照片」 | 舞台中央 `empty-state` | 直接打开文件选择器；添加成功后停留在主舞台并自动把第一张新照片转到中心；若失败也留在主舞台（toast 反馈） |
| 空态「恢复示例图片」 | 舞台中央 `empty-state`（有隐藏示例时） | 恢复全部被隐藏的示例，toast，照片出现在舞台，进入 idle |
| 面板内「添加照片」按钮与添加磁贴 | Sheet 工具栏 + 网格第一格 | 打开文件选择器（`multiple`） |
| 拖放任意位置 | 窗口任何位置（主舞台或 Sheet 打开时） | 显示 `drop-overlay`，松手后处理；Sheet 打开时添加完成后留在 Sheet 并刷新网格 |
| 键盘 | 无独立快捷键（用 Tab 到「图片库」按钮按 Enter/Space） | 不设隐藏快捷键，避免与输入法和浏览器冲突 |

打开面板时：记住触发元素 `lastTrigger`，关闭后焦点回到它（若触发元素已不存在则回到 header 图片库按钮）。

### 6.2 接受的文件类型

- `accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.gif,.avif,.heic,.heif"`
- 判定规则：先看 MIME 以 `image/` 开头，或扩展名在允许列表内（有些系统对 HEIC/AVIF 给空 MIME，按扩展名兜底）。**SVG / BMP / TIFF / ICO / PDF / 视频 / 文件夹一律视为「不是图片」**（SVG 是脚本攻击面且不适合当照片；不做展示）。
- 可解码性：实际以浏览器能否解码为准（`createImageBitmap` 或 `Image` 加载）。HEIC 在 macOS Safari 17+ 可解码，Chrome 多数版本不行 → 解码失败且扩展名是 `.heic/.heif` 时归入 `heic` 类，给出「用预览导出成 JPG」的具体建议；其它解码失败归入 `unreadable`。
- 单文件原始大小上限：50 MB（超过归 `tooBig`，不读入内存）。
- 多选：`multiple` 必填；一次最多处理 50 个文件？不设硬限，但 UI 上超 100 个时顺序处理，进度显示 `k/total`。拖动文件夹时浏览器可能给 0 个文件，忽略。

### 6.3 处理流程（每批）

```
用户选择/拖入 files
  -> 立即：关闭 drop-overlay；进入 processing 状态（按钮禁用 + 进度 "正在处理 0/N"）
  -> 过滤：体积、类型（notImage / tooBig）
  -> 逐个（顺序，一次 1 张，避免移动端内存峰值）：
       1. 指纹：fp = `${file.name}|${file.size}|${file.lastModified}`；先与已有用户照片的 fingerprint 比较（O(n) 小表）
       2. 解码：createImageBitmap(file) -> {width, height}（失败走降级：URL.createObjectURL + Image + decode()）
       3. 计算目标尺寸：maxEdge = 1600；若 max(w,h) > 1600，按比例缩放，长边 = 1600，短边 round；不放大
       4. 若无需缩放且 file.size <= 900 * 1024 且类型可本地直存（jpeg/png/webp/gif/avif）：
            内存中直接存原文件 blob（保留 GIF 动画）
          否则：
            - 画到离屏 canvas（OffscreenCanvas 优先，不支持用 <canvas>），用 createImageBitmap 的 imageOrientation:'from-image' 自动纠正 EXIF 旋转
            - canvas.toBlob('image/jpeg', 0.86)（透明 PNG/WebP 先铺 #0B0C10 底，再导出 JPEG；若原图有透明通道且体积本来就小，走直存分支保留透明）
            - toBlob 返回 null 或抛错 -> 降级：若原文件 <= 12 MB 直接存原文件；否则计入 unreadable
       5. 内容去重：对最终 blob 计算 64-bit 哈希（FNV-1a 双 32 位；不依赖 crypto.subtle，因为 file:// 非安全上下文可能没有），与已有用户照片 contentHash 比较，相同 -> duplicate（若是同指纹也 duplicate）
       6. 入库：IDB put { id, blob, name, width, height, createdAt, fingerprint, contentHash, size, kind:'user' }
          - QuotaExceededError / AbortError -> 记 storageFull，停止本批后续写入（已写入的保留）
       7. 更新进度（按钮文字 k/N），每张之间让出一帧（await new Promise(r => setTimeout(r, 0))）保持 UI 可响应
  -> 结束：刷新内存列表 + 舞台 + Sheet 网格 + 计数；toast（按 §5.6 规则）；退出 processing
```

- **上限 300 张（含示例）**：剩余名额 = 300 - 当前可见总数（示例 + 用户）。超过名额时只入库前 `名额` 张成功的，其余计 `limitCut`；若 added>0 且 limitCut>0 → `已添加 {n} 张，最多能放 300 张`。名额为 0 时直接 toast `最多能放 300 张，先移除一些再添加吧`。
- **进度反馈**：处理中 UI 明确显示 `正在处理 {k}/{total}`；按钮 `disabled`；添加磁贴出现 20px 旋转环（reduced-motion 下改为静态文字「处理中」）；主舞台场景用 toast 位置的进度胶囊。
- **幂等/竞态**：同一时刻只允许一批处理；处理中新的 drop/选择被忽略并 toast `上一批还在处理，稍等一下`（同一批内不重复提示）。
- **ID 生成**：`u_${Date.now().toString(36)}_${random}`；示例 ID 为 `s_01`..`s_20`（由 manifest 定义）。
- 内存中的图片 URL：每张照片维护一个 `URL.createObjectURL(blob)` 用于 `<img>`；删除/替换时 `revokeObjectURL`。示例图直接使用相对路径 `assets/samples/xx.jpg`（file:// 可用）。

### 6.4 重复判定

- 用户照片之间去重（两种命中任一即 duplicate）：`fingerprint = name|size|lastModified`，或 `contentHash`（最终压缩 blob 的 64-bit FNV-1a）。
- 用户照片与示例照片**不去重**：用户可能故意放一张和示例一样的图；允许。
- 同一批里两张一模一样的文件：第二张判定为 duplicate。
- 重复不报错，语气是告知：`这张照片已经在图片库里了`。

### 6.5 压缩与画质

| 项 | 规则 |
|---|---|
| 最大边 | 1600px（等比，不放大） |
| 编码 | JPEG，质量 0.86（`canvas.toBlob('image/jpeg', 0.86)`） |
| 直存原图条件 | 长边 ≤ 1600 且体积 ≤ 900 KB 且类型为 jpeg/png/webp/gif/avif（保留透明与 GIF 动画） |
| 透明处理 | 需要重编码且有 alpha 时先铺 `#0B0C10`（应用底色）再转 JPEG |
| EXIF 方向 | `createImageBitmap(file, { imageOrientation: 'from-image' })` 自动纠正；降级路径用 `<img>` + `image-orientation: from-image` 绘制 |
| 重编码失败 | 回退存原文件（≤ 12 MB）；否则 unreadable |
| 预计体积 | 1600px JPEG 0.86 约 250-600 KB/张，300 张约 75-180 MB，远低于常见配额（通常数 GB），但配额不足时按 §6.6 处理 |
| 不保留 EXIF | canvas 重编码天然去掉 GPS 等隐私信息（本地优先的加分项；文档注明直存原图的分支保留原始 EXIF，但不外传任何数据） |

### 6.6 持久化模型

**IndexedDB**（`js/library.js` 封装，支持 Promise；`onupgradeneeded` 建表）：

```
db name: luckyflow   version: 1
object store: photos   keyPath: "id"（不建索引；全量 getAll 后在内存排序，300 张量级无压力）
record: {
  id: "u_m1a2b3_xxxx",        // 示例不写入 IDB，只存用户照片
  blob: Blob,                  // 压缩后的 JPEG 或直存原图
  name: "IMG_2043.jpg",        // 仅用于 fingerprint 与调试，不显示给用户（避免隐私露出）
  width: 1600, height: 1200,
  createdAt: 1798262400000,
  fingerprint: "IMG_2043.jpg|2412331|1798200000000",
  contentHash: "9f3a1c0d5e7b2a44",
  size: 412345,
  kind: "user"
}
```

- 打开失败（隐私模式/被禁用）→ 进入**内存降级模式**：本次会话添加的照片只放内存，不报错阻断；添加成功时 toast 改为 `toast.storage.unavailable`；页面顶部不额外加横幅（保持安静），重载后自然消失。
- 写入失败 `QuotaExceededError` → 回滚该批未写入项，保留已写入项；toast `toast.storage.full`；不要 `deleteDatabase` 清用户数据。
- 读取时逐条校验 `blob instanceof Blob && blob.size > 0`；损坏记录跳过并 `delete`，不阻塞启动。

**localStorage**（全部 try/catch，不可用时静默降级）：

| Key | 值 | 说明 |
|---|---|---|
| `luckyflow.samples.hidden.v1` | JSON 数组，如 `["s_04","s_11"]` | 被用户移除的示例 id |
| `luckyflow.settings.v1` | `{"sound":true,"count":1,"noRepeat":true}` | header 音效、分段、开关（不重复默认开启） |
| `luckyflow.onboard.v1` | `"1"` | 首次引导已看过 |

- **排序**：示例（manifest 顺序，过滤 hidden）在前；用户照片按 `createdAt` 降序在后。托盘/抽取池基于这个合并列表。
- 启动流程：读 settings → 读 hidden → `indexedDB.open` getAll → 合并列表 → 生成 blob URL → 进入 idle 或 empty。
- `file://` 启动时 IndexedDB 在 Chrome/Safari 可用（按文件源隔离，不同浏览器互不相通，文案不承诺跨浏览器）；localStorage 同样可用。若用户从 file:// 换到 http://localhost，两套存储不共享，这点写进 README 而不是 UI。

### 6.7 移除、撤销、恢复

- **移除**：无确认弹窗（可撤销的操作不需要确认，符合 Apple「confirm only irreversible」）。点击后立即从内存列表、IDB（或 hidden 列表）、舞台、托盘里移除对应照片；托盘若因此变空则隐藏；若当前居中卡被移除，`pos` 自动对齐到相邻的现有照片并进入 landed/idle；若删到 0 张进入 empty。
- **撤销**：保留「待撤销快照」`undoRemoval = { record, source:'sample'|'user', index, prevTray? }` 6 秒。点「撤销」：用户照片把原记录 `put` 回 IDB 并恢复 blob URL；示例照片从 hidden 数组删掉该 id；列表恢复原索引位置；若托盘快照里它原本在，也放回托盘。第二个移除会覆盖上一份快照（单 toast 单撤销）。
- **连续撤销限制**：一次 toast 只能撤销最近一次移除；文档明确此为取舍（单 toast 实例优先，避免堆叠干扰舞台）。
- **恢复示例图片**：把 `hidden` 清空，重新合并列表，toast `已恢复 {k} 张示例图片`；若恢复后总数超过 300？不可能，示例最多 20 且总数上限 300 含示例（添加时已预留名额），无需处理。恢复按钮在 hidden 为空时隐藏。
- **清空托盘**：只清 `tray` 与 `roundPickedIds` 快照，不删照片；toast 带撤销。6 秒后真正丢弃快照（内存）。
- **隐私**：没有任何网络请求（除用户自己后来替换的示例图，默认全部本地文件）；不上传、不统计、不收集文件名展示在 UI（alt 用序号而非文件名）。

### 6.8 文件输入的键盘与无障碍

```html
<input id="add-photos-input" data-testid="add-photos-input" class="visually-hidden-input"
       type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif"
       tabindex="-1" aria-hidden="true">
```

- 视觉隐藏（`position:absolute; width:1px; height:1px; opacity:0; pointer-events:none`）但保留在 DOM，由所有「添加照片」按钮 `click()` 触发，因此键盘用户通过按钮（Enter/Space）即可打开系统选择器。
- 每次选择完成后把 `input.value = ''`，保证同一文件可再次选择（例如删掉后重加）。
- 拖放不是唯一方式：所有拖放功能都有按钮等价物（添加、恢复、移除、撤销）。
- 文件选择面板由操作系统提供，自带无障碍；添加按钮处理中 `disabled`，结束时恢复焦点到按钮。

---

## 7. 边界情况与错误处理矩阵

| # | 场景 | 处理 | 用户看到什么 |
|---|---|---|---|
| 1 | 首次打开，IndexedDB 空、无 hidden | 显示 20 张示例，idle，3 秒内出现首次引导 | 舞台 7 张（移动 5 张）卡片 + 引导气泡「把下一张封面，交给运气 / 左右拖动翻看照片，点「抽取」让它停在中间。」 |
| 2 | 所有照片被移除（含示例） | 进入 empty；dock 抽取禁用；图片库按钮计数 0 | 中央空态卡：标题 + 正文 + 「添加照片」+（有隐藏示例时）「恢复示例图片（20）」 |
| 3 | 只有 1 张 | 无自动轮播、无拖动位移；抽取 = 原位脉冲 + 光环 + 铃音 | 单张居中；点抽取后卡片轻弹一下并进托盘 |
| 4 | 选 5 张但只有 2 张 | 夹紧 effective=2，分段保持 5 | toast「只有 2 张图片，这次抽 2 张」；连转 2 次，托盘 2 张 |
| 5 | 选 3 张、共 5 张、开不重复：第 1 次抽 3（剩 2） | 第 1 次正常 3 张 | 托盘 3 张 |
| 6 | 紧接上一条再抽 3 张（剩 2 < 3） | 开始前清空旧托盘并重置本轮，toast「剩下的不够抽 3 张，已重新开始这一轮」，抽 3 张互不相同（可与上轮重复） | 旧托盘收起，旋转正常执行，托盘显示新抽到的 3 张 |
| 7 | 选 1 张、开不重复、把 20 张全抽过一遍后再抽 | pool=0 → 清空托盘并重置，toast「这一轮都抽过啦，已重新开始」 | 旧托盘收起 + 正常旋转 + 信息 toast，托盘从这张重新累计 |
| 8 | 关掉「不重复」，托盘已有 3 张 | 下次抽取仍可在全部照片中随机（可抽到托盘里已有的）；单次多抽内部仍互不相同 | 无额外提示 |
| 9 | 旋转中再点「抽取」/ 连点 | 忽略；按钮 `aria-disabled` 且无按压反馈 | 按钮保持「抽取中」 |
| 10 | 旋转中点击舞台 / 按 Esc / 空格 | `skipSpin()`：当前目标落定，剩余取消 | 立刻落定 + 光环 + 铃音；skip-hint 消失；多抽若还剩未抽，按钮恢复「抽取」 |
| 11 | 旋转中打开图片库 | 先跳过落定，再开面板 | 卡片落定，面板 360ms 后出现 |
| 12 | 旋转中把照片删光（Sheet 里） | 终止旋转，清托盘对应项，进入 empty | 舞台变空态 + toast「图片都被移走了，先去图片库加几张吧」 |
| 13 | 旋转中删除正在转的目标单张 | 安全落定到相邻照片，后续抽取取消 | 落定到别的照片，不给错误提示 |
| 14 | 旋转中切后台 / 锁屏再回来 | `dt` 钳制 50ms，不补帧，旋转从原处继续 | 无异常跳变 |
| 15 | 旋转中改窗口大小 | 重算参数，`pos` 保持连续，不中断 | 卡片平滑适配新宽度 |
| 16 | 托盘里某张照片在图片库被移除 | 同时从托盘移除该缩略图；若托盘空则隐藏 | 托盘少一张，无额外 toast（已有「已移除」toast） |
| 17 | 清空托盘后 6s 内点撤销 | 恢复全部缩略图与 `roundPickedIds` 快照 | 托盘原样回来 + toast 消失 |
| 18 | 连续清空 / 连续移除 | 后一条替换前一条，前一条撤销失效 | 只显示最新一条 toast |
| 19 | 添加非图片文件（.txt/.pdf） | 计入 notImage，不读入 | 全部非图片：「有 3 个文件不是图片，没有添加」 |
| 20 | 混合批次（2 张好 + 1 张 pdf + 1 张重复） | 好图入库 2 张 | 「已添加 2 张，2 张没有加进来」 |
| 21 | HEIC 在不能解码的浏览器（多数 Chromium） | 计入 heic | 「有 2 张照片这个浏览器打不开，可以先用「预览」导出成 JPG 再试」 |
| 22 | 损坏的 JPG | 计入 unreadable | 「有 1 张照片读不出来，换一张试试」 |
| 23 | 超大照片（> 50 MB） | 跳过，不读入内存 | 「有 1 张照片超过 50 MB，没有添加」 |
| 24 | 超大尺寸但 < 50 MB（如 8000×6000） | 缩到 1600 长边 JPEG 0.86 | 正常入库，无提示 |
| 25 | 透明 PNG 大图 | 重编码铺 `#0B0C10` 底转 JPEG | 正常入库；缩略图不出现白边 |
| 26 | 小 GIF（≤ 900KB、≤ 1600px） | 直存原文件，保留动画 | 舞台与缩略图照常播放（`<img>` 原生） |
| 27 | 大 GIF（> 900KB） | 重编码为静态 JPEG（第一帧），文档注明 | 正常入库；不额外提示 |
| 28 | 同一张照片选两次 | 第二次 duplicate | 「这张照片已经在图片库里了」 |
| 29 | 一次添加超过剩余名额（如已有 298 张，选 5 张） | 加 2 张，3 张计 limitCut | 「已添加 2 张，最多能放 300 张」 |
| 30 | 已达 300 张再添加 | 不处理 | 「最多能放 300 张，先移除一些再添加吧」（info） |
| 31 | 浏览器存储满（QuotaExceeded） | 本批已写入的保留，后续停止；记录回滚 | error toast「已保存 1 张，后面的没保存上：浏览器存储满了。先移除几张旧照片再试」（或纯 storage.full 文案） |
| 32 | IndexedDB 被禁用 / 打开失败 | 内存降级，本次可用 | error toast「浏览器没开放本地存储，这次添加的照片关掉页面后会消失」 |
| 33 | localStorage 不可用 | 设置与 hidden 不持久；示例移除仅在本次会话生效 | 无提示（静默降级），功能不坏 |
| 34 | 处理中再次拖入 / 选择 | 忽略新批次 | 「上一批还在处理，稍等一下」 |
| 35 | 处理中关闭 Sheet | 面板立即关闭，处理继续；完成后 toast | 舞台正常，稍后出现「已添加 2 张照片」 |
| 36 | 拖动非文件（选中文字、卡片） | 不触发 drop-overlay | 无变化 |
| 37 | 把几十个文件同时拖入 | 顺序处理，进度逐张更新 | 「正在处理 3/40」 |
| 38 | 示例图文件缺失 / manifest 没加载 | 该示例跳过（不显示裂图）；若全缺失按 0 张处理 | 若全部失败：空态 + error toast「图片没加载出来，先试着恢复示例图片吧。」；部分失败静默跳过 |
| 39 | WebAudio 不可用 / 被自动播放策略拦截 | 首次手势（pointerdown/keydown）时创建并 resume `AudioContext`；失败则静默 | 无提示，视觉正常；音效开关仍可切换图标 |
| 40 | 关着音效时翻页 / 抽取 | 所有合成音不播放（master gain 0），状态仍记录 | 只有视觉反馈 |
| 41 | `prefers-reduced-motion: reduce` | 停用自动轮播；拖动仍 1:1 跟手但无惯性投影（松手最近吸附，短淡入）；旋转改为 ≤ 300ms 的两步交叉淡入 + 落定；无模糊/拉伸/倒影动效/卡片飞行（缩略图直接淡入托盘）；弹簧无回弹；sheet 250ms 淡入；toast 淡入 | 可用、无眩晕感；抽取结果与音效完全正常 |
| 42 | `prefers-reduced-transparency: reduce` | 所有玻璃实色化，去掉 backdrop-filter；sheet 遮罩更实 | 界面变成实色深灰卡片，仍可读 |
| 43 | `prefers-contrast: more` | 文字提到近白、描边加强、卡片加 2px 描边、焦点环 3px、toast 实底 | 边缘清晰、对比高 |
| 44 | 页面在后台 / 窗口失焦时（drag 中） | `pointercancel` / `blur` 按速度 0 结束拖动并吸附 | 卡片归位，不卡住 |
| 45 | 触摸设备误触纵向滚动 | stage `touch-action: none`；页面 `overflow: hidden`；横向阈值 10px 后才进入拖动 | 页面不滚动、不橡皮筋回弹整页 |
| 46 | 双击图片触发浏览器放大（iOS） | `touch-action: none` + 卡片禁用 `user-select`、`-webkit-touch-callout: none`；不做双击操作 | 无双击缩放 |
| 47 | 快速连按方向键 | 每次按键更新目标并重定向（可打断上一次吸附，从当前 `pos` 与当前速度继续）；500ms 内只播报最后一次 | 跟手不卡顿 |
| 48 | 窗口极窄（320px）| 卡片缩到 `min(64vw, 248px)`；dock 内开关文案改为仅图标 + 状态点（`aria-label` 保留全称）；托盘缩略图 38px | 不横向溢出 |
| 49 | 窗口很矮（< 640px 高） | 卡片尺寸按 `min(23.6vw, 37.8vh)` 再收紧；托盘与 dock 仍固定底部；hint-bar 在 < 640 高时隐藏 | 不遮住中心卡 |
| 50 | 放大浏览器字体 / 系统字号 | 关键控件用 `min-height` 而非固定高度；按钮 padding 撑开；dock 允许增高到 80px 并上推托盘 | 文字不截断（极长文案除外） |

---

## 8. 键盘、焦点与无障碍

### 8.1 快捷键表

| 按键 | 作用范围 | 行为 | 备注 |
|---|---|---|---|
| `←` | 全局（焦点不在文本输入/文件输入中），主视图 | 将上一张转到中心（`goTo(pos - 1)`，带 420ms 缓动）；旋转中按下 = 先跳过落定再执行 | 焦点在 Sheet 内时**不**旋转轮播（避免面板背后动） |
| `→` | 同上 | 将下一张转到中心 | 同上 |
| `Space` | 主视图，焦点在 `body` 或 `stage` 上时 | 触发「抽取」；若正在旋转 → 等同于跳过（落定当前目标） | 焦点在任意 `<button>` 上时，Space 触发该按钮自身（浏览器原生），**不要**全局拦截按钮上的 Space，否则按钮无法用空格激活 |
| `Enter` | 主视图，焦点在 `stage` 上时 | 触发「抽取」；旋转中 = 跳过；焦点在按钮上时走原生激活 | 不拦截原生按钮/链接 |
| `Esc` | 全局 | 优先级：1) 有 toast 且可关闭 → 关闭 toast；2) Sheet 打开 → 关闭 Sheet（焦点回到触发按钮）；3) 正在旋转 → 跳过到结果；4) 无操作 | 拖动中按 Esc 不取消（指针事件为准） |
| `Tab` / `Shift+Tab` | 全局 | 按 8.2 的焦点顺序移动；Sheet 打开时被焦点陷阱限制在面板内 | 不 trap 在主视图（单页无弹窗时允许正常到浏览器地址栏） |
| `Home` / `End`（可选增强） | 主视图 | 跳到第 1 张 / 最后一张 | 可不实现，不在验收硬性项 |
| 无其他字母快捷键 | - | 不设 `L`、`S`、`D` 等单键，避免输入法与误触 | - |

实现细节：
- 命中测试顺序：`if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;`；`if (isEditable(e.target)) return;`；`if (e.target.closest('button, a, input, [role="radio"], [role="switch"]') && (e.key === ' ' || e.key === 'Enter')) return;` 其余按表处理。
- 方向键处理时 `e.preventDefault()`（防止页面滚动，虽然页面本身不滚）。
- 长按方向键连续触发：每次把目标设为 `Math.round(pos) ± 1`，从当前呈现值继续弹簧，不堆叠队列。
- 拖动中按方向键：先结束拖动（按当前速度 0 吸附），再执行。

### 8.2 焦点顺序（未打开 Sheet）

DOM 顺序即焦点顺序：

1. `stage`（`tabindex="0"`，`role="region"`，`aria-roledescription="封面轮播"`，`aria-label="幸运封面轮播，共 N 张照片"`；聚焦时显示 2px 白色焦点环包围整个舞台安全区或居中卡？决定：聚焦时给居中卡加 2px 白色焦点环，明确「你正在操作轮播」）
2. `library-button`（header）
3. `sound-toggle`（header）
4. `count-option-1` → `count-option-3` → `count-option-5`（分段内漫游 Tab：整个 radiogroup 只占 1 个 Tab 停靠点，进入后 `←/→` 或 `↑/↓` 切换选项，`aria-checked` 更新，选中即生效并播放轻 tick；`Enter/Space` 选中当前项。**冲突提示**：全局 `←/→` 与 radiogroup 的方向键冲突，因此规定：焦点在分段控件内时，←/→ 切换张数，不旋转轮播；未聚焦时 ←/→ 旋转轮播）
5. `norepeat-toggle`（`role="switch"`，Space/Enter 切换）
6. `draw-button`（Space/Enter 抽取；在旋转中按 Enter/Space 不拦截原生点击？旋转时该按钮 `aria-disabled="true"`，点击事件内部转为……决定：旋转中的空格/Enter 在 draw-button 上触发「跳过」，与全局一致，通过 click 处理器判断 state === 'spinning' 时调用 `skipSpin()`）
7. 若托盘可见：`tray-item` × n（依次）→ `tray-clear`
8. 空态时：`empty-add` → `empty-restore`（若有）；`stage` 此时仍可聚焦（提示可拖入，但无操作）
9. Onboarding 出现时：其「知道了」按钮排在 `draw-button` 之后（DOM 位于 dock 之后）；不抢焦点，不自动聚焦
10. 无更多可聚焦元素（hint-bar 不可聚焦，toast 仅在有操作按钮时可 Tab 到其按钮，DOM 位于 body 末尾，因此在 Sheet 内打开时排在 sheet 控件之后，但焦点陷阱会把它排除在外？规定：**Sheet 打开时 toast 在面板 z 之上可见，但参与焦点陷阱**，即 Tab 顺序为面板内元素 + toast 操作按钮（若存在），保证撤销可用）

**Sheet 打开后的焦点顺序**（焦点陷阱内循环）：
`sheet-close` → `sheet-add-button` → `restore-samples`（若有）→ 添加磁贴 `add-tile` → 照片网格：每张的「居中按钮」`photo-hit` → 其「移除按钮」`photo-remove`（逐张）→ 若 toast 有操作按钮则 `toast-action` → 回到 `sheet-close`。

### 8.3 Sheet 焦点陷阱与返回

- 打开前：`lastFocused = document.activeElement`；打开后 `requestAnimationFrame` 里把焦点移到 `sheet-close`（桌面）或面板容器/标题（移动端也移到关闭按钮，最可预测）。
- 面板与遮罩之后的所有主视图元素加 `inert`（优先）或 `aria-hidden="true"` + `tabindex="-1"` 备选（`<header>`, `#stage`, `#result-tray`, `#dock`, `#hint-bar`, onboarding；`toast` 与 `drop-overlay` 除外）。
- `keydown` 监听 Tab：收集陷阱内可聚焦元素（`a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])` 且可见），若 `Shift+Tab` 在第一个 → 聚焦最后一个；若 `Tab` 在最后一个 → 聚焦第一个。用 `focusin` 兜底：若焦点跑到陷阱外，拉回第一个。
- 关闭：`inert` 移除；还原滚动位置（网格列表滚动位置在会话内保留，下次打开回到上次位置；如果删除/添加改变了列表则尽量保持）；焦点回到 `lastFocused`（如果它还在文档中，否则到 `library-button`）。
- 点击遮罩空白处 = 关闭面板（mousedown 起点与 click 终点都在遮罩上才算，防拖选误关）。
- 处理中关闭：允许；焦点回到触发按钮；处理结束后 toast 播报结果。

### 8.4 ARIA 语义与 live region 播报字符串

页面上放两个常驻 live region（视觉隐藏，`role` 不同）：

```html
<div id="a11y-status" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>
<div id="a11y-alert" class="sr-only" role="alert" aria-live="assertive" aria-atomic="true"></div>
```

| 时机 | 通道 | 播报字符串 |
|---|---|---|
| 加载开始 | status | `正在打开你的图片库` |
| 加载完成 idle | status | `图片库已就绪，共 {n} 张照片` |
| 加载完成 0 张 | status | `图片库是空的，点「添加照片」或把照片拖进窗口` |
| 手动拖动/翻页落定（去抖，仅用户触发） | status | `现在居中：第 {i} 张，共 {n} 张` |
| 自动轮播 | - | **不播报** |
| 单抽开始 | status | `正在抽 1 张`（延迟 150ms，若 150ms 内已跳过则不播） |
| 多抽开始 | status | `正在抽 {K} 张，第 1 张` |
| 每次落定（单抽） | status | `抽到第 {i} 张，已放进结果（共 {m} 张）` |
| 每次落定（多抽） | status | `抽到第 {i} 张，已放进结果（{k}/{K}）` |
| 多抽全部完成（补充，可选，与上一条间隔 300ms） | status | `抽完了，共抽到 {K} 张` |
| 跳过 | status | `已跳过，抽到第 {i} 张，共 {K} 张`；多抽未开始时补 `，剩下的没有抽` |
| 清空托盘 | status | `已清空本轮结果` + toast 同一个 live 区域？分开：由 toast 的 status 播报一次即可，`#a11y-status` 不再重复。规定：**toast 文案即播报内容**，节 8.4 的其他条目用于非 toast 事件 |
| 移除照片 | toast（status）+ | `已移除第 {i} 张照片，可以撤销`（toast 视觉文案保持短句「已移除这张照片」，live 区用更长版本） |
| 撤销移除 | status | `已恢复第 {i} 张照片` |
| 恢复示例 | toast | `已恢复 {k} 张示例图片` |
| 放入居中（Sheet 里点照片关闭后） | status | `已放回中间：第 {i} 张，共 {n} 张` |
| 打开面板 | status | `已打开图片库，共 {n} 张照片` |
| 关闭面板 | status | `已关闭图片库` |
| 处理开始 | status | `正在处理 {total} 张照片` |
| 处理结束 | toast | 同 §5.6 选定文案 |
| 错误类 toast（storage full / unreadable / heic / notimage / tooBig / boot error / draw.none） | alert（`#a11y-alert`，同时视觉 toast 不变） | 同 toast 文案 |
| 照片数变化（添加/移除/恢复后） | - | 不单独播报（toast 已覆盖）；`library-count` 的 `aria-label` 更新为 `{n} 张照片` |

防重复播报：设置同一字符串 1s 内不重复写入；先清空再下一帧写入以使屏幕阅读器感知相同文本。

### 8.5 其他无障碍要求

- 所有图标 `aria-hidden="true" focusable="false"`；图标按钮必须有 `aria-label`。
- 装饰层（ambient、grain、vignette、倒影、序号徽标）`aria-hidden="true"`。
- 颜色对比：主文字 ≥ 7:1，次要文字 ≥ 4.5:1，按钮文字 ≥ 4.5:1（主按钮深字对暖金约 9.4:1），焦点环 ≥ 3:1；选中态不只靠颜色（分段选中项有实底 + 字重 + `aria-checked`；开关有拨动位置 + 图标变化）。视觉上暖金在深色玻璃上可能受背景图影响，选中分段使用不透明 `--lf-accent` 实底 + 深字，不依赖透明叠加。
- 动效：自动轮播每 3.2s 慢速平移 1 张（1000ms 缓动），不闪；不提供闪烁、频闪或自动播放的持续音效（空闲推进只在经过中心时响 1 次极轻 tick，音效关闭时不响）。
- 触摸目标 ≥ 44×44（移动）；桌面按钮可见高度 ≥ 36，热区 44。
- 缩放：`<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`；不禁用用户缩放（不加 `user-scalable=no`）。
- 语言：`<html lang="zh-CN">`；英文品牌名用 `<span lang="en">Lucky Flow</span>`。
- 200% 浏览器缩放（等效 720px 宽）走移动/平板中间断点，不横向溢出。

---

## 9. 验收清单（可测试）

每条对应「通过标准」。标 [P0] 为必须通过，[P1] 为应当通过。

### A. 启动与离线

1. [P0] 双击 `启动.command` 后在浏览器打开 `http://localhost:<port>/`，页面在 2 秒内出现 20 张示例的 3D 轮播；控制台无报错。
2. [P0] 断网状态下刷新页面，所有示例图、图标、字体（系统字体）、音效仍正常；Network 面板没有任何外部域名请求。
3. [P0] 直接双击 `index.html` 以 `file://` 打开，页面同样可用（脚本为经典 `<script defer>`，无 ES module、无 fetch JSON、无 CORS 资源）。
4. [P0] `js/`、`css/` 下无打包步骤产物；项目无 `node_modules`、无 CDN 链接。

### B. 轮播与手动操作

5. [P0] 桌面 1440×900：同时可见 7 张卡；居中卡正面最大（约 340px）；左右邻居 rotateY 倾斜、缩小、降低不透明度；拖到最外侧的卡有模糊/渐隐。
6. [P0] 移动 390×844：同时可见 5 张卡；居中卡约 248px；头部、dock、托盘、提示不重叠、不溢出屏幕。
7. [P0] 空闲时自动向下一张推进（首次约 2.6s，其后约每 3.2s 一次，每次约 1s 缓动；抽取后约 4.2s 恢复）；鼠标悬停在舞台上时暂停；移出后恢复；Sheet 打开时暂停；拖动时暂停。
8. [P0] 指针拖动时卡片 1:1 跟手（不滞后、不跳跃）；快速甩动后按动量继续滑多张并吸附到最近中心；慢速拖动松手吸到最近一张。
9. [P0] 鼠标点击任意可见侧卡，该卡转到中心。
10. [P0] 键盘 ←/→ 切换居中卡，长按不卡死；焦点在分段控件内时 ←/→ 只切换张数不旋转。
11. [P0] 背景只在轮播**落定**时交叉淡化到新居中图；连续快速翻 10 张过程中不出现背景频闪。
12. [P0] 居中卡下方有柔和倒影；倒影在旋转中隐藏；不遮挡可交互内容。

### C. 抽取与结果

13. [P0] 点击「抽取」：卡片先加速、高速旋转（可见运动模糊）、再平滑减速，随机一张停在正中；单抽时长约 2.2-3.3 秒（首次）/ 1.8-2.7 秒（8 秒内再抽）；落定时有缩放过冲、光环、铃音；背景淡入到该图。
14. [P0] 抽取期间画面中不出现背景闪烁；`prefers-reduced-motion` 下不高速旋转（见 T 组）。
15. [P0] 抽中的照片缩略图从卡片位置飞入底部托盘；托盘标签「本轮抽到」与序号正确；多次抽取追加不覆盖。
16. [P0] 选「3 张」→ 连续 3 次旋转落定，每张不同，进度显示 1/3 2/3 3/3；选「5 张」同理 5 张；全程可随时跳过。
17. [P0] 旋转中点击舞台任意处（或按 Esc / 空格）：立即落定当前目标，未开始的抽取取消；托盘只含已落定的；不留悬挂定时器，按钮恢复「抽取」。
18. [P0] 旋转中连点「抽取」不会启动第二次抽取。
19. [P0] 「不重复」默认开启；一轮内不会抽到已在托盘里的照片；抽完 20 张（或剩余不足一次抽取）再抽，旧托盘清空并自动重置，toast「这一轮都抽过啦，已重新开始」/「剩下的不够抽 N 张，已重新开始这一轮」，新抽到的照片进入新托盘。
20. [P0] 关闭「不重复」后允许跨次重复；单次多抽内部不出现同一张两次。
21. [P0] 只有 2 张时选 5 张：只抽 2 张，toast「只有 2 张图片，这次抽 2 张」，分段仍显示 5。
22. [P0] 只有 1 张：抽取时原位脉冲 + 光环 + 铃音，进托盘，不报错、不空转。
23. [P0] 「清空」立即隐藏托盘并 toast「已清空本轮结果」带「撤销」；6 秒内点撤销恢复全部缩略图与不重复记录；超时后撤销按钮消失。

### D. 图片库

24. [P0] 三个入口都能打开 Sheet：header「图片库」、空态「添加照片」（直接开文件选择器）、网格添加磁贴/工具栏按钮；拖放任意位置生效。
25. [P0] 桌面 Sheet 居中浮层（约 760px 宽），移动端为底部抽屉（高约 88dvh，顶部圆角 28px）；Enter 动画与退出路径一致。
26. [P0] 初始显示示例分组 20 张 + 添加磁贴；每张示例有「示例」小标；搜索/排序正确。
27. [P0] 选择 1 张 JPG 添加：按钮显示处理进度，完成后新照片出现在「我的照片」分组最前，header 计数 +1，舞台可立即抽到它。
28. [P0] 一次多选 5 张：全部添加，toast「已添加 5 张照片」；处理顺序与进度显示正确。
29. [P0] 添加 4000×3000 的 6 MB JPG：入库后的 blob 长边 ≤ 1600px 且为 image/jpeg；画面方向正确（EXIF 旋转被纠正）；体积明显变小。
30. [P0] 添加一张 ≤ 1600px 且 ≤ 900KB 的 PNG/GIF：直存原文件（GIF 仍动）；大 PNG 透明图转 JPEG 后无白边。
31. [P0] 重复添加同一张：第二次不新增，toast「这张照片已经在图片库里了」。
32. [P0] 添加 .txt / .pdf：不入库，toast「有 N 个文件不是图片，没有添加」；混合批次给出合并文案且好图入库。
33. [P0] 刷新页面（http 与 file 两种方式各测一次）：用户照片从 IndexedDB 恢复，顺序、计数、设置（音效/张数/不重复）都保持。
34. [P0] 移除照片：点击移除圆钮即消失，无确认弹窗，toast 带「撤销」；点撤销恢复原位置与计数；示例移除后「恢复示例图片（k）」出现，点击后全部回来并 toast。
35. [P0] 移除到 0 张：Sheet 显示网格空态；主舞台显示 `empty-state`；「抽取」禁用；「恢复示例图片」可一键救回。
36. [P0] 把文件拖到窗口任意位置：出现全屏 drop overlay（文案正确）；松手后遮罩消失并开始处理；拖出窗口遮罩消失；拖非文件不出现遮罩；Sheet 打开时拖放也能添加。
37. [P0] 添加超过 300 张时被截断并提示上限；已有 298 张时加 5 张只加 2 张并提示。
38. [P1] 模拟 QuotaExceededError（可在 DevTools 存储面板限配额或代码注入）：提示存储已满，页面不崩，已保存的照片仍在。
39. [P1] 禁用 IndexedDB（隐私设置/注入失败）时降级为内存模式，添加时给出一致性提示，页面仍可玩。
40. [P1] 60+ 张照片时 Sheet 网格流畅滚动；200+ 张时舞台轮播仍 60fps 左右（DevTools Performance 抽检，帧时间 < 20ms 为主）。

### E. 文案与视觉

41. [P0] 全部可见文案与 §5 一致；没有 emoji；没有 em-dash（`—`/`–`）出现在可见文本；没有英文占位文案（如「TODO」「lorem」）。
42. [P0] 视觉为暗色电影感 + 玻璃浮层：header、dock、托盘、sheet、toast 均呈现半透明模糊 + 内高光 + 细描边；主按钮为暖金，全站唯一强调色。
43. [P0] 玻璃表面上的文字对比度 ≥ 4.5:1（用取色器在示例图最亮/最暗背景上抽查）；主按钮文字清晰。
44. [P0] 画面有轻微胶片颗粒与暗角，不影响文字可读性，不拦截点击（点击穿透正常）。
45. [P0] 所有图标为内联 SVG，线宽 1.75，无 emoji 充当图标；无图片裂图（含 `file://`）。
46. [P1] 1440×900 与 390×844 截图与 §3 线框图布局一致（偏差 ≤ 16px）；按钮单行不换行。
47. [P1] 首次访问出现引导气泡，点「知道了」/ 首次抽取 / 首次拖动后永久消失（刷新后不再出现）。

### F. 音效

48. [P0] 首次手势后音效可用；抽取有 whoosh、过卡 tick、落定铃音；音量不刺耳（主增益约 0.3-0.4）。
49. [P0] 点击「音效」可静音/恢复（图标、可见文字、`aria-pressed` 同步变化），刷新后保持。
50. [P0] 音效关闭时不再播放任何声音；无任何 `.mp3/.wav/.ogg` 文件。

### G. 键盘与无障碍

51. [P0] Tab 顺序与 §8.2 一致；每个可交互元素有可见焦点环（2px 白色 + offset），在亮图背景上也可见。
52. [P0] Sheet 打开后 Tab/Shift+Tab 在面板内循环，不会跳到背后的 header/dock；Esc 或点遮罩关闭后焦点回到打开它的按钮。
53. [P0] Space/Enter 在 stage 上触发抽取；在按钮上触发按钮自身；旋转中 Space/Enter/Esc 跳过。
54. [P0] `screen reader`（VoiceOver）抽查：品牌、按钮、分段、开关、卡片、托盘、toast、Sheet 都有可理解的名称与状态；抽取落定后 polite 播报抽到第几张；错误 toast 走 alert 播报。
55. [P0] 分段控件可用方向键切换并有 `aria-checked`；开关 `aria-pressed`/`aria-checked` 正确；音效按钮 `aria-pressed` 正确。
56. [P1] 键盘可完成全流程：翻看 → 抽取 → 打开图片库 → 添加/移除/恢复 → 关闭 → 清空托盘。

### H. 响应式与降级

57. [P0] 320×568、390×844、768×1024、1024×768、1440×900、1920×1080 六档截图无重叠、无横向滚动条、无关键内容被裁切。
58. [P0] `prefers-reduced-motion: reduce`：无自动轮播、无高速旋转、无模糊/卡片飞行/回弹；抽取仍能完成且有 `aria-live` 播报（见 §7 #41）。
59. [P0] `prefers-reduced-transparency: reduce`：所有玻璃变实色、`backdrop-filter` 为 none，文字与按钮仍清晰。
60. [P0] `prefers-contrast: more`：描边、文字、焦点环增强可见。
61. [P1] 性能：桌面 1440×900 空闲与旋转期间均 ≥ 55fps（Performance 面板无长任务 > 50ms）；单次拖动不掉帧；内存中无 URL 泄漏（移除照片后 blob URL 被 revoke）。

---

## 10. DOM 与 QA 契约（data-testid 与状态钩子）

自动化 QA（ego-browser 截图、脚本断言）与前端实现共享以下契约。**所有 testid 必须出现在 `index.html` 的初始 DOM 中**（动态列表除外），即使处于隐藏状态（`hidden` 属性），这样 `[data-testid=...]` 选择器随时存在。

### 10.1 必备 testid（brief 要求，名称不可改）

| testid | 元素 | 语义 / 角色 | 关键属性 | 备注 |
|---|---|---|---|---|
| `brand` | 品牌胶囊 `<div>` | 非交互标识 | `aria-label="Lucky Flow 幸运封面"`；内部 `.brand__en[lang="en"]`、`.brand__zh` | `pointer-events: none` |
| `sound-toggle` | `<button>` | `aria-pressed="true\|false"` | `data-state="on\|off"`；`aria-label` 见 §5.2 | 图标 +（桌面）文案「音效/静音」 |
| `library-button` | `<button>` | `aria-haspopup="dialog"`，`aria-expanded="true\|false"` | `aria-label="打开图片库，当前 N 张照片"` | 内含 `library-count` |
| `library-count` | `<span>` | 纯数字文本 | `data-count="{n}"`；`aria-label="{n} 张照片"`（使按钮 aria-label 可动态计算，或 span 本身 aria-hidden 也可，二选一，推荐按钮整体 aria-label 含数量、span aria-hidden="true"） | 0 张显示 `0`；>99 可见 `99+`，`data-count` 保留真实值 |
| `draw-button` | `<button>` | 主操作 | `data-state="idle\|spinning\|disabled"`；`data-progress="{k}/{K}"`（spinning 时）；`aria-label` 按 §5.3 | 文案「抽取」/「抽取中」；0 张时 `disabled` 或 `aria-disabled="true"`（推荐两者同时，真 disabled 时需 `data-state="disabled"`） |
| `count-segmented` | `<div>` | `role="radiogroup" aria-label="抽几张"` | `data-value="1\|3\|5"` | 内含三个选项 |
| `count-option-1` / `count-option-3` / `count-option-5` | `<button>` | `role="radio"` | `aria-checked="true\|false"`；`data-count="1\|3\|5"`；`tabindex` 仅选中项为 0（roving tabindex）；`aria-disabled="true"`（spinning 时） | 文字「1 张 / 3 张 / 5 张」；选中项 `data-selected="true"` |
| `norepeat-toggle` | `<button>` | `role="switch"` | `aria-checked="true\|false"`；`data-state="on\|off"`；spinning 时 `aria-disabled="true"` | 文字「不重复」 |
| `stage` | `<div>`（轮播容器） | `role="region"`，`aria-roledescription="封面轮播"`，`aria-label="幸运封面轮播，共 N 张照片"`，`tabindex="0"` | `data-state="idle\|hover\|dragging\|spinning\|landed"`；`data-count="{n}"` | 指针事件与键盘方向键的宿主；空态时仍存在但 `data-state="empty"` |
| `center-card` | 当前居中卡 `.card` | 可访问图片包装，非按钮 | `data-photo-id`、`data-index`（0 起）、`data-picked="true"`（落定 1200ms 内）；全 DOM **唯一** | 属性实时从中心卡移到新中心卡；卡内 `<img alt="第 i 张封面，共 n 张">` |
| `result-tray` | `<section>` | `aria-label="本轮抽到的封面，共 m 张"` | `hidden`（空时）；`data-count="{m}"` | 含标题、缩略图、`tray-clear` |
| `tray-clear` | `<button>` | `aria-label="清空本轮抽到的封面"` | - | 仅托盘可见时存在于托盘内（或常驻但随托盘 hidden） |
| `library-sheet` | `<div>` / `<dialog>` | `role="dialog" aria-modal="true" aria-labelledby="sheet-title" aria-describedby="sheet-subtitle"` | `hidden`（关闭时）；`data-state="open\|closed"` | 关闭时 `hidden` 同时遮罩 `sheet-scrim` 也 hidden |
| `add-photos-input` | `<input type="file">` | `multiple`，`accept=...` | `aria-hidden="true" tabindex="-1"`；类 `visually-hidden-input` | 始终存在于 DOM；由各「添加照片」按钮触发 |
| `photo-grid` | `<div>` / `<ul>` | `role="list"` | `data-count="{n}"` | 含添加磁贴 + 分组 + `photo-item`；0 张时 `hidden`，由空态块替代 |
| `photo-item` | 每个磁贴 `<div role="listitem">` | `data-photo-id`、`data-source="sample\|user"`、`data-index` | 内部含 `photo-hit`（居中按钮）与 `photo-remove`（移除按钮） | 数量应等于当前可见照片数 |
| `restore-samples` | `<button>` | `aria-label="恢复 k 张被移除的示例图片"` | `hidden`（当无被隐藏示例时） | 位于 Sheet 工具栏右侧；文案「恢复示例图片（k）」 |
| `toast` | `<div>`（常驻单实例） | 固定 `role="status" aria-live="polite"`（不动态切换 role：错误变体同时把同一文案写入 `#a11y-alert[role="alert"]`，见 §8.4） | `data-variant="success\|info\|error\|undo"`；`data-visible="true\|false"`；`data-toast-id` 自增；不可见时 `data-visible="false"` + `visibility: hidden`（不用 `display:none`，保留进出动画） | 内部 `.toast__msg`、可选 `toast-action` 按钮 |
| `drop-overlay` | `<div>` | `aria-hidden="true"` | `data-active="true\|false"`；`hidden` 默认 | 含标题/副文 |
| `skip-hint` | `<div>` | `aria-hidden="true"` | `hidden` 默认；spinning 时 `hidden` 移除，`data-mode="single\|multi"` | 文案见 §5.3 |
| `empty-state` | `<section>` | `aria-label="图片库是空的"` 或包含标题 h2 | `hidden` 默认；0 张时显示 | 含 `empty-add`、`empty-restore`（有隐藏示例时） |
| `hint-bar` | `<footer>` | `aria-hidden="true"` | `data-mode="desktop\|compact\|mobile"` | 桌面 4 组 kbd；移动 1 句 |

### 10.2 建议补充的 testid（实现可用，QA 可选依赖）

| testid | 元素 | 用途 |
|---|---|---|
| `carousel-card` | 每张卡 `.card`（与 `center-card` 同节点时可同时有两个 testid？不可。方案：所有卡为 `data-testid="carousel-card"`，当前居中卡**动态**改为 `data-testid="center-card"`；这样 `[data-testid^="carousel-card"]` 找不到居中卡。更稳妥：卡片节点放 `data-testid="carousel-card"` 与 `data-center="true"`，并额外放一个不可见的锚点？简化并推荐：所有卡 `data-testid="carousel-card"`，并给当前居中卡加属性 `data-center="true"`；**同时**在 stage 内放一个 `<div data-testid="center-card" hidden>` 的镜像锚点带 `data-photo-id`、`data-index` 实时同步。QA 可断言 `center-card` 存在且属性正确，也可用 `[data-center="true"]` 查视觉节点。**最终约定**：`center-card` 就是居中那张 `.card` 本身（动态 testid），其余卡为 `carousel-card`；查询全部卡用 `.card` 类。） | 舞台卡片数量断言 |
| `tray-item` | 每个托盘缩略图 `<button>` | `data-photo-id`、`data-order`（1 起）；`aria-label="第 k 张抽中的封面，点击放回中间"` |
| `toast-action` | toast 内操作按钮 | `data-action="undo-remove\|undo-clear"`；有操作时出现，否则不存在 |
| `sheet-scrim` | 遮罩 `<div>` | 点击关闭；`data-testid="sheet-scrim"` |
| `sheet-close` | 关闭按钮 | `aria-label="关闭图片库"` |
| `sheet-title` / `sheet-subtitle` | 标题 / 副标题 | `id="sheet-title"` / `id="sheet-subtitle"` |
| `sheet-add-button` | 工具栏「添加照片」 | `data-state="idle\|processing"`；处理中 `disabled` |
| `sheet-count` | 工具栏计数 | 文本「共 N 张（示例 s，我的 u）」 |
| `add-tile` | 网格第一格添加磁贴 | 触发现有 `add-photos-input` |
| `photo-hit` | 磁贴整格居中按钮 | `aria-label` 见 §5.4；点击 = 关闭面板并把该张转到中心 |
| `photo-remove` | 磁贴右上移除按钮 | `data-photo-id`；`aria-label="移除第 i 张照片"` |
| `sheet-empty` | 面板内空态块 | 0 张时显示；含 `sheet-empty-add`、`sheet-empty-restore` |
| `sheet-hint-many` | > 50 张提示行 | 文本「照片有点多，慢慢挑。」 |
| `empty-add` / `empty-restore` | 主舞台空态按钮 | 与 `sheet-add-button`、`restore-samples` 功能等价的不同入口 |
| `onboarding-hint` | 首次引导容器 | `hidden` 默认；`onboarding-dismiss` 按钮「知道了」 |
| `loader` | 加载骨架容器 | loading 时可见，就绪后 `hidden` |
| `a11y-status` / `a11y-alert` | 屏幕阅读器 live region | 文本变化可被 QA 断言（见 §8.4） |
| `drop-title` | 拖放遮罩标题 | 文本「松手，把照片放进图片库」 |

> 说明：`center-card` 约定为「当前位于中心的那张卡的 `data-testid`」，属性每帧结算后（`pos` 取整变化时）迁移，保证任何时刻 `document.querySelectorAll('[data-testid="center-card"]').length === 1`（空态时为 0）。其余卡 `data-testid="carousel-card"`。

### 10.3 状态钩子汇总（便于 QA 与 CSS）

`<body>` / `<html>`：
- `data-app-state="loading|ready|empty|idle|hover|dragging|spinning|landed"`（body）
- `data-sheet-open="true|false"`
- `data-drop-active="true|false"`
- `data-sound="on|off"`
- `data-count="1|3|5"`
- `data-norepeat="true|false"`
- `data-reduced-motion="true|false"`

`<html>` 或 `:root` 内联 CSS 变量：
- `--lf-glow-rgb: "255 182 92"`（动态取色）
- `--card-size: 340px`
- `--lf-visible-cards: 7`（桌面）/ `5`（移动）

### 10.4 关键 DOM 结构（实现骨架，class 名可调整，层级与 testid 按此）

```html
<body data-app-state="loading" data-sheet-open="false" data-drop-active="false">
  <!-- z 0 -->
  <div class="ambient" aria-hidden="true">
    <div class="ambient__layer" data-layer="a"></div>
    <div class="ambient__layer" data-layer="b"></div>
    <div class="ambient__tint"></div>
  </div>

  <!-- z 50 -->
  <header class="header" data-testid="header">
    <div class="brand lg lg--pill" data-testid="brand" aria-label="Lucky Flow 幸运封面">
      <svg class="brand__mark" aria-hidden="true">...</svg>
      <span class="brand__text">
        <span class="brand__en" lang="en">Lucky Flow</span>
        <span class="brand__zh">幸运封面</span>
      </span>
    </div>
    <div class="header__actions">
      <button class="pill-btn lg lg--pill" type="button" data-testid="library-button"
              aria-haspopup="dialog" aria-expanded="false" aria-label="打开图片库，当前 20 张照片">
        <svg class="icon" aria-hidden="true">...</svg>
        <span class="pill-btn__label">图片库</span>
        <span class="pill-btn__badge" data-testid="library-count" data-count="20" aria-hidden="true">20</span>
      </button>
      <button class="pill-btn lg lg--pill" type="button" data-testid="sound-toggle"
              aria-pressed="true" aria-label="音效" data-state="on">
        <svg class="icon icon--on" aria-hidden="true">...</svg>
        <svg class="icon icon--off" aria-hidden="true">...</svg>
        <span class="pill-btn__label" data-label-on="音效" data-label-off="静音">音效</span>
      </button>
    </div>
  </header>

  <!-- z 10 -->
  <main class="stage" data-testid="stage" role="region" aria-roledescription="封面轮播"
        aria-label="幸运封面轮播，共 20 张照片" tabindex="0" data-state="idle" data-count="20">
    <div class="loader" data-testid="loader" aria-hidden="true">... 5 skeletons ...</div>
    <div class="track" aria-live="off">
      <!-- 每张卡；当前居中者 data-testid="center-card"，其余 carousel-card -->
      <div class="card" data-testid="carousel-card" data-photo-id="s_01" data-index="0" style="--d:0">
        <img class="card__img" src="assets/samples/01.jpg" alt="第 1 张封面，共 20 张" draggable="false">
      </div>
    </div>
    <div class="reflection" aria-hidden="true"></div>
    <section class="empty-state" data-testid="empty-state" hidden>...</section>
    <div class="skip-hint" data-testid="skip-hint" aria-hidden="true" hidden>点一下，直接看结果</div>
  </main>

  <!-- z 30 -->
  <section class="tray lg lg--tray" data-testid="result-tray" aria-label="本轮抽到的封面，共 0 张" hidden>
    <span class="tray__label">本轮抽到</span>
    <div class="tray__list"><!-- button.tray__item[data-testid=tray-item] --></div>
    <button class="tray__clear" type="button" data-testid="tray-clear" aria-label="清空本轮抽到的封面">
      <svg class="icon" aria-hidden="true">...</svg><span>清空</span>
    </button>
  </section>

  <!-- z 40 -->
  <footer class="dock lg lg--dock">
    <span class="dock__label" aria-hidden="true">抽几张</span>
    <div class="segmented" role="radiogroup" aria-label="抽几张" data-testid="count-segmented" data-value="1">
      <button type="button" role="radio" aria-checked="true" data-count="1" data-testid="count-option-1" tabindex="0">1 张</button>
      <button type="button" role="radio" aria-checked="false" data-count="3" data-testid="count-option-3" tabindex="-1">3 张</button>
      <button type="button" role="radio" aria-checked="false" data-count="5" data-testid="count-option-5" tabindex="-1">5 张</button>
    </div>
    <span class="dock__divider" aria-hidden="true"></span>
    <button type="button" role="switch" aria-checked="true" data-state="on" data-testid="norepeat-toggle">
      <span class="switch__track" aria-hidden="true"><span class="switch__thumb"></span></span>
      <span class="switch__label">不重复</span>
    </button>
    <span class="dock__divider" aria-hidden="true"></span>
    <button type="button" class="draw-btn" data-testid="draw-button" data-state="idle" aria-label="抽取 1 张封面">
      <svg class="icon" aria-hidden="true">...</svg>
      <span class="draw-btn__label">抽取</span>
      <span class="draw-btn__progress" aria-hidden="true" hidden></span>
    </button>
  </footer>

  <!-- z 60 -->
  <div class="hint-bar" data-testid="hint-bar" data-mode="desktop" aria-hidden="true">
    <span><kbd>←</kbd><kbd>→</kbd> 翻看</span>
    <span><kbd>空格</kbd> 抽取</span>
    <span>拖动 旋转</span>
    <span>点击 跳过</span>
  </div>
  <div class="onboarding lg" data-testid="onboarding-hint" hidden>...</div>

  <!-- z 70 / 75 -->
  <div class="sheet-scrim" data-testid="sheet-scrim" hidden></div>
  <div class="sheet lg lg--sheet" data-testid="library-sheet" role="dialog" aria-modal="true"
       aria-labelledby="sheet-title" aria-describedby="sheet-subtitle" hidden>
    <header class="sheet__head">
      <h2 id="sheet-title">图片库</h2>
      <p id="sheet-subtitle">共 20 张示例照片。都只存在这台电脑上，不会上传。</p>
      <button class="sheet__close" type="button" data-testid="sheet-close" aria-label="关闭图片库">...</button>
    </header>
    <div class="sheet__toolbar">
      <button class="btn-primary" type="button" data-testid="sheet-add-button" data-state="idle">添加照片</button>
      <span class="sheet__count" data-testid="sheet-count">共 20 张</span>
      <button class="btn-text" type="button" data-testid="restore-samples" hidden>恢复示例图片（0）</button>
    </div>
    <div class="sheet__body" id="sheet-body">
      <p class="sheet__hint-many" data-testid="sheet-hint-many" hidden>照片有点多，慢慢挑。</p>
      <div class="photo-grid" role="list" data-testid="photo-grid" data-count="20">...</div>
      <section class="sheet-empty" data-testid="sheet-empty" hidden>...</section>
    </div>
  </div>
  <input id="add-photos-input" data-testid="add-photos-input" class="visually-hidden-input" type="file"
         multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif"
         tabindex="-1" aria-hidden="true">

  <!-- z 80 -->
  <div class="toast lg lg--toast" data-testid="toast" role="status" aria-live="polite" aria-atomic="true"
       data-variant="info" data-visible="false" data-toast-id="0">
    <svg class="icon toast__icon" aria-hidden="true">...</svg>
    <span class="toast__msg"></span>
  </div>

  <!-- z 85 -->
  <div class="drop-overlay" data-testid="drop-overlay" data-active="false" hidden aria-hidden="true">
    <div class="drop-card lg">...<h2 data-testid="drop-title">松手，把照片放进图片库</h2>...</div>
  </div>

  <!-- z 95 -->
  <div class="grain" aria-hidden="true"></div>

  <!-- 屏幕阅读器通道 -->
  <div id="a11y-status" data-testid="a11y-status" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>
  <div id="a11y-alert" data-testid="a11y-alert" class="sr-only" role="alert" aria-live="assertive" aria-atomic="true"></div>

  <script defer src="assets/samples/manifest.js"></script>
  <script defer src="js/library.js"></script>
  <script defer src="js/audio.js"></script>
  <script defer src="js/app.js"></script>
</body>
```

说明：
- `manifest.js` 以全局变量暴露示例列表（如 `window.LUCKY_FLOW_SAMPLES = [{ id:"s_01", src:"assets/samples/01.jpg", width:1600, height:1600 }, ...]`），不用 `fetch`，保证 `file://` 可用。
- 全局命名空间：`window.LuckyFlow = { Library, Audio, App }`，三个脚本按上表顺序加载，`app.js` 最后初始化。不使用 ES module。
- `photo-item` 内部结构（避免按钮嵌套）：

```html
<div class="photo-item" role="listitem" data-testid="photo-item" data-photo-id="s_01"
     data-source="sample" data-index="0" aria-label="第 1 张照片，示例，点击放到中间">
  <button class="photo-item__hit" type="button" data-testid="photo-hit" aria-label="第 1 张照片，示例，点击放到中间">
    <img src="assets/samples/01.jpg" alt="" loading="lazy" decoding="async">
  </button>
  <span class="photo-item__tag" aria-hidden="true">示例</span>
  <button class="photo-item__remove" type="button" data-testid="photo-remove" data-photo-id="s_01" aria-label="移除第 1 张照片">
    <svg class="icon" aria-hidden="true">...</svg>
  </button>
</div>
```

- 示例磁贴的 `<img alt="">` 为空（信息已由按钮 aria-label 承担，避免重复朗读）；轮播卡片按 §0.1 裁决：池化卡片 `aria-hidden="true"` + `#srLive` 播报居中序号（若保留每卡 `<img alt>`，用 `第 {i} 张封面，共 {n} 张`）。
- 所有动态写入的文本走 `textContent`，不用 `innerHTML` 拼接用户文件名。

### 10.5 `data-testid` ↔ `design-motion.md` DOM id 对照（实现时两者并存）

motion 文档的 DOM 契约用 `id` 选择器；本文用 `data-testid`。实现时在下列元素上**同时**保留 id 与 testid（`id` 供 JS/CSS，`testid` 供 QA 与验收脚本）：

| 本文 `data-testid` | motion 文档对应元素 | 落地要求 |
|---|---|---|
| `brand` | `#brand`（header 内品牌胶囊） | 保留 `#brand`，加 `data-testid="brand"`；整块 `aria-label="Lucky Flow 幸运封面"` |
| `sound-toggle` | `#btnSound` | 加 `data-testid="sound-toggle"`，保留 `aria-pressed` 与 `aria-label="音效"` |
| `library-button` | `#btnLibrary` | 加 `data-testid="library-button"`，`aria-controls="sheetLibrary"`，`aria-expanded` 同步 |
| `library-count` | `#btnLibrary` 内的计数徽标（若 motion 实现暂缺，需补一个 `<span data-testid="library-count">`） | 纯数字 textContent + `data-count` |
| `draw-button` | `#btnDraw` | 加 `data-testid="draw-button"`；`data-state` 由 `data-mode` 映射：idle→idle，spinning→spinning，landing/collecting→spinning（视觉仍可显示「已抽中」），disabled→disabled |
| `count-segmented` | `#segCount` | 加 `data-testid="count-segmented"`，`data-value` 同步当前值 |
| `count-option-1/3/5` | `#segCount > button[data-count="1\|3\|5"]` | 三个按钮分别加 testid |
| `norepeat-toggle` | `#toggleNoRepeat` | 加 `data-testid="norepeat-toggle"`，`data-state` 同步 `aria-checked` |
| `stage` | `#stage` | 加 `data-testid="stage"`；`role` 改为 `region`（见 §0.1） |
| `center-card` | 当前居中的 `.cf-card`（pooled 9 张之一） | 每次 `layoutPool()` 后，把 `data-testid="center-card"` 与 `data-center="true"` 放到 `d≈0` 的那张；其余卡 `data-testid="carousel-card"` |
| `result-tray` | `#trayDock` | 加 `data-testid="result-tray"`；空时用 `visibility:hidden`（motion）时同时设 `aria-hidden="true"` 与 `data-empty="true"`，保证 `data-count="0"` 可断言 |
| `tray-clear` | `#btnClearTray` | 加 `data-testid="tray-clear"` |
| `library-sheet` | `#sheetLibrary`（含 `#sheetPanel`） | 加 `data-testid="library-sheet"`；`#sheetScrim` 加 `data-testid="sheet-scrim"`；`#btnSheetClose` 加 `data-testid="sheet-close"` |
| `add-photos-input` | library.js 渲染的隐藏 `<input type="file">` | 必须有 `id="add-photos-input"` 与 `data-testid="add-photos-input"`，`multiple`，`accept` 见 §6.2 |
| `photo-grid` | `#sheetBody` 内网格容器 | 加 `data-testid="photo-grid"` |
| `photo-item` | library.js 渲染的每张磁贴 | 每项 `data-testid="photo-item"` + `photo-hit` / `photo-remove`（若 library.js 已用 `.photo-tile`/`.tile-remove` 等类名，只需加 testid 属性） |
| `restore-samples` | 抽屉底栏/工具栏的「恢复示例图片」按钮 | 加 `data-testid="restore-samples"`；无隐藏示例时 `disabled`（保留位置不跳动），`data-hidden-count="0"` |
| `toast` | `#toastRegion` 内最新一条 `.toast` | 最新可见 toast 加 `data-testid="toast"`；`data-variant` 由 `data-tone` 映射：ok/success→success，info→info，error→error，带撤销→undo |
| `drop-overlay` | `#dropOverlay` | 加 `data-testid="drop-overlay"`；显示时 `data-active="true"` 且移除 `hidden` |
| `skip-hint` | 独立浮层，或 `#btnDraw .draw-btn__hint` | 二选一；被选中的元素加 `data-testid="skip-hint"`，非旋转时 `hidden`/`aria-hidden="true"` |
| `empty-state` | motion §6.10 的 `#stage` 内联空态卡 | 该空态卡容器加 `data-testid="empty-state"`；按钮加 `empty-add` / `empty-restore` |
| `hint-bar` | 若 motion 实现未做独立左下提示条，需新增 `<footer data-testid="hint-bar">` | 按 §3.1 位置放置；移动端显示「左右滑动翻看」 |

其中 motion 文档未定义但本文要求新增的节点：`library-count`、`hint-bar`、`skip-hint`（除非复用 `.draw-btn__hint`）、`empty-add` / `empty-restore`、`onboarding-hint`（若 motion 未实现首次引导，可按本文 §5.3 补一个轻量气泡；不阻塞 P0 功能）。

---

## 11. 风险、取舍与留给实现的提醒

| # | 事项 | 决定 / 建议 | 风险与缓解 |
|---|---|---|---|
| R1 | 网页无法实现 Apple 官方 Liquid Glass 的光学折射（边缘透镜扭曲） | 用 `backdrop-filter` + 内高光 + 斜向流边近似，文档与代码注释均标注「近似」 | 用户期望值是「像 iOS 26 的玻璃感」而不是逐像素一致；在深色背景图 + 大模糊 + 高光描边下观感已足够接近；不宣传为官方实现 |
| R2 | 移动端每帧 `filter: blur()` + `backdrop-filter` 同时存在可能掉帧（Safari） | 旋转中只给最多 5 张卡加模糊且上限 4px；倒影旋转中隐藏；dock/tray/header 的 backdrop-filter 在 `spinning` 时保留（数量少），iOS Safari 上若卡顿可把卡片模糊上限降到 2px 或加 `@media (max-width: 480px)` 减半 | 验收 #61 抽检；必要时在 `js/app.js` 根据 `navigator.hardwareConcurrency` 或首秒帧率动态降级模糊 |
| R3 | `file://` 下 canvas 读像素（取平均色）可能被浏览器判为跨源污染 | 用 try/catch 包裹 `getImageData`；失败时退回默认暖金 `--lf-glow-rgb: 255 182 92` | 光斑仍好看，只是不定制颜色；不影响任何功能 |
| R4 | `crypto.subtle` 在 `file://` 可能不可用 | 内容去重改用纯 JS 的 64-bit FNV-1a 双 32 位哈希（不依赖安全上下文）；随机数用 `crypto.getRandomValues`（`file://` 可用），不存在则 `Math.random` | 哈希碰撞概率对 300 张可忽略 |
| R5 | `file://` 与 `http://localhost` 的 IndexedDB / localStorage 不同源，数据不互通 | 主推 `启动.command` 起本地 http 服务；README 说明二者存储独立；UI 不提示，避免吓到用户 | 用户若混用会以为照片丢了；启动脚本与 README 明确「平时都从 启动.command 打开」 |
| R6 | HEIC 在 Chrome/Edge 多数环境无法解码 | 解码失败按 `heic` 类给出「用预览导出成 JPG」指引；不引入第三方 wasm 解码器（无 CDN、体积大） | 用户在 macOS 上可改用 Safari 或导出 JPG；文案已给路径 |
| R7 | GIF 动图压缩会丢动画 | ≤900KB 且 ≤1600px 直存保动画；更大的 GIF 转为静态首帧，不另外提示 | 可接受；文档记录 |
| R8 | 单 toast 单撤销：连续删除只能撤销最近一次 | 文档明确取舍（避免 toast 堆叠遮挡舞台与屏幕阅读器噪音） | 若用户反馈强烈，可在 v1.1 改队列；验收不要求多次撤销 |
| R9 | 300 张卡片 DOM 全部存在 | 每帧只更新可见 ±5 张的 transform；其余 `visibility: hidden`；300 个 `<img>`（blob）内存约 100-200MB 解码后可能偏高 | 若内存吃紧，可对用户照片使用小尺寸 object URL 或按需解码；验收 #40 用 200+ 张抽检 |
| R10 | 自动轮播与屏幕阅读器 | 自动轮播不播报；`prefers-reduced-motion` 关闭自动轮播；提供 hover 暂停 | 满足减少动效需求；自动轮播间隔 3.2s、推进 1s 属慢速平移，且只动 1 张 |
| R11 | 拖动惯性投影公式与环形距离 | 投影换算按 §4 section 6 的 `project()` 再除以 `stepPx`，上限 ±6 张；环形距离 `wrap` 谨防 N=1、N=2 特例 | 实现后必须手测 1/2/3/20 张四种规模，避免同一张卡双影 |
| R12 | 抽屉 / 浮层的焦点陷阱与 `inert` 兼容性 | 现代 Chromium/Safari/Firefox 均支持 `inert`；不支持时退回 `aria-hidden` + `tabindex` 管理；`keydown Tab` 循环必须自己实现兜底 | VoiceOver + Safari 实测一次（验收 #52、#54） |
| R13 | 托盘与 Dock 在 320px 宽度下拥挤 | dock 内开关文案在 <360px 退化为仅图标/短标签，保留 aria-label；分段最小宽 38px；抽取按钮 `flex:1` 最小 96px | 验收 #57 覆盖 320×568 |
| R14 | 「点照片 = 放回中间并关闭面板」可能被误解为选择 | 按钮 aria-label 明说「点击放到中间」；磁贴悬停时整格轻微上浮 + 暖金描边提示可点 | 若用户测试反馈意外，可改为点击仅预览（v1.1） |
| R15 | 首次引导与 onboarding 位置可能与空态重复说明 | 0 张时**不显示**引导气泡（空态 CTA 已足够）；只有 ≥1 张且未看过引导才显示 | 避免两套引导打架 |
| R16 | 「本机分工」提醒 | 项目在 `/Users/yiming/Projects/lucky-flow`，不触碰 `第二大脑` 与 `knowledge-base`；示例图用 Picsum（Unsplash 许可）并保留 `assets/samples/CREDITS.md` 说明来源，不夹带用户个人照片 | 用户之后自行提供照片替换或通过图片库添加 |

---

## 12. 给实现者的开工顺序（建议，非强制）

1. `index.html` 按 §10.4 骨架 + §3 布局；`assets/samples/manifest.js` 先占位 20 张本地图。
2. `css/liquid-glass.css`：§2.2 的玻璃材质类 + 三种媒体查询降级 + token。
3. `css/app.css`：§3 的布局、卡片变换、dock/tray/sheet/toast/drop 样式。
4. `js/library.js`：IDB + 压缩 + 去重 + 隐藏示例 + 撤销快照（§6）。
5. `js/audio.js`：WebAudio 合成（whoosh / tick / chime / pop / error），首次手势解锁，静音开关（主增益 0）。
6. `js/app.js`：状态机 §4 + 抽取算法 §4.3 + 拖动惯性 + 键盘 §8 + Sheet 焦点陷阱 + live region §8.4。
7. 按 §9 验收清单逐项自测；桌面 1440×900 与移动 390×844 各截一版首屏与抽取中/图片库打开/空态四张图留档。

文档结束。
