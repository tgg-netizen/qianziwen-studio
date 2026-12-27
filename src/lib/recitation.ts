import type { ByokTtsConfig, RecitationManifest, VerseCue, VoicesManifest } from '../types';

let cachedVoices: VoicesManifest | null = null;
const cuesCache = new Map<string, RecitationManifest>();

export async function loadVoicesManifest(): Promise<VoicesManifest | null> {
  if (cachedVoices) return cachedVoices;
  try {
    const res = await fetch('/audio/voices.json?v=2');
    if (!res.ok) return null;
    cachedVoices = (await res.json()) as VoicesManifest;
    return cachedVoices;
  } catch {
    return null;
  }
}

export async function loadVoiceCues(cuesUrl: string): Promise<RecitationManifest | null> {
  if (cuesCache.has(cuesUrl)) return cuesCache.get(cuesUrl)!;
  try {
    const res = await fetch(cuesUrl);
    if (!res.ok) return null;
    const data = (await res.json()) as RecitationManifest;
    cuesCache.set(cuesUrl, data);
    return data;
  } catch {
    return null;
  }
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

/** Browser-only BYOK single-verse live audition for OpenAI-compatible /v1/audio/speech endpoints. */
export async function auditionWithByokTts(cfg: ByokTtsConfig, text: string): Promise<void> {
  const endpoint = cfg.baseUrl.replace(/\/+$/, '') + '/audio/speech';
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cfg.apiKey.trim()) headers.Authorization = `Bearer ${cfg.apiKey.trim()}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: cfg.model.trim() || 'tts-1',
      voice: cfg.voice.trim() || 'alloy',
      input: text,
      response_format: 'mp3',
    }),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = new Audio(url);
  a.onended = () => URL.revokeObjectURL(url);
  await a.play();
}
