import './style.css';
import { splitTopLeftAndLShape } from './split';

const app = document.querySelector<HTMLDivElement>('#app')!;

/** 内置示例图（无需 public 资源即可运行） */
function createDemoImageDataUrl(): string {
  const w = 400;
  const h = 300;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#c0392b');
  g.addColorStop(0.33, '#2980b9');
  g.addColorStop(0.66, '#8e44ad');
  g.addColorStop(1, '#27ae60');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('左上象限', 48, 72);
  ctx.fillText('右上', 248, 72);
  ctx.fillText('左下', 48, 200);
  ctx.fillText('右下', 248, 200);
  return canvas.toDataURL('image/png');
}

let currentImageSrc = createDemoImageDataUrl();

function buildUI(): void {
  app.innerHTML = `
    <header class="header">
      <h1>左上 1/4 + L 形剩余区域</h1>
      <p class="lead">
        将整图按 2×2 象限划分：左上角单独一块，其余三块（右上 + 左下 + 右下）拼成一块 L 形碎片；碎片之间留间距，边缘描边。
      </p>
    </header>
    <section class="panel">
      <div class="row">
        <label class="field">
          象限宽度 (px)
          <input id="cellSize" type="number" min="48" max="240" value="120" />
        </label>
        <label class="field file-field">
          选择本地图片
          <input id="file" type="file" accept="image/*" />
        </label>
        <button type="button" id="resetDemo" class="btn">恢复内置图</button>
        <button type="button" id="split" class="btn btn-primary">分割</button>
      </div>
    </section>
    <section class="panel" id="result"></section>
  `;

  const cellSizeInput = app.querySelector<HTMLInputElement>('#cellSize')!;
  const fileInput = app.querySelector<HTMLInputElement>('#file')!;
  const resetBtn = app.querySelector<HTMLButtonElement>('#resetDemo')!;
  const splitBtn = app.querySelector<HTMLButtonElement>('#split')!;
  const result = app.querySelector<HTMLDivElement>('#result')!;

  resetBtn.addEventListener('click', () => {
    currentImageSrc = createDemoImageDataUrl();
    fileInput.value = '';
    void runSplit();
  });

  fileInput.addEventListener('change', () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    if (currentImageSrc.startsWith('blob:')) {
      URL.revokeObjectURL(currentImageSrc);
    }
    currentImageSrc = URL.createObjectURL(f);
    void runSplit();
  });

  splitBtn.addEventListener('click', () => {
    void runSplit();
  });

  async function runSplit(): Promise<void> {
    const cellSize = Math.max(
      48,
      Math.min(240, Number(cellSizeInput.value) || 120)
    );
    splitBtn.disabled = true;
    result.innerHTML = '<p class="muted">处理中…</p>';

    try {
      const out = await splitTopLeftAndLShape(currentImageSrc, cellSize);
      const h = cellSize * out.aspectRatio;

      result.innerHTML = `
        <p>逻辑尺寸：左上块 <strong>${cellSize}×${h.toFixed(1)}</strong> px；
        L 形外接矩形 <strong>${out.fullWidth}×${out.fullHeight}</strong> px（与整图同比例）。</p>
        <div class="preview-row">
          <figure class="source-fig">
            <img src="${currentImageSrc}" alt="源图" class="source-img" />
            <figcaption>源图（2×2 辅助线仅作示意）</figcaption>
          </figure>
        </div>
        <p class="pieces-title">两块碎片（中间为间距）</p>
        <div class="pieces-row">
          <figure class="piece piece--corner">
            <div class="piece-inner piece-inner--raster">
              <img src="${out.topLeftDataUrl}" alt="左上 1/4" width="${cellSize}" height="${h}" />
            </div>
            <figcaption>左上 1/4</figcaption>
          </figure>
          <figure class="piece piece--l">
            <div class="piece-inner piece-inner--svg">
              ${out.lShapeSvgMarkup}
            </div>
            <figcaption>L 形（其余三象限）</figcaption>
          </figure>
        </div>
      `;
    } catch (e) {
      const msg = e instanceof Error ? e.message : '分割失败';
      result.innerHTML = `<p class="error">${msg}</p>`;
    } finally {
      splitBtn.disabled = false;
    }
  }

  void runSplit();
}

buildUI();
