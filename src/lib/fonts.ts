import type { CalligraphyFontKey } from '../types';

export interface FontPreset {
  key: Exclude<CalligraphyFontKey, 'custom'>;
  label: string;
  shortDesc: string;
  family: string;
  sourceNote: string;
}

export const FONT_PRESETS: FontPreset[] = [
  {
    key: 'kai',
    label: '楷书',
    shortDesc: '默认临摹 · 霞鹜文楷（OFL）',
    family: '"LXGWWenKaiQZW", "KaiTi", "STKaiti", "Kaiti SC", serif',
    sourceNote: '内置霞鹜文楷 Medium 子集（335 KB，SIL OFL-1.1，1,354 字全覆盖）',
  },
  {
    key: 'yan',
    label: '颜体',
    shortDesc: '厚重雄浑 · 开源碑风楷体',
    family: '"FZYanKaiS-R-GB", "YanTi", "MaShanZhengQZW", "LXGWWenKaiQZW", "KaiTi", serif',
    sourceNote: '优先调用本机颜体；未安装时使用内置 Ma Shan Zheng 厚重笔锋子集（OFL-1.1），支持上传自有颜体',
  },
  {
    key: 'li',
    label: '隶书',
    shortDesc: '蚕头雁尾 · 古朴汉隶风',
    family: '"LiSu", "STLiti", "Hannotate SC", "ZCOOLXiaoWeiQZW", "LXGWWenKaiQZW", serif',
    sourceNote: '优先调用本机隶书；未安装时使用内置 ZCOOL XiaoWei 古朴微隶子集（OFL-1.1），支持上传自有隶书',
  },
  {
    key: 'song',
    label: '宋体',
    shortDesc: '横细竖粗 · 印刷赏析',
    family: '"Noto Serif SC", "Songti SC", "STSong", serif',
    sourceNote: '思源宋体（Noto Serif SC，SIL OFL-1.1）',
  },
  {
    key: 'hei',
    label: '黑体',
    shortDesc: '骨架均衡 · 结构辨识',
    family: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
    sourceNote: '思源黑体（Noto Sans SC，SIL OFL-1.1）',
  },
];

export const CUSTOM_FONT_FAMILY = 'QZWUserCustomFont';

export function resolveFontFamily(key: CalligraphyFontKey, hasCustom: boolean): string {
  if (key === 'custom' && hasCustom) {
    return `"${CUSTOM_FONT_FAMILY}", "LXGWWenKaiQZW", "KaiTi", serif`;
  }
  const found = FONT_PRESETS.find((f) => f.key === key);
  return found ? found.family : FONT_PRESETS[0].family;
}

export async function loadCustomFontFile(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const face = new FontFace(CUSTOM_FONT_FAMILY, buf);
  await face.load();
  // Remove previous custom font face if present
  for (const existing of document.fonts) {
    if (existing.family === CUSTOM_FONT_FAMILY || existing.family === `"${CUSTOM_FONT_FAMILY}"`) {
      document.fonts.delete(existing);
    }
  }
  document.fonts.add(face);
  return file.name.replace(/\.(ttf|otf|woff2?)$/i, '');
}
