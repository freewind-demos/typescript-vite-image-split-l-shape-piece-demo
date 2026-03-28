/**
 * 演示：用一张整图 + SVG clipPath 裁出「去掉左上 1/4 后」的 L 形区域。
 * 坐标系：整图宽 = 2×半宽，整图高 = 2×半高（与 2×2 象限划分一致）。
 */

export async function loadImage(imageSrc: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imageSrc;
  });
}

export type LShapeSvgResult = {
  /** 可插入 DOM 的 SVG 片段：<image> + clipPath + 描边 */
  svgMarkup: string;
  /** 整图高/宽 */
  aspectRatio: number;
  /** 与 viewBox 一致的逻辑尺寸 */
  fullWidth: number;
  fullHeight: number;
  /** L 形路径 d 属性（便于对照） */
  pathD: string;
};

/**
 * @param imageSrc 同源 URL、模块导入 URL 等
 * @param cellSize 半图宽的 CSS 逻辑像素（象限宽度）
 */
export async function buildLShapeSvgFromImage(
  imageSrc: string,
  cellSize: number
): Promise<LShapeSvgResult> {
  const img = await loadImage(imageSrc);
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (iw <= 0 || ih <= 0) {
    throw new Error('Invalid image dimensions');
  }

  const aspectRatio = ih / iw;
  const logicalW = cellSize;
  const logicalH = cellSize * aspectRatio;
  const fullW = logicalW * 2;
  const fullH = logicalH * 2;

  const lw = logicalW;
  const lh = logicalH;
  const fw = fullW;
  const fh = fullH;

  /** 右上 + 右下 + 左下 三块拼成的 L 形外轮廓 */
  const pathD = `M ${lw} 0 L ${fw} 0 L ${fw} ${fh} L 0 ${fh} L 0 ${lh} L ${lw} ${lh} Z`;

  const safeHref = imageSrc
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');

  const clipId = `clipL-${Math.random().toString(36).slice(2, 11)}`;

  const svgMarkup = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fw} ${fh}" width="${fw}" height="${fh}" class="l-shape-svg" aria-label="L 形裁切">
  <defs>
    <clipPath id="${clipId}"><path d="${pathD}"/></clipPath>
  </defs>
  <image href="${safeHref}" width="${fw}" height="${fh}" preserveAspectRatio="none" clip-path="url(#${clipId})"/>
  <path d="${pathD}" fill="none" stroke="#2c3e50" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
</svg>`.trim();

  return {
    svgMarkup,
    aspectRatio,
    fullWidth: fullW,
    fullHeight: fullH,
    pathD,
  };
}
