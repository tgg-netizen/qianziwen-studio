import React, { useMemo, useState } from 'react';
import type { ThemeMode } from '../types';

interface InkCanvasProps {
  chapterId: number;
  theme: ThemeMode;
}

const SEASON_PALETTES = [
  { name: '春 · 抽条', bg: '#eff5ee', bgNight: '#11201d', leaf: '#5c8f6e', accent: '#c97b63' },
  { name: '夏 · 渠荷', bg: '#edf5f3', bgNight: '#0f1f24', leaf: '#356e5f', accent: '#c96f6b' },
  { name: '秋 · 梧桐', bg: '#f7f0e3', bgNight: '#1d1a16', leaf: '#b07b3a', accent: '#b83b2a' },
  { name: '冬 · 晚翠', bg: '#eef1f4', bgNight: '#0d1422', leaf: '#536b7c', accent: '#d4ad60' },
];

export const InkCanvas: React.FC<InkCanvasProps> = ({ chapterId, theme }) => {
  const [phase, setPhase] = useState(55); // 月相 / 意境滑块
  const [seasonIdx, setSeasonIdx] = useState(2); // 四季色盘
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

  if (chapterId === 1) {
    // 宇宙洪荒：星轨流转 + 阴晴圆缺滑块
    const moonX = 110 + (phase / 100) * 380;
    const shadowOffset = (phase - 50) * 0.56;
    return (
      <div className="ink-canvas-wrap">
        <svg viewBox="0 0 600 132" style={{ width: '100%', display: 'block', height: 132 }}>
          <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isNight ? '#0a1222' : '#223249'} />
              <stop offset="100%" stopColor={isNight ? '#152238' : '#3a4f66'} />
            </linearGradient>
          </defs>
          <rect width="600" height="132" fill="url(#skyGrad)" />
          <ellipse cx="300" cy="148" rx="340" ry="118" fill="none" stroke="rgba(212,173,96,0.22)" strokeDasharray="3 6" />
          <ellipse cx="300" cy="156" rx="250" ry="96" fill="none" stroke="rgba(212,173,96,0.16)" />
          {stars.map((s, i) => (
            <circle
              key={i}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill={i % 4 === 0 ? '#e3c073' : '#f4eee2'}
              opacity={0.45 + ((i + Math.round(phase / 12)) % 5) * 0.12}
            />
          ))}
          <polyline
            points={`${stars[0].x},${stars[0].y} ${stars[4].x},${stars[4].y} ${stars[9].x},${stars[9].y} ${stars[14].x},${stars[14].y}`}
            fill="none"
            stroke="rgba(227,192,115,0.42)"
            strokeWidth="0.9"
          />
          <circle cx={moonX} cy={52} r={20} fill="#f4ead3" opacity="0.95" />
          <circle cx={moonX + shadowOffset} cy={52} r={19} fill={isNight ? '#0e192c' : '#2b3e54'} opacity="0.92" />
          <path d="M0 112 Q120 92 240 108 T480 102 T600 114 L600 132 L0 132 Z" fill="rgba(12,19,32,0.45)" />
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
          <span>日月盈昃 · 星轨滑块</span>
          <input
            type="range"
            min={0}
            max={100}
            value={phase}
            onChange={(e) => setPhase(Number(e.target.value))}
            aria-label="调整日月盈昃相位"
            style={{ flex: 1, accentColor: 'var(--gold)' }}
          />
          <span>{phase < 30 ? '朔晦' : phase < 70 ? '弦望' : '既望'}</span>
        </div>
      </div>
    );
  }

  if (chapterId === 2) {
    // 纲常伦理：渊澄水波与幽兰青松
    return (
      <div
        className="ink-canvas-wrap"
        onClick={() => setRipple((r) => r + 1)}
        style={{ cursor: 'pointer' }}
        title="点击水面激起涟漪"
      >
        <svg viewBox="0 0 600 120" style={{ width: '100%', display: 'block', height: 120 }}>
          <rect width="600" height="120" fill={isNight ? '#101d24' : '#f1ede1'} />
          <circle cx="485" cy="36" r="18" fill={isNight ? 'rgba(212,173,96,0.18)' : 'rgba(184,59,42,0.12)'} />
          <path d="M120 120 Q126 62 104 34" fill="none" stroke={isNight ? '#5cb59a' : '#356e5f'} strokeWidth="2.4" />
          <path d="M120 120 Q142 68 176 48" fill="none" stroke={isNight ? '#5cb59a' : '#356e5f'} strokeWidth="2" />
          <path d="M120 120 Q100 84 68 68" fill="none" stroke={isNight ? '#5cb59a' : '#356e5f'} strokeWidth="1.6" />
          {[0, 1, 2].map((i) => (
            <ellipse
              key={`${ripple}-${i}`}
              cx={340 + (ripple % 3) * 35}
              cy={84}
              rx={28 + i * 32 + (ripple % 2) * 8}
              ry={6 + i * 6}
              fill="none"
              stroke={isNight ? 'rgba(92,181,154,0.34)' : 'rgba(53,110,95,0.28)'}
              strokeWidth="1.2"
            />
          ))}
          <text x="580" y="106" textAnchor="end" fontSize="11" fill={isNight ? '#8a95a8' : '#7a7064'}>
            似兰斯馨 · 轻点水面生涟漪
          </text>
        </svg>
      </div>
    );
  }

  if (chapterId === 3) {
    // 山河社稷：层墨远山云雾视差
    return (
      <div className="ink-canvas-wrap">
        <svg viewBox="0 0 600 128" style={{ width: '100%', display: 'block', height: 128 }}>
          <rect width="600" height="128" fill={isNight ? '#0f1828' : '#f2ece0'} />
          <circle cx={90 + phase * 3.8} cy="34" r="15" fill={isNight ? '#d4ad60' : '#c94f3e'} opacity="0.28" />
          <path
            d={`M0 95 Q${95 + phase * 0.25} 42 195 82 T395 66 T600 88 L600 128 L0 128 Z`}
            fill={isNight ? '#1f2e42' : '#c4bfb4'}
            opacity="0.65"
          />
          <path
            d={`M0 108 Q140 58 265 92 T520 74 L600 94 L600 128 L0 128 Z`}
            fill={isNight ? '#162235' : '#8d8b83'}
            opacity="0.72"
          />
          <path
            d="M0 116 Q180 86 340 112 T600 100 L600 128 L0 128 Z"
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
          <span>旷远绵邈 · 移动云岚视差</span>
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

  // 隐逸人生：四季色盘与落叶飘摇
  const pal = SEASON_PALETTES[seasonIdx];
  return (
    <div className="ink-canvas-wrap">
      <svg viewBox="0 0 600 120" style={{ width: '100%', display: 'block', height: 120 }}>
        <rect width="600" height="120" fill={isNight ? pal.bgNight : pal.bg} />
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
        <path d="M0 108 Q160 96 320 106 T600 98 L600 120 L0 120 Z" fill={pal.leaf} opacity="0.22" />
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
        <span className="muted">四季物候色盘</span>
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
