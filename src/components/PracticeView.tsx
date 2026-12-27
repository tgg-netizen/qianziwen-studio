import React, { useEffect, useMemo, useState } from 'react';
import { Volume2, RotateCw, CheckCircle2, Sparkles } from 'lucide-react';
import type { ScriptMode, VerseCore, VerseProgress, VerseRich } from '../types';
import { isDueForReview, type ReviewGrade } from '../lib/sm2';
import { speakText } from '../lib/audio';

export type PracticeMode = 'flash' | 'cloze' | 'listen' | 'feihua' | 'placement';

interface PracticeViewProps {
  verses: VerseCore[];
  richMap: Record<string, VerseRich>;
  progress: Record<number, VerseProgress>;
  scriptMode: ScriptMode;
  todayReviewedCount: number;
  initialMode?: PracticeMode;
  onGrade: (verseId: number, grade: ReviewGrade) => void;
  onPlacementDone: (knownIds: number[]) => void;
  onSelectVerse: (id: number) => void;
}

const FEIHUA_KEYS = ['天', '地', '日', '月', '风', '山', '水', '心', '道', '德', '仁', '礼', '学', '贤'];

export const PracticeView: React.FC<PracticeViewProps> = ({
  verses,
  richMap,
  progress,
  scriptMode,
  todayReviewedCount,
  initialMode = 'flash',
  onGrade,
  onPlacementDone,
  onSelectVerse,
}) => {
  const [mode, setMode] = useState<PracticeMode>(initialMode);
  const [flipped, setFlipped] = useState(false);
  const [maskLevel, setMaskLevel] = useState<'last2' | 'rhyme' | 'all'>('last2');
  const [revealed, setRevealed] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [feihuaKey, setFeihuaKey] = useState('天');

  const [quizSeed, setQuizSeed] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [placementIdx, setPlacementIdx] = useState(0);
  const [placementKnown, setPlacementKnown] = useState<number[]>([]);
  const [placementFinished, setPlacementFinished] = useState(false);

  const dueCount = useMemo(
    () => verses.filter((v) => isDueForReview(progress[v.id])).length,
    [verses, progress]
  );

  const queue = useMemo(() => {
    const due = verses.filter((v) => isDueForReview(progress[v.id]));
    const fresh = verses.filter((v) => !progress[v.id]?.l1Done);
    const rest = verses.filter((v) => !due.includes(v) && !fresh.includes(v));
    return [...due, ...fresh.slice(0, 20), ...rest];
  }, [verses, progress]);

  const activeVerse = queue[cursor % queue.length] || verses[0];
  const activeText = scriptMode === 'trad' ? activeVerse.trad : activeVerse.text;
  const activeRich = richMap[String(activeVerse.id)];

  const placementSample = useMemo(
    () => [1, 15, 37, 59, 81, 105, 139, 165, 197, 239].map((id) => verses[id - 1]).filter(Boolean),
    [verses]
  );

  const listenQuiz = useMemo(() => {
    const targetIdx = (quizSeed * 17 + 7) % Math.min(80, verses.length);
    const target = verses[targetIdx];
    const distractors = [1, 2, 3].map((k) => verses[(targetIdx + k * 13 + quizSeed) % verses.length]);
    const options = [target, ...distractors].sort((a, b) => ((a.id * 31 + quizSeed) % 97) - ((b.id * 31 + quizSeed) % 97));
    return { target, options };
  }, [verses, quizSeed]);

  const feihuaMatches = useMemo(
    () => verses.filter((v) => v.text.includes(feihuaKey) || v.trad.includes(feihuaKey)),
    [verses, feihuaKey]
  );

  const handleDoGrade = (g: ReviewGrade) => {
    onGrade(activeVerse.id, g);
    setFlipped(false);
    setCursor((c) => (c + 1) % queue.length);
  };

  useEffect(() => {
    if (mode !== 'flash') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        handleDoGrade(Number(e.key) as ReviewGrade);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const renderMasked = (text: string) => {
    const chars = [...text];
    if (revealed) return chars.join(' ');
    if (maskLevel === 'last2') return `${chars[0]} ${chars[1]} □ □`;
    if (maskLevel === 'rhyme') return `□ □ □ ${chars[3]}`;
    return '□ □ □ □';
  };

  return (
    <section aria-label="进阶熟悉训练">
      <div className="mode-pills">
        {[
          ['flash', 'SM-2 间隔闪卡'],
          ['cloze', '渐进式遮罩背诵'],
          ['listen', '听音辨句'],
          ['feihua', '古韵飞花令'],
          ['placement', '10 句快速自测'],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={`btn btn-sm ${mode === k ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => {
              setMode(k as PracticeMode);
              setFlipped(false);
              setRevealed(false);
              setPicked(null);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1. SM-2 Flashcard */}
      {mode === 'flash' && (
        <div>
          <div className="recitation-status-bar">
            <span className="chip chip-gold">今日待复习 {dueCount} 句</span>
            <span className="chip chip-jade">今日已完成 {todayReviewedCount} 句</span>
            <span className="chip desktop-hint">快捷键：Space 翻面，1–4 评分</span>
          </div>

          <div
            className="flashcard"
            role="button"
            tabIndex={0}
            onClick={() => setFlipped((f) => !f)}
            onKeyDown={(e) => e.key === 'Enter' && setFlipped((f) => !f)}
          >
            <div className="muted" style={{ fontSize: '0.85rem' }}>
              {flipped ? activeVerse.pinyin.join('  ') : `第 ${activeVerse.id} 句 · ${activeVerse.chapter}`}
            </div>
            <div className="flashcard-verse font-kai">{activeText}</div>
            {flipped ? (
              <div>
                <p className="serif" style={{ fontSize: '1.08rem', margin: '0.2rem auto 0.5rem', maxWidth: 460 }}>
                  {activeRich?.translation}
                </p>
                <p className="muted" style={{ fontSize: '0.84rem', margin: 0 }}>
                  {activeVerse.rhymeGroup}辙 · 下句：{verses[activeVerse.id]?.text || '（终句）'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakText(activeVerse.text, 0.85);
                  }}
                >
                  <Volume2 size={14} />
                  听发音
                </button>
              </div>
            )}
          </div>

          {/* Hide 4 rating buttons BEFORE flipping so they never mislead! */}
          {!flipped ? (
            <div style={{ maxWidth: 580, margin: '1rem auto 0', textAlign: 'center' }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ minWidth: 200 }}
                onClick={() => setFlipped(true)}
              >
                翻面查看释义并评分
              </button>
            </div>
          ) : (
            <div className="grade-row">
              <button type="button" className="btn" onClick={() => handleDoGrade(1)}>
                1 · 重来
              </button>
              <button type="button" className="btn" onClick={() => handleDoGrade(2)}>
                2 · 吃力
              </button>
              <button type="button" className="btn btn-jade" onClick={() => handleDoGrade(3)}>
                3 · 熟悉
              </button>
              <button type="button" className="btn btn-primary" onClick={() => handleDoGrade(4)}>
                4 · 掌握
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. Cloze Recitation */}
      {mode === 'cloze' && (
        <div className="panel-elev" style={{ maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.4rem', marginBottom: '1rem' }}>
            <button type="button" className={`btn btn-sm ${maskLevel === 'last2' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => { setMaskLevel('last2'); setRevealed(false); }}>
              遮后两字
            </button>
            <button type="button" className={`btn btn-sm ${maskLevel === 'rhyme' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => { setMaskLevel('rhyme'); setRevealed(false); }}>
              仅留韵脚
            </button>
            <button type="button" className={`btn btn-sm ${maskLevel === 'all' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => { setMaskLevel('all'); setRevealed(false); }}>
              遮全句
            </button>
          </div>
          <div className="muted" style={{ fontSize: '0.84rem' }}>
            上句参考：{activeVerse.id > 1 ? verses[activeVerse.id - 2].text : '（开篇首句）'} · {activeVerse.rhymeGroup}辙
          </div>
          <div className="font-kai" style={{ fontSize: 'clamp(2rem, 5vw, 3.1rem)', fontWeight: 700, letterSpacing: '0.18em', margin: '1.2rem 0' }}>
            {renderMasked(activeText)}
          </div>
          <p className="muted" style={{ maxWidth: 460, margin: '0 auto 1.25rem', fontSize: '0.94rem' }}>
            释义提示：{activeRich?.translation}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm" onClick={() => setRevealed((r) => !r)}>
              <RotateCw size={14} />
              {revealed ? '重新遮罩' : '揭晓答案'}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => speakText(activeVerse.text, 0.85)}>
              <Volume2 size={14} />
              听句核对
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                setRevealed(false);
                setCursor((c) => (c + 1) % queue.length);
              }}
            >
              下一句
            </button>
          </div>
        </div>
      )}

      {/* 3. Listening Quiz */}
      {mode === 'listen' && (
        <div className="panel-elev" style={{ maxWidth: 620, margin: '0 auto', textAlign: 'center' }}>
          <h3 className="serif" style={{ marginTop: 0 }}>听音辨句</h3>
          <p className="muted" style={{ fontSize: '0.9rem' }}>点击下方按钮播放音频，选出对应的《千字文》原句。</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => speakText(listenQuiz.target.text, 0.82)}
          >
            <Volume2 size={16} />
            播放本题原句
          </button>

          <div className="quiz-options">
            {listenQuiz.options.map((opt) => {
              const isTarget = opt.id === listenQuiz.target.id;
              const cls =
                picked === null
                  ? ''
                  : isTarget
                    ? 'correct'
                    : picked === opt.id
                      ? 'wrong'
                      : '';
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={picked !== null}
                  className={`quiz-opt ${cls}`}
                  onClick={() => {
                    setPicked(opt.id);
                    if (isTarget) onGrade(opt.id, 3);
                  }}
                >
                  <div className="font-kai" style={{ fontSize: '1.35rem', fontWeight: 700, letterSpacing: '0.12em' }}>
                    {scriptMode === 'trad' ? opt.trad : opt.text}
                  </div>
                  {picked !== null && (
                    <div className="muted" style={{ fontSize: '0.78rem', marginTop: '0.2rem' }}>
                      {opt.pinyin.join(' ')}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div style={{ marginTop: '1.1rem' }}>
              <p className="muted" style={{ fontSize: '0.9rem' }}>
                {picked === listenQuiz.target.id ? '答对了！已自动记录为熟悉复习。' : `本题正解：${listenQuiz.target.text}（${richMap[String(listenQuiz.target.id)]?.translation}）`}
              </p>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => {
                  setPicked(null);
                  setQuizSeed((s) => s + 1);
                }}
              >
                下一题
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4. Feihua Ling */}
      {mode === 'feihua' && (
        <div className="panel-elev">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div>
              <h3 className="serif" style={{ margin: 0 }}>古韵飞花令</h3>
              <p className="muted" style={{ margin: '0.2rem 0 0', fontSize: '0.86rem' }}>
                选定一个令字，找出《千字文》中所有藏着该字的诗句（共 {feihuaMatches.length} 句）。
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setFeihuaKey(FEIHUA_KEYS[(FEIHUA_KEYS.indexOf(feihuaKey) + 1) % FEIHUA_KEYS.length])}
            >
              <Sparkles size={14} />
              换一个令字
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1.1rem' }}>
            {FEIHUA_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                className={`btn btn-sm font-kai ${feihuaKey === k ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setFeihuaKey(k)}
                style={{ fontSize: '1.05rem' }}
              >
                {k}
              </button>
            ))}
          </div>
          {feihuaMatches.length === 0 ? (
            <p className="muted">有趣的发现：《千字文》里居然没有「{feihuaKey}」字！（传统考据中「三、六、七、北、春、山」等常用字也未收入千字文。）</p>
          ) : (
            <div className="verse-matrix">
              {feihuaMatches.map((v) => (
                <button key={v.id} type="button" className="verse-tile" onClick={() => onSelectVerse(v.id)}>
                  <span className="verse-tile-id">#{String(v.id).padStart(3, '0')} · {v.chapter.replace('篇', '')}</span>
                  <span className="verse-tile-text">{scriptMode === 'trad' ? v.trad : v.text}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. Cold-start 10-verse placement */}
      {mode === 'placement' && (
        <div className="panel-elev" style={{ maxWidth: 580, margin: '0 auto', textAlign: 'center' }}>
          {placementFinished ? (
            <div>
              <CheckCircle2 size={36} color="var(--jade)" />
              <h3 className="serif">自测完成！</h3>
              <p className="muted">
                你已熟悉 {placementKnown.length} / 10 组代表句，系统已为对应诗句点亮青玉·初识 / 泥金·熟悉起点。
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setPlacementIdx(0);
                  setPlacementKnown([]);
                  setPlacementFinished(false);
                  setMode('flash');
                }}
              >
                进入 SM-2 闪卡队列
              </button>
            </div>
          ) : (
            <div>
              <div className="muted" style={{ fontSize: '0.84rem' }}>
                冷启动快速自测 · {placementIdx + 1} / {placementSample.length}
              </div>
              <div className="font-kai" style={{ fontSize: '2.6rem', fontWeight: 700, letterSpacing: '0.18em', margin: '1.2rem 0' }}>
                {scriptMode === 'trad' ? placementSample[placementIdx].trad : placementSample[placementIdx].text}
              </div>
              <p className="muted" style={{ fontSize: '0.92rem' }}>看到这句，你能立即说出它的含义吗？</p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', marginTop: '1.1rem' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    if (placementIdx + 1 >= placementSample.length) {
                      onPlacementDone(placementKnown);
                      setPlacementFinished(true);
                    } else {
                      setPlacementIdx((i) => i + 1);
                    }
                  }}
                >
                  还不太熟
                </button>
                <button
                  type="button"
                  className="btn btn-jade"
                  onClick={() => {
                    const nextKnown = [...placementKnown, placementSample[placementIdx].id];
                    setPlacementKnown(nextKnown);
                    if (placementIdx + 1 >= placementSample.length) {
                      onPlacementDone(nextKnown);
                      setPlacementFinished(true);
                    } else {
                      setPlacementIdx((i) => i + 1);
                    }
                  }}
                >
                  我已熟悉
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
