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
  return {
    version: 1,
    theme: 'paper',
    scriptMode: 'simp',
    progress: {},
    notebook: [],
    streakDays: 1,
    lastStudyDate: todayStr(),
    placementDone: false,
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...defaultState(),
      ...parsed,
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      notebook: Array.isArray(parsed.notebook) ? parsed.notebook : [],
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

  return {
    ...current,
    progress: mergedProgress,
    notebook: mergedNotebook,
    streakDays: Math.max(current.streakDays, incoming.streakDays || 1),
    placementDone: current.placementDone || Boolean(incoming.placementDone),
  };
}
