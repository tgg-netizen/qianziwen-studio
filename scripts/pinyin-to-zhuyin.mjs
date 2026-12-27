// Deterministic Pinyin (with tone marks) -> Zhuyin / Bopomofo (ㄅㄆㄇㄈ) converter
// Preserves all classical polyphone readings from verified verses.core.json pinyin arrays.

const TONE_MAP = {
  ā: ['a', 1], á: ['a', 2], ǎ: ['a', 3], à: ['a', 4],
  ē: ['e', 1], é: ['e', 2], ě: ['e', 3], è: ['e', 4],
  ī: ['i', 1], í: ['i', 2], ǐ: ['i', 3], ì: ['i', 4],
  ō: ['o', 1], ó: ['o', 2], ǒ: ['o', 3], ò: ['o', 4],
  ū: ['u', 1], ú: ['u', 2], ǔ: ['u', 3], ù: ['u', 4],
  ǖ: ['v', 1], ǘ: ['v', 2], ǚ: ['v', 3], ǜ: ['v', 4],
  ü: ['v', 0],
};

const TONE_MARK = {
  0: '',
  1: '',
  2: 'ˊ',
  3: 'ˇ',
  4: 'ˋ',
  5: '˙',
};

const INITIALS = [
  ['zh', 'ㄓ'], ['ch', 'ㄔ'], ['sh', 'ㄕ'],
  ['b', 'ㄅ'], ['p', 'ㄆ'], ['m', 'ㄇ'], ['f', 'ㄈ'],
  ['d', 'ㄉ'], ['t', 'ㄊ'], ['n', 'ㄋ'], ['l', 'ㄌ'],
  ['g', 'ㄍ'], ['k', 'ㄎ'], ['h', 'ㄏ'],
  ['j', 'ㄐ'], ['q', 'ㄑ'], ['x', 'ㄒ'],
  ['r', 'ㄖ'], ['z', 'ㄗ'], ['c', 'ㄘ'], ['s', 'ㄙ'],
];

const FINALS = {
  a: 'ㄚ', o: 'ㄛ', e: 'ㄜ', ai: 'ㄞ', ei: 'ㄟ', ao: 'ㄠ', ou: 'ㄡ',
  an: 'ㄢ', en: 'ㄣ', ang: 'ㄤ', eng: 'ㄥ', er: 'ㄦ',
  i: 'ㄧ', ia: 'ㄧㄚ', io: 'ㄧㄛ', ie: 'ㄧㄝ', iai: 'ㄧㄞ', iao: 'ㄧㄠ',
  iu: 'ㄧㄡ', iou: 'ㄧㄡ', ian: 'ㄧㄢ', in: 'ㄧㄣ', iang: 'ㄧㄤ', ing: 'ㄧㄥ',
  u: 'ㄨ', ua: 'ㄨㄚ', uo: 'ㄨㄛ', uai: 'ㄨㄞ', ui: 'ㄨㄟ', uei: 'ㄨㄟ',
  uan: 'ㄨㄢ', un: 'ㄨㄣ', uen: 'ㄨㄣ', uang: 'ㄨㄤ', ueng: 'ㄨㄥ', ong: 'ㄨㄥ',
  v: 'ㄩ', ve: 'ㄩㄝ', van: 'ㄩㄢ', vn: 'ㄩㄣ', iong: 'ㄩㄥ',
};

export function pinyinToZhuyin(raw) {
  let plain = '';
  let tone = 1; // default 1st tone (unmarked neutral handled below)
  let hasMark = false;
  for (const ch of raw.trim().toLowerCase()) {
    if (TONE_MAP[ch]) {
      const [base, t] = TONE_MAP[ch];
      plain += base;
      if (t > 0) {
        tone = t;
        hasMark = true;
      }
    } else {
      plain += ch;
    }
  }
  if (!hasMark) tone = 5;

  // Special whole-syllable / y / w normalizations
  if (plain === 'yi') plain = 'i';
  else if (plain === 'yin') plain = 'in';
  else if (plain === 'ying') plain = 'ing';
  else if (plain === 'yu') plain = 'v';
  else if (plain === 'yue') plain = 've';
  else if (plain === 'yuan') plain = 'van';
  else if (plain === 'yun') plain = 'vn';
  else if (plain === 'yong') plain = 'iong';
  else if (plain.startsWith('y')) plain = 'i' + plain.slice(1);
  else if (plain === 'wu') plain = 'u';
  else if (plain.startsWith('w')) plain = 'u' + plain.slice(1);

  let initZy = '';
  let rest = plain;
  let initPy = '';
  for (const [py, zy] of INITIALS) {
    if (plain.startsWith(py)) {
      initPy = py;
      initZy = zy;
      rest = plain.slice(py.length);
      break;
    }
  }

  // Handle j/q/x + u -> v (ü)
  if ((initPy === 'j' || initPy === 'q' || initPy === 'x') && rest.startsWith('u')) {
    rest = 'v' + rest.slice(1);
  }

  // Handle empty-rime apical vowels: zhi/chi/shi/ri/zi/ci/si
  let finZy = '';
  if (['zh', 'ch', 'sh', 'r', 'z', 'c', 's'].includes(initPy) && rest === 'i') {
    finZy = '';
  } else if (FINALS[rest] !== undefined) {
    finZy = FINALS[rest];
  } else {
    throw new Error(`Unknown pinyin final "${rest}" from "${raw}" (plain="${plain}")`);
  }

  const mark = TONE_MARK[tone];
  return tone === 5 ? `${mark}${initZy}${finZy}` : `${initZy}${finZy}${mark}`;
}
