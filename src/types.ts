export type ScriptMode = 'simp' | 'trad';
export type ThemeMode = 'paper' | 'night';
export type MasteryTier = 0 | 1 | 2 | 3; // 0: 灰星, 1: 青玉, 2: 泥金, 3: 朱印
export type TabKey = 'map' | 'study' | 'ink' | 'practice' | 'apply';

export interface MergedNote {
  pos: number;
  simp: string;
  trad: string;
  partnerVerseId: number;
  partnerTrad: string;
}

export interface VerseCore {
  id: number;
  text: string;
  trad: string;
  pinyin: string[];
  chapterId: number;
  chapter: string;
  chapterKey: 'cosmos' | 'ethics' | 'realm' | 'life';
  sectionId: number;
  section: string;
  rhymeGroup: string;
  rhymeChar: string;
  tags: string[];
  difficulty: 1 | 2 | 3;
  polyphoneNote: string | null;
  variant: string | null;
  hasAllusion: boolean;
  mergedNotes: MergedNote[];
}

export interface VerseRich {
  translation: string;
  allusion: string | null;
  idioms: string[];
  modernUsage: string;
  scene: string;
}

export interface CharMeta {
  index: number;
  char: string;
  trad: string;
  pinyin: string;
  verseId: number;
  pos: number;
  chapterId: number;
  rhymeGroup: string;
  isMerged: boolean;
  partnerVerseId: number | null;
  partnerTrad: string | null;
}

export interface VerseProgress {
  l1Done: boolean;
  readCount: number;
  writtenCount: number;
  // SM-2 state
  reps: number;
  lapses: number;
  interval: number; // days
  easeFactor: number;
  nextReviewAt: number; // epoch ms
  // L3 state
  scenarioPassed: boolean;
  userSentence?: string;
  updatedAt: number;
}

export interface NotebookEntry {
  id: string;
  verseId: number;
  sentence: string;
  note?: string;
  createdAt: number;
}

export interface AppState {
  version: number;
  theme: ThemeMode;
  scriptMode: ScriptMode;
  progress: Record<number, VerseProgress>;
  notebook: NotebookEntry[];
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD
  placementDone: boolean;
}
