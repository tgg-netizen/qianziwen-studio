import type { AppState, VerseProgress } from '../types';
import { createEmptyProgress } from './sm2';

const STORAGE_KEY = 'qianziwen_star_map_v1';

export function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isFirstVisit(): boolean {
  try {
    return !localStorage.getItem(STORAGE_KEY);
  } catch {
    return false;
  }
}

export function defaultState(): AppState {
  const today = todayStr();
  return {
    version: 4,
    theme: 'paper',
    scriptMode: 'simp',
    phoneticMode: 'auto',
    fontKey: 'kai',
    focusLayout: 'scroll',
    focusShowTrans: true,
    autoFocusOnFirstVisit: true,
    voiceId: 'xiaoxiao',
    voiceVolume: 0.9,
    ambienceId: 'guqin',
    ambienceVolume: 0.75,
    pronunciationIssues: [],
    progress: {},
    notebook: [],
    bookmarks: [],
    recentVerseIds: [],
    lastVerseId: 1,
    lastRecitationVerseId: 1,
    lastRecitationTimeMs: 0,
    lastRecitationUpdatedAt: 0,
    completedCycleCount: 0,
    streakDays: 1,
    lastStudyDate: today,
    todayReviewedDate: today,
    todayReviewedCount: 0,
    placementDone: false,
    recitationPref: 'ask',
    recitationRate: 0.75,
    recitationRateCustomized: false,
    followReadPause: false,
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const def = defaultState();
    const today = todayStr();
    const prevVersion = parsed.version || 1;
    const rate =
      prevVersion < 3 && !parsed.recitationRateCustomized && (parsed.recitationRate === 1 || parsed.recitationRate === undefined)
        ? 0.9
        : typeof parsed.recitationRate === 'number'
          ? parsed.recitationRate
          : 0.9;

    const lastV =
      typeof parsed.lastVerseId === 'number' && parsed.lastVerseId >= 1 && parsed.lastVerseId <= 250
        ? parsed.lastVerseId
        : 1;
    const lastRecV =
      typeof parsed.lastRecitationVerseId === 'number' &&
      parsed.lastRecitationVerseId >= 1 &&
      parsed.lastRecitationVerseId <= 250
        ? parsed.lastRecitationVerseId
        : lastV;

    return {
      ...def,
      ...parsed,
      version: 4,
      fontKey: parsed.fontKey === 'custom' ? 'kai' : parsed.fontKey || 'kai',
      phoneticMode: parsed.phoneticMode || 'auto',
      focusLayout: parsed.focusLayout === 'single' ? 'single' : 'scroll',
      focusShowTrans: typeof parsed.focusShowTrans === 'boolean' ? parsed.focusShowTrans : false,
      autoFocusOnFirstVisit: typeof parsed.autoFocusOnFirstVisit === 'boolean' ? parsed.autoFocusOnFirstVisit : false,
      voiceId: parsed.voiceId || 'yunyang',
      voiceVolume: typeof parsed.voiceVolume === 'number' ? Math.max(0, Math.min(1, parsed.voiceVolume)) : 1.0,
      ambienceId: parsed.ambienceId || 'off',
      ambienceVolume: typeof parsed.ambienceVolume === 'number' ? Math.max(0, Math.min(1, parsed.ambienceVolume)) : 0.22,
      pronunciationIssues: Array.isArray(parsed.pronunciationIssues) ? parsed.pronunciationIssues : [],
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      notebook: Array.isArray(parsed.notebook) ? parsed.notebook : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      recentVerseIds: Array.isArray(parsed.recentVerseIds) ? parsed.recentVerseIds : [],
      lastVerseId: lastV,
      lastRecitationVerseId: lastRecV,
      lastRecitationTimeMs:
        typeof parsed.lastRecitationTimeMs === 'number' && parsed.lastRecitationTimeMs >= 0
          ? parsed.lastRecitationTimeMs
          : 0,
      lastRecitationUpdatedAt: parsed.lastRecitationUpdatedAt || 0,
      completedCycleCount: parsed.completedCycleCount || 0,
      todayReviewedDate: today,
      todayReviewedCount: parsed.todayReviewedDate === today ? parsed.todayReviewedCount || 0 : 0,
      recitationPref: parsed.recitationPref || 'ask',
      recitationRate: rate,
      recitationRateCustomized: Boolean(parsed.recitationRateCustomized),
      followReadPause: Boolean(parsed.followReadPause),
    };
  } catch {
    return defaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors gracefully
  }
}

export function touchStreak(state: AppState): AppState {
  const today = todayStr();
  if (state.lastStudyDate === today) return state;
  const last = new Date(state.lastStudyDate + 'T00:00:00').getTime();
  const cur = new Date(today + 'T00:00:00').getTime();
  const diffDays = Math.round((cur - last) / (24 * 60 * 60 * 1000));
  return {
    ...state,
    lastStudyDate: today,
    streakDays: diffDays === 1 ? state.streakDays + 1 : 1,
    todayReviewedDate: today,
    todayReviewedCount: 0,
  };
}

export function mergeImportedState(current: AppState, incoming: Partial<AppState>): AppState {
  const mergedProgress: Record<number, VerseProgress> = { ...current.progress };
  if (incoming.progress && typeof incoming.progress === 'object') {
    for (const [k, v] of Object.entries(incoming.progress)) {
      const id = Number(k);
      if (!Number.isInteger(id) || id < 1 || id > 250 || !v) continue;
      const cur = mergedProgress[id];
      if (!cur || (v.updatedAt || 0) >= (cur.updatedAt || 0)) {
        mergedProgress[id] = { ...createEmptyProgress(), ...v };
      }
    }
  }
  const existingIds = new Set(current.notebook.map((n) => n.id));
  const mergedNotebook = [
    ...current.notebook,
    ...(Array.isArray(incoming.notebook)
      ? incoming.notebook.filter((n) => n && n.id && !existingIds.has(n.id))
      : []),
  ].sort((a, b) => b.createdAt - a.createdAt);

  const bookmarks = Array.from(
    new Set([...(current.bookmarks || []), ...(Array.isArray(incoming.bookmarks) ? incoming.bookmarks : [])])
  ).filter((n) => Number.isInteger(n) && n >= 1 && n <= 250);

  const keepIncomingRec = (incoming.lastRecitationUpdatedAt || 0) > (current.lastRecitationUpdatedAt || 0);

  return {
    ...current,
    progress: mergedProgress,
    notebook: mergedNotebook,
    bookmarks,
    lastRecitationVerseId: keepIncomingRec ? incoming.lastRecitationVerseId || current.lastRecitationVerseId : current.lastRecitationVerseId,
    lastRecitationTimeMs: keepIncomingRec ? incoming.lastRecitationTimeMs || 0 : current.lastRecitationTimeMs,
    lastRecitationUpdatedAt: Math.max(current.lastRecitationUpdatedAt, incoming.lastRecitationUpdatedAt || 0),
    completedCycleCount: Math.max(current.completedCycleCount, incoming.completedCycleCount || 0),
    streakDays: Math.max(current.streakDays, incoming.streakDays || 1),
    placementDone: current.placementDone || Boolean(incoming.placementDone),
  };
}
