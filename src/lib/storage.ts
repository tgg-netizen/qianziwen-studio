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

export function defaultState(): AppState {
  const today = todayStr();
  return {
    version: 2,
    theme: 'paper',
    scriptMode: 'simp',
    fontKey: 'kai',
    progress: {},
    notebook: [],
    bookmarks: [],
    recentVerseIds: [],
    lastVerseId: 1,
    streakDays: 1,
    lastStudyDate: today,
    todayReviewedDate: today,
    todayReviewedCount: 0,
    placementDone: false,
    recitationPref: 'ask',
    recitationRate: 1.0,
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
    return {
      ...def,
      ...parsed,
      // Force safe default font if custom font isn't loaded yet in this session
      fontKey: parsed.fontKey === 'custom' ? 'kai' : parsed.fontKey || 'kai',
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      notebook: Array.isArray(parsed.notebook) ? parsed.notebook : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      recentVerseIds: Array.isArray(parsed.recentVerseIds) ? parsed.recentVerseIds : [],
      lastVerseId:
        typeof parsed.lastVerseId === 'number' && parsed.lastVerseId >= 1 && parsed.lastVerseId <= 250
          ? parsed.lastVerseId
          : 1,
      todayReviewedDate: parsed.todayReviewedDate === today ? today : today,
      todayReviewedCount: parsed.todayReviewedDate === today ? parsed.todayReviewedCount || 0 : 0,
      recitationPref: parsed.recitationPref || 'ask',
      recitationRate: typeof parsed.recitationRate === 'number' ? parsed.recitationRate : 1.0,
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

  return {
    ...current,
    progress: mergedProgress,
    notebook: mergedNotebook,
    bookmarks,
    streakDays: Math.max(current.streakDays, incoming.streakDays || 1),
    placementDone: current.placementDone || Boolean(incoming.placementDone),
  };
}
