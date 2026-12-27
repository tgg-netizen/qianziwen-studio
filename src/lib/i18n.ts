import type { PhoneticMode, ScriptMode, VerseCore } from '../types';

export function pickText(scriptMode: ScriptMode, simp: string, trad: string): string {
  return scriptMode === 'trad' ? trad : simp;
}

export function getVerseText(v: VerseCore, scriptMode: ScriptMode): string {
  return scriptMode === 'trad' ? v.trad : v.text;
}

export function getVerseChapter(v: VerseCore, scriptMode: ScriptMode): string {
  return scriptMode === 'trad' ? v.chapterTrad || v.chapter : v.chapter;
}

export function getVerseSection(v: VerseCore, scriptMode: ScriptMode): string {
  return scriptMode === 'trad' ? v.sectionTrad || v.section : v.section;
}

export function getVerseRhyme(v: VerseCore, scriptMode: ScriptMode): string {
  return scriptMode === 'trad' ? v.rhymeGroupTrad || v.rhymeGroup : v.rhymeGroup;
}

export function getVerseTags(v: VerseCore, scriptMode: ScriptMode): string[] {
  return scriptMode === 'trad' ? v.tagsTrad || v.tags : v.tags;
}

export function getVersePolyphoneNote(v: VerseCore, scriptMode: ScriptMode): string | null {
  return scriptMode === 'trad' ? v.polyphoneNoteTrad || v.polyphoneNote : v.polyphoneNote;
}

export function getVerseVariant(v: VerseCore, scriptMode: ScriptMode): string | null {
  return scriptMode === 'trad' ? v.variantTrad || v.variant : v.variant;
}

/** Resolve whether to show pinyin, zhuyin (ㄅㄆㄇㄈ), or nothing. */
export function resolvePhoneticKind(
  scriptMode: ScriptMode,
  phoneticMode: PhoneticMode
): 'pinyin' | 'zhuyin' | 'off' {
  if (phoneticMode === 'off') return 'off';
  if (phoneticMode === 'pinyin') return 'pinyin';
  if (phoneticMode === 'zhuyin') return 'zhuyin';
  // auto: Traditional -> Zhuyin (ㄅㄆㄇㄈ), Simplified -> Pinyin
  return scriptMode === 'trad' ? 'zhuyin' : 'pinyin';
}

export function getVersePhonetics(
  v: VerseCore,
  scriptMode: ScriptMode,
  phoneticMode: PhoneticMode
): string[] | null {
  const kind = resolvePhoneticKind(scriptMode, phoneticMode);
  if (kind === 'off') return null;
  if (kind === 'zhuyin') return v.zhuyin && v.zhuyin.length === 4 ? v.zhuyin : v.pinyin;
  return v.pinyin;
}

export const TIER_LABEL_I18N: Record<ScriptMode, Record<0 | 1 | 2 | 3, string>> = {
  simp: { 0: '灰星', 1: '青玉', 2: '泥金', 3: '朱印' },
  trad: { 0: '灰星', 1: '青玉', 2: '泥金', 3: '朱印' },
};

export const TIER_MEANING_I18N: Record<ScriptMode, Record<0 | 1 | 2 | 3, string>> = {
  simp: { 0: '未识', 1: '初识', 2: '熟悉', 3: '化用' },
  trad: { 0: '未識', 1: '初識', 2: '熟悉', 3: '化用' },
};

export const UI = {
  simp: {
    brandTitle: '千字文·千机星图',
    brandSub: '二百五十句 · 一千不重字',
    nav: { map: '星图', study: '精读', ink: '临摹', practice: '训练', apply: '化用' },
    dataBtn: '数据',
    footerTitle: '《千字文·千机星图》 · 沉浸式交互学习',
    footerAbout: '备份与关于',
    focus: '专注',
    exitFocus: '退出专注',
    sleepTimer: '定时',
    scrollMode: '卷轴连读',
    singleMode: '单句聚焦',
    transToggle: '译',
    play: '播放',
    pause: '暂停',
    prev: '上一句',
    next: '下一句',
    fromStart: '从头',
    resumePrefix: '上次听至',
    continueVerse: (id: number) => `继续第 ${id} 句`,
    startFirst: '从第一句精读',
    todayReview: (n: number) => `今日复习${n > 0 ? `（${n} 句）` : ''}`,
    placementBtn: '10 句快速自测',
    heroDescLead: '繁体通行本',
    heroDescUnique: '1,000 字零重复',
    heroDescMid: '，简体归并',
    heroDescMerged: '6 对异体',
    heroDescTail: '（云、发、并、戚、昆、洁）。循「青玉·初识 → 泥金·熟悉 → 朱印·化用」三阶点亮全篇。',
    progressTitle: '星图点亮进度',
    streak: (d: number) => `连续 ${d} 天`,
    litChars: (c: number) => `已点亮 ${c} / 1,000 字`,
    recentTitle: '最近学习',
    bookmarksTitle: (n: number) => `我的收藏（${n}）`,
    searchPlaceholder: '搜句号、字词、拼音/注音或标签（如 寸阴 / xiù / 惜时）...',
    allChapters: '全部篇章',
    allTiers: '全部星阶',
    allRhymes: '全部韵部',
    mergedBtn: '简繁归并字',
    bookmarkBtn: '收藏',
    bookmarkedBtn: '已收藏',
    backToTop: '回到顶部',
    companionTitle: '通篇朗诵 · 同步字幕',
    followRead: '跟读模式',
    repeatPaused: '跟读停顿中…',
    startRecite: '开始朗诵',
    continueRecite: '继续朗诵',
    pauseRecite: '暂停朗诵',
    studyThisVerse: '精读本句',
    consentAsk: '让《千字文》听得见：是否开启每次进入首页自动伴读？（随时可在「数据」里关闭）',
    consentYes: '开启自动朗读',
    consentNo: '暂不开启',
    autoplayBlocked: (id: number) => `浏览器限制了自动发声，轻触按钮即可从第 ${id} 句继续朗诵。`,
    tapToContinue: '轻触继续朗读',
    endOfAll: '（全篇终）',
  },
  trad: {
    brandTitle: '千字文·千機星圖',
    brandSub: '二百五十句 · 一千不重字',
    nav: { map: '星圖', study: '精讀', ink: '臨摹', practice: '訓練', apply: '化用' },
    dataBtn: '數據',
    footerTitle: '《千字文·千機星圖》 · 沉浸式互動學習',
    footerAbout: '備份與關於',
    focus: '專注',
    exitFocus: '退出專注',
    sleepTimer: '定時',
    scrollMode: '卷軸連讀',
    singleMode: '單句聚焦',
    transToggle: '譯',
    play: '播放',
    pause: '暫停',
    prev: '上一句',
    next: '下一句',
    fromStart: '從頭',
    resumePrefix: '上次聽至',
    continueVerse: (id: number) => `繼續第 ${id} 句`,
    startFirst: '從第一句精讀',
    todayReview: (n: number) => `今日複習${n > 0 ? `（${n} 句）` : ''}`,
    placementBtn: '10 句快速自測',
    heroDescLead: '繁體通行本',
    heroDescUnique: '1,000 字零重複',
    heroDescMid: '，簡體歸併',
    heroDescMerged: '6 對異體',
    heroDescTail: '（雲/云、髮/發、並/并、慼/戚、崑/昆、絜/潔）。循「青玉·初識 → 泥金·熟悉 → 朱印·化用」三階點亮全篇。',
    progressTitle: '星圖點亮進度',
    streak: (d: number) => `連續 ${d} 天`,
    litChars: (c: number) => `已點亮 ${c} / 1,000 字`,
    recentTitle: '最近學習',
    bookmarksTitle: (n: number) => `我的收藏（${n}）`,
    searchPlaceholder: '搜句號、字詞、拼音/注音或標籤（如 寸陰 / xiù / 惜時）...',
    allChapters: '全部篇章',
    allTiers: '全部星階',
    allRhymes: '全部韻部',
    mergedBtn: '簡繁歸併字',
    bookmarkBtn: '收藏',
    bookmarkedBtn: '已收藏',
    backToTop: '回到頂部',
    companionTitle: '通篇朗誦 · 同步字幕',
    followRead: '跟讀模式',
    repeatPaused: '跟讀停頓中…',
    startRecite: '開始朗誦',
    continueRecite: '繼續朗誦',
    pauseRecite: '暫停朗誦',
    studyThisVerse: '精讀本句',
    consentAsk: '讓《千字文》聽得見：是否開啟每次進入首頁自動伴讀？（隨時可在「數據」裡關閉）',
    consentYes: '開啟自動朗讀',
    consentNo: '暫不開啟',
    autoplayBlocked: (id: number) => `瀏覽器限制了自動發聲，輕觸按鈕即可從第 ${id} 句繼續朗誦。`,
    tapToContinue: '輕觸繼續朗讀',
    endOfAll: '（全篇終）',
  },
} as const;
