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
} from 'lucide-react';
import type { ScriptMode, ThemeMode, VerseCore, VerseProgress, VerseRich } from '../types';
import { calcTier, TIER_DESC, TIER_LABEL } from '../lib/sm2';
import { playPercussion, speakText, stopSpeaking, type Instrument } from '../lib/audio';
import { exportSealPoster } from '../lib/poster';
import { InkCanvas } from './InkCanvas';

interface StudyViewProps {
  verse: VerseCore;
  rich: VerseRich;
  progress: VerseProgress | undefined;
  scriptMode: ScriptMode;
  theme: ThemeMode;
  totalVerses: number;
  isBookmarked: boolean;
  // Shared recitation state
  recitationPlaying: boolean;
  recitationVerseId: number;
  recitationCharPos: number;
  recitationRate: number;
  followReadPause: boolean;
  onToggleRecitationForVerse: (id: number) => void;
  onChangeRecitationRate: (r: number) => void;
  onToggleFollowPause: () => void;
  // Navigation & actions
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
  theme,
  totalVerses,
  isBookmarked,
  recitationPlaying,
  recitationVerseId,
  recitationCharPos,
  recitationRate,
  followReadPause,
  onToggleRecitationForVerse,
  onChangeRecitationRate,
  onToggleFollowPause,
  onChangeVerse,
  onToggleBookmark,
  onMarkL1Done,
  onOpenBrush,
  onGoApply,
}) => {
  const [showArt, setShowArt] = useState(false); // Collapsed by default per review
  const [showMoreAudio, setShowMoreAudio] = useState(false);
  const [instrument, setInstrument] = useState<Instrument>('muyu');
  const [bpm, setBpm] = useState(68);
  const [beatOn, setBeatOn] = useState(false);
  const [activeBeat, setActiveBeat] = useState(-1);
  const [allusionStep, setAllusionStep] = useState(0);
  const beatTimerRef = useRef<number | null>(null);

  const tier = calcTier(progress);
  const displayChars = [...(scriptMode === 'trad' ? verse.trad : verse.text)];
  const isThisPlaying = recitationPlaying && recitationVerseId === verse.id;

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, [verse.id]);

  // Metronome loop (二二拍)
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

  // Keyboard shortcuts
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
      label: '① 典故原委',
      body: rich.allusion || `本句出自《千字文》${verse.chapter} · ${verse.section}，以凝练四言呈现经典人文意涵。`,
    },
    {
      label: '② 原句解析',
      body: rich.translation + (verse.polyphoneNote ? ` （读音提示：${verse.polyphoneNote}）` : ''),
    },
    {
      label: '③ 今日怎么用',
      body: rich.modernUsage,
    },
  ];

  const samplePrompts = [
    `「${verse.text}」这四个字在古代典籍里的最早出处是什么？`,
    `传统注疏和现代科学/生活视角对「${verse.text}」有何异同？`,
  ];

  return (
    <section aria-label="逐句精读赏析">
      {/* Collapsible Ink Art Header (off by default to bring main verse above the fold) */}
      <div style={{ marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showArt ? '0.45rem' : 0 }}>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => setShowArt((s) => !s)}
          >
            {showArt ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {showArt ? '收起意境画卷' : `展开${verse.chapter}意境画卷`}
          </button>
          <span className="muted" style={{ fontSize: '0.78rem' }}>
            第 {verse.id} / {totalVerses} 句 · {verse.section}
          </span>
        </div>
        {showArt && <InkCanvas chapterId={verse.chapterId} verseId={verse.id} theme={theme} />}
      </div>

      <div className="study-grid">
        {/* Main Stage */}
        <div className="panel-elev verse-stage">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <span className="chip">{verse.rhymeGroup}辙</span>
              <span className={`chip ${tierChipClass}`} title={TIER_DESC[tier]}>
                {TIER_LABEL[tier]} · {tier === 0 ? '未识' : tier === 1 ? '初识' : tier === 2 ? '熟悉' : '化用'}
              </span>
            </div>
            <button
              type="button"
              className={`btn btn-sm ${isBookmarked ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => onToggleBookmark(verse.id)}
            >
              <Bookmark size={13} fill={isBookmarked ? 'currentColor' : 'none'} />
              {isBookmarked ? '已收藏' : '收藏'}
            </button>
          </div>

          {/* 4-character display in Kai script (clicking opens BrushBoard) */}
          <div className="verse-chars-row">
            {displayChars.map((ch, idx) => {
              const merged = verse.mergedNotes.find((m) => m.pos === idx);
              const altGlyph = scriptMode === 'trad' ? [...verse.text][idx] : [...verse.trad][idx];
              const litByAudio = isThisPlaying && recitationCharPos === idx;
              const litByBeat = activeBeat === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`char-cell ${litByAudio ? 'karaoke-lit' : ''}`}
                  onClick={() => onOpenBrush(idx)}
                  title={`点击用楷书临摹「${ch}」`}
                >
                  <span className="char-pinyin">{verse.pinyin[idx]}</span>
                  <span
                    className={`char-glyph font-kai ${litByBeat || litByAudio ? 'brush-active' : ''}`}
                  >
                    {ch}
                  </span>
                  {merged ? (
                    <span className="char-merged-flag" title={`简体「${merged.simp}」合并了「${merged.trad}」与第${merged.partnerVerseId}句「${merged.partnerTrad}」`}>
                      繁:{merged.trad} · 并
                    </span>
                  ) : altGlyph !== ch ? (
                    <span className="char-merged-flag" style={{ color: 'var(--ink-muted)' }}>
                      {scriptMode === 'trad' ? `简:${altGlyph}` : `繁:${altGlyph}`}
                    </span>
                  ) : (
                    <span className="char-merged-flag" style={{ color: 'transparent' }}>-</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Translation */}
          <p className="serif" style={{ fontSize: '1.14rem', maxWidth: 580, margin: '0 auto 0.75rem' }}>
            {rich.translation}
          </p>

          {/* Scholarly notices */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.45rem', marginBottom: '0.6rem' }}>
            {verse.polyphoneNote && <span className="chip chip-seal">{verse.polyphoneNote}</span>}
            {verse.mergedNotes.map((m, i) => (
              <button
                key={i}
                type="button"
                className="chip chip-gold"
                style={{ cursor: 'pointer' }}
                onClick={() => onChangeVerse(m.partnerVerseId)}
                title="点击跳转到另一句对比字形"
              >
                简体「{m.simp}」重字：本句「{m.trad}」↔ 第{m.partnerVerseId}句「{m.partnerTrad}」
              </button>
            ))}
          </div>

          {verse.variant && (
            <p className="muted" style={{ fontSize: '0.8rem', margin: '0 auto 0.5rem', maxWidth: 560 }}>
              版本异文：{verse.variant}
            </p>
          )}

          {/* Compact Single-row Player Dock */}
          <div className="player-dock" role="region" aria-label="朗诵与节拍播放栏">
            <button
              type="button"
              className="btn btn-sm"
              disabled={verse.id <= 1}
              onClick={() => onChangeVerse(verse.id - 1)}
              aria-label="上一句"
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
              {isThisPlaying ? '暂停通篇' : '通篇朗诵'}
            </button>

            <button
              type="button"
              className="btn btn-sm"
              disabled={verse.id >= totalVerses}
              onClick={() => onChangeVerse(verse.id + 1)}
              aria-label="下一句"
            >
              <ChevronRight size={15} />
            </button>

            <select
              className="select-input"
              style={{ padding: '0.32rem 0.45rem', fontSize: '0.8rem', flexShrink: 0 }}
              value={recitationRate}
              onChange={(e) => onChangeRecitationRate(Number(e.target.value))}
              aria-label="朗诵倍速"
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
              跟读{followReadPause ? '·开' : ''}
            </button>

            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => speakText(verse.text, 0.85)}
              title="使用浏览器语音单句试听"
              style={{ flexShrink: 0 }}
            >
              <Volume2 size={14} />
              单句
            </button>

            <button
              type="button"
              className={`btn btn-sm ${showMoreAudio || beatOn ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setShowMoreAudio((m) => !m)}
              style={{ marginLeft: 'auto', flexShrink: 0 }}
            >
              <SlidersHorizontal size={13} />
              节拍
            </button>
          </div>

          {/* Expandable Beat / Metronome Drawer */}
          {showMoreAudio && (
            <div className="player-more-panel">
              <span className="beat-dots" aria-label="二二拍节奏指示">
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
                {beatOn ? '停拍' : '起拍'}
              </button>
              <select
                className="select-input"
                style={{ padding: '0.28rem 0.5rem', fontSize: '0.8rem' }}
                value={instrument}
                onChange={(e) => setInstrument(e.target.value as Instrument)}
                aria-label="节拍乐器"
              >
                <option value="muyu">木鱼</option>
                <option value="guqin">古琴泛音</option>
                <option value="qing">磬音</option>
              </select>
              <select
                className="select-input"
                style={{ padding: '0.28rem 0.5rem', fontSize: '0.8rem' }}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                aria-label="节拍速度"
              >
                <option value={56}>56 BPM</option>
                <option value={68}>68 BPM</option>
                <option value={84}>84 BPM</option>
                <option value={100}>100 BPM</option>
              </select>
            </div>
          )}

          <hr className="divider" />

          {/* Secondary Actions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.5rem' }}>
            <button type="button" className="btn btn-sm" onClick={() => onOpenBrush(0)}>
              <PenTool size={14} />
              楷书临摹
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
              印卡片
            </button>
            <button
              type="button"
              className="btn btn-sm btn-jade"
              onClick={() => onMarkL1Done(verse.id)}
            >
              <CheckCircle2 size={14} />
              {progress?.l1Done ? '已点亮青玉·初识' : '点亮青玉·初识'}
            </button>
          </div>
        </div>

        {/* Right Side: Allusion Theater, Prompts & Stats */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
              <strong className="serif" style={{ fontSize: '1.02rem' }}>典故交互剧场</strong>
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
              <button
                type="button"
                className="btn btn-sm"
                style={{ width: '100%' }}
                onClick={() => onGoApply(verse.id)}
              >
                <Sparkles size={14} />
                去写一句我的化用（冲刺朱印）
              </button>
            </div>
          </div>

          <div className="panel">
            <strong className="serif" style={{ fontSize: '0.96rem' }}>延伸思辨（V2.3 AI 追问预留）</strong>
            <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.1rem', fontSize: '0.82rem', color: 'var(--ink-soft)', lineHeight: 1.65 }}>
              {samplePrompts.map((p, i) => (
                <li key={i} style={{ marginBottom: '0.25rem' }}>{p}</li>
              ))}
            </ul>
            <p className="muted" style={{ fontSize: '0.74rem', margin: '0.4rem 0 0' }}>
              区分古籍原文、传统注疏与现代视角，避免混淆。
            </p>
          </div>

          <div className="panel">
            <strong className="serif" style={{ fontSize: '0.96rem' }}>词条标签与记录</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.55rem' }}>
              {verse.tags.map((t) => (
                <span key={t} className="chip">{t}</span>
              ))}
              {rich.idioms.map((id) => (
                <span key={id} className="chip chip-seal">{id}</span>
              ))}
            </div>
            <hr className="divider" />
            <div className="muted" style={{ fontSize: '0.8rem', lineHeight: 1.65 }}>
              <div>阅读：{progress?.readCount || 0} 次 · 临摹：{progress?.writtenCount || 0} 次</div>
              <div>复习：{progress?.reps ? `已连对 ${progress.reps} 轮 · ${progress.interval} 天周期` : '尚未进入队列'}</div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};
