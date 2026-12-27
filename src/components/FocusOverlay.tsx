import React, { useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Moon,
  X,
  AlignJustify,
  Square,
  Languages,
} from 'lucide-react';
import type {
  CalligraphyFontKey,
  FocusLayout,
  PhoneticMode,
  ScriptMode,
  VerseCore,
  VerseRich,
} from '../types';
import { getVersePhonetics, getVerseText, UI } from '../lib/i18n';
import { resolveFontFamily } from '../lib/fonts';
import { formatTimeMs } from '../lib/recitation';

interface FocusOverlayProps {
  verses: VerseCore[];
  richMap: Record<string, VerseRich>;
  scriptMode: ScriptMode;
  phoneticMode: PhoneticMode;
  fontKey: CalligraphyFontKey;
  hasCustomFont: boolean;
  layout: FocusLayout;
  showTrans: boolean;
  autoOpened?: boolean;
  activeVerseId: number;
  activeCharPos: number;
  isPlaying: boolean;
  isPausedForRepeat: boolean;
  currentTimeMs: number;
  totalDurationMs: number;
  rate: number;
  sleepRemainingLabel: string | null;
  sleepActive: boolean;
  ambienceActive: boolean;
  ambienceLabel?: string | null;
  onToggleLayout: (next: FocusLayout) => void;
  onToggleTrans: () => void;
  onPlayPause: () => void;
  onJumpVerse: (id: number) => void;
  onChangeRate: (rate: number) => void;
  onOpenSleepTimer: () => void;
  onOpenAudioMixer: () => void;
  onToggleScript: () => void;
  onClose: () => void;
}

export const FocusOverlay: React.FC<FocusOverlayProps> = ({
  verses,
  richMap,
  scriptMode,
  phoneticMode,
  fontKey,
  hasCustomFont,
  layout,
  showTrans,
  autoOpened = false,
  activeVerseId,
  activeCharPos,
  isPlaying,
  isPausedForRepeat,
  currentTimeMs,
  totalDurationMs,
  rate,
  sleepRemainingLabel,
  sleepActive,
  ambienceActive,
  ambienceLabel,
  onToggleLayout,
  onToggleTrans,
  onPlayPause,
  onJumpVerse,
  onChangeRate,
  onOpenSleepTimer,
  onOpenAudioMixer,
  onToggleScript,
  onClose,
}) => {
  const t = UI[scriptMode];
  const scrollStageRef = useRef<HTMLDivElement | null>(null);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);
  const hasMountedScrollRef = useRef(false);
  const fontFamily = resolveFontFamily(fontKey, hasCustomFont);

  // Attempt native fullscreen only on explicit user click (skip on first-visit auto-open so browsers never throw).
  // Acquire Screen Wake Lock while Focus Mode is open.
  useEffect(() => {
    const docEl = document.documentElement;
    if (!autoOpened && docEl.requestFullscreen && !document.fullscreenElement) {
      docEl.requestFullscreen().catch(() => {});
    }

    let wakeLock: WakeLockSentinel | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinel> } };
    const acquire = async () => {
      try {
        if (nav.wakeLock && document.visibilityState === 'visible') {
          wakeLock = await nav.wakeLock.request('screen');
        }
      } catch {
        // ignore unsupported or denied wake lock
      }
    };
    acquire();

    const onVis = () => {
      if (document.visibilityState === 'visible') acquire();
    };
    document.addEventListener('visibilitychange', onVis);

    // Lock body scroll behind overlay
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.code === 'Space') {
        e.preventDefault();
        onPlayPause();
      }
      if (e.key === 'ArrowLeft' && activeVerseId > 1) onJumpVerse(activeVerseId - 1);
      if (e.key === 'ArrowRight' && activeVerseId < verses.length) onJumpVerse(activeVerseId + 1);
    };
    window.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      wakeLock?.release?.().catch(() => {});
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Center active verse inside scroll stage (instant on open, smooth when advancing)
  useEffect(() => {
    if (layout !== 'scroll') {
      hasMountedScrollRef.current = false;
      return;
    }
    const raf = requestAnimationFrame(() => {
      const container = scrollStageRef.current;
      const el = activeLineRef.current;
      if (!container || !el) return;
      const targetTop = el.offsetTop - container.clientHeight / 2 + el.offsetHeight / 2;
      container.scrollTo({
        top: Math.max(0, targetTop),
        behavior: hasMountedScrollRef.current ? 'smooth' : 'auto',
      });
      hasMountedScrollRef.current = true;
    });
    return () => cancelAnimationFrame(raf);
  }, [activeVerseId, layout]);

  const curVerse = verses[activeVerseId - 1] || verses[0];
  const prevVerse = activeVerseId > 1 ? verses[activeVerseId - 2] : null;
  const nextVerse = activeVerseId < verses.length ? verses[activeVerseId] : null;
  const curPhonetics = getVersePhonetics(curVerse, scriptMode, phoneticMode);
  const curRich = richMap[String(curVerse.id)];
  const pct = totalDurationMs > 0 ? Math.min(100, (currentTimeMs / totalDurationMs) * 100) : 0;

  return (
    <div className="focus-overlay" role="dialog" aria-modal="true" aria-label={t.focus}>
      {/* Minimal Top Bar */}
      <header className="focus-topbar">
        <div className="focus-progress-info">
          <span>#{String(activeVerseId).padStart(3, '0')} / {verses.length}</span>
          <span className="focus-time-dim">
            {formatTimeMs(currentTimeMs)} / {formatTimeMs(totalDurationMs)}
          </span>
          {sleepActive && (
            <span className="focus-timer-pill">
              <Moon size={12} />
              {sleepRemainingLabel || (scriptMode === 'trad' ? '定時中' : '定时中')}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <button
            type="button"
            className="focus-chip-btn"
            onClick={() => onToggleLayout(layout === 'scroll' ? 'single' : 'scroll')}
            title={layout === 'scroll' ? t.singleMode : t.scrollMode}
          >
            {layout === 'scroll' ? <Square size={13} /> : <AlignJustify size={13} />}
            <span>{layout === 'scroll' ? t.singleMode : t.scrollMode}</span>
          </button>
          <button
            type="button"
            className="focus-chip-btn"
            onClick={onToggleScript}
            title={scriptMode === 'trad' ? '切換簡體' : '切换繁体'}
          >
            <Languages size={13} />
            <span>{scriptMode === 'trad' ? '繁' : '简'}</span>
          </button>
          <button
            type="button"
            className="focus-chip-btn focus-exit"
            onClick={onClose}
            aria-label={t.exitFocus}
          >
            <X size={15} />
            <span>{t.exitFocus}</span>
          </button>
        </div>
      </header>

      {/* Main Content Stage */}
      {layout === 'scroll' ? (
        <div className="focus-scroll-stage" ref={scrollStageRef}>
          <div className="focus-scroll-inner">
            {verses.map((v) => {
              const isAct = v.id === activeVerseId;
              const phon = getVersePhonetics(v, scriptMode, phoneticMode);
              const chars = [...getVerseText(v, scriptMode)];
              const r = showTrans ? richMap[String(v.id)] : null;
              return (
                <button
                  key={v.id}
                  ref={isAct ? activeLineRef : undefined}
                  type="button"
                  className={`focus-scroll-line ${isAct ? 'active' : ''}`}
                  onClick={() => onJumpVerse(v.id)}
                >
                  {phon && (
                    <span className={`focus-line-phon ${phoneticMode === 'zhuyin' || (phoneticMode === 'auto' && scriptMode === 'trad') ? 'zhuyin' : ''}`}>
                      {phon.join('  ')}
                    </span>
                  )}
                  <span className="focus-line-chars" style={{ fontFamily }}>
                    {chars.map((ch, i) => (
                      <span
                        key={i}
                        className={isAct && isPlaying && activeCharPos === i ? 'focus-char-lit' : ''}
                      >
                        {ch}
                      </span>
                    ))}
                  </span>
                  {showTrans && r?.translation && isAct && (
                    <span className="focus-line-trans">{r.translation}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="focus-single-stage">
          <div className="focus-neighbor">
            {prevVerse ? getVerseText(prevVerse, scriptMode) : ''}
          </div>
          {curPhonetics && (
            <div className={`focus-single-phon ${phoneticMode === 'zhuyin' || (phoneticMode === 'auto' && scriptMode === 'trad') ? 'zhuyin' : ''}`}>
              {curPhonetics.join('   ')}
            </div>
          )}
          <div className="focus-single-verse" style={{ fontFamily }}>
            {[...getVerseText(curVerse, scriptMode)].map((ch, idx) => (
              <span
                key={idx}
                className={isPlaying && activeCharPos === idx ? 'focus-char-lit' : ''}
              >
                {ch}
              </span>
            ))}
          </div>
          {isPausedForRepeat && (
            <div className="chip chip-gold" style={{ marginTop: '0.6rem' }}>
              {t.repeatPaused}
            </div>
          )}
          {showTrans && curRich?.translation && (
            <p className="focus-single-trans">{curRich.translation}</p>
          )}
          <div className="focus-neighbor" style={{ marginTop: '1.1rem' }}>
            {nextVerse ? getVerseText(nextVerse, scriptMode) : t.endOfAll}
          </div>
        </div>
      )}

      {/* Subtle hairline progress */}
      <div className="focus-thin-bar">
        <div style={{ width: `${pct}%` }} />
      </div>

      {/* Thumb-friendly Bottom Control Bar */}
      <footer className="focus-bottom-bar">
        <button
          type="button"
          className="focus-ctl-btn"
          disabled={activeVerseId <= 1}
          onClick={() => onJumpVerse(activeVerseId - 1)}
          aria-label={t.prev}
        >
          <SkipBack size={20} />
        </button>

        <button
          type="button"
          className="focus-play-btn"
          onClick={onPlayPause}
          aria-label={isPlaying ? t.pause : t.play}
        >
          {isPlaying ? <Pause size={24} /> : <Play size={24} style={{ marginLeft: 2 }} />}
        </button>

        <button
          type="button"
          className="focus-ctl-btn"
          disabled={activeVerseId >= verses.length}
          onClick={() => onJumpVerse(activeVerseId + 1)}
          aria-label={t.next}
        >
          <SkipForward size={20} />
        </button>

        <select
          className="focus-rate-select"
          value={rate}
          onChange={(e) => onChangeRate(Number(e.target.value))}
          aria-label={scriptMode === 'trad' ? '倍速' : '倍速'}
        >
          <option value={0.75}>0.75x</option>
          <option value={0.9}>0.9x</option>
          <option value={1.0}>1.0x</option>
          <option value={1.15}>1.15x</option>
          <option value={1.3}>1.3x</option>
        </select>

        <button
          type="button"
          className={`focus-chip-btn ${ambienceActive ? 'active' : ''}`}
          onClick={onOpenAudioMixer}
          aria-label={scriptMode === 'trad' ? '音色與背景音' : '音色与背景音'}
        >
          <span>{ambienceLabel || (scriptMode === 'trad' ? '音景' : '音景')}</span>
        </button>

        <button
          type="button"
          className={`focus-chip-btn ${sleepActive ? 'active' : ''}`}
          onClick={onOpenSleepTimer}
          aria-label={t.sleepTimer}
        >
          <Moon size={15} />
          <span>{sleepRemainingLabel || t.sleepTimer}</span>
        </button>

        <button
          type="button"
          className={`focus-chip-btn ${showTrans ? 'active' : ''}`}
          onClick={onToggleTrans}
          aria-label={t.transToggle}
        >
          <span>{t.transToggle}</span>
        </button>
      </footer>
    </div>
  );
};
