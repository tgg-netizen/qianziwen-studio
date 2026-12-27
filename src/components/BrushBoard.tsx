import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Undo2, CheckCircle2, Grid, Volume2, Upload, Eye, EyeOff } from 'lucide-react';
import type { CalligraphyFontKey, PhoneticMode, ScriptMode, ThemeMode, VerseCore } from '../types';
import { FONT_PRESETS, loadCustomFontFile, resolveFontFamily } from '../lib/fonts';
import { getVersePhonetics, resolvePhoneticKind } from '../lib/i18n';
import { speakText } from '../lib/audio';

export type BrushMode = 'trace' | 'copy' | 'recall';

interface BrushBoardProps {
  verse: VerseCore;
  charPos: number;
  scriptMode: ScriptMode;
  phoneticMode?: PhoneticMode;
  theme: ThemeMode;
  fontKey: CalligraphyFontKey;
  customFontName?: string;
  totalVerses: number;
  onChangeFont: (key: CalligraphyFontKey, customName?: string) => void;
  onSelectCharPos: (pos: number) => void;
  onPracticeComplete: (verseId: number) => void;
  onChangeVerse: (id: number) => void;
}

const MODE_LABEL: Record<BrushMode, string> = {
  trace: '描红',
  copy: '临写',
  recall: '背写',
};

export const BrushBoard: React.FC<BrushBoardProps> = ({
  verse,
  charPos,
  scriptMode,
  phoneticMode = 'auto',
  theme,
  fontKey,
  customFontName,
  totalVerses,
  onChangeFont,
  onSelectCharPos,
  onPracticeComplete,
  onChangeVerse,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const strokesRef = useRef<ImageData[]>([]);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number; t: number } | null>(null);

  const [gridMode, setGridMode] = useState<'mi' | 'tian'>('mi');
  const [brushMode, setBrushMode] = useState<BrushMode>('trace');
  const [revealRecall, setRevealRecall] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);
  const [hasCustomLoaded, setHasCustomLoaded] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);

  const activeText = scriptMode === 'trad' ? verse.trad : verse.text;
  const activeChar = [...activeText][charPos] || [...activeText][0];
  const phonArr = getVersePhonetics(verse, scriptMode, phoneticMode);
  const activePinyin = phonArr ? phonArr[charPos] || phonArr[0] : '';
  const isZhuyin = resolvePhoneticKind(scriptMode, phoneticMode) === 'zhuyin';
  const otherGlyph = scriptMode === 'trad' ? [...verse.text][charPos] : [...verse.trad][charPos];
  const fontFamily = resolveFontFamily(fontKey, hasCustomLoaded);
  const activePreset = FONT_PRESETS.find((f) => f.key === fontKey);

  const drawGrid = (ctx: CanvasRenderingContext2D, size: number) => {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = theme === 'night' ? '#172133' : '#fbf7ed';
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.strokeStyle = theme === 'night' ? 'rgba(217, 93, 76, 0.32)' : 'rgba(184, 59, 42, 0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    if (gridMode === 'mi') {
      ctx.moveTo(0, 0);
      ctx.lineTo(size, size);
      ctx.moveTo(size, 0);
      ctx.lineTo(0, size);
    }
    ctx.stroke();
    ctx.restore();

    // Only draw faint guide character on canvas in "trace" mode (or when recalling revealed)
    if (brushMode === 'trace' || (brushMode === 'recall' && revealRecall)) {
      ctx.save();
      ctx.fillStyle = theme === 'night' ? 'rgba(239, 231, 216, 0.16)' : 'rgba(30, 27, 24, 0.13)';
      ctx.font = `500 ${Math.round(size * 0.72)}px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeChar, size / 2, size / 2 + size * 0.03);
      ctx.restore();
    }
  };

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawGrid(ctx, canvas.width);
      strokesRef.current = [];
      setStrokeCount(0);
    };
    render();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChar, gridMode, brushMode, revealRecall, theme, fontFamily]);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      t: performance.now(),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    strokesRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    drawingRef.current = true;
    lastRef.current = getPos(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getPos(e);
    const prev = lastRef.current;
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    const dt = Math.max(1, pt.t - prev.t);
    const velocity = dist / dt;
    const width = Math.max(5.5, Math.min(20, 21 - velocity * 10));

    ctx.save();
    ctx.strokeStyle = theme === 'night' ? '#efe7d8' : '#1f1c18';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
    lastRef.current = pt;
  };

  const handlePointerUp = () => {
    if (drawingRef.current) {
      drawingRef.current = false;
      lastRef.current = null;
      setStrokeCount((c) => c + 1);
    }
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || strokesRef.current.length === 0) return;
    const ctx = canvas.getContext('2d');
    const prev = strokesRef.current.pop();
    if (ctx && prev) {
      ctx.putImageData(prev, 0, 0);
      setStrokeCount((c) => Math.max(0, c - 1));
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawGrid(ctx, canvas.width);
    strokesRef.current = [];
    setStrokeCount(0);
  };

  const handleSaveAndAdvance = () => {
    onPracticeComplete(verse.id);
    setRevealRecall(false);
    if (charPos < 3) {
      onSelectCharPos(charPos + 1);
    } else if (verse.id < totalVerses) {
      onChangeVerse(verse.id + 1);
      onSelectCharPos(0);
    } else {
      handleClear();
    }
  };

  const handleUploadFont = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const name = await loadCustomFontFile(file);
      setHasCustomLoaded(true);
      onChangeFont('custom', name);
      setUploadMsg(`已加载本地字体：${name}（仅在当前浏览器生效）`);
    } catch {
      setUploadMsg('字体加载失败，请选择有效的 .ttf / .otf / .woff2 文件。');
    }
    e.target.value = '';
  };

  const showRefGlyph = brushMode !== 'recall' || revealRecall;

  return (
    <div className="ink-layout">
      {/* Left: Canvas Panel */}
      <div className="panel-elev">
        <div className="brush-header">
          <div className="brush-title-line">
            <span>
              <strong>第 {verse.id} 句 · 书法临摹板</strong>
              <span className="muted" style={{ marginLeft: '0.5rem', fontSize: '0.8rem' }}>
                {verse.text}（第 {charPos + 1} / 4 字）
              </span>
            </span>
            <span className="chip">
              {fontKey === 'custom' ? customFontName || '自定义' : activePreset?.label}
            </span>
          </div>

          <div className="brush-toolbar">
            {(['trace', 'copy', 'recall'] as BrushMode[]).map((m) => (
              <button
                key={m}
                type="button"
                className={`btn btn-sm ${brushMode === m ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => {
                  setBrushMode(m);
                  setRevealRecall(false);
                }}
              >
                {MODE_LABEL[m]}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => setGridMode((g) => (g === 'mi' ? 'tian' : 'mi'))}
            >
              <Grid size={13} />
              {gridMode === 'mi' ? '米字格' : '田字格'}
            </button>
            {brushMode === 'recall' && (
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => setRevealRecall((r) => !r)}
              >
                {revealRecall ? <EyeOff size={13} /> : <Eye size={13} />}
                {revealRecall ? '隐藏对照' : '显示对照'}
              </button>
            )}
          </div>
        </div>

        <div className="canvas-frame">
          <canvas
            ref={canvasRef}
            width={520}
            height={520}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            aria-label={`临摹汉字 ${activeChar}`}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.5rem', marginTop: '1rem' }}>
          <button type="button" className="btn btn-sm" onClick={handleUndo} disabled={strokeCount === 0}>
            <Undo2 size={14} />
            撤回一笔
          </button>
          <button type="button" className="btn btn-sm" onClick={handleClear}>
            <RotateCcw size={14} />
            清空重写
          </button>
          <button
            type="button"
            className="btn btn-sm btn-jade"
            onClick={handleSaveAndAdvance}
            disabled={strokeCount === 0}
          >
            <CheckCircle2 size={14} />
            {charPos < 3 ? '完成并写下一字' : '完成本句并进下句'}
          </button>
        </div>
        <p className="muted" style={{ fontSize: '0.78rem', margin: '0.6rem 0 0', textAlign: 'center' }}>
          已落笔 {strokeCount} 画 · 运笔愈疾锋芒愈锐，慢行则厚重饱满
        </p>
      </div>

      {/* Right: Reference, 5-Font Switcher & Verse Selector */}
      <div className="panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
          <div>
            <div
              className="brush-ref-char"
              style={{
                fontFamily: showRefGlyph ? fontFamily : undefined,
                textAlign: 'left',
                padding: 0,
              }}
            >
              {showRefGlyph ? activeChar : '？'}
            </div>
            <div className={`muted ${isZhuyin ? 'zhuyin' : ''}`} style={{ fontSize: '0.92rem' }}>{activePinyin}</div>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => speakText(activeChar, 0.78)}
          >
            <Volume2 size={14} />
            单字读音
          </button>
        </div>

        {otherGlyph !== activeChar && showRefGlyph && (
          <div className="chip chip-gold" style={{ marginBottom: '0.75rem' }}>
            {scriptMode === 'trad' ? `简体作「${otherGlyph}」` : `繁体原字作「${otherGlyph}」`}
          </div>
        )}

        <hr className="divider" />

        {/* 5-font calligraphy switcher */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
          <span className="muted" style={{ fontSize: '0.82rem' }}>范字字体（默认楷书）</span>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            style={{ padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
            onClick={() => fileInputRef.current?.click()}
            title="加载自有授权的颜体/隶书/欧体等 .ttf/.woff2 字体（仅浏览器本地生效）"
          >
            <Upload size={12} />
            导入字体
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".ttf,.otf,.woff,.woff2"
            hidden
            onChange={handleUploadFont}
          />
        </div>

        <div className="font-grid">
          {FONT_PRESETS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`font-btn ${fontKey === f.key ? 'active' : ''}`}
              style={{ fontFamily: f.family }}
              onClick={() => onChangeFont(f.key)}
              title={f.sourceNote}
            >
              {f.label}
            </button>
          ))}
        </div>

        {hasCustomLoaded && (
          <button
            type="button"
            className={`btn btn-sm ${fontKey === 'custom' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ width: '100%', marginBottom: '0.5rem' }}
            onClick={() => onChangeFont('custom', customFontName)}
          >
            本地字体：{customFontName}
          </button>
        )}

        <p className="muted" style={{ fontSize: '0.76rem', margin: '0 0 0.75rem', lineHeight: 1.55 }}>
          {uploadMsg || (fontKey === 'custom' ? '当前正在使用浏览器本地导入的自定义字体，不会上传至服务器。' : activePreset?.sourceNote)}
        </p>

        <hr className="divider" />
        <div className="muted" style={{ fontSize: '0.82rem', marginBottom: '0.45rem' }}>选择本句要临摹的字：</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.45rem', marginBottom: '0.9rem' }}>
          {[...activeText].map((c, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setRevealRecall(false);
                onSelectCharPos(idx);
              }}
              className={`btn ${idx === charPos ? 'btn-primary' : ''}`}
              style={{ fontFamily, fontSize: '1.48rem', padding: '0.55rem 0' }}
            >
              {brushMode === 'recall' && idx !== charPos ? '□' : c}
            </button>
          ))}
        </div>

        <div className="panel" style={{ background: 'var(--bg)', padding: '0.78rem 0.9rem', fontSize: '0.84rem' }}>
          <strong>{MODE_LABEL[brushMode]}提示：</strong>
          <p className="muted" style={{ margin: '0.3rem 0 0' }}>
            {brushMode === 'trace' && '沿淡墨楷书轮廓体会起笔、行笔与收笔，写完点「完成」自动进入下一字。'}
            {brushMode === 'copy' && '画布留白，对照左侧范字观察字形重心与间架结构，培养独立控笔能力。'}
            {brushMode === 'recall' && '仅看拼音默写字形，写毕可点击「显示对照」自我检验结构。'}
          </p>
        </div>
      </div>
    </div>
  );
};
