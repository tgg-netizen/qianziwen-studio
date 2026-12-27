import React from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, BookOpen, Maximize2, Moon, RotateCcw } from 'lucide-react';
import type { PhoneticMode, RecitationAutoPref, ScriptMode, VerseCore } from '../types';
import { formatTimeMs } from '../lib/recitation';
import { getVersePhonetics, getVerseText, resolvePhoneticKind, UI } from '../lib/i18n';

interface CompanionPlayerProps {
  verses: VerseCore[];
  scriptMode: ScriptMode;
  phoneticMode: PhoneticMode;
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
  completedCycleCount: number;
  sleepActive: boolean;
  sleepRemainingLabel: string | null;
  ambienceLabel: string | null;
  onPlayPause: () => void;
  onJumpVerse: (id: number) => void;
  onResetToStart: () => void;
  onSeekMs: (ms: number) => void;
  onChangeRate: (rate: number) => void;
  onToggleFollowPause: () => void;
  onSetPref: (pref: RecitationAutoPref) => void;
  onOpenStudy: (id: number) => void;
  onEnterFocus: () => void;
  onOpenSleepTimer: () => void;
  onOpenAudioMixer: () => void;
}

export const CompanionPlayer: React.FC<CompanionPlayerProps> = ({
  verses,
  scriptMode,
  phoneticMode,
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
  completedCycleCount,
  sleepActive,
  sleepRemainingLabel,
  ambienceLabel: propsAmbienceLabel,
  onPlayPause,
  onJumpVerse,
  onResetToStart,
  onSeekMs,
  onChangeRate,
  onToggleFollowPause,
  onSetPref,
  onOpenStudy,
  onEnterFocus,
  onOpenSleepTimer,
  onOpenAudioMixer,
}) => {
  const t = UI[scriptMode];
  const isTrad = scriptMode === 'trad';
  const curVerse = verses[activeVerseId - 1] || verses[0];
  const nextVerse = verses[activeVerseId] || null;
  const curChars = [...getVerseText(curVerse, scriptMode)];
  const curPhon = getVersePhonetics(curVerse, scriptMode, phoneticMode);
  const isZhuyin = resolvePhoneticKind(scriptMode, phoneticMode) === 'zhuyin';
  const pct = totalDurationMs > 0 ? Math.min(100, (currentTimeMs / totalDurationMs) * 100) : 0;
  const hasResume = activeVerseId > 1 || currentTimeMs > 2500;

  return (
    <div className="companion-card" aria-label={t.companionTitle}>
      <div className="companion-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          <Volume2 size={15} color="var(--seal)" />
          <strong className="serif" style={{ fontSize: '0.96rem' }}>{t.companionTitle}</strong>
          <span className="chip">{isTrad ? '雲揚（Neural TTS）' : voiceLabel}</span>
          {hasResume && !isPlaying && (
            <span className="chip chip-jade">
              {t.resumePrefix} #{activeVerseId} · {formatTimeMs(currentTimeMs)}
            </span>
          )}
          {completedCycleCount > 0 && (
            <span className="chip chip-gold">
              {isTrad ? `已通讀 ${completedCycleCount} 遍` : `已通读 ${completedCycleCount} 遍`}
            </span>
          )}
          {isPausedForRepeat && <span className="chip chip-gold">{t.repeatPaused}</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem' }}>
          <span className="muted">
            {formatTimeMs(currentTimeMs)} / {formatTimeMs(totalDurationMs || 351000)}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            style={{ padding: '0.2rem 0.55rem', fontSize: '0.74rem' }}
            onClick={onEnterFocus}
            title={isTrad ? '進入全螢幕專注模式（F）' : '进入全屏专注模式（F）'}
          >
            <Maximize2 size={12} />
            {t.focus}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            style={{ padding: '0.2rem 0.55rem', fontSize: '0.74rem' }}
            onClick={() => onOpenStudy(curVerse.id)}
          >
            <BookOpen size={12} />
            {t.studyThisVerse}
          </button>
        </div>
      </div>

      {/* Synchronized subtitle display */}
      <div className="companion-stage">
        {curPhon && (
          <div className={`companion-pinyin ${isZhuyin ? 'zhuyin' : ''}`}>
            {curPhon.join('   ')}
          </div>
        )}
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
          {nextVerse ? getVerseText(nextVerse, scriptMode) : t.endOfAll}
        </div>
      </div>

      {/* Timeline scrub bar */}
      <div
        className="companion-progress"
        role="slider"
        aria-label={isTrad ? '朗誦進度條' : '朗诵进度条'}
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
          aria-label={t.prev}
        >
          <SkipBack size={14} />
          {t.prev}
        </button>

        <button type="button" className="btn btn-sm btn-primary" onClick={onPlayPause}>
          {isPlaying ? <Pause size={15} /> : <Play size={15} />}
          {isPlaying ? t.pauseRecite : hasResume ? t.continueRecite : t.startRecite}
        </button>

        <button
          type="button"
          className="btn btn-sm btn-ghost"
          disabled={activeVerseId >= verses.length}
          onClick={() => onJumpVerse(activeVerseId + 1)}
          aria-label={t.next}
        >
          {t.next}
          <SkipForward size={14} />
        </button>

        <select
          className="select-input"
          style={{ padding: '0.32rem 0.5rem', fontSize: '0.8rem' }}
          value={rate}
          onChange={(e) => onChangeRate(Number(e.target.value))}
          aria-label={isTrad ? '通篇朗誦倍速' : '通篇朗诵倍速'}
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
        >
          {t.followRead}{followReadPause ? (isTrad ? '：開' : '：开') : ''}
        </button>

        <button
          type="button"
          className={`btn btn-sm ${propsAmbienceLabel ? 'btn-jade' : 'btn-ghost'}`}
          onClick={onOpenAudioMixer}
          title={isTrad ? '切換朗誦音色與背景聲音' : '切换朗诵音色与背景声音'}
        >
          <Volume2 size={13} />
          {propsAmbienceLabel || (isTrad ? '音色/背景' : '音色/背景')}
        </button>

        <button
          type="button"
          className={`btn btn-sm ${sleepActive ? 'btn-primary' : 'btn-ghost'}`}
          onClick={onOpenSleepTimer}
          title={isTrad ? '睡前定時關閉' : '睡前定时关闭'}
        >
          <Moon size={13} />
          {sleepRemainingLabel || t.sleepTimer}
        </button>

        {hasResume && (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={onResetToStart}
            title={isTrad ? '回到第 1 句從頭聽' : '回到第 1 句从头听'}
          >
            <RotateCcw size={13} />
            {t.fromStart}
          </button>
        )}
      </div>

      {/* First-visit consent prompt */}
      {recitationPref === 'ask' && !isPlaying && (
        <div className="companion-prompt-bar">
          <span>{t.consentAsk}</span>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                onSetPref('always');
                onPlayPause();
              }}
            >
              {t.consentYes}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => onSetPref('off')}
            >
              {t.consentNo}
            </button>
          </div>
        </div>
      )}

      {/* Autoplay blocked fallback */}
      {autoplayBlocked && !isPlaying && (
        <div className="companion-prompt-bar">
          <span>{t.autoplayBlocked(activeVerseId)}</span>
          <button type="button" className="btn btn-sm btn-primary" onClick={onPlayPause}>
            <Play size={14} />
            {t.tapToContinue}
          </button>
        </div>
      )}
    </div>
  );
};
