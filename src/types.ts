export type ScriptMode = 'simp' | 'trad';
export type ThemeMode = 'paper' | 'night';
export type MasteryTier = 0 | 1 | 2 | 3; // 0: 灰星, 1: 青玉, 2: 泥金, 3: 朱印
export type TabKey = 'map' | 'study' | 'ink' | 'practice' | 'apply';
export type CalligraphyFontKey = 'kai' | 'yan' | 'li' | 'song' | 'hei' | 'custom';
export type RecitationAutoPref = 'ask' | 'always' | 'session' | 'off';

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
  reps: number;
  lapses: number;
  interval: number; // days
  easeFactor: number;
  nextReviewAt: number; // epoch ms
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

export interface CharCue {
  pos: number;
  startMs: number;
  endMs: number;
}

export interface VerseCue {
  id: number;
  startMs: number;
  endMs: number;
  chars: CharCue[];
}

export interface RecitationManifest {
  voice: string;
  voiceLabel: string;
  rate: string;
  audioUrl: string;
  totalDurationMs: number;
  polyphoneOverridesCount: number;
  cues: VerseCue[];
}

export interface AppState {
  version: number;
  theme: ThemeMode;
  scriptMode: ScriptMode;
  fontKey: CalligraphyFontKey;
  customFontName?: string;
  progress: Record<number, VerseProgress>;
  notebook: NotebookEntry[];
  bookmarks: number[];
  recentVerseIds: number[];
  lastVerseId: number;
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD
  todayReviewedDate: string;
  todayReviewedCount: number;
  placementDone: boolean;
  recitationPref: RecitationAutoPref;
  recitationRate: number;
  followReadPause: boolean;
}
