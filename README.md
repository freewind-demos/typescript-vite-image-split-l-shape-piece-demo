# 左上 1/4 + L 形碎片分割（React + Vite + TypeScript）

## 简介

在浏览器里把一张图按 **2×2 象限** 切开：**左上角 1/4** 单独成一张小图；**其余三个象限**（右上、左下、右下）拼成 **一块 L 形** 碎片。两块之间用间距分开，每块边缘有描边（矩形块用 CSS 边框，L 形用 SVG 路径描边）。

界面用 **React 19** 编写（`src/App.tsx` + `src/main.tsx`），切图算法仍在 `src/split.ts`，与 UI 分离。

## 快速开始

### 环境要求

Node.js 与 pnpm（或 npm）。本仓库使用 pnpm。

### 运行

```bash
cd typescript-vite-split-top-left-quarter-l-shape-pieces-demo
pnpm install
pnpm dev
```

浏览器打开终端提示的本地地址。构建：

```bash
pnpm build
pnpm preview
```

## 概念讲解

### 第一部分：象限与「L 形」指什么

把原图在像素上四等分：宽的一半 × 高的一半为一块象限。

**块 A**：左上角象限，单独输出为一张 canvas `toDataURL()` 的小图。

**块 B**：另外三块在原图里连在一起，外形是去掉左上角后的 **L 形**。在页面上用一张 **与整图同宽同高** 的图，再用 **SVG `clipPath`** 裁成 L 形，并在同一条路径上画 **stroke**，这样边框贴着 L 的外轮廓。

### 第二部分：左上小图怎么画

在源图坐标系里，左上象限对应源矩形 `(0, 0, iw/2, ih/2)`。缩放到逻辑尺寸「宽 = `cellSize`，高 = `cellSize × (ih/iw)`」后画到小 canvas 上：

```typescript
ctx.drawImage(img, 0, 0, qw, qh, 0, 0, canvas.width, canvas.height);
```

### 第三部分：L 形 SVG 路径

设整图逻辑宽 `fullW = 2 * cellSize`，高 `fullH = 2 * cellSize * aspect`。去掉左上矩形 `(0,0)` 到 `(logicalW, logicalH)` 后，L 形外轮廓顶点顺序为：

从 `(logicalW, 0)` 顺时针走到 `(fullW, 0)` → `(fullW, fullH)` → `(0, fullH)` → `(0, logicalH)` → `(logicalW, logicalH)` 再闭合。

对应 SVG `path`：

```text
M lw 0 L fw 0 L fw fh L 0 fh L 0 lh L lw lh Z
```

其中 `lw`、`lh` 为半宽、半高（逻辑像素）。

### 第四部分：间距与边框

**间距**：两块放在 `display: flex` 容器里，用 `gap: 16px`（见 `style.css` 中 `.pieces-row`）。

**边框**：左上块外包一层 `border: 2px solid #2c3e50`。L 形在 SVG 里对同一条路径再描边，避免给整张矩形图加框。

## 完整示例

核心分割逻辑在 `src/split.ts`：

```typescript
export async function splitTopLeftAndLShape(
  imageSrc: string,
  cellSize: number
): Promise<SplitTopLeftAndLResult> {
  const img = await loadImage(imageSrc);
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const qw = iw / 2;
  const qh = ih / 2;
  const aspectRatio = ih / iw;

  const logicalW = cellSize;
  const logicalH = cellSize * aspectRatio;
  const fullW = logicalW * 2;
  const fullH = logicalH * 2;
  const pxScale = getPixelScale();

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(logicalW * pxScale);
  canvas.height = Math.round(logicalH * pxScale);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, qw, qh, 0, 0, canvas.width, canvas.height);
  const topLeftDataUrl = canvas.toDataURL();

  const lw = logicalW;
  const lh = logicalH;
  const fw = fullW;
  const fh = fullH;
  const pathD = `M ${lw} 0 L ${fw} 0 L ${fw} ${fh} L 0 ${fh} L 0 ${lh} L ${lw} ${lh} Z`;
  const clipId = `clipL-${Math.random().toString(36).slice(2, 11)}`;

  const safeHref = imageSrc.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  const lShapeSvgMarkup = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fw} ${fh}" width="${fw}" height="${fh}">
  <defs><clipPath id="${clipId}"><path d="${pathD}"/></clipPath></defs>
  <image href="${safeHref}" width="${fw}" height="${fh}" preserveAspectRatio="none" clip-path="url(#${clipId})"/>
  <path d="${pathD}" fill="none" stroke="#2c3e50" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
</svg>`.trim();

  return { topLeftDataUrl, lShapeSvgMarkup, aspectRatio, cellSize, fullWidth: fullW, fullHeight: fullH };
}
```

页面入口 `src/main.tsx` 挂载 `App`；`App` 内用 state 管理图源与象限宽度，生成内置渐变示例图（无需 `public` 图片即可跑），也支持选择本地文件；L 形 SVG 通过 `dangerouslySetInnerHTML` 注入（与原先字符串模板等价）。

## 注意事项

若本地图片跨域且未正确设置 CORS，canvas / SVG 读图可能失败；本 Demo 对「内置 canvas 图」与「本机 `file` → `blob:` URL」场景已覆盖。

同一页多次分割时，`clipPath` 的 `id` 使用随机后缀，避免多个 SVG 之间 `url(#clip)` 冲突。

## 完整讲解（中文）

想象你把一张照片均匀划成「田」字四格。你只要其中 **左上角那一格** 做成一张独立小图，这就是第一段代码里 `drawImage` 只从原图左上角裁 `(宽一半 × 高一半)` 的原因。

剩下三格在形状上不是长方形，而是围在左上角外面的 **L**。如果仍用一张完整大图去显示，左上角会多出不该出现的画面，所以要用 **裁剪**：让浏览器只显示 L 形区域内的像素。SVG 的 `clipPath` 就是干这个的——路径怎么画，可见区域就长什么样。

**边框** 这件事，长方形碎片用外层 `div` 的边框最直观。L 形若仍用长方形盒子加边框，四条边会框住整块矩形，而不是贴着 L。所以在 SVG 里对 **同一条轮廓路径** 再画一遍，只描边不填充，边框就会沿着 L 的外沿走。

**碎片之间的间隔** 不写在切图算法里，而是交给布局：两个碎片并排，中间用 `gap` 留出空白，看起来就像拼图块之间留缝。

把这几件事串起来：**左上**用 canvas 导出小图；**L** 用整图 + 裁剪 + 描边；**间距**用 flex；这样就和当前拼图项目里「按区域切片、再展示」的思路一致，只是这里特意把四块里的三块合并成一种形状。

换成 React 之后，交互状态（当前图片 URL、象限宽度、加载与错误）由组件 state 管理；换图时 `useEffect` 依赖 `imageSrc` 自动重新分割，改宽度则需点「分割」，行为与改版前一致。
