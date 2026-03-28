import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import type { SplitTopLeftAndLResult } from './split';
import { splitTopLeftAndLShape } from './split';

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

export function App(): ReactElement {
  const [cellSize, setCellSize] = useState(120);
  const [imageSrc, setImageSrc] = useState(createDemoImageDataUrl);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [split, setSplit] = useState<SplitTopLeftAndLResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const blobUrlRef = useRef<string | null>(null);

  const revokeBlobIfNeeded = useCallback((url: string | null) => {
    if (url?.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }, []);

  const setImageSrcFromDemo = useCallback(() => {
    revokeBlobIfNeeded(blobUrlRef.current);
    blobUrlRef.current = null;
    setImageSrc(createDemoImageDataUrl());
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [revokeBlobIfNeeded]);

  const runSplit = useCallback(async () => {
    const cs = Math.max(48, Math.min(240, cellSize || 120));
    setLoading(true);
    setError(null);
    try {
      const out = await splitTopLeftAndLShape(imageSrc, cs);
      setSplit(out);
    } catch (e) {
      setSplit(null);
      setError(e instanceof Error ? e.message : '分割失败');
    } finally {
      setLoading(false);
    }
  }, [imageSrc, cellSize]);

  useEffect(() => {
    void runSplit();
    // 仅 imageSrc 变化时自动分割；改象限宽度需点「分割」
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runSplit 故意不列入，避免 cellSize 变化时重复跑
  }, [imageSrc]);

  useEffect(() => {
    return () => {
      revokeBlobIfNeeded(blobUrlRef.current);
    };
  }, [revokeBlobIfNeeded]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    revokeBlobIfNeeded(blobUrlRef.current);
    const next = URL.createObjectURL(f);
    blobUrlRef.current = next;
    setImageSrc(next);
  };

  const h = split ? cellSize * split.aspectRatio : 0;

  return (
    <>
      <header className="header">
        <h1>左上 1/4 + L 形剩余区域</h1>
        <p className="lead">
          将整图按 2×2 象限划分：左上角单独一块，其余三块（右上 + 左下 + 右下）拼成一块 L
          形碎片；碎片之间留间距，边缘描边。
        </p>
      </header>
      <section className="panel">
        <div className="row">
          <label className="field">
            象限宽度 (px)
            <input
              type="number"
              min={48}
              max={240}
              value={cellSize}
              onChange={(e) => setCellSize(Number(e.target.value) || 120)}
            />
          </label>
          <label className="field file-field">
            选择本地图片
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={onFileChange}
            />
          </label>
          <button type="button" className="btn" onClick={setImageSrcFromDemo}>
            恢复内置图
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void runSplit()}
            disabled={loading}
          >
            分割
          </button>
        </div>
      </section>
      <section className="panel">
        {loading && <p className="muted">处理中…</p>}
        {error && <p className="error">{error}</p>}
        {!loading && !error && split && (
          <>
            <p>
              逻辑尺寸：左上块 <strong>{cellSize}×{h.toFixed(1)}</strong> px；L
              形外接矩形 <strong>
                {split.fullWidth}×{split.fullHeight}
              </strong>{' '}
              px（与整图同比例）。
            </p>
            <div className="preview-row">
              <figure className="source-fig">
                <img src={imageSrc} alt="源图" className="source-img" />
                <figcaption>源图（2×2 辅助线仅作示意）</figcaption>
              </figure>
            </div>
            <p className="pieces-title">两块碎片（中间为间距）</p>
            <div className="pieces-row">
              <figure className="piece piece--corner">
                <div className="piece-inner piece-inner--raster">
                  <img
                    src={split.topLeftDataUrl}
                    alt="左上 1/4"
                    width={cellSize}
                    height={h}
                  />
                </div>
                <figcaption>左上 1/4</figcaption>
              </figure>
              <figure className="piece piece--l">
                <div
                  className="piece-inner piece-inner--svg"
                  // SVG 由 split 生成，含 clipPath 与描边
                  dangerouslySetInnerHTML={{ __html: split.lShapeSvgMarkup }}
                />
                <figcaption>L 形（其余三象限）</figcaption>
              </figure>
            </div>
          </>
        )}
      </section>
    </>
  );
}
