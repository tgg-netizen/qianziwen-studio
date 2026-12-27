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
  PhoneticMode,
  RecitationAutoPref,
  ScriptMode,
  VerseCore,
  VerseProgress,
} from '../types';
import { calcTier, isDueForReview } from '../lib/sm2';
import {
  getVerseChapter,
  getVerseRhyme,
  getVerseText,
  TIER_LABEL_I18N,
  TIER_MEANING_I18N,
  UI,
} from '../lib/i18n';
import { CompanionPlayer } from './CompanionPlayer';

interface StarMapViewProps {
  verses: VerseCore[];
  progress: Record<number, VerseProgress>;
  bookmarks: number[];
  recentVerseIds: number[];
  lastVerseId: number;
  scriptMode: ScriptMode;
  phoneticMode: PhoneticMode;
  streakDays: number;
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
  completedCycleCount: number;
  sleepActive: boolean;
  sleepRemainingLabel: string | null;
  ambienceLabel: string | null;
  onRecitationPlayPause: () => void;
  onRecitationJumpVerse: (id: number) => void;
  onRecitationResetToStart: () => void;
  onRecitationSeekMs: (ms: number) => void;
  onRecitationChangeRate: (rate: number) => void;
  onRecitationToggleFollow: () => void;
  onRecitationSetPref: (pref: RecitationAutoPref) => void;
  onEnterFocus: () => void;
  onOpenSleepTimer: () => void;
  onOpenAudioMixer: () => void;
  onSelectVerse: (id: number) => void;
  onGoPractice: (mode?: 'flash' | 'placement') => void;
}

export const StarMapView: React.FC<StarMapViewProps> = (props) => {
  const {
    verses,
    progress,
    bookmarks,
    recentVerseIds,
    lastVerseId,
    scriptMode,
    phoneticMode,
    streakDays,
    onSelectVerse,
    onGoPractice,
  } = props;

  const isTrad = scriptMode === 'trad';
  const t = UI[scriptMode];

  const [chapterFilter, setChapterFilter] = useState(0);
  const [tierFilter, setTierFilter] = useState<'all' | MasteryTier>('all');
  const [rhymeFilter, setRhymeFilter] = useState('all');
  const [onlyMerged, setOnlyMerged] = useState(false);
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [query, setQuery] = useState('');
  const [showTopBtn, setShowTopBtn] = useState(false);

  const defaultOpenChapter = verses[lastVerseId - 1]?.chapterId || 1;
  const [openChapters, setOpenChapters] = useState<Record<number, boolean>>({
    [defaultOpenChapter]: true,
  });

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const chapters = useMemo(
    () => [
      { id: 0, label: t.allChapters },
      { id: 1, label: isTrad ? '宇宙洪荒' : '宇宙洪荒' },
      { id: 2, label: isTrad ? '綱常倫理' : '纲常伦理' },
      { id: 3, label: isTrad ? '山河社稷' : '山河社稷' },
      { id: 4, label: isTrad ? '隱逸人生' : '隐逸人生' },
    ],
    [isTrad, t.allChapters]
  );

  const rhymes = useMemo(
    () =>
      Array.from(new Set(verses.map((v) => v.rhymeGroup))).map((rg) => {
        const sample = verses.find((v) => v.rhymeGroup === rg)!;
        return { key: rg, label: getVerseRhyme(sample, scriptMode) };
      }).sort((a, b) => a.key.localeCompare(b.key)),
    [verses, scriptMode]
  );

  const stats = useMemo(() => {
    const counts = [0, 0, 0, 0];
    let due = 0;
    for (const v of verses) {
      const p = progress[v.id];
      const tier = calcTier(p);
      counts[tier] += 1;
      if (isDueForReview(p)) due += 1;
    }
    const litVerses = counts[1] + counts[2] + counts[3];
    return { counts, litVerses, litChars: litVerses * 4, due };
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
        const hay = `${v.id} ${v.text} ${v.trad} ${v.pinyin.join(' ')} ${(v.zhuyin || []).join(' ')} ${v.tags.join(' ')} ${(v.tagsTrad || []).join(' ')} ${v.rhymeGroup}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [verses, progress, bookmarks, chapterFilter, tierFilter, rhymeFilter, onlyMerged, onlyBookmarked, query]);

  const grouped = useMemo(() => {
    const map = new Map<number, { name: string; items: VerseCore[] }>();
    for (const v of filtered) {
      if (!map.has(v.chapterId)) map.set(v.chapterId, { name: getVerseChapter(v, scriptMode), items: [] });
      map.get(v.chapterId)!.items.push(v);
    }
    return Array.from(map.entries());
  }, [filtered, scriptMode]);

  const lastVerse = verses[lastVerseId - 1] || verses[0];
  const recentVerses = recentVerseIds.map((id) => verses[id - 1]).filter(Boolean).slice(0, 5);
  const bookmarkedVerses = bookmarks.map((id) => verses[id - 1]).filter(Boolean).slice(0, 6);

  const toggleChapter = (cid: number) => {
    setOpenChapters((prev) => ({ ...prev, [cid]: !prev[cid] }));
  };

  return (
    <section aria-label={isTrad ? '千字星圖總覽' : '千字星图总览'}>
      <div className="hero-banner">
        <div className="hero-art" aria-hidden="true" />
        <div className="hero-veil" aria-hidden="true" />
        <div className="hero-content">
          <div>
            <h1 className="hero-title">{isTrad ? '千字文 · 千機星圖' : '千字文 · 千机星图'}</h1>
            <p className="hero-desc">
              {t.heroDescLead} <strong>{t.heroDescUnique}</strong>{t.heroDescMid} <strong>{t.heroDescMerged}</strong>{t.heroDescTail}
            </p>
          </div>
          <div className="hero-cta-row">
            <button type="button" className="btn btn-primary" onClick={() => onSelectVerse(lastVerse.id)}>
              <BookOpen size={16} />
              {lastVerse.id > 1 ? t.continueVerse(lastVerse.id) : t.startFirst}
            </button>
            <button type="button" className="btn" onClick={() => onGoPractice('flash')}>
              <Sparkles size={16} />
              {t.todayReview(stats.due)}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onGoPractice('placement')}>
              {t.placementBtn}
            </button>
          </div>
        </div>

        <div className="hero-stats">
          <div className="stat-ring-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
              <span className="muted" style={{ fontSize: '0.8rem' }}>{t.progressTitle}</span>
              <span className="chip chip-gold">{t.streak(streakDays)}</span>
            </div>
            <div className="stat-big" style={{ marginTop: '0.3rem' }}>
              {stats.litVerses} <span>/ 250 {isTrad ? '句' : '句'}</span>
            </div>
            <div className="muted" style={{ fontSize: '0.8rem', marginTop: '0.1rem' }}>
              {t.litChars(stats.litChars)}
            </div>
            <div className="tier-bar" aria-label={isTrad ? '熟練度分佈進度條' : '熟练度分布进度条'}>
              <div style={{ width: `${(stats.counts[3] / 250) * 100}%`, background: 'var(--seal)' }} />
              <div style={{ width: `${(stats.counts[2] / 250) * 100}%`, background: 'var(--gold)' }} />
              <div style={{ width: `${(stats.counts[1] / 250) * 100}%`, background: 'var(--jade)' }} />
            </div>
            <div className="tier-legend">
              <span><i className="dot" style={{ background: 'var(--jade)' }} />{TIER_LABEL_I18N[scriptMode][1]}·{TIER_MEANING_I18N[scriptMode][1]} {stats.counts[1]}句</span>
              <span><i className="dot" style={{ background: 'var(--gold)' }} />{TIER_LABEL_I18N[scriptMode][2]}·{TIER_MEANING_I18N[scriptMode][2]} {stats.counts[2]}句</span>
              <span><i className="dot" style={{ background: 'var(--seal)' }} />{TIER_LABEL_I18N[scriptMode][3]}·{TIER_MEANING_I18N[scriptMode][3]} {stats.counts[3]}句</span>
              <span><i className="dot" style={{ background: 'var(--star-dim)' }} />{TIER_LABEL_I18N[scriptMode][0]}·{TIER_MEANING_I18N[scriptMode][0]} {stats.counts[0]}句</span>
            </div>
          </div>
        </div>
      </div>

      <CompanionPlayer
        verses={verses}
        scriptMode={scriptMode}
        phoneticMode={phoneticMode}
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
        completedCycleCount={props.completedCycleCount}
        sleepActive={props.sleepActive}
        sleepRemainingLabel={props.sleepRemainingLabel}
        ambienceLabel={props.ambienceLabel}
        onPlayPause={props.onRecitationPlayPause}
        onJumpVerse={props.onRecitationJumpVerse}
        onResetToStart={props.onRecitationResetToStart}
        onSeekMs={props.onRecitationSeekMs}
        onChangeRate={props.onRecitationChangeRate}
        onToggleFollowPause={props.onRecitationToggleFollow}
        onSetPref={props.onRecitationSetPref}
        onOpenStudy={onSelectVerse}
        onEnterFocus={props.onEnterFocus}
        onOpenSleepTimer={props.onOpenSleepTimer}
        onOpenAudioMixer={props.onOpenAudioMixer}
      />

      <div className="quick-strip">
        <div className="quick-box">
          <div className="quick-box-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <History size={13} />
              {t.recentTitle}
            </span>
            <span>{isTrad ? `上次停在 #${lastVerse.id}` : `上次停在 #${lastVerse.id}`}</span>
          </div>
          <div className="quick-pills">
            {recentVerses.length === 0 ? (
              <button type="button" className="chip" style={{ cursor: 'pointer' }} onClick={() => onSelectVerse(1)}>
                #1 {getVerseText(verses[0], scriptMode)}（{isTrad ? '從頭開始' : '从头开始'}）
              </button>
            ) : (
              recentVerses.map((v) => (
                <button key={v.id} type="button" className="chip" style={{ cursor: 'pointer' }} onClick={() => onSelectVerse(v.id)}>
                  #{v.id} {getVerseText(v, scriptMode)}
                </button>
              ))
            )}
          </div>
        </div>

        <div className="quick-box">
          <div className="quick-box-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <Bookmark size={13} />
              {t.bookmarksTitle(bookmarks.length)}
            </span>
            {bookmarks.length > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                style={{ padding: '0.1rem 0.45rem', fontSize: '0.72rem' }}
                onClick={() => setOnlyBookmarked((b) => !b)}
              >
                {onlyBookmarked ? (isTrad ? '顯示全部' : '显示全部') : (isTrad ? '只看收藏' : '只看收藏')}
              </button>
            )}
          </div>
          <div className="quick-pills">
            {bookmarkedVerses.length === 0 ? (
              <span className="muted" style={{ fontSize: '0.8rem' }}>
                {isTrad ? '在精讀頁點擊「收藏」，常看佳句會固定在這裡。' : '在精读页点击「收藏」，常看佳句会固定在这里。'}
              </span>
            ) : (
              bookmarkedVerses.map((v) => (
                <button key={v.id} type="button" className="chip chip-seal" style={{ cursor: 'pointer' }} onClick={() => onSelectVerse(v.id)}>
                  {getVerseText(v, scriptMode)}
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="filter-bar">
        <div style={{ position: 'relative', flex: 1, minWidth: 210 }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
          <input
            id="starmap-search"
            className="search-input"
            style={{ width: '100%', paddingLeft: 32 }}
            placeholder={t.searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <select className="select-input" value={chapterFilter} onChange={(e) => setChapterFilter(Number(e.target.value))} aria-label={isTrad ? '按篇章篩選' : '按篇章筛选'}>
          {chapters.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>

        <select
          className="select-input"
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as MasteryTier))}
          aria-label={isTrad ? '按熟練度篩選' : '按熟练度筛选'}
        >
          <option value="all">{t.allTiers}</option>
          <option value={0}>{TIER_LABEL_I18N[scriptMode][0]} · {TIER_MEANING_I18N[scriptMode][0]}</option>
          <option value={1}>{TIER_LABEL_I18N[scriptMode][1]} · {TIER_MEANING_I18N[scriptMode][1]}</option>
          <option value={2}>{TIER_LABEL_I18N[scriptMode][2]} · {TIER_MEANING_I18N[scriptMode][2]}</option>
          <option value={3}>{TIER_LABEL_I18N[scriptMode][3]} · {TIER_MEANING_I18N[scriptMode][3]}</option>
        </select>

        <select className="select-input" value={rhymeFilter} onChange={(e) => setRhymeFilter(e.target.value)} aria-label={isTrad ? '按韻轍篩選' : '按韵辙筛选'}>
          <option value="all">{t.allRhymes}</option>
          {rhymes.map((r) => (
            <option key={r.key} value={r.key}>{r.label}{isTrad ? '轍' : '辙'}</option>
          ))}
        </select>

        <button type="button" className={`btn btn-sm ${onlyMerged ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setOnlyMerged((v) => !v)}>
          <Layers size={14} />
          {t.mergedBtn}
        </button>

        <button type="button" className={`btn btn-sm ${onlyBookmarked ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setOnlyBookmarked((v) => !v)}>
          <Bookmark size={14} />
          {t.bookmarkBtn}
        </button>
      </div>

      {grouped.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <p className="muted">{isTrad ? '未找到符合條件的詩句，試試清空篩選條件。' : '未找到符合条件的诗句，试试清空筛选条件。'}</p>
        </div>
      ) : (
        grouped.map(([cid, group]) => {
          const isOpen = isFiltering || Boolean(openChapters[cid]);
          const litInChapter = group.items.filter((v) => calcTier(progress[v.id]) > 0).length;
          return (
            <div className="chapter-block" key={cid}>
              <button type="button" className="chapter-toggle" onClick={() => toggleChapter(cid)} aria-expanded={isOpen}>
                <h2>
                  {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                  {group.name}
                </h2>
                <span className="muted" style={{ fontSize: '0.82rem' }}>
                  {isTrad ? `已點亮 ${litInChapter}/${group.items.length} 句 · ${group.items.length * 4} 字` : `已点亮 ${litInChapter}/${group.items.length} 句 · ${group.items.length * 4} 字`}
                </span>
              </button>

              {isOpen && (
                <div className="verse-matrix">
                  {group.items.map((v) => {
                    const tier = calcTier(progress[v.id]);
                    const text = getVerseText(v, scriptMode);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        className={`verse-tile tier-${tier}`}
                        onClick={() => onSelectVerse(v.id)}
                        title={`#${v.id} · ${TIER_LABEL_I18N[scriptMode][tier]}`}
                      >
                        <span className="verse-tile-dot" aria-hidden="true" />
                        <span className="verse-tile-id">
                          #{String(v.id).padStart(3, '0')}
                          {v.mergedNotes.length > 0 && <span style={{ color: 'var(--gold)' }}>{isTrad ? '異' : '异'}</span>}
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
        <button type="button" className="back-to-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label={t.backToTop}>
          <ArrowUp size={15} />
          {t.backToTop}
        </button>
      )}
    </section>
  );
};
