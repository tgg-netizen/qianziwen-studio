import type { MasteryTier, VerseProgress } from '../types';

export type ReviewGrade = 1 | 2 | 3 | 4; // 1: 忘却(重来) 2: 吃力 3: 熟悉 4: 掌握

export function createEmptyProgress(now = Date.now()): VerseProgress {
  return {
    l1Done: false,
    readCount: 0,
    writtenCount: 0,
    reps: 0,
    lapses: 0,
    interval: 0,
    easeFactor: 2.5,
    nextReviewAt: 0,
    scenarioPassed: false,
    updatedAt: now,
  };
}

export function applySm2Review(
  prev: VerseProgress | undefined,
  grade: ReviewGrade,
  now = Date.now()
): VerseProgress {
  const base = prev ? { ...prev } : createEmptyProgress(now);
  const DAY = 24 * 60 * 60 * 1000;

  base.l1Done = true;
  base.updatedAt = now;

  if (grade === 1) {
    base.reps = 0;
    base.lapses += 1;
    base.interval = 0;
    base.easeFactor = Math.max(1.3, Number((base.easeFactor - 0.2).toFixed(2)));
    base.nextReviewAt = now + 10 * 60 * 1000; // 10 min
    return base;
  }

  let nextInterval: number;
  if (base.reps === 0) {
    nextInterval = grade === 2 ? 1 : grade === 3 ? 2 : 4;
  } else if (base.reps === 1) {
    nextInterval = grade === 2 ? 2 : grade === 3 ? 4 : 7;
  } else {
    const mult = grade === 2 ? 1.2 : grade === 3 ? base.easeFactor : base.easeFactor * 1.3;
    nextInterval = Math.max(1, Math.round(base.interval * mult));
  }

  const efDelta = grade === 2 ? -0.14 : grade === 3 ? 0 : 0.12;
  base.easeFactor = Math.max(1.3, Math.min(3.2, Number((base.easeFactor + efDelta).toFixed(2))));
  base.reps += 1;
  base.interval = nextInterval;
  base.nextReviewAt = now + nextInterval * DAY;
  return base;
}

export function calcTier(p: VerseProgress | undefined): MasteryTier {
  if (!p) return 0;
  if (p.scenarioPassed && p.userSentence && p.userSentence.trim().length >= 4 && p.reps >= 1) {
    return 3; // 朱印
  }
  if (p.reps >= 2 && p.interval >= 3) {
    return 2; // 泥金
  }
  if (p.l1Done || p.readCount > 0 || p.writtenCount > 0 || p.reps >= 1) {
    return 1; // 青玉
  }
  return 0; // 灰星
}

export const TIER_LABEL: Record<MasteryTier, string> = {
  0: '灰星',
  1: '青玉',
  2: '泥金',
  3: '朱印',
};

export const TIER_DESC: Record<MasteryTier, string> = {
  0: '尚未点亮',
  1: '初识 · 读准知意',
  2: '熟悉 · 脱稿可背',
  3: '化用 · 融会贯通',
};

export function isDueForReview(p: VerseProgress | undefined, now = Date.now()): boolean {
  if (!p) return false;
  if (p.nextReviewAt === 0) return p.l1Done;
  return p.nextReviewAt <= now;
}
