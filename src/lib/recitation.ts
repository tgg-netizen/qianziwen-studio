import type { RecitationManifest, VerseCue } from '../types';

let cachedManifest: RecitationManifest | null = null;
let manifestPromise: Promise<RecitationManifest | null> | null = null;

export async function loadRecitationManifest(): Promise<RecitationManifest | null> {
  if (cachedManifest) return cachedManifest;
  if (!manifestPromise) {
    manifestPromise = fetch('/audio/recitation.cues.json')
      .then((res) => (res.ok ? (res.json() as Promise<RecitationManifest>) : null))
      .then((data) => {
        cachedManifest = data;
        return data;
      })
      .catch(() => null);
  }
  return manifestPromise;
}

export function findCueByTime(
  cues: VerseCue[],
  timeMs: number
): { verseId: number; charPos: number; cue: VerseCue } | null {
  if (!cues.length) return null;
  let lo = 0;
  let hi = cues.length - 1;
  let best = cues[0];

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const c = cues[mid];
    if (timeMs >= c.startMs && timeMs <= c.endMs) {
      best = c;
      break;
    }
    if (timeMs < c.startMs) {
      hi = mid - 1;
    } else {
      best = c;
      lo = mid + 1;
    }
  }

  let charPos = -1;
  for (const ch of best.chars) {
    if (timeMs >= ch.startMs && timeMs <= ch.endMs) {
      charPos = ch.pos;
      break;
    }
    if (timeMs > ch.endMs) {
      charPos = ch.pos;
    }
  }
  return { verseId: best.id, charPos, cue: best };
}

export function formatTimeMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
