import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Volume2,
  Square,
  Repeat,
  PenTool,
  CheckCircle2,
  Download,
  Sparkles,
} from 'lucide-react';
import type { ScriptMode, ThemeMode, VerseCore, VerseProgress, VerseRich } from '../types';
import { calcTier, TIER_DESC, TIER_LABEL } from '../lib/sm2';
import {
  hasSpeechSupport,
  playPercussion,
  speakText,
  stopSpeaking,
  type Instrument,
} from '../lib/audio';
import { exportSealPoster } from '../lib/poster';
import { InkCanvas } from './InkCanvas';

interface StudyViewProps {
  verse: VerseCore;
  rich: VerseRich;
  progress: VerseProgress | undefined;
  scriptMode: ScriptMode;
  theme: ThemeMode;
  totalVerses: number;
  onChangeVerse: (id: number) => void;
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
  onChangeVerse,
  onMarkL1Done,
  onOpenBrush,
  onGoApply,
}) => {
  const [rate, setRate] = useState(0.85);
  const [speaking, setSpeaking] = useState(false);
  const [loopMode, setLoopMode] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [instrument, setInstrument] = useState<Instrument>('muyu');
  const [bpm, setBpm] = useState(68);
  const [beatOn, setBeatOn] = useState(false);
  const [activeBeat, setActiveBeat] = useState(-1); // 0,1,2,3 (二二拍)
  const [allusionStep, setAllusionStep] = useState(0);
  const loopTimerRef = useRef<number | null>(null);
  const beatTimerRef = useRef<number | null>(null);

  const tier = calcTier(progress);
  const displayChars = [...(scriptMode === 'trad' ? verse.trad : verse.text)];

  const handleSpeak = () => {
    if (!hasSpeechSupport()) {
      setSpeechNotice('当前浏览器暂不支持语音合成，建议使用木鱼节拍吟诵或切换 Chrome/Safari。');
      return;
    }
    setSpeechNotice(null);
    setSpeaking(true);
    const ok = speakText(verse.text, rate, () => {
      setSpeaking(false);
      if (loopMode) {
        loopTimerRef.current = window.setTimeout(() => {
          handleSpeak();
        }, 650);
      }
    });
    if (!ok) {
      setSpeaking(false);
      setSpeechNotice('语音合成启动失败，请检查系统中文语音包。');
    }
  };

  const handleStopSpeak = () => {
    stopSpeaking();
    setSpeaking(false);
    setLoopMode(false);
    if (loopTimerRef.current) window.clearTimeout(loopTimerRef.current);
  };

  // Stop audio & clear timer on unmount or verse change
  useEffect(() => {
    return () => {
      stopSpeaking();
      if (loopTimerRef.current) {
        window.clearTimeout(loopTimerRef.current);
        loopTimerRef.current = null;
      }
    };
  }, [verse.id]);

  // Metronome loop (二二拍: beat 0 strong, beat 1 light, beat 2 medium, beat 3 light)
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
      if (e.key.toLowerCase() === 'r') handleSpeak();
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

  return (
    <section aria-label="逐句精读赏析">
      <InkCanvas chapterId={verse.chapterId} theme={theme} />

      <div className="study-grid">
        {/* Main Stage */}
        <div className="panel-elev verse-stage">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <span className="chip">第 {verse.id} / {totalVerses} 句</span>
              <span className="chip">{verse.section}</span>
              <span className="chip">{verse.rhymeGroup}辙</span>
            </div>
            <span className={`chip ${tierChipClass}`} title={TIER_DESC[tier]}>
              {TIER_LABEL[tier]}
            </span>
          </div>

          {/* 4-character display */}
          <div className="verse-chars-row">
            {displayChars.map((ch, idx) => {
              const merged = verse.mergedNotes.find((m) => m.pos === idx);
              const altGlyph = scriptMode === 'trad' ? [...verse.text][idx] : [...verse.trad][idx];
              return (
                <button
                  key={idx}
                  type="button"
                  className="char-cell"
                  onClick={() => onOpenBrush(idx)}
                  title={`点击临摹「${ch}」`}
                >
                  <span className="char-pinyin">{verse.pinyin[idx]}</span>
                  <span className={`char-glyph ${activeBeat === idx ? 'brush-active' : ''}`}>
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
          <p className="serif" style={{ fontSize: '1.14rem', maxWidth: 580, margin: '0 auto 0.85rem' }}>
            {rich.translation}
          </p>

          {/* Scholarly notices */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.45rem', marginBottom: '0.9rem' }}>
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
            <p className="muted" style={{ fontSize: '0.8rem', margin: '0 auto 0.7rem', maxWidth: 560 }}>
              版本异文：{verse.variant}
            </p>
          )}

          {/* Audio & Beat Bar */}
          <div className="audio-controls">
            {speaking ? (
              <button type="button" className="btn btn-sm btn-primary" onClick={handleStopSpeak}>
                <Square size={13} />
                停止朗读
              </button>
            ) : (
              <button type="button" className="btn btn-sm" onClick={handleSpeak}>
                <Volume2 size={14} />
                朗读（R）
              </button>
            )}
            <select
              className="select-input"
              style={{ padding: '0.32rem 0.55rem', fontSize: '0.8rem' }}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              aria-label="朗读语速"
            >
              <option value={0.7}>0.7x 慢读</option>
              <option value={0.85}>0.85x 吟诵</option>
              <option value={1.0}>1.0x 常速</option>
              <option value={1.25}>1.25x 快读</option>
              <option value={1.5}>1.5x 复习</option>
            </select>
            <button
              type="button"
              className={`btn btn-sm ${loopMode ? 'btn-jade' : 'btn-ghost'}`}
              onClick={() => setLoopMode((l) => !l)}
            >
              <Repeat size={13} />
              循环
            </button>

            <span className="beat-dots" aria-label="二二拍节奏指示">
              <span className={`beat-dot ${activeBeat === 0 ? 'on' : ''}`} />
              <span className={`beat-dot ${activeBeat === 1 ? 'on' : ''}`} />
              <span className="beat-dot gap" />
              <span className={`beat-dot ${activeBeat === 2 ? 'on' : ''}`} />
              <span className={`beat-dot ${activeBeat === 3 ? 'on' : ''}`} />
            </span>

            <button
              type="button"
              className={`btn btn-sm ${beatOn ? 'btn-primary' : 'btn-ghost'}`}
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
              style={{ padding: '0.32rem 0.55rem', fontSize: '0.8rem' }}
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
              style={{ padding: '0.32rem 0.55rem', fontSize: '0.8rem' }}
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

          {speechNotice && (
            <p style={{ color: 'var(--seal)', fontSize: '0.82rem', marginTop: '0.6rem' }}>{speechNotice}</p>
          )}

          <hr className="divider" />

          {/* Navigation & L1 Completion */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <button
                type="button"
                className="btn btn-sm"
                disabled={verse.id <= 1}
                onClick={() => onChangeVerse(verse.id - 1)}
              >
                <ChevronLeft size={15} />
                上一句
              </button>
              <button
                type="button"
                className="btn btn-sm"
                disabled={verse.id >= totalVerses}
                onClick={() => onChangeVerse(verse.id + 1)}
              >
                下一句
                <ChevronRight size={15} />
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              <button type="button" className="btn btn-sm" onClick={() => onOpenBrush(0)}>
                <PenTool size={14} />
                田字格临摹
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
                导出朱印卡片
              </button>
              <button
                type="button"
                className="btn btn-sm btn-jade"
                onClick={() => onMarkL1Done(verse.id)}
              >
                <CheckCircle2 size={14} />
                {progress?.l1Done ? '已点亮青玉' : '点亮青玉 (L1)'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Allusion Theater & Tags */}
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
            <div style={{ marginTop: '0.9rem' }}>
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
            <strong className="serif" style={{ fontSize: '0.98rem' }}>词条标签与成语</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.6rem' }}>
              {verse.tags.map((t) => (
                <span key={t} className="chip">{t}</span>
              ))}
              {rich.idioms.map((id) => (
                <span key={id} className="chip chip-seal">{id}</span>
              ))}
            </div>
            <hr className="divider" />
            <div className="muted" style={{ fontSize: '0.8rem', lineHeight: 1.6 }}>
              <div>阅读次数：{progress?.readCount || 0} 次</div>
              <div>临摹次数：{progress?.writtenCount || 0} 次</div>
              <div>间隔复习：{progress?.reps ? `已连对 ${progress.reps} 轮 · ${progress.interval} 天周期` : '尚未进入复习队列'}</div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};
