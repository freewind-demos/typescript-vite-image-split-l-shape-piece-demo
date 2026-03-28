# 用 SVG 从整图裁出 L 形（React + Vite + TypeScript）

## 简介

在浏览器里演示：**同一张整图** 上，用 **SVG `clipPath`** 裁出「去掉左上角 1/4 象限后」的 **L 形**（右上 + 右下 + 左下三块的外轮廓），并在同一条路径上描边。页面并排展示 **源图** 与 **L 形结果**，可调「半图宽」逻辑像素并重新生成；**不**再单独导出左上角 1/4 的 canvas 小图，也不做多块拼图布局。

界面用 **React 19**（`src/App.tsx` + `src/main.tsx`），图源默认使用打包进来的 `src/assets/demo-photo.jpg`。生成逻辑在 `src/split.ts` 的 `buildLShapeSvgFromImage`，与 UI 分离。

## 快速开始

### 环境要求

Node.js 与 pnpm（或 npm）。本仓库使用 pnpm。

### 运行

```bash
cd typescript-vite-image-split-l-shape-piece-demo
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

把原图在像素上按 **2×2 象限** 划分：宽的一半 × 高的一半为一块象限。

**L 形**：去掉左上角象限后，剩下三块在原图里连在一起，外形是 **L**。在页面上用一张 **与整图同宽同高** 的 `<image>`，再用 **SVG `clipPath`** 裁成 L 形，并在同一条路径上画 **stroke**，边框贴着 L 的外轮廓。

### 第二部分：L 形 SVG 路径

设整图逻辑宽 `fullW = 2 * cellSize`，高 `fullH = 2 * cellSize * aspect`（`aspect = 高/宽`）。去掉左上矩形 `(0,0)` 到 `(logicalW, logicalH)` 后，L 形外轮廓顶点顺序为：

从 `(logicalW, 0)` 顺时针走到 `(fullW, 0)` → `(fullW, fullH)` → `(0, fullH)` → `(0, logicalH)` → `(logicalW, logicalH)` 再闭合。

对应 SVG `path`：

```text
M lw 0 L fw 0 L fw fh L 0 fh L 0 lh L lw lh Z
```

其中 `lw`、`lh` 为半宽、半高（逻辑像素）。

### 第三部分：描边

L 形若用长方形盒子加边框，会框住整块矩形。因此在 SVG 里对 **同一条轮廓路径** 再画一遍，只描边不填充，边框沿 L 的外沿走（`vector-effect="non-scaling-stroke"` 等见生成代码）。

## 完整示例

核心逻辑在 `src/split.ts`：

```typescript
export async function buildLShapeSvgFromImage(
  imageSrc: string,
  cellSize: number
): Promise<LShapeSvgResult> {
  const img = await loadImage(imageSrc);
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const aspectRatio = ih / iw;
  const logicalW = cellSize;
  const logicalH = cellSize * aspectRatio;
  const fullW = logicalW * 2;
  const fullH = logicalH * 2;

  const lw = logicalW;
  const lh = logicalH;
  const fw = fullW;
  const fh = fullH;

  const pathD = `M ${lw} 0 L ${fw} 0 L ${fw} ${fh} L 0 ${fh} L 0 ${lh} L ${lw} ${lh} Z`;
  const clipId = `clipL-${Math.random().toString(36).slice(2, 11)}`;
  const safeHref = imageSrc.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  const svgMarkup = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fw} ${fh}" width="${fw}" height="${fh}">
  <defs><clipPath id="${clipId}"><path d="${pathD}"/></clipPath></defs>
  <image href="${safeHref}" width="${fw}" height="${fh}" preserveAspectRatio="none" clip-path="url(#${clipId})"/>
  <path d="${pathD}" fill="none" stroke="#2c3e50" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
</svg>`.trim();

  return { svgMarkup, aspectRatio, fullWidth: fullW, fullHeight: fullH, pathD };
}
```

页面入口 `src/main.tsx` 挂载 `App`；`App` 内用 state 管理半图宽与加载结果；生成的 SVG 通过 `dangerouslySetInnerHTML` 注入，并可在折叠区查看 `path` 的 `d` 字符串。

## 注意事项

若图片跨域且未正确设置 CORS，`<image>` 可能无法用于裁切；本 Demo 使用打包资源或同源 URL 即可。

同一页多次生成时，`clipPath` 的 `id` 使用随机后缀，避免多个 SVG 之间 `url(#clip)` 冲突。

## 完整讲解（中文）

想象把一张照片均匀划成「田」字四格。本 Demo **只关心** 去掉 **左上角那一格** 之后，剩下三格围成的 **L 形** 怎么在网页里干净地显示。

仍用一张完整大图去显示时，左上角会多出不该出现的画面，所以要用 **裁剪**：让浏览器只显示 L 形区域内的像素。SVG 的 `clipPath` 就是干这个的——路径怎么画，可见区域就长什么样。

**边框** 在 SVG 里对 **同一条轮廓路径** 再描一遍，只描边不填充，就会沿着 L 的外沿走。

与「左上单独裁一块 canvas + L 形并排拼图」的 Demo 相比，这里 **收窄展示范围**：只演示 **L 形这一块 SVG**，便于对照路径与 `clipPath` 行为。
