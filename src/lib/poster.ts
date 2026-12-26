import type { ScriptMode, ThemeMode, VerseCore, VerseRich } from '../types';

export async function exportSealPoster(opts: {
  verse: VerseCore;
  rich: VerseRich;
  scriptMode: ScriptMode;
  theme: ThemeMode;
  userSentence?: string;
}): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const { verse, rich, scriptMode, theme, userSentence } = opts;
  const W = 900;
  const H = 1200;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isNight = theme === 'night';
  const bg = isNight ? '#0d1524' : '#f6f1e6';
  const border = isNight ? 'rgba(212, 173, 96, 0.35)' : 'rgba(58, 46, 34, 0.20)';
  const ink = isNight ? '#efe7d8' : '#1e1b18';
  const muted = isNight ? '#96a2b5' : '#6c6256';
  const seal = isNight ? '#d95d4c' : '#b83b2a';
  const gold = isNight ? '#d4ad60' : '#a97c2f';

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative stars or paper fibers
  for (let i = 0; i < 60; i++) {
    const x = (i * 173) % W;
    const y = (i * 257) % H;
    ctx.fillStyle = isNight ? `rgba(212,173,96,${0.12 + (i % 4) * 0.08})` : `rgba(120,96,68,0.05)`;
    ctx.beginPath();
    ctx.arc(x, y, isNight ? (i % 3 === 0 ? 2 : 1.1) : 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer frame
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, W - 84, H - 84);
  ctx.lineWidth = 1;
  ctx.strokeRect(52, 52, W - 104, H - 104);

  // Header metadata
  ctx.fillStyle = muted;
  ctx.font = '500 24px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`千字文 · 第 ${verse.id} 句`, 96, 128);
  ctx.textAlign = 'right';
  ctx.fillText(verse.chapter, W - 96, 128);

  // Pinyin line
  ctx.textAlign = 'center';
  ctx.fillStyle = gold;
  ctx.font = '500 30px "Noto Sans SC", sans-serif';
  ctx.fillText(verse.pinyin.join('   '), W / 2, 320);

  // Main verse calligraphy
  const display = scriptMode === 'trad' ? verse.trad : verse.text;
  ctx.fillStyle = ink;
  ctx.font = '700 132px "Noto Serif SC", "Songti SC", serif';
  const chars = [...display];
  const gap = 158;
  const startX = W / 2 - (gap * 3) / 2;
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, startX + idx * gap, 470);
  });

  // Thin rule
  ctx.strokeStyle = border;
  ctx.beginPath();
  ctx.moveTo(220, 560);
  ctx.lineTo(W - 220, 560);
  ctx.stroke();

  // Helper for wrapped text
  const drawWrapped = (text: string, x: number, y: number, maxW: number, lineH: number, maxLines = 4) => {
    let line = '';
    let curY = y;
    let lines = 0;
    for (const ch of text) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, curY);
        line = ch;
        curY += lineH;
        lines++;
        if (lines >= maxLines - 1) break;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
    return curY + lineH;
  };

  // Translation
  ctx.fillStyle = ink;
  ctx.font = '400 32px "Noto Serif SC", serif';
  const afterTrans = drawWrapped(rich.translation, W / 2, 650, W - 210, 52, 3);

  // Modern usage / user sentence
  const quote = userSentence?.trim() ? `「我的化用」${userSentence.trim()}` : rich.modernUsage;
  ctx.fillStyle = muted;
  ctx.font = '400 25px "Noto Sans SC", sans-serif';
  drawWrapped(quote, W / 2, afterTrans + 42, W - 210, 42, 4);

  // Cinnabar seal stamp
  const sx = W - 186;
  const sy = H - 228;
  ctx.fillStyle = seal;
  ctx.fillRect(sx, sy, 92, 92);
  ctx.strokeStyle = '#fbf5ea';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(sx + 6, sy + 6, 80, 80);
  ctx.fillStyle = '#fbf5ea';
  ctx.font = '700 30px "Noto Serif SC", serif';
  ctx.fillText('千', sx + 28, sy + 40);
  ctx.fillText('机', sx + 64, sy + 40);
  ctx.fillText('朱', sx + 28, sy + 76);
  ctx.fillText('印', sx + 64, sy + 76);

  // Footer
  ctx.textAlign = 'left';
  ctx.fillStyle = muted;
  ctx.font = '400 22px "Noto Sans SC", sans-serif';
  ctx.fillText('千字文·千机星图  ·  1000w.ccwu.cc  /  8848.devs.li', 96, H - 150);

  const link = document.createElement('a');
  link.download = `qianziwen-${verse.id}-${verse.text}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
