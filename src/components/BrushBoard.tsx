import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Undo2, CheckCircle2, Grid, Volume2 } from 'lucide-react';
import type { ScriptMode, ThemeMode, VerseCore } from '../types';
import { speakText } from '../lib/audio';

interface BrushBoardProps {
  verse: VerseCore;
  charPos: number;
  scriptMode: ScriptMode;
  theme: ThemeMode;
  onSelectCharPos: (pos: number) => void;
  onPracticeComplete: (verseId: number) => void;
}

export const BrushBoard: React.FC<BrushBoardProps> = ({
  verse,
  charPos,
  scriptMode,
  theme,
  onSelectCharPos,
  onPracticeComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<ImageData[]>([]);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const [gridMode, setGridMode] = useState<'mi' | 'tian'>('mi');
  const [showGuide, setShowGuide] = useState(true);
  const [strokeCount, setStrokeCount] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);

  const activeText = scriptMode === 'trad' ? verse.trad : verse.text;
  const activeChar = [...activeText][charPos] || [...activeText][0];
  const activePinyin = verse.pinyin[charPos] || verse.pinyin[0];
  const otherGlyph = scriptMode === 'trad' ? [...verse.text][charPos] : [...verse.trad][charPos];

  const drawGrid = (ctx: CanvasRenderingContext2D, size: number) => {
    ctx.clearRect(0, 0, size, size);
    // Paper background
    ctx.fillStyle = theme === 'night' ? '#172133' : '#fbf7ed';
    ctx.fillRect(0, 0, size, size);

    // Grid lines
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

    // Tracing guide character
    if (showGuide) {
      ctx.save();
      ctx.fillStyle = theme === 'night' ? 'rgba(239, 231, 216, 0.14)' : 'rgba(30, 27, 24, 0.11)';
      ctx.font = `700 ${Math.round(size * 0.72)}px "Noto Serif SC", "KaiTi", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeChar, size / 2, size / 2 + size * 0.03);
      ctx.restore();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawGrid(ctx, canvas.width);
    strokesRef.current = [];
    setStrokeCount(0);
    setSavedNotice(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChar, gridMode, showGuide, theme]);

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
    setSavedNotice(false);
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
    // Brush width narrows when moving swiftly (锋芒感)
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
    setSavedNotice(false);
  };

  const handleSaveDone = () => {
    onPracticeComplete(verse.id);
    setSavedNotice(true);
  };

  return (
    <div className="ink-layout">
      <div className="panel-elev" style={{ textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
          <span className="muted" style={{ fontSize: '0.84rem' }}>
            第 {verse.id} 句 · 临摹描红板
          </span>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => setGridMode((g) => (g === 'mi' ? 'tian' : 'mi'))}
            >
              <Grid size={13} />
              {gridMode === 'mi' ? '米字格' : '田字格'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${showGuide ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setShowGuide((s) => !s)}
            >
              淡墨描红
            </button>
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
          <button type="button" className="btn btn-sm btn-jade" onClick={handleSaveDone} disabled={strokeCount === 0}>
            <CheckCircle2 size={14} />
            {savedNotice ? '已记入临摹' : '完成此字临摹'}
          </button>
        </div>
        <p className="muted" style={{ fontSize: '0.78rem', margin: '0.6rem 0 0' }}>
          已落笔 {strokeCount} 画 · 运笔愈疾锋芒愈锐，慢行则厚重饱满
        </p>
      </div>

      <div className="panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.9rem' }}>
          <div>
            <div className="serif" style={{ fontSize: '2.4rem', fontWeight: 700, lineHeight: 1.1 }}>{activeChar}</div>
            <div className="muted" style={{ fontSize: '0.92rem' }}>{activePinyin}</div>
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

        {otherGlyph !== activeChar && (
          <div className="chip chip-gold" style={{ marginBottom: '0.85rem' }}>
            {scriptMode === 'trad' ? `简体作「${otherGlyph}」` : `繁体原字作「${otherGlyph}」`}
          </div>
        )}

        <hr className="divider" />
        <div className="muted" style={{ fontSize: '0.82rem', marginBottom: '0.5rem' }}>选择本句要临摹的字：</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', marginBottom: '1rem' }}>
          {[...activeText].map((c, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectCharPos(idx)}
              className={`btn serif ${idx === charPos ? 'btn-primary' : ''}`}
              style={{ fontSize: '1.45rem', padding: '0.6rem 0' }}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="panel" style={{ background: 'var(--bg)', padding: '0.85rem', fontSize: '0.86rem' }}>
          <strong>书法提示：</strong>
          <p className="muted" style={{ margin: '0.35rem 0 0' }}>
            《千字文》历来是智永、欧阳询、赵孟頫等书家偏爱的字帖。练习时可先按「二二拍」轻声默念字音，再观察字形在米字格中心点的平衡与疏密关系。
          </p>
        </div>
      </div>
    </div>
  );
};
