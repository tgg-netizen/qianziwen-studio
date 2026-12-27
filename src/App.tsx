import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  AmbienceId,
  AppState,
  ByokTtsConfig,
  CalligraphyFontKey,
  FocusLayout,
  PhoneticMode,
  RecitationAutoPref,
  RecitationManifest,
  SleepTimerMode,
  TabKey,
  VerseCore,
  VerseRich,
  VoicesManifest,
} from './types';
import { applySm2Review, createEmptyProgress, type ReviewGrade } from './lib/sm2';
import {
  defaultState,
  isFirstVisit,
  loadState,
  mergeImportedState,
  saveState,
  todayStr,
  touchStreak,
} from './lib/storage';
import { createDualSleepTimer } from './lib/sleepTimer';
import {
  findCueByTime,
  formatTimeMs,
  loadVoiceCues,
  loadVoicesManifest,
} from './lib/recitation';
import { AMBIENCE_PRESETS, ambienceEngine } from './lib/ambience';
import { UI } from './lib/i18n';
import { StarMapView } from './components/StarMapView';
import { StudyView } from './components/StudyView';
import { BrushBoard } from './components/BrushBoard';
import { PracticeView, type PracticeMode } from './components/PracticeView';
import { ApplyView } from './components/ApplyView';
import { BackupModal } from './components/BackupModal';
import { FocusOverlay } from './components/FocusOverlay';
import { SleepTimerPopover } from './components/SleepTimerPopover';
import { AudioMixerModal } from './components/AudioMixerModal';

const VERSES = versesCoreRaw as VerseCore[];

function getInitialVerseId(fallback: number): number {
  if (typeof window === 'undefined') return fallback;
  const match = window.location.hash.match(/verse=(\d+)/);
  if (match) {
    const n = Number(match[1]);
    if (n >= 1 && n <= 250) return n;
  }
  return fallback;
}

const FADE_OUT_MS = 8000;

export function App() {
  const [firstVisitFlag] = useState<boolean>(() => isFirstVisit());
  const [state, setState] = useState<AppState>(() => touchStreak(loadState()));
  const [tab, setTab] = useState<TabKey>('map');
  const [verseId, setVerseId] = useState<number>(() => getInitialVerseId(loadState().lastVerseId || 1));
  const [charPos, setCharPos] = useState(0);
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('flash');
  const [showBackup, setShowBackup] = useState(false);
  const [focusOpen, setFocusOpen] = useState<boolean>(() => firstVisitFlag);
  const [focusAutoOpened, setFocusAutoOpened] = useState<boolean>(() => firstVisitFlag);
  const [showSleepModal, setShowSleepModal] = useState(false);
  const [showAudioMixer, setShowAudioMixer] = useState(false);
  const [sleepTimer, setSleepTimer] = useState<SleepTimerMode>(() =>
    firstVisitFlag ? createDualSleepTimer(30, '23:30') : { kind: 'off' }
  );
  const [sleepRemainingLabel, setSleepRemainingLabel] = useState<string | null>(() => {
    if (!firstVisitFlag) return null;
    const t0 = createDualSleepTimer(30, '23:30');
    return formatTimeMs(t0.endAt - Date.now());
  });
  const [sleepToast, setSleepToast] = useState<string | null>(null);
  const [richMapSimp, setRichMapSimp] = useState<Record<string, VerseRich>>({});
  const [richMapTrad, setRichMapTrad] = useState<Record<string, VerseRich>>({});

  // Multi-voice audio state
  const [voicesManifest, setVoicesManifest] = useState<VoicesManifest | null>(null);
  const [manifest, setManifest] = useState<RecitationManifest | null>(null);
  const [recPlaying, setRecPlaying] = useState(false);
  const [recPausedForRepeat, setRecPausedForRepeat] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [recTimeMs, setRecTimeMs] = useState<number>(() => loadState().lastRecitationTimeMs || 0);
  const [recVerseId, setRecVerseId] = useState<number>(() => loadState().lastRecitationVerseId || 1);
  const [recCharPos, setRecCharPos] = useState(-1);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const followPauseTimerRef = useRef<number | null>(null);
  const lastCueVerseRef = useRef<number>(state.lastRecitationVerseId || 1);
  const lastPersistRef = useRef<number>(0);
  const pendingVoiceSwitchRef = useRef<{ verseId: number; autoPlay: boolean } | null>(null);
  const followReadRef = useRef<boolean>(state.followReadPause);
  const tabRef = useRef<TabKey>(tab);
  const sleepTimerRef = useRef<SleepTimerMode>(sleepTimer);
  const scriptModeRef = useRef(state.scriptMode);
  const voiceVolRef = useRef(state.voiceVolume);
  const attemptedAutoPlayRef = useRef(false);

  const t = UI[state.scriptMode];
  const isTrad = state.scriptMode === 'trad';
  const richMap = isTrad && Object.keys(richMapTrad).length > 0 ? richMapTrad : richMapSimp;

  const activeVoiceEntry = useMemo(() => {
    if (!voicesManifest?.voices.length) return null;
    return voicesManifest.voices.find((v) => v.id === state.voiceId) || voicesManifest.voices[0];
  }, [voicesManifest, state.voiceId]);

  const ambienceLabel = useMemo(() => {
    if (state.ambienceId === 'off') return null;
    return AMBIENCE_PRESETS.find((p) => p.id === state.ambienceId)?.label[state.scriptMode] || null;
  }, [state.ambienceId, state.scriptMode]);

  useEffect(() => { followReadRef.current = state.followReadPause; }, [state.followReadPause]);
  useEffect(() => { tabRef.current = tab; }, [tab]);
  useEffect(() => { sleepTimerRef.current = sleepTimer; }, [sleepTimer]);
  useEffect(() => { scriptModeRef.current = state.scriptMode; }, [state.scriptMode]);
  useEffect(() => {
    voiceVolRef.current = state.voiceVolume;
    if (audioRef.current) audioRef.current.volume = state.voiceVolume;
  }, [state.voiceVolume]);

  useEffect(() => {
    ambienceEngine.setVolume(state.ambienceVolume);
  }, [state.ambienceVolume]);

  const showToast = useCallback((msg: string) => {
    setSleepToast(msg);
    window.setTimeout(() => setSleepToast((cur) => (cur === msg ? null : cur)), 3800);
  }, []);

  const persistResumeNow = useCallback((vId: number, ms: number) => {
    lastPersistRef.current = Date.now();
    setState((prev) => ({
      ...prev,
      lastRecitationVerseId: vId,
      lastRecitationTimeMs: Math.max(0, Math.round(ms)),
      lastRecitationUpdatedAt: Date.now(),
    }));
  }, []);

  // Lazy-load rich annotations & voices manifest
  useEffect(() => {
    import('./data/verses.rich.json').then((mod) => {
      setRichMapSimp((mod.default || mod) as Record<string, VerseRich>);
    });
    import('./data/verses.rich.trad.json').then((mod) => {
      setRichMapTrad((mod.default || mod) as Record<string, VerseRich>);
    });
    loadVoicesManifest().then((vm) => {
      if (vm) setVoicesManifest(vm);
    });
  }, []);

  // Load selected voice pack cues (lazy-loaded on voice switch!)
  useEffect(() => {
    if (!activeVoiceEntry) return;
    let cancelled = false;
    loadVoiceCues(activeVoiceEntry.cuesUrl).then((m) => {
      if (!cancelled && m) setManifest(m);
    });
    return () => {
      cancelled = true;
    };
  }, [activeVoiceEntry]);

  // Apply playback rate when changed
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = state.recitationRate;
  }, [state.recitationRate]);

  // Stop both voice AND ambience cleanly when sleep timer triggers
  const stopForSleepTimer = useCallback(
    (vId: number, ms: number) => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.volume = voiceVolRef.current;
      }
      ambienceEngine.stop();
      setState((prev) => ({ ...prev, ambienceId: 'off' }));
      setSleepTimer({ kind: 'off' });
      setSleepRemainingLabel(null);
      persistResumeNow(vId, ms);
      showToast(
        scriptModeRef.current === 'trad'
          ? `定時已到，已停止人聲與背景音並儲存至第 ${vId} 句，祝好夢`
          : `定时已到，已停止人声与背景音并保存至第 ${vId} 句，祝好梦`
      );
    },
    [persistResumeNow, showToast]
  );

  // Absolute-timestamp sleep timer checker + synchronized 8s fade-out (voice + ambience)
  useEffect(() => {
    if (sleepTimer.kind === 'off' || sleepTimer.kind === 'verse' || sleepTimer.kind === 'chapter') {
      return;
    }
    const id = window.setInterval(() => {
      const rem = sleepTimer.endAt - Date.now();
      const audio = audioRef.current;
      if (rem <= 0) {
        const curMs = audio ? audio.currentTime * 1000 : recTimeMs;
        stopForSleepTimer(lastCueVerseRef.current, curMs);
        return;
      }
      if (rem <= FADE_OUT_MS) {
        const m = Math.max(0.01, rem / FADE_OUT_MS);
        if (audio && !audio.paused) audio.volume = voiceVolRef.current * m;
        ambienceEngine.setFadeMultiplier(m);
      } else {
        if (audio) audio.volume = voiceVolRef.current;
        ambienceEngine.setFadeMultiplier(1);
      }
      setSleepRemainingLabel(formatTimeMs(rem));
    }, 500);
    return () => {
      window.clearInterval(id);
      if (audioRef.current) audioRef.current.volume = voiceVolRef.current;
      ambienceEngine.setFadeMultiplier(1);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleepTimer, stopForSleepTimer]);

  // Initialize shared <audio> element whenever manifest (selected voice pack) changes
  useEffect(() => {
    if (!manifest) return;
    const audio = new Audio(manifest.audioUrl);
    audio.preload = 'metadata';
    audio.playbackRate = state.recitationRate;
    audio.volume = voiceVolRef.current;
    audioRef.current = audio;

    const pending = pendingVoiceSwitchRef.current;
    pendingVoiceSwitchRef.current = null;
    const targetVerseId = pending ? pending.verseId : state.lastRecitationVerseId || 1;
    const targetCue = manifest.cues[targetVerseId - 1];
    const initialResumeMs = pending ? (targetCue ? targetCue.startMs : 0) : state.lastRecitationTimeMs || 0;

    const seekToSaved = () => {
      if (initialResumeMs > 0 && initialResumeMs < (audio.duration * 1000 - 1000 || manifest.totalDurationMs)) {
        try { audio.currentTime = initialResumeMs / 1000; } catch {}
      }
    };
    audio.addEventListener('loadedmetadata', seekToSaved, { once: true });

    let rafId = 0;
    const syncFrame = () => {
      if (!audio.paused) {
        const ms = audio.currentTime * 1000;
        setRecTimeMs(ms);
        const hit = findCueByTime(manifest.cues, ms);
        if (hit) {
          const prevV = lastCueVerseRef.current;
          const curTimer = sleepTimerRef.current;
          if (curTimer.kind === 'verse' && hit.verseId > curTimer.targetVerseId) {
            stopForSleepTimer(hit.verseId, hit.cue.startMs);
            return;
          }
          if (curTimer.kind === 'chapter') {
            const curChapter = VERSES[hit.verseId - 1]?.chapterId;
            if (curChapter && curChapter > curTimer.targetChapterId) {
              stopForSleepTimer(hit.verseId, hit.cue.startMs);
              return;
            }
          }
          if (followReadRef.current && hit.verseId !== prevV && hit.verseId > prevV) {
            const targetStart = hit.cue.startMs;
            lastCueVerseRef.current = hit.verseId;
            audio.pause();
            setRecPausedForRepeat(true);
            persistResumeNow(hit.verseId, targetStart);
            followPauseTimerRef.current = window.setTimeout(() => {
              setRecPausedForRepeat(false);
              audio.currentTime = targetStart / 1000;
              audio.play().catch(() => setAutoplayBlocked(true));
            }, 1500);
          } else {
            lastCueVerseRef.current = hit.verseId;
            setRecVerseId(hit.verseId);
            setRecCharPos(hit.charPos);
            if (tabRef.current === 'study') setVerseId(hit.verseId);
            if (Date.now() - lastPersistRef.current > 2000) persistResumeNow(hit.verseId, ms);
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
      persistResumeNow(lastCueVerseRef.current, audio.currentTime * 1000);
    };
    const onEnded = () => {
      setRecPlaying(false);
      setRecCharPos(-1);
      cancelAnimationFrame(rafId);
      lastCueVerseRef.current = 1;
      setRecVerseId(1);
      setRecTimeMs(0);
      setState((prev) => ({
        ...prev,
        completedCycleCount: (prev.completedCycleCount || 0) + 1,
        lastRecitationVerseId: 1,
        lastRecitationTimeMs: 0,
        lastRecitationUpdatedAt: Date.now(),
      }));
      showToast(scriptModeRef.current === 'trad' ? '恭賀！已完成一遍全篇通讀' : '恭喜！已完成一遍全篇通读');
    };

    const flushOnHide = () => persistResumeNow(lastCueVerseRef.current, audio.currentTime * 1000);
    const onVisChange = () => { if (document.visibilityState === 'hidden') flushOnHide(); };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    document.addEventListener('visibilitychange', onVisChange);
    window.addEventListener('pagehide', flushOnHide);

    if (pending) {
      if (pending.autoPlay) {
        audio.play().then(() => setAutoplayBlocked(false)).catch(() => setAutoplayBlocked(true));
      }
    } else if (state.recitationPref === 'always' && !attemptedAutoPlayRef.current) {
      attemptedAutoPlayRef.current = true;
      audio.play().then(() => setAutoplayBlocked(false)).catch(() => setAutoplayBlocked(true));
    }

    return () => {
      cancelAnimationFrame(rafId);
      if (followPauseTimerRef.current) window.clearTimeout(followPauseTimerRef.current);
      audio.pause();
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('pagehide', flushOnHide);
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manifest]);

  // Apply theme, HTML lang, document title & persist state
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('lang', state.scriptMode === 'trad' ? 'zh-Hant' : 'zh-CN');
    document.title = state.scriptMode === 'trad' ? '千字文·千機星圖 — 沉浸式互動學習' : '千字文·千机星图 — 沉浸式交互学习';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', state.theme === 'night' ? '#0c1320' : '#f6f1e6');
    saveState(state);
  }, [state]);

  useEffect(() => {
    if (tab === 'study' || tab === 'ink' || tab === 'apply') {
      window.history.replaceState(null, '', `#/?verse=${verseId}`);
    }
  }, [tab, verseId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (e.key.toLowerCase() === 'f' && !focusOpen && !showBackup && !showSleepModal && !showAudioMixer) {
        setFocusOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusOpen, showBackup, showSleepModal, showAudioMixer]);

  // Cleanup ambience on unmount
  useEffect(() => () => ambienceEngine.stop(), []);

  // Unlock default background ambience (e.g., guqin) on the first user gesture
  useEffect(() => {
    if (state.ambienceId === 'off') return;
    const wake = () => {
      ambienceEngine.start(state.ambienceId, state.ambienceVolume);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('keydown', wake);
    return () => {
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
  }, [state.ambienceId, state.ambienceVolume]);

  const activeVerse = useMemo(() => VERSES[verseId - 1] || VERSES[0], [verseId]);
  const activeRich: VerseRich = richMap[String(activeVerse.id)] || {
    translation: isTrad ? '正在載入詳註…' : '正在加载详注…',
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
    const nextMs = cue ? cue.startMs : 0;
    if (audio && cue) {
      audio.currentTime = nextMs / 1000;
      setRecTimeMs(nextMs);
      persistResumeNow(id, nextMs);
      if (autoPlay || recPlaying) {
        audio.play().catch(() => setAutoplayBlocked(true));
      }
    }
  };

  const handleSelectVoice = (voiceId: string) => {
    if (voiceId === state.voiceId) return;
    pendingVoiceSwitchRef.current = { verseId: lastCueVerseRef.current, autoPlay: recPlaying };
    setState((prev) => ({ ...prev, voiceId }));
    const chosen = voicesManifest?.voices.find((v) => v.id === voiceId);
    if (chosen) showToast(isTrad ? `已切換至：${chosen.label.trad}` : `已切换至：${chosen.label.simp}`);
  };

  const handleSelectAmbience = (id: AmbienceId) => {
    setState((prev) => ({ ...prev, ambienceId: id }));
    ambienceEngine.start(id, state.ambienceVolume);
  };

  const handleFlagPronunciation = (v: VerseCore) => {
    setState((prev) => {
      if (prev.pronunciationIssues.some((x) => x.verseId === v.id && x.voiceId === prev.voiceId)) {
        return prev;
      }
      return {
        ...prev,
        pronunciationIssues: [
          {
            verseId: v.id,
            text: v.text,
            note: '读音或高亮对齐待核校',
            voiceId: prev.voiceId,
            createdAt: Date.now(),
          },
          ...prev.pronunciationIssues,
        ],
      };
    });
    showToast(
      isTrad
        ? `已標記第 ${v.id} 句，可在「音色/背景 → 勘誤」複製`
        : `已标记第 ${v.id} 句，可在「音色/背景 → 勘误」复制`
    );
  };

  const handleResetRecitationToStart = () => {
    jumpToRecitationVerse(1, false);
    showToast('已回到第 1 句');
  };

  const handleRecitationPlayPause = () => {
    clearFollowPause();
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
    } else {
      audio.volume = voiceVolRef.current;
      audio.play().then(() => setAutoplayBlocked(false)).catch(() => setAutoplayBlocked(true));
    }
  };

  const handleToggleRecitationForVerse = (id: number) => {
    if (recPlaying && recVerseId === id) handleRecitationPlayPause();
    else jumpToRecitationVerse(id, true);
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
      persistResumeNow(hit.verseId, ms);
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
    setState((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.includes(id)
        ? prev.bookmarks.filter((b) => b !== id)
        : [id, ...prev.bookmarks],
    }));
  };

  const handleMarkL1Done = (id: number) => {
    setState((prev) => {
      const cur = prev.progress[id] || createEmptyProgress();
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [id]: { ...cur, l1Done: true, readCount: cur.readCount + 1, updatedAt: Date.now() },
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
          [id]: { ...cur, l1Done: true, writtenCount: cur.writtenCount + 1, updatedAt: Date.now() },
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
      progress: { ...prev.progress, [id]: applySm2Review(prev.progress[id], grade) },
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
      const updated = { ...cur, l1Done: true, reps: Math.max(1, cur.reps), scenarioPassed: true, userSentence: sentence, updatedAt: Date.now() };
      const entry = { id: `${id}-${Date.now()}`, verseId: id, sentence, createdAt: Date.now() };
      return { ...prev, progress: { ...prev.progress, [id]: updated }, notebook: [entry, ...prev.notebook] };
    });
  };

  const handleDeleteNote = (noteId: string) => {
    setState((prev) => ({ ...prev, notebook: prev.notebook.filter((n) => n.id !== noteId) }));
  };

  const handleChangeFont = (key: CalligraphyFontKey, customName?: string) => {
    setState((prev) => ({ ...prev, fontKey: key, customFontName: customName ?? prev.customFontName }));
  };

  const handleChangeRate = (r: number) => {
    setState((prev) => ({ ...prev, recitationRate: r, recitationRateCustomized: true }));
  };

  const handleSetSleepTimer = (next: SleepTimerMode) => {
    setSleepTimer(next);
    if (next.kind === 'off') {
      setSleepRemainingLabel(null);
      if (audioRef.current) audioRef.current.volume = voiceVolRef.current;
      ambienceEngine.setFadeMultiplier(1);
    } else if (next.kind === 'countdown' || next.kind === 'time' || next.kind === 'dual') {
      setSleepRemainingLabel(formatTimeMs(next.endAt - Date.now()));
    } else if (next.kind === 'verse') {
      setSleepRemainingLabel('本句末');
    } else {
      setSleepRemainingLabel('本篇末');
    }
  };

  const navItems: { key: TabKey; label: string; icon: typeof Compass }[] = [
    { key: 'map', label: t.nav.map, icon: Compass },
    { key: 'study', label: t.nav.study, icon: BookOpen },
    { key: 'ink', label: t.nav.ink, icon: PenTool },
    { key: 'practice', label: t.nav.practice, icon: Layers },
    { key: 'apply', label: t.nav.apply, icon: Stamp },
  ];

  const sleepActive = sleepTimer.kind !== 'off';
  const curRecChapter = VERSES[recVerseId - 1]?.chapterId || 1;
  const activeVoiceLabel = activeVoiceEntry
    ? activeVoiceEntry.label[state.scriptMode]
    : manifest?.voiceLabel || '云扬 · 播音男声';

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="top-nav-inner">
          <button type="button" className="brand" onClick={() => setTab('map')}>
            <span className="seal-mark" aria-hidden="true">千</span>
            <span>
              <div className="brand-title">{t.brandTitle}</div>
              <div className="brand-sub">{t.brandSub}</div>
            </span>
          </button>

          <nav className="nav-tabs" aria-label={isTrad ? '主導覽' : '主导航'}>
            {navItems.map(({ key, label, icon: Icon }) => (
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
              onClick={() => setState((prev) => ({ ...prev, scriptMode: prev.scriptMode === 'simp' ? 'trad' : 'simp' }))}
              title={isTrad ? '目前為繁體語境＋注音，點擊切換簡體' : '目前为简体语境＋拼音，点击切换繁体'}
            >
              {isTrad ? '繁' : '简'}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setState((prev) => ({ ...prev, theme: prev.theme === 'paper' ? 'night' : 'paper' }))}
              aria-label={isTrad ? '切換宣紙/星夜主題' : '切换宣纸/星夜主题'}
            >
              {state.theme === 'paper' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
            <button
              type="button"
              className="icon-btn nav-label-btn"
              onClick={() => setShowBackup(true)}
              aria-label={isTrad ? '數據備份與關於' : '数据备份与关于'}
            >
              <Database size={14} />
              <span>{t.dataBtn}</span>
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
            phoneticMode={state.phoneticMode}
            streakDays={state.streakDays}
            recitationPlaying={recPlaying}
            recitationPausedForRepeat={recPausedForRepeat}
            recitationAutoplayBlocked={autoplayBlocked}
            recitationVerseId={recVerseId}
            recitationCharPos={recCharPos}
            recitationTimeMs={recTimeMs}
            recitationTotalMs={manifest?.totalDurationMs || 351500}
            recitationRate={state.recitationRate}
            followReadPause={state.followReadPause}
            recitationPref={state.recitationPref}
            voiceLabel={activeVoiceLabel}
            completedCycleCount={state.completedCycleCount}
            sleepActive={sleepActive}
            sleepRemainingLabel={sleepRemainingLabel}
            ambienceLabel={ambienceLabel}
            onRecitationPlayPause={handleRecitationPlayPause}
            onRecitationJumpVerse={(id) => jumpToRecitationVerse(id)}
            onRecitationResetToStart={handleResetRecitationToStart}
            onRecitationSeekMs={handleSeekMs}
            onRecitationChangeRate={handleChangeRate}
            onRecitationToggleFollow={() => setState((prev) => ({ ...prev, followReadPause: !prev.followReadPause }))}
            onRecitationSetPref={(pref: RecitationAutoPref) => setState((prev) => ({ ...prev, recitationPref: pref }))}
            onEnterFocus={() => setFocusOpen(true)}
            onOpenSleepTimer={() => setShowSleepModal(true)}
            onOpenAudioMixer={() => setShowAudioMixer(true)}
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
            phoneticMode={state.phoneticMode}
            theme={state.theme}
            totalVerses={VERSES.length}
            isBookmarked={state.bookmarks.includes(activeVerse.id)}
            recitationPlaying={recPlaying}
            recitationVerseId={recVerseId}
            recitationCharPos={recCharPos}
            recitationRate={state.recitationRate}
            followReadPause={state.followReadPause}
            sleepActive={sleepActive}
            sleepRemainingLabel={sleepRemainingLabel}
            ambienceActive={state.ambienceId !== 'off'}
            onToggleRecitationForVerse={handleToggleRecitationForVerse}
            onChangeRecitationRate={handleChangeRate}
            onToggleFollowPause={() => setState((prev) => ({ ...prev, followReadPause: !prev.followReadPause }))}
            onOpenSleepTimer={() => setShowSleepModal(true)}
            onOpenAudioMixer={() => setShowAudioMixer(true)}
            onFlagPronunciation={handleFlagPronunciation}
            onEnterFocus={() => {
              jumpToRecitationVerse(activeVerse.id, false);
              setFocusOpen(true);
            }}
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
            phoneticMode={state.phoneticMode}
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
          <span>{t.footerTitle}</span>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            style={{ padding: '0.18rem 0.6rem', fontSize: '0.78rem' }}
            onClick={() => setShowBackup(true)}
          >
            {t.footerAbout}
          </button>
        </div>
      </footer>

      {focusOpen && (
        <FocusOverlay
          verses={VERSES}
          richMap={richMap}
          scriptMode={state.scriptMode}
          phoneticMode={state.phoneticMode}
          fontKey={state.fontKey}
          hasCustomFont={Boolean(state.customFontName)}
          layout={state.focusLayout}
          showTrans={Boolean(state.focusShowTrans)}
          autoOpened={focusAutoOpened}
          activeVerseId={recVerseId}
          activeCharPos={recCharPos}
          isPlaying={recPlaying}
          isPausedForRepeat={recPausedForRepeat}
          currentTimeMs={recTimeMs}
          totalDurationMs={manifest?.totalDurationMs || 351500}
          rate={state.recitationRate}
          sleepRemainingLabel={sleepRemainingLabel}
          sleepActive={sleepActive}
          ambienceActive={state.ambienceId !== 'off'}
          ambienceLabel={ambienceLabel}
          onToggleLayout={(next: FocusLayout) => setState((prev) => ({ ...prev, focusLayout: next }))}
          onToggleTrans={() => setState((prev) => ({ ...prev, focusShowTrans: !prev.focusShowTrans }))}
          onPlayPause={() => {
            if (state.ambienceId !== 'off') ambienceEngine.start(state.ambienceId, state.ambienceVolume);
            handleRecitationPlayPause();
          }}
          onJumpVerse={(id) => jumpToRecitationVerse(id)}
          onChangeRate={handleChangeRate}
          onOpenSleepTimer={() => setShowSleepModal(true)}
          onOpenAudioMixer={() => setShowAudioMixer(true)}
          onToggleScript={() => setState((prev) => ({ ...prev, scriptMode: prev.scriptMode === 'simp' ? 'trad' : 'simp' }))}
          onClose={() => {
            setFocusOpen(false);
            setFocusAutoOpened(false);
            setState((prev) => ({ ...prev, autoFocusOnFirstVisit: false }));
          }}
        />
      )}

      {showAudioMixer && (
        <AudioMixerModal
          scriptMode={state.scriptMode}
          voices={voicesManifest?.voices || []}
          activeVoiceId={state.voiceId}
          voiceVolume={state.voiceVolume}
          ambienceId={state.ambienceId}
          ambienceVolume={state.ambienceVolume}
          activeVerseText={activeVerse.text}
          byokTts={state.byokTts}
          issues={state.pronunciationIssues}
          onSelectVoice={handleSelectVoice}
          onChangeVoiceVolume={(v) => setState((prev) => ({ ...prev, voiceVolume: v }))}
          onSelectAmbience={handleSelectAmbience}
          onChangeAmbienceVolume={(v) => setState((prev) => ({ ...prev, ambienceVolume: v }))}
          onSaveByok={(cfg: ByokTtsConfig) => setState((prev) => ({ ...prev, byokTts: cfg }))}
          onClearIssues={() => setState((prev) => ({ ...prev, pronunciationIssues: [] }))}
          onClose={() => setShowAudioMixer(false)}
        />
      )}

      {showSleepModal && (
        <SleepTimerPopover
          scriptMode={state.scriptMode}
          timer={sleepTimer}
          activeVerseId={recVerseId}
          activeChapterId={curRecChapter}
          remainingLabel={sleepRemainingLabel}
          onSetTimer={handleSetSleepTimer}
          onClose={() => setShowSleepModal(false)}
        />
      )}

      {showBackup && (
        <BackupModal
          state={state}
          onImport={(incoming) => setState((prev) => mergeImportedState(prev, incoming))}
          onChangeRecitationPref={(pref) => setState((prev) => ({ ...prev, recitationPref: pref }))}
          onChangePhoneticMode={(mode: PhoneticMode) => setState((prev) => ({ ...prev, phoneticMode: mode }))}
          onReset={() => setState(defaultState())}
          onClose={() => setShowBackup(false)}
        />
      )}

      {sleepToast && (
        <div className="sleep-toast" role="status">
          {sleepToast}
        </div>
      )}
    </div>
  );
}

export default App;
