import fs from 'node:fs';
import path from 'node:path';
import { pinyin } from 'pinyin-pro';
import * as OpenCC from 'opencc-js';
import { pinyinToZhuyin } from './pinyin-to-zhuyin.mjs';

const conv = OpenCC.Converter({ from: 'cn', to: 'tw' });
const toTrad = (str) => (str ? conv(str) : str);

// Text-keyed classical polyphone overrides (immune to verse index drift!)
const PINYIN_BY_TEXT = {
  '辰宿列张': ['chén', 'xiù', 'liè', 'zhāng'],
  '秋收冬藏': ['qiū', 'shōu', 'dōng', 'cáng'],
  '闰余成岁': ['rùn', 'yú', 'chéng', 'suì'],
  '律吕调阳': ['lǜ', 'lǚ', 'tiáo', 'yáng'],
  '露结为霜': ['lù', 'jié', 'wéi', 'shuāng'],
  '金生丽水': ['jīn', 'shēng', 'lì', 'shuǐ'],
  '剑号巨阙': ['jiàn', 'hào', 'jù', 'què'],
  '菜重芥姜': ['cài', 'zhòng', 'jiè', 'jiāng'],
  '吊民伐罪': ['diào', 'mín', 'fá', 'zuì'],
  '坐朝问道': ['zuò', 'cháo', 'wèn', 'dào'],
  '率宾归王': ['shuài', 'bīn', 'guī', 'wáng'],
  '化被草木': ['huà', 'bèi', 'cǎo', 'mù'],
  '盖此身发': ['gài', 'cǐ', 'shēn', 'fà'],
  '女慕贞洁': ['nǚ', 'mù', 'zhēn', 'jié'],
  '靡恃己长': ['mí', 'shì', 'jǐ', 'cháng'],
  '信使可覆': ['xìn', 'shǐ', 'kě', 'fù'],
  '器欲难量': ['qì', 'yù', 'nán', 'liáng'],
  '景行维贤': ['jǐng', 'xíng', 'wéi', 'xián'],
  '空谷传声': ['kōng', 'gǔ', 'chuán', 'shēng'],
  '祸因恶积': ['huò', 'yīn', 'è', 'jī'],
  '曰严与敬': ['yuē', 'yán', 'yǔ', 'jìng'],
  '孝当竭力': ['xiào', 'dāng', 'jié', 'lì'],
  '夙兴温凊': ['sù', 'xīng', 'wēn', 'qìng'],
  '如松之盛': ['rú', 'sōng', 'zhī', 'shèng'],
  '摄职从政': ['shè', 'zhí', 'cóng', 'zhèng'],
  '乐殊贵贱': ['yuè', 'shū', 'guì', 'jiàn'],
  '礼别尊卑': ['lǐ', 'bié', 'zūn', 'bēi'],
  '交友投分': ['jiāo', 'yǒu', 'tóu', 'fèn'],
  '切磨箴规': ['qiē', 'mó', 'zhēn', 'guī'],
  '好爵自縻': ['hǎo', 'jué', 'zì', 'mí'],
  '都邑华夏': ['dū', 'yì', 'huá', 'xià'],
  '背邙面洛': ['bèi', 'máng', 'miàn', 'luò'],
  '楼观飞惊': ['lóu', 'guàn', 'fēi', 'jīng'],
  '甲帐对楹': ['jiǎ', 'zhàng', 'duì', 'yíng'],
  '弁转疑星': ['biàn', 'zhuǎn', 'yí', 'xīng'],
  '杜稿钟隶': ['dù', 'gǎo', 'zhōng', 'lì'],
  '府罗将相': ['fǔ', 'luó', 'jiàng', 'xiàng'],
  '路侠槐卿': ['lù', 'xiá', 'huái', 'qīng'],
  '家给千兵': ['jiā', 'jǐ', 'qiān', 'bīng'],
  '高冠陪辇': ['gāo', 'guān', 'péi', 'niǎn'],
  '车驾肥轻': ['chē', 'jià', 'féi', 'qīng'],
  '磻溪伊尹': ['pán', 'xī', 'yī', 'yǐn'],
  '佐时阿衡': ['zuǒ', 'shí', 'ā', 'héng'],
  '绮回汉惠': ['qǐ', 'huí', 'hàn', 'huì'],
  '说感武丁': ['yuè', 'gǎn', 'wǔ', 'dīng'],
  '俊乂密勿': ['jùn', 'yì', 'mì', 'wù'],
  '晋楚更霸': ['jìn', 'chǔ', 'gēng', 'bà'],
  '赵魏困横': ['zhào', 'wèi', 'kùn', 'héng'],
  '何遵约法': ['hé', 'zūn', 'yuē', 'fǎ'],
  '起翦颇牧': ['qǐ', 'jiǎn', 'pō', 'mù'],
  '百郡秦并': ['bǎi', 'jùn', 'qín', 'bìng'],
  '禅主云亭': ['shàn', 'zhǔ', 'yún', 'tíng'],
  '昆池碣石': ['kūn', 'chí', 'jié', 'shí'],
  '俶载南亩': ['chù', 'zǎi', 'nán', 'mǔ'],
  '庶几中庸': ['shù', 'jī', 'zhōng', 'yōng'],
  '省躬讥诫': ['xǐng', 'gōng', 'jī', 'jiè'],
  '索居闲处': ['suǒ', 'jū', 'xián', 'chǔ'],
  '求古寻论': ['qiú', 'gǔ', 'xún', 'lùn'],
  '欣奏累遣': ['xīn', 'zòu', 'lěi', 'qiǎn'],
  '渠荷的历': ['qú', 'hé', 'dì', 'lì'],
  '游鹍独运': ['yóu', 'kūn', 'dú', 'yùn'],
  '易輶攸畏': ['yì', 'yóu', 'yōu', 'wèi'],
  '属耳垣墙': ['zhǔ', 'ěr', 'yuán', 'qiáng'],
  '老少异粮': ['lǎo', 'shào', 'yì', 'liáng'],
  '纨扇圆洁': ['wán', 'shàn', 'yuán', 'jié'],
  '稽颡再拜': ['qǐ', 'sǎng', 'zài', 'bài'],
  '笺牒简要': ['jiān', 'dié', 'jiǎn', 'yào'],
  '并皆佳妙': ['bìng', 'jiē', 'jiā', 'miào'],
  '璇玑悬斡': ['xuán', 'jī', 'xuán', 'wò'],
  '矩步引领': ['jǔ', 'bù', 'yǐn', 'lǐng'],
  '束带矜庄': ['shù', 'dài', 'jīn', 'zhuāng'],
  '焉哉乎也': ['yān', 'zāi', 'hū', 'yě'],
};

const POLYPHONE_NOTE_BY_TEXT = {
  '辰宿列张': '宿：此处读 xiù（星宿）',
  '律吕调阳': '调：此处读 tiáo（协调）',
  '金生丽水': '丽：此处读 lì（丽水）',
  '菜重芥姜': '重：此处读 zhòng（看重）',
  '吊民伐罪': '吊：此处读 diào（慰问）',
  '坐朝问道': '朝：此处读 cháo（朝廷）',
  '率宾归王': '率：此处读 shuài（带领、纷纷）',
  '化被草木': '被：此处读 bèi（覆盖、泽被）',
  '盖此身发': '发：此处读 fà（毛发，繁体「髮」）',
  '器欲难量': '量：此处读 liáng（衡量、估量）',
  '景行维贤': '行：此处读 xíng（德行）',
  '空谷传声': '传：此处读 chuán（传递）',
  '祸因恶积': '恶：此处读 è（恶事）',
  '夙兴温凊': '凊：读 qìng（清凉）',
  '如松之盛': '盛：此处读 shèng（繁茂）',
  '乐殊贵贱': '乐：此处读 yuè（礼乐）',
  '交友投分': '分：此处读 fèn（情分）',
  '好爵自縻': '好：此处读 hǎo（美好）',
  '都邑华夏': '都：此处读 dū（都城）',
  '背邙面洛': '背：此处读 bèi（背靠）',
  '路侠槐卿': '侠：通「夹」，读 xiá',
  '家给千兵': '给：此处读 jǐ（供给）',
  '佐时阿衡': '阿：此处读 ā（阿衡）',
  '说感武丁': '说：此处读 yuè（傅说）',
  '晋楚更霸': '更：此处读 gēng（轮流）',
  '赵魏困横': '横：此处读 héng（连横）',
  '起翦颇牧': '颇：此处读 pō（廉颇）',
  '百郡秦并': '并：此处读 bìng（兼并）',
  '禅主云亭': '禅：此处读 shàn（封禅）',
  '俶载南亩': '载：此处读 zǎi（开始）',
  '庶几中庸': '几：此处读 jī（接近）',
  '省躬讥诫': '省：此处读 xǐng（反省）',
  '索居闲处': '处：此处读 chǔ（居住）',
  '欣奏累遣': '累：此处读 lěi（忧累）',
  '渠荷的历': '的：此处读 dì（鲜明）',
  '属耳垣墙': '属：此处读 zhǔ（连接、附着）',
  '老少异粮': '少：此处读 shào（年少）',
  '稽颡再拜': '稽：此处读 qǐ（稽颡，额头触地）',
  '璇玑悬斡': '斡：读 wò（运转）',
};

const dataDir = path.resolve('src/data');
const corePath = path.join(dataDir, 'verses.core.json');
const richPath = path.join(dataDir, 'verses.rich.json');
const richTradPath = path.join(dataDir, 'verses.rich.trad.json');

const core = JSON.parse(fs.readFileSync(corePath, 'utf8'));
const rich = JSON.parse(fs.readFileSync(richPath, 'utf8'));

for (const v of core) {
  v.pinyin = PINYIN_BY_TEXT[v.text] || pinyin(v.text, { type: 'array', toneType: 'symbol', nonZh: 'consecutive' });
  v.polyphoneNote = POLYPHONE_NOTE_BY_TEXT[v.text] || null;
  v.zhuyin = v.pinyin.map((py) => pinyinToZhuyin(py));
  v.chapterTrad = toTrad(v.chapter);
  v.sectionTrad = toTrad(v.section);
  v.rhymeGroupTrad = toTrad(v.rhymeGroup);
  v.tagsTrad = v.tags.map((t) => toTrad(t));
  v.polyphoneNoteTrad = v.polyphoneNote ? toTrad(v.polyphoneNote) : null;
  v.variantTrad = v.variant ? toTrad(v.variant) : null;
}

const richTrad = {};
for (const [id, r] of Object.entries(rich)) {
  richTrad[id] = {
    translation: toTrad(r.translation),
    allusion: r.allusion ? toTrad(r.allusion) : null,
    idioms: Array.isArray(r.idioms) ? r.idioms.map((x) => toTrad(x)) : [],
    modernUsage: toTrad(r.modernUsage),
    scene: toTrad(r.scene),
  };
}

// Sanity check: every polyphoneNote's lead char MUST be inside v.text!
for (const v of core) {
  if (v.polyphoneNote) {
    const ch = v.polyphoneNote[0];
    if (!v.text.includes(ch)) {
      throw new Error(`Misaligned polyphoneNote on #${v.id} ${v.text}: ${v.polyphoneNote}`);
    }
  }
}

fs.writeFileSync(corePath, JSON.stringify(core, null, 2));
fs.writeFileSync(richTradPath, JSON.stringify(richTrad, null, 2));

console.log(`✅ Rebuilt & aligned all ${core.length} verses with verified pinyin, Zhuyin, and Traditional metadata.`);
console.log('Check #165:', core[164].trad, core[164].pinyin, core[164].zhuyin);
console.log('Check #219:', core[218].trad, core[218].pinyin, core[218].zhuyin);
console.log('Check #221:', core[220].trad, core[220].pinyin, core[220].zhuyin);
console.log('Check #239:', core[238].trad, core[238].pinyin, core[238].zhuyin);
