import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Sparkles,
  Search,
  Layers,
  Bookmark,
  History,
  ChevronDown,
  ChevronRight,
  ArrowUp,
} from 'lucide-react';
import type {
  MasteryTier,
  RecitationAutoPref,
  ScriptMode,
  VerseCore,
  VerseProgress,
} from '../types';
import { calcTier, isDueForReview, TIER_LABEL } from '../lib/sm2';
import { CompanionPlayer } from './CompanionPlayer';

interface StarMapViewProps {
  verses: VerseCore[];
  progress: Record<number, VerseProgress>;
  bookmarks: number[];
  recentVerseIds: number[];
  lastVerseId: number;
  scriptMode: ScriptMode;
  streakDays: number;
  // Companion player props
  recitationPlaying: boolean;
  recitationPausedForRepeat: boolean;
  recitationAutoplayBlocked: boolean;
  recitationVerseId: number;
  recitationCharPos: number;
  recitationTimeMs: number;
  recitationTotalMs: number;
  recitationRate: number;
  followReadPause: boolean;
  recitationPref: RecitationAutoPref;
  voiceLabel: string;
  onRecitationPlayPause: () => void;
  onRecitationJumpVerse: (id: number) => void;
  onRecitationSeekMs: (ms: number) => void;
  onRecitationChangeRate: (rate: number) => void;
  onRecitationToggleFollow: () => void;
  onRecitationSetPref: (pref: RecitationAutoPref) => void;
  // Navigation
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

export const StarMapView: React.FC<StarMapViewProps> = (props) => {
  const {
    verses,
    progress,
    bookmarks,
    recentVerseIds,
    lastVerseId,
    scriptMode,
    streakDays,
    onSelectVerse,
    onGoPractice,
  } = props;

  const [chapterFilter, setChapterFilter] = useState(0);
  const [tierFilter, setTierFilter] = useState<'all' | MasteryTier>('all');
  const [rhymeFilter, setRhymeFilter] = useState('all');
  const [onlyMerged, setOnlyMerged] = useState(false);
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [query, setQuery] = useState('');
  const [showTopBtn, setShowTopBtn] = useState(false);

  // Only open the chapter containing the user's last-studied verse by default
  const defaultOpenChapter = verses[lastVerseId - 1]?.chapterId || 1;
  const [openChapters, setOpenChapters] = useState<Record<number, boolean>>({
    [defaultOpenChapter]: true,
  });

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

  const isFiltering =
    chapterFilter !== 0 ||
    tierFilter !== 'all' ||
    rhymeFilter !== 'all' ||
    onlyMerged ||
    onlyBookmarked ||
    query.trim().length > 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return verses.filter((v) => {
      if (chapterFilter !== 0 && v.chapterId !== chapterFilter) return false;
      if (tierFilter !== 'all' && calcTier(progress[v.id]) !== tierFilter) return false;
      if (rhymeFilter !== 'all' && v.rhymeGroup !== rhymeFilter) return false;
      if (onlyMerged && v.mergedNotes.length === 0) return false;
      if (onlyBookmarked && !bookmarks.includes(v.id)) return false;
      if (q) {
        const hay = `${v.id} ${v.text} ${v.trad} ${v.pinyin.join(' ')} ${v.tags.join(' ')} ${v.rhymeGroup}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [verses, progress, bookmarks, chapterFilter, tierFilter, rhymeFilter, onlyMerged, onlyBookmarked, query]);

  const grouped = useMemo(() => {
    const map = new Map<number, { name: string; items: VerseCore[] }>();
    for (const v of filtered) {
      if (!map.has(v.chapterId)) map.set(v.chapterId, { name: v.chapter, items: [] });
      map.get(v.chapterId)!.items.push(v);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const lastVerse = verses[lastVerseId - 1] || verses[0];
  const recentVerses = recentVerseIds
    .map((id) => verses[id - 1])
    .filter(Boolean)
    .slice(0, 5);
  const bookmarkedVerses = bookmarks
    .map((id) => verses[id - 1])
    .filter(Boolean)
    .slice(0, 6);

  const toggleChapter = (cid: number) => {
    setOpenChapters((prev) => ({ ...prev, [cid]: !prev[cid] }));
  };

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
              循「青玉·初识 → 泥金·熟悉 → 朱印·化用」三阶点亮全篇。
            </p>
          </div>
          <div className="hero-cta-row">
            <button type="button" className="btn btn-primary" onClick={() => onSelectVerse(lastVerse.id)}>
              <BookOpen size={16} />
              {lastVerse.id > 1 ? `继续第 ${lastVerse.id} 句` : '从第一句精读'}
            </button>
            <button type="button" className="btn" onClick={() => onGoPractice('flash')}>
              <Sparkles size={16} />
              今日复习{stats.due > 0 ? `（${stats.due} 句）` : ''}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onGoPractice('placement')}>
              10 句快速自测
            </button>
          </div>
        </div>

        {/* Unified verse & char units */}
        <div className="hero-stats">
          <div className="stat-ring-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
              <span className="muted" style={{ fontSize: '0.8rem' }}>星图点亮进度</span>
              <span className="chip chip-gold">连续 {streakDays} 天</span>
            </div>
            <div className="stat-big" style={{ marginTop: '0.3rem' }}>
              {stats.litVerses} <span>/ 250 句</span>
            </div>
            <div className="muted" style={{ fontSize: '0.8rem', marginTop: '0.1rem' }}>
              已点亮 {stats.litChars} / 1,000 字
            </div>
            <div className="tier-bar" aria-label="熟练度分布进度条">
              <div style={{ width: `${(stats.counts[3] / 250) * 100}%`, background: 'var(--seal)' }} />
              <div style={{ width: `${(stats.counts[2] / 250) * 100}%`, background: 'var(--gold)' }} />
              <div style={{ width: `${(stats.counts[1] / 250) * 100}%`, background: 'var(--jade)' }} />
            </div>
            <div className="tier-legend">
              <span><i className="dot" style={{ background: 'var(--jade)' }} />青玉·初识 {stats.counts[1]}句</span>
              <span><i className="dot" style={{ background: 'var(--gold)' }} />泥金·熟悉 {stats.counts[2]}句</span>
              <span><i className="dot" style={{ background: 'var(--seal)' }} />朱印·化用 {stats.counts[3]}句</span>
              <span><i className="dot" style={{ background: 'var(--star-dim)' }} />灰星·未识 {stats.counts[0]}句</span>
            </div>
          </div>
        </div>
      </div>

      {/* Home Companion Full-text Recitation & Karaoke Subtitles */}
      <CompanionPlayer
        verses={verses}
        scriptMode={scriptMode}
        activeVerseId={props.recitationVerseId}
        activeCharPos={props.recitationCharPos}
        isPlaying={props.recitationPlaying}
        isPausedForRepeat={props.recitationPausedForRepeat}
        autoplayBlocked={props.recitationAutoplayBlocked}
        currentTimeMs={props.recitationTimeMs}
        totalDurationMs={props.recitationTotalMs}
        rate={props.recitationRate}
        followReadPause={props.followReadPause}
        recitationPref={props.recitationPref}
        voiceLabel={props.voiceLabel}
        onPlayPause={props.onRecitationPlayPause}
        onJumpVerse={props.onRecitationJumpVerse}
        onSeekMs={props.onRecitationSeekMs}
        onChangeRate={props.onRecitationChangeRate}
        onToggleFollowPause={props.onRecitationToggleFollow}
        onSetPref={props.onRecitationSetPref}
        onOpenStudy={onSelectVerse}
      />

      {/* Quick Access Strip: Continue / Recent / Bookmarks */}
      <div className="quick-strip">
        <div className="quick-box">
          <div className="quick-box-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <History size={13} />
              最近学习
            </span>
            <span>上次停在 #{lastVerse.id}</span>
          </div>
          <div className="quick-pills">
            {recentVerses.length === 0 ? (
              <button type="button" className="chip" style={{ cursor: 'pointer' }} onClick={() => onSelectVerse(1)}>
                #1 {scriptMode === 'trad' ? verses[0].trad : verses[0].text}（从头开始）
              </button>
            ) : (
              recentVerses.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className="chip"
                  style={{ cursor: 'pointer' }}
                  onClick={() => onSelectVerse(v.id)}
                >
                  #{v.id} {scriptMode === 'trad' ? v.trad : v.text}
                </button>
              ))
            )}
          </div>
        </div>

        <div className="quick-box">
          <div className="quick-box-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <Bookmark size={13} />
              我的收藏（{bookmarks.length}）
            </span>
            {bookmarks.length > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                style={{ padding: '0.1rem 0.45rem', fontSize: '0.72rem' }}
                onClick={() => setOnlyBookmarked((b) => !b)}
              >
                {onlyBookmarked ? '显示全部' : '只看收藏'}
              </button>
            )}
          </div>
          <div className="quick-pills">
            {bookmarkedVerses.length === 0 ? (
              <span className="muted" style={{ fontSize: '0.8rem' }}>
                在精读页点击「收藏」，常看佳句会固定在这里。
              </span>
            ) : (
              bookmarkedVerses.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className="chip chip-seal"
                  style={{ cursor: 'pointer' }}
                  onClick={() => onSelectVerse(v.id)}
                >
                  {scriptMode === 'trad' ? v.trad : v.text}
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <div style={{ position: 'relative', flex: 1, minWidth: 210 }}>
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
          <option value={0}>灰星 · 未识</option>
          <option value={1}>青玉 · 初识</option>
          <option value={2}>泥金 · 熟悉</option>
          <option value={3}>朱印 · 化用</option>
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
        >
          <Layers size={14} />
          简繁归并字
        </button>

        <button
          type="button"
          className={`btn btn-sm ${onlyBookmarked ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setOnlyBookmarked((v) => !v)}
        >
          <Bookmark size={14} />
          收藏
        </button>
      </div>

      {/* Collapsible Chapter Accordions */}
      {grouped.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <p className="muted">未找到符合条件的诗句，试试清空筛选条件。</p>
        </div>
      ) : (
        grouped.map(([cid, group]) => {
          const isOpen = isFiltering || Boolean(openChapters[cid]);
          const litInChapter = group.items.filter((v) => calcTier(progress[v.id]) > 0).length;
          return (
            <div className="chapter-block" key={cid}>
              <button
                type="button"
                className="chapter-toggle"
                onClick={() => toggleChapter(cid)}
                aria-expanded={isOpen}
              >
                <h2>
                  {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                  {group.name}
                </h2>
                <span className="muted" style={{ fontSize: '0.82rem' }}>
                  已点亮 {litInChapter}/{group.items.length} 句 · {group.items.length * 4} 字
                </span>
              </button>

              {isOpen && (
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
                          {bookmarks.includes(v.id) && <span style={{ color: 'var(--seal)' }}>★</span>}
                        </span>
                        <span className="verse-tile-text font-kai">{text}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })
      )}

      {showTopBtn && (
        <button
          type="button"
          className="back-to-top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="回到顶部"
        >
          <ArrowUp size={15} />
          回到顶部
        </button>
      )}
    </section>
  );
};
