import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  BookOpen,
  PenTool,
  Layers,
  Stamp,
  Sun,
  Moon,
  Database,
} from 'lucide-react';
import versesCoreRaw from './data/verses.core.json';
import type {
  AppState,
  CalligraphyFontKey,
  RecitationAutoPref,
  RecitationManifest,
  TabKey,
  VerseCore,
  VerseRich,
} from './types';
import { applySm2Review, createEmptyProgress, type ReviewGrade } from './lib/sm2';
import {
  defaultState,
  loadState,
  mergeImportedState,
  saveState,
  todayStr,
  touchStreak,
} from './lib/storage';
import { findCueByTime, loadRecitationManifest } from './lib/recitation';
import { StarMapView } from './components/StarMapView';
import { StudyView } from './components/StudyView';
import { BrushBoard } from './components/BrushBoard';
import { PracticeView, type PracticeMode } from './components/PracticeView';
import { ApplyView } from './components/ApplyView';
import { BackupModal } from './components/BackupModal';

const VERSES = versesCoreRaw as VerseCore[];

const NAV_ITEMS: { key: TabKey; label: string; icon: typeof Compass }[] = [
  { key: 'map', label: '星图', icon: Compass },
  { key: 'study', label: '精读', icon: BookOpen },
  { key: 'ink', label: '临摹', icon: PenTool },
  { key: 'practice', label: '训练', icon: Layers },
  { key: 'apply', label: '化用', icon: Stamp },
];

function getInitialVerseId(fallback: number): number {
  if (typeof window === 'undefined') return fallback;
  const match = window.location.hash.match(/verse=(\d+)/);
  if (match) {
    const n = Number(match[1]);
    if (n >= 1 && n <= 250) return n;
  }
  return fallback;
}

export function App() {
  const [state, setState] = useState<AppState>(() => touchStreak(loadState()));
  const [tab, setTab] = useState<TabKey>('map');
  const [verseId, setVerseId] = useState<number>(() => getInitialVerseId(loadState().lastVerseId || 1));
  const [charPos, setCharPos] = useState(0);
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('flash');
  const [showBackup, setShowBackup] = useState(false);
  const [richMap, setRichMap] = useState<Record<string, VerseRich>>({});

  // Shared full-text recitation player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const followPauseTimerRef = useRef<number | null>(null);
  const lastCueVerseRef = useRef<number>(1);
  const followReadRef = useRef<boolean>(state.followReadPause);
  const tabRef = useRef<TabKey>(tab);
  const attemptedAutoPlayRef = useRef(false);

  const [manifest, setManifest] = useState<RecitationManifest | null>(null);
  const [recPlaying, setRecPlaying] = useState(false);
  const [recPausedForRepeat, setRecPausedForRepeat] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [recTimeMs, setRecTimeMs] = useState(0);
  const [recVerseId, setRecVerseId] = useState<number>(() => loadState().lastVerseId || 1);
  const [recCharPos, setRecCharPos] = useState(-1);

  useEffect(() => {
    followReadRef.current = state.followReadPause;
  }, [state.followReadPause]);

  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);

  // Lazy-load rich annotations & recitation cue manifest
  useEffect(() => {
    import('./data/verses.rich.json').then((mod) => {
      setRichMap((mod.default || mod) as Record<string, VerseRich>);
    });
    loadRecitationManifest().then((m) => {
      if (m) setManifest(m);
    });
  }, []);

  // Apply playback rate when changed
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = state.recitationRate;
    }
  }, [state.recitationRate]);

  // Initialize hidden <audio> element once manifest loads
  useEffect(() => {
    if (!manifest) return;
    const audio = new Audio(manifest.audioUrl);
    audio.preload = 'metadata';
    audio.playbackRate = state.recitationRate;
    audioRef.current = audio;

    let rafId = 0;
    const syncFrame = () => {
      if (!audio.paused) {
        const ms = audio.currentTime * 1000;
        setRecTimeMs(ms);
        const hit = findCueByTime(manifest.cues, ms);
        if (hit) {
          // Optional follow-read pause when advancing to a new verse
          if (
            followReadRef.current &&
            hit.verseId !== lastCueVerseRef.current &&
            hit.verseId > lastCueVerseRef.current &&
            !audio.paused
          ) {
            const targetStart = hit.cue.startMs;
            lastCueVerseRef.current = hit.verseId;
            audio.pause();
            setRecPausedForRepeat(true);
            followPauseTimerRef.current = window.setTimeout(() => {
              setRecPausedForRepeat(false);
              audio.currentTime = targetStart / 1000;
              audio.play().catch(() => setAutoplayBlocked(true));
            }, 1500);
          } else {
            lastCueVerseRef.current = hit.verseId;
            setRecVerseId(hit.verseId);
            setRecCharPos(hit.charPos);
            // Auto-flip active verse in Study view during full recitation
            if (tabRef.current === 'study') {
              setVerseId(hit.verseId);
            }
          }
        }
        rafId = requestAnimationFrame(syncFrame);
      }
    };

    const onPlay = () => {
      setRecPlaying(true);
      setAutoplayBlocked(false);
      rafId = requestAnimationFrame(syncFrame);
    };
    const onPause = () => {
      setRecPlaying(false);
      cancelAnimationFrame(rafId);
    };
    const onEnded = () => {
      setRecPlaying(false);
      setRecCharPos(-1);
      cancelAnimationFrame(rafId);
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);

    // Attempt autoplay if user previously opted in ("always")
    if (state.recitationPref === 'always' && !attemptedAutoPlayRef.current) {
      attemptedAutoPlayRef.current = true;
      const startVerse = state.lastVerseId || 1;
      const cue = manifest.cues[startVerse - 1];
      if (cue) {
        audio.currentTime = cue.startMs / 1000;
        lastCueVerseRef.current = startVerse;
      }
      audio
        .play()
        .then(() => setAutoplayBlocked(false))
        .catch(() => setAutoplayBlocked(true));
    }

    return () => {
      cancelAnimationFrame(rafId);
      if (followPauseTimerRef.current) window.clearTimeout(followPauseTimerRef.current);
      audio.pause();
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manifest]);

  // Apply theme attribute & persist state
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', state.theme === 'night' ? '#0c1320' : '#f6f1e6');
    }
    saveState(state);
  }, [state]);

  // Keep hash synced for deep linking
  useEffect(() => {
    if (tab === 'study' || tab === 'ink' || tab === 'apply') {
      window.history.replaceState(null, '', `#/?verse=${verseId}`);
    }
  }, [tab, verseId]);

  const activeVerse = useMemo(() => VERSES[verseId - 1] || VERSES[0], [verseId]);
  const activeRich: VerseRich = richMap[String(activeVerse.id)] || {
    translation: '正在加载详注…',
    allusion: null,
    idioms: [],
    modernUsage: '',
    scene: '修身',
  };

  const clearFollowPause = () => {
    if (followPauseTimerRef.current) {
      window.clearTimeout(followPauseTimerRef.current);
      followPauseTimerRef.current = null;
    }
    setRecPausedForRepeat(false);
  };

  const jumpToRecitationVerse = (id: number, autoPlay = false) => {
    clearFollowPause();
    const audio = audioRef.current;
    const cue = manifest?.cues[id - 1];
    lastCueVerseRef.current = id;
    setRecVerseId(id);
    setRecCharPos(0);
    if (audio && cue) {
      audio.currentTime = cue.startMs / 1000;
      setRecTimeMs(cue.startMs);
      if (autoPlay || recPlaying) {
        audio.play().catch(() => setAutoplayBlocked(true));
      }
    }
  };

  const handleRecitationPlayPause = () => {
    clearFollowPause();
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
    } else {
      audio
        .play()
        .then(() => setAutoplayBlocked(false))
        .catch(() => setAutoplayBlocked(true));
    }
  };

  const handleToggleRecitationForVerse = (id: number) => {
    if (recPlaying && recVerseId === id) {
      handleRecitationPlayPause();
    } else {
      jumpToRecitationVerse(id, true);
    }
  };

  const handleSeekMs = (ms: number) => {
    clearFollowPause();
    const audio = audioRef.current;
    if (!audio || !manifest) return;
    audio.currentTime = ms / 1000;
    setRecTimeMs(ms);
    const hit = findCueByTime(manifest.cues, ms);
    if (hit) {
      lastCueVerseRef.current = hit.verseId;
      setRecVerseId(hit.verseId);
      setRecCharPos(hit.charPos);
    }
  };

  const recordRecent = (id: number) => {
    setState((prev) => ({
      ...prev,
      lastVerseId: id,
      recentVerseIds: [id, ...prev.recentVerseIds.filter((x) => x !== id)].slice(0, 8),
    }));
  };

  const handleSelectVerse = (id: number) => {
    setVerseId(id);
    setCharPos(0);
    recordRecent(id);
    setTab('study');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleBookmark = (id: number) => {
    setState((prev) => {
      const exists = prev.bookmarks.includes(id);
      return {
        ...prev,
        bookmarks: exists ? prev.bookmarks.filter((b) => b !== id) : [id, ...prev.bookmarks],
      };
    });
  };

  const handleMarkL1Done = (id: number) => {
    setState((prev) => {
      const cur = prev.progress[id] || createEmptyProgress();
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [id]: {
            ...cur,
            l1Done: true,
            readCount: cur.readCount + 1,
            updatedAt: Date.now(),
          },
        },
      };
    });
  };

  const handleBrushComplete = (id: number) => {
    setState((prev) => {
      const cur = prev.progress[id] || createEmptyProgress();
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [id]: {
            ...cur,
            l1Done: true,
            writtenCount: cur.writtenCount + 1,
            updatedAt: Date.now(),
          },
        },
      };
    });
  };

  const handleGrade = (id: number, grade: ReviewGrade) => {
    const today = todayStr();
    setState((prev) => ({
      ...prev,
      todayReviewedDate: today,
      todayReviewedCount: prev.todayReviewedDate === today ? prev.todayReviewedCount + 1 : 1,
      progress: {
        ...prev.progress,
        [id]: applySm2Review(prev.progress[id], grade),
      },
    }));
  };

  const handlePlacementDone = (knownIds: number[]) => {
    setState((prev) => {
      const next = { ...prev.progress };
      for (const id of knownIds) {
        next[id] = applySm2Review(next[id], 4);
        next[id] = applySm2Review(next[id], 3);
      }
      return { ...prev, placementDone: true, progress: next };
    });
  };

  const handleSaveSentence = (id: number, sentence: string) => {
    setState((prev) => {
      const cur = prev.progress[id] || createEmptyProgress();
      const updated = {
        ...cur,
        l1Done: true,
        reps: Math.max(1, cur.reps),
        scenarioPassed: true,
        userSentence: sentence,
        updatedAt: Date.now(),
      };
      const entry = {
        id: `${id}-${Date.now()}`,
        verseId: id,
        sentence,
        createdAt: Date.now(),
      };
      return {
        ...prev,
        progress: { ...prev.progress, [id]: updated },
        notebook: [entry, ...prev.notebook],
      };
    });
  };

  const handleDeleteNote = (noteId: string) => {
    setState((prev) => ({
      ...prev,
      notebook: prev.notebook.filter((n) => n.id !== noteId),
    }));
  };

  const handleChangeFont = (key: CalligraphyFontKey, customName?: string) => {
    setState((prev) => ({
      ...prev,
      fontKey: key,
      customFontName: customName ?? prev.customFontName,
    }));
  };

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="top-nav-inner">
          <button type="button" className="brand" onClick={() => setTab('map')}>
            <span className="seal-mark" aria-hidden="true">千</span>
            <span>
              <div className="brand-title">千字文·千机星图</div>
              <div className="brand-sub">二百五十句 · 一千不重字</div>
            </span>
          </button>

          <nav className="nav-tabs" aria-label="主导航">
            {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                className={`nav-tab ${tab === key ? 'active' : ''}`}
                onClick={() => setTab(key)}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  scriptMode: prev.scriptMode === 'simp' ? 'trad' : 'simp',
                }))
              }
              title={state.scriptMode === 'simp' ? '当前简体为主，点击切换繁体原貌' : '当前繁体原貌，点击切换简体为主'}
            >
              {state.scriptMode === 'simp' ? '简' : '繁'}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  theme: prev.theme === 'paper' ? 'night' : 'paper',
                }))
              }
              aria-label="切换宣纸/星夜主题"
              title={state.theme === 'paper' ? '切换到星夜模式' : '切换到宣纸模式'}
            >
              {state.theme === 'paper' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
            <button
              type="button"
              className="icon-btn nav-label-btn"
              onClick={() => setShowBackup(true)}
              aria-label="数据备份与关于"
              title="数据备份、朗读偏好与关于"
            >
              <Database size={14} />
              <span>数据</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        {tab === 'map' && (
          <StarMapView
            verses={VERSES}
            progress={state.progress}
            bookmarks={state.bookmarks}
            recentVerseIds={state.recentVerseIds}
            lastVerseId={state.lastVerseId}
            scriptMode={state.scriptMode}
            streakDays={state.streakDays}
            recitationPlaying={recPlaying}
            recitationPausedForRepeat={recPausedForRepeat}
            recitationAutoplayBlocked={autoplayBlocked}
            recitationVerseId={recVerseId}
            recitationCharPos={recCharPos}
            recitationTimeMs={recTimeMs}
            recitationTotalMs={manifest?.totalDurationMs || 351600}
            recitationRate={state.recitationRate}
            followReadPause={state.followReadPause}
            recitationPref={state.recitationPref}
            voiceLabel={manifest?.voiceLabel || '云扬（Neural TTS）'}
            onRecitationPlayPause={handleRecitationPlayPause}
            onRecitationJumpVerse={(id) => jumpToRecitationVerse(id)}
            onRecitationSeekMs={handleSeekMs}
            onRecitationChangeRate={(r) => setState((prev) => ({ ...prev, recitationRate: r }))}
            onRecitationToggleFollow={() => setState((prev) => ({ ...prev, followReadPause: !prev.followReadPause }))}
            onRecitationSetPref={(pref: RecitationAutoPref) => setState((prev) => ({ ...prev, recitationPref: pref }))}
            onSelectVerse={handleSelectVerse}
            onGoPractice={(mode = 'flash') => {
              setPracticeMode(mode);
              setTab('practice');
            }}
          />
        )}

        {tab === 'study' && (
          <StudyView
            key={activeVerse.id}
            verse={activeVerse}
            rich={activeRich}
            progress={state.progress[activeVerse.id]}
            scriptMode={state.scriptMode}
            theme={state.theme}
            totalVerses={VERSES.length}
            isBookmarked={state.bookmarks.includes(activeVerse.id)}
            recitationPlaying={recPlaying}
            recitationVerseId={recVerseId}
            recitationCharPos={recCharPos}
            recitationRate={state.recitationRate}
            followReadPause={state.followReadPause}
            onToggleRecitationForVerse={handleToggleRecitationForVerse}
            onChangeRecitationRate={(r) => setState((prev) => ({ ...prev, recitationRate: r }))}
            onToggleFollowPause={() => setState((prev) => ({ ...prev, followReadPause: !prev.followReadPause }))}
            onChangeVerse={(id) => {
              setVerseId(id);
              setCharPos(0);
              recordRecent(id);
            }}
            onToggleBookmark={handleToggleBookmark}
            onMarkL1Done={handleMarkL1Done}
            onOpenBrush={(pos) => {
              setCharPos(pos);
              setTab('ink');
            }}
            onGoApply={(id) => {
              setVerseId(id);
              setTab('apply');
            }}
          />
        )}

        {tab === 'ink' && (
          <BrushBoard
            verse={activeVerse}
            charPos={charPos}
            scriptMode={state.scriptMode}
            theme={state.theme}
            fontKey={state.fontKey}
            customFontName={state.customFontName}
            totalVerses={VERSES.length}
            onChangeFont={handleChangeFont}
            onSelectCharPos={setCharPos}
            onPracticeComplete={handleBrushComplete}
            onChangeVerse={(id) => {
              setVerseId(id);
              recordRecent(id);
            }}
          />
        )}

        {tab === 'practice' && (
          <PracticeView
            key={practiceMode}
            verses={VERSES}
            richMap={richMap}
            progress={state.progress}
            scriptMode={state.scriptMode}
            todayReviewedCount={state.todayReviewedCount}
            initialMode={practiceMode}
            onGrade={handleGrade}
            onPlacementDone={handlePlacementDone}
            onSelectVerse={handleSelectVerse}
          />
        )}

        {tab === 'apply' && (
          <ApplyView
            verses={VERSES}
            richMap={richMap}
            progress={state.progress}
            notebook={state.notebook}
            scriptMode={state.scriptMode}
            theme={state.theme}
            focusVerseId={verseId}
            onSaveSentence={handleSaveSentence}
            onDeleteNote={handleDeleteNote}
            onSelectVerse={handleSelectVerse}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>《千字文·千机星图》 · 沉浸式交互学习</span>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            style={{ padding: '0.18rem 0.6rem', fontSize: '0.78rem' }}
            onClick={() => setShowBackup(true)}
          >
            备份与关于
          </button>
        </div>
      </footer>

      {showBackup && (
        <BackupModal
          state={state}
          onImport={(incoming) => setState((prev) => mergeImportedState(prev, incoming))}
          onChangeRecitationPref={(pref) => setState((prev) => ({ ...prev, recitationPref: pref }))}
          onReset={() => setState(defaultState())}
          onClose={() => setShowBackup(false)}
        />
      )}
    </div>
  );
}

export default App;
