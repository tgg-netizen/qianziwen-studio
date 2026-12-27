import React from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, BookOpen } from 'lucide-react';
import type { RecitationAutoPref, ScriptMode, VerseCore } from '../types';
import { formatTimeMs } from '../lib/recitation';

interface CompanionPlayerProps {
  verses: VerseCore[];
  scriptMode: ScriptMode;
  activeVerseId: number;
  activeCharPos: number;
  isPlaying: boolean;
  isPausedForRepeat: boolean;
  autoplayBlocked: boolean;
  currentTimeMs: number;
  totalDurationMs: number;
  rate: number;
  followReadPause: boolean;
  recitationPref: RecitationAutoPref;
  voiceLabel: string;
  onPlayPause: () => void;
  onJumpVerse: (id: number) => void;
  onSeekMs: (ms: number) => void;
  onChangeRate: (rate: number) => void;
  onToggleFollowPause: () => void;
  onSetPref: (pref: RecitationAutoPref) => void;
  onOpenStudy: (id: number) => void;
}

export const CompanionPlayer: React.FC<CompanionPlayerProps> = ({
  verses,
  scriptMode,
  activeVerseId,
  activeCharPos,
  isPlaying,
  isPausedForRepeat,
  autoplayBlocked,
  currentTimeMs,
  totalDurationMs,
  rate,
  followReadPause,
  recitationPref,
  voiceLabel,
  onPlayPause,
  onJumpVerse,
  onSeekMs,
  onChangeRate,
  onToggleFollowPause,
  onSetPref,
  onOpenStudy,
}) => {
  const curVerse = verses[activeVerseId - 1] || verses[0];
  const nextVerse = verses[activeVerseId] || null;
  const curChars = [...(scriptMode === 'trad' ? curVerse.trad : curVerse.text)];
  const pct = totalDurationMs > 0 ? Math.min(100, (currentTimeMs / totalDurationMs) * 100) : 0;

  return (
    <div className="companion-card" aria-label="首页通篇朗诵伴读区">
      <div className="companion-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          <Volume2 size={15} color="var(--seal)" />
          <strong className="serif" style={{ fontSize: '0.96rem' }}>通篇朗诵 · 同步字幕</strong>
          <span className="chip">{voiceLabel}</span>
          {isPausedForRepeat && <span className="chip chip-gold">跟读停顿中…</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.78rem' }}>
          <span className="muted">
            {formatTimeMs(currentTimeMs)} / {formatTimeMs(totalDurationMs || 351000)}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            style={{ padding: '0.2rem 0.55rem', fontSize: '0.74rem' }}
            onClick={() => onOpenStudy(curVerse.id)}
          >
            <BookOpen size={12} />
            精读本句
          </button>
        </div>
      </div>

      {/* Synchronized subtitle display */}
      <div className="companion-stage">
        <div className="companion-pinyin">{curVerse.pinyin.join('   ')}</div>
        <div className="companion-verse">
          {curChars.map((ch, idx) => (
            <span
              key={idx}
              className={`companion-char ${isPlaying && activeCharPos === idx ? 'lit' : ''}`}
            >
              {ch}
            </span>
          ))}
        </div>
        <div className="companion-next">
          {nextVerse ? (scriptMode === 'trad' ? nextVerse.trad : nextVerse.text) : '（全篇终）'}
        </div>
      </div>

      {/* Timeline scrub bar */}
      <div
        className="companion-progress"
        role="slider"
        aria-label="朗诵进度条"
        aria-valuemin={0}
        aria-valuemax={Math.round(totalDurationMs / 1000)}
        aria-valuenow={Math.round(currentTimeMs / 1000)}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          onSeekMs(ratio * totalDurationMs);
        }}
      >
        <div className="companion-progress-fill" style={{ width: `${pct}%` }} />
      </div>

      {/* Minimal controls */}
      <div className="companion-controls">
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          disabled={activeVerseId <= 1}
          onClick={() => onJumpVerse(activeVerseId - 1)}
          aria-label="上一句"
        >
          <SkipBack size={14} />
          上一句
        </button>

        <button type="button" className="btn btn-sm btn-primary" onClick={onPlayPause}>
          {isPlaying ? <Pause size={15} /> : <Play size={15} />}
          {isPlaying ? '暂停朗诵' : recitationPref === 'ask' ? '开始朗诵' : '继续朗诵'}
        </button>

        <button
          type="button"
          className="btn btn-sm btn-ghost"
          disabled={activeVerseId >= verses.length}
          onClick={() => onJumpVerse(activeVerseId + 1)}
          aria-label="下一句"
        >
          下一句
          <SkipForward size={14} />
        </button>

        <select
          className="select-input"
          style={{ padding: '0.32rem 0.55rem', fontSize: '0.8rem' }}
          value={rate}
          onChange={(e) => onChangeRate(Number(e.target.value))}
          aria-label="通篇朗诵倍速"
        >
          <option value={0.75}>0.75x</option>
          <option value={0.9}>0.9x</option>
          <option value={1.0}>1.0x</option>
          <option value={1.15}>1.15x</option>
          <option value={1.3}>1.3x</option>
        </select>

        <button
          type="button"
          className={`btn btn-sm ${followReadPause ? 'btn-jade' : 'btn-ghost'}`}
          onClick={onToggleFollowPause}
          title="每句播完自动停顿 1.5 秒，留出跟读复诵时间"
        >
          跟读模式{followReadPause ? '：开' : ''}
        </button>
      </div>

      {/* First-visit consent prompt */}
      {recitationPref === 'ask' && !isPlaying && (
        <div className="companion-prompt-bar">
          <span>让《千字文》听得见：是否开启每次进入首页自动伴读？（随时可在「数据」里关闭）</span>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                onSetPref('always');
                onPlayPause();
              }}
            >
              开启自动朗读
            </button>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => onSetPref('off')}
            >
              暂不开启
            </button>
          </div>
        </div>
      )}

      {/* Autoplay blocked fallback */}
      {autoplayBlocked && !isPlaying && (
        <div className="companion-prompt-bar">
          <span>浏览器限制了自动发声，轻触按钮即可从第 {activeVerseId} 句继续朗诵。</span>
          <button type="button" className="btn btn-sm btn-primary" onClick={onPlayPause}>
            <Play size={14} />
            轻触继续朗读
          </button>
        </div>
      )}
    </div>
  );
};
