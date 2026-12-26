export type Instrument = 'muyu' | 'guqin' | 'qing';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playPercussion(instrument: Instrument, accent = false): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (instrument === 'muyu') {
    // Warm hollow wooden temple block (木鱼)
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc2.type = 'sine';
    const base = accent ? 610 : 495;
    osc.frequency.setValueAtTime(base * 1.18, now);
    osc.frequency.exponentialRampToValueAtTime(base, now + 0.045);
    osc2.frequency.setValueAtTime(base * 1.52, now);
    osc2.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.05);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(accent ? 820 : 660, now);
    filter.Q.setValueAtTime(3.2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(accent ? 0.36 : 0.24, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.16);
    osc2.stop(now + 0.16);
  } else if (instrument === 'guqin') {
    // Delicate pentatonic guqin harmonic (古琴泛音)
    const freqs = accent ? [293.66, 587.33] : [329.63, 440];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.18 : 0.06, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + 1.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.4);
    });
  } else {
    // Crystalline bronze qing chime (磬音)
    const base = accent ? 880 : 659.25;
    [1, 2.01, 2.76].forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * ratio, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.05 / idx, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + (idx === 0 ? 1.8 : 0.9));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.9);
    });
  }
}

export function hasSpeechSupport(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getChineseVoices(): SpeechSynthesisVoice[] {
  if (!hasSpeechSupport()) return [];
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('zh') || v.lang.toLowerCase().includes('cmn'));
}

export function speakText(
  text: string,
  rate = 0.85,
  onEnd?: () => void
): boolean {
  if (!hasSpeechSupport()) {
    onEnd?.();
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = Math.max(0.65, Math.min(1.5, rate));
    const voices = getChineseVoices();
    if (voices.length > 0) {
      utter.voice =
        voices.find((v) => /zh-cn/i.test(v.lang)) ||
        voices.find((v) => /zh/i.test(v.lang)) ||
        voices[0];
    }
    utter.onend = () => onEnd?.();
    utter.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}

export function stopSpeaking(): void {
  if (hasSpeechSupport()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}
