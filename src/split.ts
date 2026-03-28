/**
 * 将整图按 2×2 象限划分：左上 1/4 为一块，其余三块（右上 + 左下 + 右下）合并为 L 形一块。
 * 坐标系与「原图宽高」一致，象限在像素上为整图的一半宽 × 一半高。
 */

export function getPixelScale(): number {
  if (typeof window === 'undefined') return 1;
  return Math.min(2, window.devicePixelRatio || 1);
}

export async function loadImage(imageSrc: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imageSrc;
  });
}

export type SplitTopLeftAndLResult = {
  /** 左上象限的 data URL（单独一张小图） */
  topLeftDataUrl: string;
  /**
   * L 形碎片：与整图同比例的 SVG 字符串（clip + 描边），使用 imageHref 作为图源。
   */
  lShapeSvgMarkup: string;
  /** 整图 高/宽 */
  aspectRatio: number;
  /** 逻辑宽度：半图宽 = cellSize，整图宽 = 2×cellSize */
  cellSize: number;
  /** 整图逻辑尺寸（与 SVG viewBox 一致） */
  fullWidth: number;
  fullHeight: number;
};

/**
 * @param imageSrc 同源图片 URL、blob URL 或 data URL
 * @param cellSize 单个象限的逻辑宽度（CSS px），高度 = cellSize × aspectRatio
 */
export async function splitTopLeftAndLShape(
  imageSrc: string,
  cellSize: number
): Promise<SplitTopLeftAndLResult> {
  const img = await loadImage(imageSrc);
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (iw <= 0 || ih <= 0) {
    throw new Error('Invalid image dimensions');
  }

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
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, qw, qh, 0, 0, canvas.width, canvas.height);

  const topLeftDataUrl = canvas.toDataURL();

  const lw = logicalW;
  const lh = logicalH;
  const fw = fullW;
  const fh = fullH;
  const pathD = `M ${lw} 0 L ${fw} 0 L ${fw} ${fh} L 0 ${fh} L 0 ${lh} L ${lw} ${lh} Z`;

  const safeHref = imageSrc
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');

  const clipId = `clipL-${Math.random().toString(36).slice(2, 11)}`;

  const lShapeSvgMarkup = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fw} ${fh}" width="${fw}" height="${fh}" class="l-shape-svg" aria-label="L 形碎片">
  <defs>
    <clipPath id="${clipId}"><path d="${pathD}"/></clipPath>
  </defs>
  <image href="${safeHref}" width="${fw}" height="${fh}" preserveAspectRatio="none" clip-path="url(#${clipId})"/>
  <path d="${pathD}" fill="none" stroke="#2c3e50" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke" class="l-shape-stroke"/>
</svg>`.trim();

  return {
    topLeftDataUrl,
    lShapeSvgMarkup,
    aspectRatio,
    cellSize,
    fullWidth: fullW,
    fullHeight: fullH,
  };
}
