import React, { useMemo, useState } from 'react';
import { BookOpen, Sparkles, Search, Layers } from 'lucide-react';
import type { MasteryTier, ScriptMode, VerseCore, VerseProgress } from '../types';
import { calcTier, isDueForReview, TIER_LABEL } from '../lib/sm2';

interface StarMapViewProps {
  verses: VerseCore[];
  progress: Record<number, VerseProgress>;
  scriptMode: ScriptMode;
  streakDays: number;
  onSelectVerse: (id: number) => void;
  onGoPractice: (mode?: 'flash' | 'placement') => void;
}

const CHAPTERS = [
  { id: 0, label: '全部篇章' },
  { id: 1, label: '宇宙洪荒' },
  { id: 2, label: '纲常伦理' },
  { id: 3, label: '山河社稷' },
  { id: 4, label: '隐逸人生' },
];

export const StarMapView: React.FC<StarMapViewProps> = ({
  verses,
  progress,
  scriptMode,
  streakDays,
  onSelectVerse,
  onGoPractice,
}) => {
  const [chapterFilter, setChapterFilter] = useState(0);
  const [tierFilter, setTierFilter] = useState<'all' | MasteryTier>('all');
  const [rhymeFilter, setRhymeFilter] = useState('all');
  const [onlyMerged, setOnlyMerged] = useState(false);
  const [query, setQuery] = useState('');

  const rhymes = useMemo(
    () => Array.from(new Set(verses.map((v) => v.rhymeGroup))).sort(),
    [verses]
  );

  const stats = useMemo(() => {
    const counts = [0, 0, 0, 0];
    let due = 0;
    for (const v of verses) {
      const p = progress[v.id];
      const t = calcTier(p);
      counts[t] += 1;
      if (isDueForReview(p)) due += 1;
    }
    const litVerses = counts[1] + counts[2] + counts[3];
    return {
      counts,
      litVerses,
      litChars: litVerses * 4,
      due,
    };
  }, [verses, progress]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return verses.filter((v) => {
      if (chapterFilter !== 0 && v.chapterId !== chapterFilter) return false;
      if (tierFilter !== 'all' && calcTier(progress[v.id]) !== tierFilter) return false;
      if (rhymeFilter !== 'all' && v.rhymeGroup !== rhymeFilter) return false;
      if (onlyMerged && v.mergedNotes.length === 0) return false;
      if (q) {
        const hay = `${v.id} ${v.text} ${v.trad} ${v.pinyin.join(' ')} ${v.tags.join(' ')} ${v.rhymeGroup}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [verses, progress, chapterFilter, tierFilter, rhymeFilter, onlyMerged, query]);

  const grouped = useMemo(() => {
    const map = new Map<number, { name: string; items: VerseCore[] }>();
    for (const v of filtered) {
      if (!map.has(v.chapterId)) map.set(v.chapterId, { name: v.chapter, items: [] });
      map.get(v.chapterId)!.items.push(v);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <section aria-label="千字星图总览">
      {/* Hero Banner */}
      <div className="hero-banner">
        <div className="hero-art" aria-hidden="true" />
        <div className="hero-veil" aria-hidden="true" />
        <div className="hero-content">
          <div>
            <h1 className="hero-title">千字文 · 千机星图</h1>
            <p className="hero-desc">
              繁体通行本 <strong>1,000 字零重复</strong>，简体归并 <strong>6 对异体</strong>（云、发、并、戚、昆、洁）。
              循「青玉初识 → 泥金熟悉 → 朱印化用」三阶点亮整片星图。
            </p>
          </div>
          <div className="hero-cta-row">
            <button type="button" className="btn btn-primary" onClick={() => onSelectVerse(1)}>
              <BookOpen size={16} />
              从第一句精读
            </button>
            <button type="button" className="btn" onClick={() => onGoPractice('flash')}>
              <Sparkles size={16} />
              今日复习{stats.due > 0 ? `（${stats.due}）` : ''}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onGoPractice('placement')}>
              10 句快速自测
            </button>
          </div>
        </div>

        <div className="hero-stats">
          <div className="stat-ring-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span className="muted" style={{ fontSize: '0.8rem' }}>星图点亮进度</span>
              <span className="chip chip-gold">连续 {streakDays} 天</span>
            </div>
            <div className="stat-big" style={{ marginTop: '0.3rem' }}>
              {stats.litChars} <span>/ 1,000 字</span>
            </div>
            <div className="tier-bar" aria-label="熟练度分布进度条">
              <div style={{ width: `${(stats.counts[3] / 250) * 100}%`, background: 'var(--seal)' }} />
              <div style={{ width: `${(stats.counts[2] / 250) * 100}%`, background: 'var(--gold)' }} />
              <div style={{ width: `${(stats.counts[1] / 250) * 100}%`, background: 'var(--jade)' }} />
            </div>
            <div className="tier-legend">
              <span><i className="dot" style={{ background: 'var(--jade)' }} />青玉 {stats.counts[1]}</span>
              <span><i className="dot" style={{ background: 'var(--gold)' }} />泥金 {stats.counts[2]}</span>
              <span><i className="dot" style={{ background: 'var(--seal)' }} />朱印 {stats.counts[3]}</span>
              <span><i className="dot" style={{ background: 'var(--star-dim)' }} />灰星 {stats.counts[0]}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }}
          />
          <input
            id="starmap-search"
            className="search-input"
            style={{ width: '100%', paddingLeft: 32 }}
            placeholder="搜句号、字词、拼音或标签（如 寸阴 / xiù / 惜时）..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <select
          className="select-input"
          value={chapterFilter}
          onChange={(e) => setChapterFilter(Number(e.target.value))}
          aria-label="按篇章筛选"
        >
          {CHAPTERS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>

        <select
          className="select-input"
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as MasteryTier))}
          aria-label="按熟练度筛选"
        >
          <option value="all">全部星阶</option>
          <option value={0}>灰星（未识）</option>
          <option value={1}>青玉（初识）</option>
          <option value={2}>泥金（熟悉）</option>
          <option value={3}>朱印（化用）</option>
        </select>

        <select
          className="select-input"
          value={rhymeFilter}
          onChange={(e) => setRhymeFilter(e.target.value)}
          aria-label="按韵辙筛选"
        >
          <option value="all">全部韵部</option>
          {rhymes.map((r) => (
            <option key={r} value={r}>
              {r}辙
            </option>
          ))}
        </select>

        <button
          type="button"
          className={`btn btn-sm ${onlyMerged ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setOnlyMerged((v) => !v)}
          title="筛选因汉字简化而重字的 6 组（12 句）"
        >
          <Layers size={14} />
          简繁归并字
        </button>
      </div>

      {/* Star Matrix */}
      {grouped.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <p className="muted">未找到符合条件的诗句，试试清空筛选条件。</p>
        </div>
      ) : (
        grouped.map(([cid, group]) => (
          <div className="chapter-block" key={cid}>
            <div className="chapter-heading">
              <h2>{group.name}</h2>
              <span>{group.items.length} 句 · {group.items.length * 4} 字</span>
            </div>
            <div className="verse-matrix">
              {group.items.map((v) => {
                const tier = calcTier(progress[v.id]);
                const text = scriptMode === 'trad' ? v.trad : v.text;
                return (
                  <button
                    key={v.id}
                    type="button"
                    className={`verse-tile tier-${tier}`}
                    onClick={() => onSelectVerse(v.id)}
                    title={`第 ${v.id} 句 · ${TIER_LABEL[tier]} · ${v.pinyin.join(' ')}`}
                  >
                    <span className="verse-tile-dot" aria-hidden="true" />
                    <span className="verse-tile-id">
                      #{String(v.id).padStart(3, '0')}
                      {v.mergedNotes.length > 0 && <span style={{ color: 'var(--gold)' }}>异</span>}
                    </span>
                    <span className="verse-tile-text">{text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))
      )}
    </section>
  );
};
