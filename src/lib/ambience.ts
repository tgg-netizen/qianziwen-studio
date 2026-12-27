import type { AmbienceId } from '../types';

export interface AmbiencePreset {
  id: Exclude<AmbienceId, 'off'>;
  category: 'focus' | 'sleep';
  label: { simp: string; trad: string };
  desc: { simp: string; trad: string };
  note?: { simp: string; trad: string };
}

export const AMBIENCE_PRESETS: AmbiencePreset[] = [
  // === Focus & Memory (5) ===
  {
    id: 'rain',
    category: 'focus',
    label: { simp: '细雨书窗', trad: '細雨書窗' },
    desc: { simp: '柔化雨幕与轻滴，屏蔽琐碎杂音', trad: '柔化雨幕與輕滴，遮蔽瑣碎雜音' },
  },
  {
    id: 'wind',
    category: 'focus',
    label: { simp: '松风竹韵', trad: '松風竹韻' },
    desc: { simp: '缓动林间微风，舒缓呼吸助专注', trad: '緩動林間微風，舒緩呼吸助專注' },
  },
  {
    id: 'brook',
    category: 'focus',
    label: { simp: '溪流潺潺', trad: '溪流潺潺' },
    desc: { simp: '轻盈山涧流水，适合长时研读记忆', trad: '輕盈山澗流水，適合長時研讀記憶' },
  },
  {
    id: 'guqin',
    category: 'focus',
    label: { simp: '古琴禅韵', trad: '古琴禪韻' },
    desc: { simp: '五声音阶极柔泛音，伴读不抢人声', trad: '五聲音階極柔泛音，伴讀不搶人聲' },
  },
  {
    id: 'alpha',
    category: 'focus',
    label: { simp: 'α波专注', trad: 'α波專注' },
    desc: { simp: '10Hz 轻柔双耳节拍底频，助平稳专注', trad: '10Hz 輕柔雙耳節拍底頻，助平穩專注' },
    note: { simp: '建议佩戴耳机低音量使用', trad: '建議配戴耳機低音量使用' },
  },
  // === Sleep & Rest (5) ===
  {
    id: 'brown',
    category: 'sleep',
    label: { simp: '深沉褐噪', trad: '深沉褐噪' },
    desc: { simp: '厚重低频瀑布声，有效掩蔽环境噪声', trad: '厚重低頻瀑布聲，有效遮蔽環境噪聲' },
  },
  {
    id: 'pink',
    category: 'sleep',
    label: { simp: '温和粉噪', trad: '溫和粉噪' },
    desc: { simp: '柔滑均衡频谱，比白噪音更温润耐听', trad: '柔滑均衡頻譜，比白噪音更溫潤耐聽' },
  },
  {
    id: 'ocean',
    category: 'sleep',
    label: { simp: '深夜海浪', trad: '深夜海浪' },
    desc: { simp: '缓慢潮汐呼吸节奏，引导身体入睡', trad: '緩慢潮汐呼吸節奏，引導身體入睡' },
  },
  {
    id: 'hearth',
    category: 'sleep',
    label: { simp: '炭炉微火', trad: '炭爐微火' },
    desc: { simp: '温暖低鸣与偶发轻响，冬夜安神', trad: '溫暖低鳴與偶發輕響，冬夜安神' },
  },
  {
    id: 'bell',
    category: 'sleep',
    label: { simp: '远山磬钟', trad: '遠山磬鐘' },
    desc: { simp: '超长衰减空灵磬音，静心放松入眠', trad: '超長衰減空靈磬音，靜心放鬆入眠' },
  },
];

// Procedural Web Audio API seamless ambient sound engine (0 KB MP3, offline PWA ready)
class AmbienceEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeId: AmbienceId = 'off';
  private volume = 0.22;
  private fadeMultiplier = 1;
  private cleanupFns: Array<() => void> = [];

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!this.ctx) {
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * this.fadeMultiplier;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink' | 'brown', seconds = 4): AudioBuffer {
    const len = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const out = buf.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < len; i++) out[i] = Math.random() * 2 - 1;
    } else if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.055;
        b6 = w * 0.115926;
      }
    } else {
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        out[i] = last * 2.2;
      }
    }
    return buf;
  }

  private playLoop(ctx: AudioContext, buf: AudioBuffer, dest: AudioNode, gainVal = 1): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = ctx.createGain();
    g.gain.value = gainVal;
    src.connect(g);
    g.connect(dest);
    src.start();
    this.cleanupFns.push(() => {
      try { src.stop(); } catch { /* ignore */ }
      src.disconnect();
      g.disconnect();
    });
    return src;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    this.applyGain();
  }

  public setFadeMultiplier(m: number): void {
    this.fadeMultiplier = Math.max(0, Math.min(1, m));
    this.applyGain();
  }

  private applyGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.volume * this.fadeMultiplier, now, 0.08);
  }

  public stop(): void {
    for (const fn of this.cleanupFns) {
      try { fn(); } catch { /* ignore */ }
    }
    this.cleanupFns = [];
    this.activeId = 'off';
  }

  public start(id: AmbienceId, vol = this.volume): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (id === 'off') {
      this.stop();
      return;
    }
    if (this.activeId === id && this.cleanupFns.length > 0) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.fadeMultiplier = 1;
      this.applyGain();
      return;
    }
    this.stop();
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    this.activeId = id;
    this.fadeMultiplier = 1;
    this.masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    this.masterGain.gain.exponentialRampToValueAtTime(Math.max(0.001, this.volume), ctx.currentTime + 0.6);

    const dest = this.masterGain;

    if (id === 'pink') {
      this.playLoop(ctx, this.createNoiseBuffer(ctx, 'pink', 5), dest, 0.85);
    } else if (id === 'brown') {
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = 340;
      lpf.connect(dest);
      this.playLoop(ctx, this.createNoiseBuffer(ctx, 'brown', 5), lpf, 1.0);
      this.cleanupFns.push(() => lpf.disconnect());
    } else if (id === 'rain') {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;
      lp.connect(dest);
      this.playLoop(ctx, this.createNoiseBuffer(ctx, 'pink', 4), lp, 0.72);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3600;
      hp.connect(dest);
      this.playLoop(ctx, this.createNoiseBuffer(ctx, 'white', 3), hp, 0.08);
      this.cleanupFns.push(() => { lp.disconnect(); hp.disconnect(); });
    } else if (id === 'wind') {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 380;
      bp.Q.value = 1.6;
      bp.connect(dest);
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);
      lfo.start();
      this.playLoop(ctx, this.createNoiseBuffer(ctx, 'pink', 5), bp, 1.1);
      this.cleanupFns.push(() => { try { lfo.stop(); } catch {} bp.disconnect(); lfoGain.disconnect(); });
    } else if (id === 'brook') {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 680;
      bp.Q.value = 0.9;
      bp.connect(dest);
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.35;
      lfoGain.gain.value = 220;
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);
      lfo.start();
      this.playLoop(ctx, this.createNoiseBuffer(ctx, 'brown', 4), bp, 0.95);
      this.playLoop(ctx, this.createNoiseBuffer(ctx, 'pink', 4), dest, 0.25);
      this.cleanupFns.push(() => { try { lfo.stop(); } catch {} bp.disconnect(); lfoGain.disconnect(); });
    } else if (id === 'ocean') {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 520;
      const swell = ctx.createGain();
      swell.gain.value = 0.55;
      lp.connect(swell);
      swell.connect(dest);
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.value = 0.085; // ~11.7s tidal breath
      lfoG.gain.value = 0.38;
      lfo.connect(lfoG);
      lfoG.connect(swell.gain);
      lfo.start();
      this.playLoop(ctx, this.createNoiseBuffer(ctx, 'pink', 6), lp, 1.0);
      this.cleanupFns.push(() => { try { lfo.stop(); } catch {} lp.disconnect(); swell.disconnect(); lfoG.disconnect(); });
    } else if (id === 'hearth') {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 220;
      lp.connect(dest);
      this.playLoop(ctx, this.createNoiseBuffer(ctx, 'brown', 4), lp, 0.95);
      const timer = window.setInterval(() => {
        if (!this.ctx || !this.masterGain || Math.random() > 0.45) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1400 + Math.random() * 1800, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.03);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.12 * Math.random() + 0.04, now + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.035);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.04);
      }, 450);
      this.cleanupFns.push(() => { window.clearInterval(timer); lp.disconnect(); });
    } else if (id === 'alpha') {
      // Binaural 10Hz alpha focus beat (200Hz L / 210Hz R)
      const left = ctx.createOscillator();
      const right = ctx.createOscillator();
      const merger = ctx.createChannelMerger(2);
      const g = ctx.createGain();
      g.gain.value = 0.16;
      left.type = 'sine';
      right.type = 'sine';
      left.frequency.value = 200;
      right.frequency.value = 210;
      left.connect(merger, 0, 0);
      right.connect(merger, 0, 1);
      merger.connect(g);
      g.connect(dest);
      left.start();
      right.start();
      // Subtle soft pink cushion
      this.playLoop(ctx, this.createNoiseBuffer(ctx, 'pink', 4), dest, 0.12);
      this.cleanupFns.push(() => {
        try { left.stop(); right.stop(); } catch {}
        merger.disconnect();
        g.disconnect();
      });
    } else if (id === 'guqin') {
      // Gentle pentatonic harmonics (宫商角徵羽)
      const scale = [196, 220, 246.94, 293.66, 329.63, 392, 440];
      const strike = () => {
        if (!this.ctx || !this.masterGain) return;
        const now = this.ctx.currentTime;
        const f = scale[Math.floor(Math.random() * scale.length)];
        [1, 2].forEach((ratio, idx) => {
          const osc = this.ctx!.createOscillator();
          const g = this.ctx!.createGain();
          osc.type = idx === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(f * ratio, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(idx === 0 ? 0.22 : 0.05, now + 0.08);
          g.gain.exponentialRampToValueAtTime(0.0004, now + 5.2);
          osc.connect(g);
          g.connect(dest);
          osc.start(now);
          osc.stop(now + 5.4);
        });
      };
      strike();
      const timer = window.setInterval(strike, 4600);
      this.cleanupFns.push(() => window.clearInterval(timer));
    } else if (id === 'bell') {
      // Distant bronze temple chime
      const strike = () => {
        if (!this.ctx || !this.masterGain) return;
        const now = this.ctx.currentTime;
        const base = 329.63;
        [1, 2.005, 2.756].forEach((ratio, idx) => {
          const osc = this.ctx!.createOscillator();
          const g = this.ctx!.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base * ratio, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(idx === 0 ? 0.22 : 0.06 / idx, now + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0003, now + (idx === 0 ? 8.5 : 4.2));
          osc.connect(g);
          g.connect(dest);
          osc.start(now);
          osc.stop(now + 8.8);
        });
      };
      strike();
      const timer = window.setInterval(strike, 13500);
      this.cleanupFns.push(() => window.clearInterval(timer));
    }
  }
}

export const ambienceEngine = new AmbienceEngine();
