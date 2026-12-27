import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Volume2,
  Bookmark,
  PenTool,
  CheckCircle2,
  Download,
  Sparkles,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Moon,
  Flag,
} from 'lucide-react';
import type { PhoneticMode, ScriptMode, ThemeMode, VerseCore, VerseProgress, VerseRich } from '../types';
import { calcTier } from '../lib/sm2';
import {
  getVerseChapter,
  getVersePhonetics,
  getVersePolyphoneNote,
  getVerseRhyme,
  getVerseSection,
  getVerseTags,
  getVerseText,
  getVerseVariant,
  resolvePhoneticKind,
  TIER_LABEL_I18N,
  TIER_MEANING_I18N,
  UI,
} from '../lib/i18n';
import { playPercussion, speakText, stopSpeaking, type Instrument } from '../lib/audio';
import { exportSealPoster } from '../lib/poster';
import { InkCanvas } from './InkCanvas';

interface StudyViewProps {
  verse: VerseCore;
  rich: VerseRich;
  progress: VerseProgress | undefined;
  scriptMode: ScriptMode;
  phoneticMode: PhoneticMode;
  theme: ThemeMode;
  totalVerses: number;
  isBookmarked: boolean;
  recitationPlaying: boolean;
  recitationVerseId: number;
  recitationCharPos: number;
  recitationRate: number;
  followReadPause: boolean;
  sleepActive: boolean;
  sleepRemainingLabel: string | null;
  ambienceActive: boolean;
  onToggleRecitationForVerse: (id: number) => void;
  onChangeRecitationRate: (r: number) => void;
  onToggleFollowPause: () => void;
  onOpenSleepTimer: () => void;
  onOpenAudioMixer: () => void;
  onFlagPronunciation: (verse: VerseCore) => void;
  onEnterFocus: () => void;
  onChangeVerse: (id: number) => void;
  onToggleBookmark: (id: number) => void;
  onMarkL1Done: (id: number) => void;
  onOpenBrush: (charPos: number) => void;
  onGoApply: (id: number) => void;
}

export const StudyView: React.FC<StudyViewProps> = ({
  verse,
  rich,
  progress,
  scriptMode,
  phoneticMode,
  theme,
  totalVerses,
  isBookmarked,
  recitationPlaying,
  recitationVerseId,
  recitationCharPos,
  recitationRate,
  followReadPause,
  sleepActive,
  sleepRemainingLabel,
  ambienceActive,
  onToggleRecitationForVerse,
  onChangeRecitationRate,
  onToggleFollowPause,
  onOpenSleepTimer,
  onOpenAudioMixer,
  onFlagPronunciation,
  onEnterFocus,
  onChangeVerse,
  onToggleBookmark,
  onMarkL1Done,
  onOpenBrush,
  onGoApply,
}) => {
  const isTrad = scriptMode === 'trad';
  const t = UI[scriptMode];
  const [showArt, setShowArt] = useState(false);
  const [showMoreAudio, setShowMoreAudio] = useState(false);
  const [instrument, setInstrument] = useState<Instrument>('muyu');
  const [bpm, setBpm] = useState(68);
  const [beatOn, setBeatOn] = useState(false);
  const [activeBeat, setActiveBeat] = useState(-1);
  const [allusionStep, setAllusionStep] = useState(0);
  const beatTimerRef = useRef<number | null>(null);

  const tier = calcTier(progress);
  const displayChars = [...getVerseText(verse, scriptMode)];
  const phonetics = getVersePhonetics(verse, scriptMode, phoneticMode);
  const isZhuyin = resolvePhoneticKind(scriptMode, phoneticMode) === 'zhuyin';
  const polyNote = getVersePolyphoneNote(verse, scriptMode);
  const variant = getVerseVariant(verse, scriptMode);
  const isThisPlaying = recitationPlaying && recitationVerseId === verse.id;

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, [verse.id]);

  useEffect(() => {
    if (!beatOn) {
      if (beatTimerRef.current) window.clearInterval(beatTimerRef.current);
      return;
    }
    let idx = 0;
    const tick = () => {
      setActiveBeat(idx);
      playPercussion(instrument, idx === 0 || idx === 2);
      idx = (idx + 1) % 4;
    };
    tick();
    const intervalMs = Math.round((60 / bpm) * 1000);
    beatTimerRef.current = window.setInterval(tick, intervalMs);
    return () => {
      if (beatTimerRef.current) window.clearInterval(beatTimerRef.current);
    };
  }, [beatOn, bpm, instrument]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft' && verse.id > 1) onChangeVerse(verse.id - 1);
      if (e.key === 'ArrowRight' && verse.id < totalVerses) onChangeVerse(verse.id + 1);
      if (e.key.toLowerCase() === 'r') onToggleRecitationForVerse(verse.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const tierChipClass =
    tier === 3 ? 'chip-seal' : tier === 2 ? 'chip-gold' : tier === 1 ? 'chip-jade' : '';

  const theaterSteps = [
    {
      label: isTrad ? '① 典故原委' : '① 典故原委',
      body:
        rich.allusion ||
        (isTrad
          ? `本句出自《千字文》${getVerseChapter(verse, scriptMode)} · ${getVerseSection(verse, scriptMode)}，以凝練四言呈現經典人文意涵。`
          : `本句出自《千字文》${verse.chapter} · ${verse.section}，以凝练四言呈现经典人文意涵。`),
    },
    {
      label: isTrad ? '② 原句解析' : '② 原句解析',
      body: rich.translation + (polyNote ? (isTrad ? ` （讀音提示：${polyNote}）` : ` （读音提示：${polyNote}）`) : ''),
    },
    {
      label: isTrad ? '③ 今日怎麼用' : '③ 今日怎么用',
      body: rich.modernUsage,
    },
  ];

  const verseDisp = getVerseText(verse, scriptMode);
  const samplePrompts = isTrad
    ? [
        `「${verseDisp}」這四個字在古代典籍裡的最早出處是什麼？`,
        `傳統注疏和現代科學／生活視角對「${verseDisp}」有何異同？`,
      ]
    : [
        `「${verseDisp}」这四个字在古代典籍里的最早出处是什么？`,
        `传统注疏和现代科学/生活视角对「${verseDisp}」有何异同？`,
      ];

  return (
    <section aria-label={isTrad ? '逐句精讀賞析' : '逐句精读赏析'}>
      {/* Collapsible Ink Art Header */}
      <div style={{ marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showArt ? '0.45rem' : 0, gap: '0.5rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setShowArt((s) => !s)}>
              {showArt ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              {showArt
                ? (isTrad ? '收起意境畫卷' : '收起意境画卷')
                : (isTrad ? `展開${getVerseChapter(verse, scriptMode)}意境畫卷` : `展开${verse.chapter}意境画卷`)}
            </button>
            <button type="button" className="btn btn-sm btn-primary" onClick={onEnterFocus}>
              <Maximize2 size={13} />
              {t.focus}
            </button>
          </div>
          <span className="muted" style={{ fontSize: '0.78rem' }}>
            {isTrad ? `第 ${verse.id} / ${totalVerses} 句 · ${getVerseSection(verse, scriptMode)}` : `第 ${verse.id} / ${totalVerses} 句 · ${verse.section}`}
          </span>
        </div>
        {showArt && <InkCanvas chapterId={verse.chapterId} verseId={verse.id} theme={theme} />}
      </div>

      <div className="study-grid">
        <div className="panel-elev verse-stage">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <span className="chip">{getVerseRhyme(verse, scriptMode)}{isTrad ? '轍' : '辙'}</span>
              <span className={`chip ${tierChipClass}`}>
                {TIER_LABEL_I18N[scriptMode][tier]} · {TIER_MEANING_I18N[scriptMode][tier]}
              </span>
            </div>
            <button
              type="button"
              className={`btn btn-sm ${isBookmarked ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => onToggleBookmark(verse.id)}
            >
              <Bookmark size={13} fill={isBookmarked ? 'currentColor' : 'none'} />
              {isBookmarked ? t.bookmarkedBtn : t.bookmarkBtn}
            </button>
          </div>

          <div className="verse-chars-row">
            {displayChars.map((ch, idx) => {
              const merged = verse.mergedNotes.find((m) => m.pos === idx);
              const altGlyph = isTrad ? [...verse.text][idx] : [...verse.trad][idx];
              const litByAudio = isThisPlaying && recitationCharPos === idx;
              const litByBeat = activeBeat === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`char-cell ${litByAudio ? 'karaoke-lit' : ''}`}
                  onClick={() => onOpenBrush(idx)}
                  title={isTrad ? `點擊用楷書臨摹「${ch}」` : `点击用楷书临摹「${ch}」`}
                >
                  {phonetics && (
                    <span className={`char-pinyin ${isZhuyin ? 'zhuyin' : ''}`}>
                      {phonetics[idx]}
                    </span>
                  )}
                  <span className={`char-glyph font-kai ${litByBeat || litByAudio ? 'brush-active' : ''}`}>
                    {ch}
                  </span>
                  {merged ? (
                    <span className="char-merged-flag">
                      {isTrad ? `簡:${merged.simp} · 併` : `繁:${merged.trad} · 并`}
                    </span>
                  ) : altGlyph !== ch ? (
                    <span className="char-merged-flag" style={{ color: 'var(--ink-muted)' }}>
                      {isTrad ? `簡:${altGlyph}` : `繁:${altGlyph}`}
                    </span>
                  ) : (
                    <span className="char-merged-flag" style={{ color: 'transparent' }}>-</span>
                  )}
                </button>
              );
            })}
          </div>

          <p className="serif" style={{ fontSize: '1.14rem', maxWidth: 580, margin: '0 auto 0.75rem' }}>
            {rich.translation}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.45rem', marginBottom: '0.6rem' }}>
            {polyNote && <span className="chip chip-seal">{polyNote}</span>}
            {verse.mergedNotes.map((m, i) => (
              <button
                key={i}
                type="button"
                className="chip chip-gold"
                style={{ cursor: 'pointer' }}
                onClick={() => onChangeVerse(m.partnerVerseId)}
              >
                {isTrad
                  ? `簡體「${m.simp}」重字：本句「${m.trad}」↔ 第${m.partnerVerseId}句「${m.partnerTrad}」`
                  : `简体「${m.simp}」重字：本句「${m.trad}」↔ 第${m.partnerVerseId}句「${m.partnerTrad}」`}
              </button>
            ))}
          </div>

          {variant && (
            <p className="muted" style={{ fontSize: '0.8rem', margin: '0 auto 0.5rem', maxWidth: 560 }}>
              {isTrad ? '版本異文：' : '版本异文：'}{variant}
            </p>
          )}

          {/* Compact Single-row Player Dock */}
          <div className="player-dock" role="region" aria-label={isTrad ? '朗誦與節拍播放列' : '朗诵与节拍播放栏'}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={verse.id <= 1}
              onClick={() => onChangeVerse(verse.id - 1)}
              aria-label={t.prev}
            >
              <ChevronLeft size={15} />
            </button>

            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onToggleRecitationForVerse(verse.id)}
              style={{ flexShrink: 0 }}
            >
              {isThisPlaying ? <Pause size={14} /> : <Play size={14} />}
              {isThisPlaying ? (isTrad ? '暫停通篇' : '暂停通篇') : (isTrad ? '通篇朗誦' : '通篇朗诵')}
            </button>

            <button
              type="button"
              className="btn btn-sm"
              disabled={verse.id >= totalVerses}
              onClick={() => onChangeVerse(verse.id + 1)}
              aria-label={t.next}
            >
              <ChevronRight size={15} />
            </button>

            <select
              className="select-input"
              style={{ padding: '0.32rem 0.45rem', fontSize: '0.8rem', flexShrink: 0 }}
              value={recitationRate}
              onChange={(e) => onChangeRecitationRate(Number(e.target.value))}
              aria-label={isTrad ? '朗誦倍速' : '朗诵倍速'}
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
              style={{ flexShrink: 0 }}
            >
              {isTrad ? `跟讀${followReadPause ? '·開' : ''}` : `跟读${followReadPause ? '·开' : ''}`}
            </button>

            <button
              type="button"
              className={`btn btn-sm ${ambienceActive ? 'btn-jade' : 'btn-ghost'}`}
              onClick={onOpenAudioMixer}
              style={{ flexShrink: 0 }}
            >
              <Volume2 size={13} />
              {isTrad ? '音景' : '音景'}
            </button>

            <button
              type="button"
              className={`btn btn-sm ${sleepActive ? 'btn-primary' : 'btn-ghost'}`}
              onClick={onOpenSleepTimer}
              style={{ flexShrink: 0 }}
            >
              <Moon size={13} />
              {sleepRemainingLabel || t.sleepTimer}
            </button>

            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => speakText(verse.text, 0.85)}
              style={{ flexShrink: 0 }}
            >
              <Volume2 size={14} />
              {isTrad ? '單句' : '单句'}
            </button>

            <button
              type="button"
              className={`btn btn-sm ${showMoreAudio || beatOn ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setShowMoreAudio((m) => !m)}
              style={{ marginLeft: 'auto', flexShrink: 0 }}
            >
              <SlidersHorizontal size={13} />
              {isTrad ? '節拍' : '节拍'}
            </button>
          </div>

          {showMoreAudio && (
            <div className="player-more-panel">
              <span className="beat-dots" aria-label={isTrad ? '二二拍節奏指示' : '二二拍节奏指示'}>
                <span className={`beat-dot ${activeBeat === 0 ? 'on' : ''}`} />
                <span className={`beat-dot ${activeBeat === 1 ? 'on' : ''}`} />
                <span className="beat-dot gap" />
                <span className={`beat-dot ${activeBeat === 2 ? 'on' : ''}`} />
                <span className={`beat-dot ${activeBeat === 3 ? 'on' : ''}`} />
              </span>
              <button
                type="button"
                className={`btn btn-sm ${beatOn ? 'btn-primary' : ''}`}
                onClick={() =>
                  setBeatOn((b) => {
                    if (b) setActiveBeat(-1);
                    return !b;
                  })
                }
              >
                {beatOn ? (isTrad ? '停拍' : '停拍') : (isTrad ? '起拍' : '起拍')}
              </button>
              <select
                className="select-input"
                style={{ padding: '0.28rem 0.5rem', fontSize: '0.8rem' }}
                value={instrument}
                onChange={(e) => setInstrument(e.target.value as Instrument)}
                aria-label={isTrad ? '節拍樂器' : '节拍乐器'}
              >
                <option value="muyu">{isTrad ? '木魚' : '木鱼'}</option>
                <option value="guqin">{isTrad ? '古琴泛音' : '古琴泛音'}</option>
                <option value="qing">{isTrad ? '磬音' : '磬音'}</option>
              </select>
              <select
                className="select-input"
                style={{ padding: '0.28rem 0.5rem', fontSize: '0.8rem' }}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                aria-label={isTrad ? '節拍速度' : '节拍速度'}
              >
                <option value={56}>56 BPM</option>
                <option value={68}>68 BPM</option>
                <option value={84}>84 BPM</option>
                <option value={100}>100 BPM</option>
              </select>
            </div>
          )}

          <hr className="divider" />

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.5rem' }}>
            <button type="button" className="btn btn-sm" onClick={() => onOpenBrush(0)}>
              <PenTool size={14} />
              {isTrad ? '楷書臨摹' : '楷书临摹'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                exportSealPoster({
                  verse,
                  rich,
                  scriptMode,
                  theme,
                  userSentence: progress?.userSentence,
                })
              }
            >
              <Download size={14} />
              {isTrad ? '印卡片' : '印卡片'}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => onFlagPronunciation(verse)}
              title={isTrad ? '標記本句讀音或字幕不匹配，收集後一鍵複製' : '标记本句读音或字幕不匹配，收集后一键复制'}
            >
              <Flag size={13} />
              {isTrad ? '標錯讀音' : '标错读音'}
            </button>

            <button
              type="button"
              className="btn btn-sm btn-jade"
              onClick={() => onMarkL1Done(verse.id)}
            >
              <CheckCircle2 size={14} />
              {progress?.l1Done
                ? (isTrad ? '已點亮青玉·初識' : '已点亮青玉·初识')
                : (isTrad ? '點亮青玉·初識' : '点亮青玉·初识')}
            </button>
          </div>
        </div>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
              <strong className="serif" style={{ fontSize: '1.02rem' }}>{isTrad ? '典故互動劇場' : '典故交互剧场'}</strong>
              <span className="chip">{rich.scene}</span>
            </div>
            <div className="allusion-steps">
              {theaterSteps.map((s, idx) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setAllusionStep(idx)}
                  className={`btn btn-sm ${allusionStep === idx ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ flex: 1, fontSize: '0.72rem', padding: '0.28rem 0.3rem' }}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--ink-soft)', margin: '0.4rem 0 0', lineHeight: 1.7 }}>
              {theaterSteps[allusionStep].body}
            </p>
            <div style={{ marginTop: '0.85rem' }}>
              <button type="button" className="btn btn-sm" style={{ width: '100%' }} onClick={() => onGoApply(verse.id)}>
                <Sparkles size={14} />
                {isTrad ? '去寫一句我的化用（衝刺朱印）' : '去写一句我的化用（冲刺朱印）'}
              </button>
            </div>
          </div>

          <div className="panel">
            <strong className="serif" style={{ fontSize: '0.96rem' }}>
              {isTrad ? '延伸思辨（AI 追問預留）' : '延伸思辨（AI 追问预留）'}
            </strong>
            <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.1rem', fontSize: '0.82rem', color: 'var(--ink-soft)', lineHeight: 1.65 }}>
              {samplePrompts.map((p, i) => (
                <li key={i} style={{ marginBottom: '0.25rem' }}>{p}</li>
              ))}
            </ul>
            <p className="muted" style={{ fontSize: '0.74rem', margin: '0.4rem 0 0' }}>
              {isTrad ? '區分古籍原文、傳統注疏與現代視角，避免混淆。' : '区分古籍原文、传统注疏与现代视角，避免混淆。'}
            </p>
          </div>

          <div className="panel">
            <strong className="serif" style={{ fontSize: '0.96rem' }}>{isTrad ? '詞條標籤與記錄' : '词条标签与记录'}</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.55rem' }}>
              {getVerseTags(verse, scriptMode).map((tg) => (
                <span key={tg} className="chip">{tg}</span>
              ))}
              {rich.idioms.map((id) => (
                <span key={id} className="chip chip-seal">{id}</span>
              ))}
            </div>
            <hr className="divider" />
            <div className="muted" style={{ fontSize: '0.8rem', lineHeight: 1.65 }}>
              <div>{isTrad ? `閱讀：${progress?.readCount || 0} 次 · 臨摹：${progress?.writtenCount || 0} 次` : `阅读：${progress?.readCount || 0} 次 · 临摹：${progress?.writtenCount || 0} 次`}</div>
              <div>
                {progress?.reps
                  ? (isTrad ? `複習：已連對 ${progress.reps} 輪 · ${progress.interval} 天週期` : `复习：已连对 ${progress.reps} 轮 · ${progress.interval} 天周期`)
                  : (isTrad ? '複習：尚未進入佇列' : '复习：尚未进入队列')}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};
