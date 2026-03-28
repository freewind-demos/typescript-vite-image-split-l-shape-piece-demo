import { useCallback, useEffect, useState, type ReactElement } from 'react';
import type { LShapeSvgResult } from './split';
import { buildLShapeSvgFromImage } from './split';
import demoPhotoUrl from './assets/demo-photo.jpg';

const IMAGE_SRC = demoPhotoUrl;

export function App(): ReactElement {
  const [cellSize, setCellSize] = useState(120);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LShapeSvgResult | null>(null);

  const run = useCallback(async () => {
    const cs = Math.max(48, Math.min(240, cellSize || 120));
    setLoading(true);
    setError(null);
    try {
      const out = await buildLShapeSvgFromImage(IMAGE_SRC, cs);
      setResult(out);
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : '生成失败');
    } finally {
      setLoading(false);
    }
  }, [cellSize]);

  useEffect(() => {
    void run();
  }, []);

  return (
    <>
      <header className="header">
        <h1>用 SVG 从整图裁出 L 形</h1>
        <p className="lead">
          整图先按 2×2 象限想象；路径包住「右上 + 右下 + 左下」三块，再用{' '}
          <code>clipPath</code> 裁切同一幅 <code>&lt;image&gt;</code>。只演示这一块 SVG，不拼其它碎片。
        </p>
      </header>
      <section className="panel">
        <div className="row">
          <label className="field">
            半图宽 (px)
            <input
              type="number"
              min={48}
              max={240}
              value={cellSize}
              onChange={(e) => setCellSize(Number(e.target.value) || 120)}
            />
          </label>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void run()}
            disabled={loading}
          >
            生成
          </button>
        </div>
      </section>
      <section className="panel">
        {loading && <p className="muted">处理中…</p>}
        {error && <p className="error">{error}</p>}
        {!loading && !error && result && (
          <>
            <p className="meta">
              逻辑尺寸 <strong>{result.fullWidth}×{result.fullHeight}</strong> px（与{' '}
              <code>viewBox</code> 一致）；路径为 L 形外轮廓。
            </p>
            <div className="demo-grid">
              <figure className="fig">
                <img src={IMAGE_SRC} alt="源图" className="source-img" />
                <figcaption>源图</figcaption>
              </figure>
              <figure className="fig">
                <div
                  className="svg-slot"
                  // eslint-disable-next-line react/no-danger -- 演示生成的 SVG 字符串
                  dangerouslySetInnerHTML={{ __html: result.svgMarkup }}
                />
                <figcaption>L 形（clipPath + 整图）</figcaption>
              </figure>
            </div>
            <details className="path-details">
              <summary>path 的 d（与 clipPath 相同）</summary>
              <pre className="path-pre">{result.pathD}</pre>
            </details>
          </>
        )}
      </section>
    </>
  );
}
