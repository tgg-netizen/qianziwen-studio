import { useEffect, useMemo, useState } from 'react';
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
import type { AppState, TabKey, VerseCore, VerseRich } from './types';
import { applySm2Review, createEmptyProgress, type ReviewGrade } from './lib/sm2';
import { defaultState, loadState, mergeImportedState, saveState, touchStreak } from './lib/storage';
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

function getInitialVerseId(): number {
  if (typeof window === 'undefined') return 1;
  const match = window.location.hash.match(/verse=(\d+)/);
  if (match) {
    const n = Number(match[1]);
    if (n >= 1 && n <= 250) return n;
  }
  return 1;
}

export function App() {
  const [state, setState] = useState<AppState>(() => touchStreak(loadState()));
  const [tab, setTab] = useState<TabKey>('map');
  const [verseId, setVerseId] = useState<number>(getInitialVerseId);
  const [charPos, setCharPos] = useState(0);
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('flash');
  const [showBackup, setShowBackup] = useState(false);
  const [richMap, setRichMap] = useState<Record<string, VerseRich>>({});

  // Lazy-load rich annotations to keep first paint ultra-fast
  useEffect(() => {
    import('./data/verses.rich.json').then((mod) => {
      setRichMap((mod.default || mod) as Record<string, VerseRich>);
    });
  }, []);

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

  const handleSelectVerse = (id: number) => {
    setVerseId(id);
    setCharPos(0);
    setTab('study');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    setState((prev) => ({
      ...prev,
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
              className="icon-btn"
              onClick={() => setShowBackup(true)}
              aria-label="备份与站点信息"
              title="数据备份与双域名信息"
            >
              <Database size={15} />
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        {tab === 'map' && (
          <StarMapView
            verses={VERSES}
            progress={state.progress}
            scriptMode={state.scriptMode}
            streakDays={state.streakDays}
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
            onChangeVerse={(id) => {
              setVerseId(id);
              setCharPos(0);
            }}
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
            onSelectCharPos={setCharPos}
            onPracticeComplete={handleBrushComplete}
          />
        )}

        {tab === 'practice' && (
          <PracticeView
            key={practiceMode}
            verses={VERSES}
            richMap={richMap}
            progress={state.progress}
            scriptMode={state.scriptMode}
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
          <span>《千字文·千机星图》 · 繁体 1,000 字零重复校验通过</span>
          <span>
            双域名部署：
            <a href="https://1000w.ccwu.cc" target="_blank" rel="noreferrer">1000w.ccwu.cc</a>
            {' · '}
            <a href="https://8848.devs.li" target="_blank" rel="noreferrer">8848.devs.li</a>
          </span>
        </div>
      </footer>

      {showBackup && (
        <BackupModal
          state={state}
          onImport={(incoming) => setState((prev) => mergeImportedState(prev, incoming))}
          onReset={() => setState(defaultState())}
          onClose={() => setShowBackup(false)}
        />
      )}
    </div>
  );
}

export default App;
