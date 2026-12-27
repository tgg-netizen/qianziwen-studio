export type ScriptMode = 'simp' | 'trad';
export type ThemeMode = 'paper' | 'night';
export type MasteryTier = 0 | 1 | 2 | 3; // 0: 灰星, 1: 青玉, 2: 泥金, 3: 朱印
export type TabKey = 'map' | 'study' | 'ink' | 'practice' | 'apply';
export type CalligraphyFontKey = 'kai' | 'yan' | 'li' | 'song' | 'hei' | 'custom';
export type RecitationAutoPref = 'ask' | 'always' | 'session' | 'off';
export type PhoneticMode = 'auto' | 'pinyin' | 'zhuyin' | 'off';
export type FocusLayout = 'scroll' | 'single';

export type AmbienceId =
  | 'off'
  | 'rain'
  | 'wind'
  | 'brook'
  | 'guqin'
  | 'alpha'
  | 'brown'
  | 'pink'
  | 'ocean'
  | 'hearth'
  | 'bell';

export interface VoicePackEntry {
  id: string;
  label: { simp: string; trad: string };
  tag: { simp: string; trad: string };
  desc: { simp: string; trad: string };
  audioUrl: string;
  cuesUrl: string;
  durationMs: number;
  provider: string;
  voiceCode?: string;
}

export interface VoicesManifest {
  defaultVoiceId: string;
  version: string;
  voices: VoicePackEntry[];
}

export interface ByokTtsConfig {
  baseUrl: string;
  model: string;
  voice: string;
  apiKey: string;
}

export interface PronunciationIssue {
  verseId: number;
  text: string;
  note: string;
  voiceId: string;
  createdAt: number;
}

export type SleepTimerMode =
  | { kind: 'off' }
  | { kind: 'countdown'; endAt: number; label: string }
  | { kind: 'time'; endAt: number; label: string; isTomorrow: boolean }
  | {
      kind: 'dual';
      endAt: number;
      countdownMinutes: number;
      clockTime: string;
      winner: 'countdown' | 'clock';
      isTomorrow: boolean;
    }
  | { kind: 'verse'; targetVerseId: number }
  | { kind: 'chapter'; targetChapterId: number };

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
  zhuyin: string[];
  chapterId: number;
  chapter: string;
  chapterTrad: string;
  chapterKey: 'cosmos' | 'ethics' | 'realm' | 'life';
  sectionId: number;
  section: string;
  sectionTrad: string;
  rhymeGroup: string;
  rhymeGroupTrad: string;
  rhymeChar: string;
  tags: string[];
  tagsTrad: string[];
  difficulty: 1 | 2 | 3;
  polyphoneNote: string | null;
  polyphoneNoteTrad: string | null;
  variant: string | null;
  variantTrad: string | null;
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
  phoneticMode: PhoneticMode;
  fontKey: CalligraphyFontKey;
  customFontName?: string;
  focusLayout: FocusLayout;
  focusShowTrans?: boolean;
  autoFocusOnFirstVisit?: boolean;
  voiceId: string;
  voiceVolume: number;
  ambienceId: AmbienceId;
  ambienceVolume: number;
  byokTts?: ByokTtsConfig;
  pronunciationIssues: PronunciationIssue[];
  progress: Record<number, VerseProgress>;
  notebook: NotebookEntry[];
  bookmarks: number[];
  recentVerseIds: number[];
  lastVerseId: number;
  lastRecitationVerseId: number;
  lastRecitationTimeMs: number;
  lastRecitationUpdatedAt: number;
  completedCycleCount: number;
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD
  todayReviewedDate: string;
  todayReviewedCount: number;
  placementDone: boolean;
  recitationPref: RecitationAutoPref;
  recitationRate: number;
  recitationRateCustomized?: boolean;
  followReadPause: boolean;
}
