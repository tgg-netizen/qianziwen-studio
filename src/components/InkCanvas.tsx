import React, { useMemo, useState } from 'react';
import type { ThemeMode } from '../types';

interface InkCanvasProps {
  chapterId: number;
  verseId: number;
  theme: ThemeMode;
}

const SEASON_PALETTES = [
  { name: '春 · 抽条', bg: '#eff5ee', bgNight: '#11201d', leaf: '#5c8f6e', accent: '#c97b63' },
  { name: '夏 · 渠荷', bg: '#edf5f3', bgNight: '#0f1f24', leaf: '#356e5f', accent: '#c96f6b' },
  { name: '秋 · 梧桐', bg: '#f7f0e3', bgNight: '#1d1a16', leaf: '#b07b3a', accent: '#b83b2a' },
  { name: '冬 · 晚翠', bg: '#eef1f4', bgNight: '#0d1422', leaf: '#536b7c', accent: '#d4ad60' },
];

export const InkCanvas: React.FC<InkCanvasProps> = ({ chapterId, verseId, theme }) => {
  const [phase, setPhase] = useState(55);
  const [seasonIdx, setSeasonIdx] = useState(2);
  const [ripple, setRipple] = useState(0);
  const isNight = theme === 'night';

  const stars = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        x: ((i * 67 + 19) % 580) + 10,
        y: ((i * 41 + 11) % 108) + 8,
        r: i % 5 === 0 ? 2.4 : i % 3 === 0 ? 1.7 : 1.1,
      })),
    []
  );

  const leaves = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        x: ((i * 47 + 20) % 560) + 20,
        y: ((i * 29 + 14) % 92) + 12,
        rot: (i * 37) % 180,
      })),
    []
  );

  // Align title & interaction to the actual verse context (no more "日月盈昃" on "#1 天地玄黄")
  if (chapterId === 1) {
    const isMoonVerse = verseId === 3 || verseId === 4 || verseId === 242;
    const label =
      verseId <= 2
        ? '天地玄黄 · 苍穹星轨（拖动转动星空）'
        : isMoonVerse
          ? '日月盈昃 · 拖动滑块观察月相盈亏'
          : '宇宙洪荒 · 天文星宿意境';
    const moonX = 110 + (phase / 100) * 380;
    const shadowOffset = (phase - 50) * 0.56;

    return (
      <div className="ink-canvas-wrap" style={{ marginBottom: 0 }}>
        <svg viewBox="0 0 600 124" style={{ width: '100%', display: 'block', height: 124 }}>
          <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isNight ? '#0a1222' : '#223249'} />
              <stop offset="100%" stopColor={isNight ? '#152238' : '#3a4f66'} />
            </linearGradient>
          </defs>
          <rect width="600" height="124" fill="url(#skyGrad)" />
          <ellipse cx="300" cy="142" rx="340" ry="112" fill="none" stroke="rgba(212,173,96,0.22)" strokeDasharray="3 6" />
          <ellipse cx="300" cy="150" rx="250" ry="90" fill="none" stroke="rgba(212,173,96,0.16)" />
          {stars.map((s, i) => (
            <circle
              key={i}
              cx={s.x + ((phase - 50) * (i % 3 + 1) * 0.14)}
              cy={s.y}
              r={s.r}
              fill={i % 4 === 0 ? '#e3c073' : '#f4eee2'}
              opacity={0.45 + ((i + Math.round(phase / 12)) % 5) * 0.12}
            />
          ))}
          {isMoonVerse && (
            <>
              <circle cx={moonX} cy={50} r={19} fill="#f4ead3" opacity="0.95" />
              <circle cx={moonX + shadowOffset} cy={50} r={18} fill={isNight ? '#0e192c' : '#2b3e54'} opacity="0.92" />
            </>
          )}
          <path d="M0 106 Q120 88 240 102 T480 96 T600 108 L600 124 L0 124 Z" fill="rgba(12,19,32,0.45)" />
        </svg>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.45rem 0.9rem',
            fontSize: '0.78rem',
            color: 'var(--ink-muted)',
            borderTop: '1px solid var(--line)',
          }}
        >
          <span>{label}</span>
          <input
            type="range"
            min={0}
            max={100}
            value={phase}
            onChange={(e) => setPhase(Number(e.target.value))}
            aria-label={label}
            style={{ flex: 1, accentColor: 'var(--gold)' }}
          />
          {isMoonVerse && <span>{phase < 30 ? '朔晦（残缺）' : phase < 70 ? '弦望（半满）' : '既望（将圆）'}</span>}
        </div>
      </div>
    );
  }

  if (chapterId === 2) {
    return (
      <div
        className="ink-canvas-wrap"
        onClick={() => setRipple((r) => r + 1)}
        style={{ cursor: 'pointer', marginBottom: 0 }}
        title="点击水面激起涟漪"
      >
        <svg viewBox="0 0 600 116" style={{ width: '100%', display: 'block', height: 116 }}>
          <rect width="600" height="116" fill={isNight ? '#101d24' : '#f1ede1'} />
          <circle cx="485" cy="36" r="18" fill={isNight ? 'rgba(212,173,96,0.18)' : 'rgba(184,59,42,0.12)'} />
          <path d="M120 116 Q126 58 104 30" fill="none" stroke={isNight ? '#5cb59a' : '#356e5f'} strokeWidth="2.4" />
          <path d="M120 116 Q142 64 176 44" fill="none" stroke={isNight ? '#5cb59a' : '#356e5f'} strokeWidth="2" />
          <path d="M120 116 Q100 80 68 64" fill="none" stroke={isNight ? '#5cb59a' : '#356e5f'} strokeWidth="1.6" />
          {[0, 1, 2].map((i) => (
            <ellipse
              key={`${ripple}-${i}`}
              cx={340 + (ripple % 3) * 35}
              cy={80}
              rx={28 + i * 32 + (ripple % 2) * 8}
              ry={6 + i * 6}
              fill="none"
              stroke={isNight ? 'rgba(92,181,154,0.34)' : 'rgba(53,110,95,0.28)'}
              strokeWidth="1.2"
            />
          ))}
          <text x="580" y="102" textAnchor="end" fontSize="11" fill={isNight ? '#8a95a8' : '#7a7064'}>
            纲常伦理 · 轻点水面激起涟漪
          </text>
        </svg>
      </div>
    );
  }

  if (chapterId === 3) {
    return (
      <div className="ink-canvas-wrap" style={{ marginBottom: 0 }}>
        <svg viewBox="0 0 600 120" style={{ width: '100%', display: 'block', height: 120 }}>
          <rect width="600" height="120" fill={isNight ? '#0f1828' : '#f2ece0'} />
          <circle cx={90 + phase * 3.8} cy="32" r="14" fill={isNight ? '#d4ad60' : '#c94f3e'} opacity="0.28" />
          <path
            d={`M0 88 Q${95 + phase * 0.25} 38 195 76 T395 60 T600 82 L600 120 L0 120 Z`}
            fill={isNight ? '#1f2e42' : '#c4bfb4'}
            opacity="0.65"
          />
          <path
            d={`M0 100 Q140 52 265 86 T520 68 L600 88 L600 120 L0 120 Z`}
            fill={isNight ? '#162235' : '#8d8b83'}
            opacity="0.72"
          />
          <path
            d="M0 108 Q180 80 340 104 T600 94 L600 120 L0 120 Z"
            fill={isNight ? '#0e1624' : '#4a4a47'}
            opacity="0.68"
          />
        </svg>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.45rem 0.9rem',
            fontSize: '0.78rem',
            color: 'var(--ink-muted)',
            borderTop: '1px solid var(--line)',
          }}
        >
          <span>山河社稷 · 拖动滑块观云岚视差</span>
          <input
            type="range"
            min={0}
            max={100}
            value={phase}
            onChange={(e) => setPhase(Number(e.target.value))}
            aria-label="移动山水云岚"
            style={{ flex: 1, accentColor: 'var(--seal)' }}
          />
        </div>
      </div>
    );
  }

  const pal = SEASON_PALETTES[seasonIdx];
  return (
    <div className="ink-canvas-wrap" style={{ marginBottom: 0 }}>
      <svg viewBox="0 0 600 116" style={{ width: '100%', display: 'block', height: 116 }}>
        <rect width="600" height="116" fill={isNight ? pal.bgNight : pal.bg} />
        {leaves.map((lf, i) => (
          <ellipse
            key={i}
            cx={lf.x}
            cy={lf.y}
            rx={6}
            ry={2.8}
            fill={i % 3 === 0 ? pal.accent : pal.leaf}
            opacity={0.45 + (i % 4) * 0.14}
            transform={`rotate(${lf.rot} ${lf.x} ${lf.y})`}
          />
        ))}
        <path d="M0 104 Q160 92 320 102 T600 94 L600 116 L0 116 Z" fill={pal.leaf} opacity="0.22" />
      </svg>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          padding: '0.45rem 0.9rem',
          fontSize: '0.78rem',
          borderTop: '1px solid var(--line)',
        }}
      >
        <span className="muted">隐逸人生 · 四季物候色盘</span>
        <div style={{ display: 'flex', gap: '0.35rem' }}>
          {SEASON_PALETTES.map((p, idx) => (
            <button
              key={p.name}
              type="button"
              onClick={() => setSeasonIdx(idx)}
              className={`btn btn-sm ${seasonIdx === idx ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '0.2rem 0.55rem', fontSize: '0.74rem' }}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
