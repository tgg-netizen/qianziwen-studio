import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve('src/data');
const corePath = path.join(dataDir, 'verses.core.json');
const richPath = path.join(dataDir, 'verses.rich.json');
const richTradPath = path.join(dataDir, 'verses.rich.trad.json');
const metaPath = path.join(dataDir, 'characters.meta.json');

const core = JSON.parse(fs.readFileSync(corePath, 'utf8'));
const rich = JSON.parse(fs.readFileSync(richPath, 'utf8'));
const richTrad = JSON.parse(fs.readFileSync(richTradPath, 'utf8'));
const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));

const errors = [];

// 1. Exact verse count & character count
if (core.length !== 250) errors.push(`Expected 250 verses, got ${core.length}`);
if (meta.length !== 1000) errors.push(`Expected 1000 char entries, got ${meta.length}`);

// 2. Canonical Traditional 1000-character uniqueness (ZERO duplicates allowed!)
const tradSeen = new Map();
const simpSeen = new Map();
const ZHUYIN_RE = /^[˙ㄅ-ㄩ]+[ˊˇˋ]?$/;

for (const v of core) {
  if ([...v.text].length !== 4) errors.push(`Verse ${v.id} simplified != 4 chars: ${v.text}`);
  if ([...v.trad].length !== 4) errors.push(`Verse ${v.id} traditional != 4 chars: ${v.trad}`);
  if (!Array.isArray(v.pinyin) || v.pinyin.length !== 4 || v.pinyin.some((s) => !s || !/[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i.test(s))) {
    errors.push(`Verse ${v.id} has invalid pinyin: ${JSON.stringify(v.pinyin)}`);
  }
  if (!Array.isArray(v.zhuyin) || v.zhuyin.length !== 4 || v.zhuyin.some((s) => !ZHUYIN_RE.test(s))) {
    errors.push(`Verse ${v.id} has invalid zhuyin: ${JSON.stringify(v.zhuyin)}`);
  }
  if (!v.chapterTrad || !v.sectionTrad || !v.rhymeGroupTrad) {
    errors.push(`Verse ${v.id} missing Traditional chapter/section/rhyme metadata`);
  }
  [...v.trad].forEach((c, i) => {
    if (tradSeen.has(c)) {
      errors.push(`Duplicate Traditional char "${c}" at verse ${v.id}[${i}] (first at ${tradSeen.get(c)})`);
    } else {
      tradSeen.set(c, `${v.id}[${i}]`);
    }
  });
  [...v.text].forEach((c, i) => {
    if (!simpSeen.has(c)) simpSeen.set(c, []);
    simpSeen.get(c).push({ verseId: v.id, trad: [...v.trad][i] });
  });

  // 3. Rich data schema check (both Simplified and Traditional)
  const r = rich[String(v.id)];
  const rt = richTrad[String(v.id)];
  if (!r || typeof r.translation !== 'string' || r.translation.length < 4) {
    errors.push(`Verse ${v.id} missing rich translation`);
  }
  if (!rt || typeof rt.translation !== 'string' || rt.translation.length < 4) {
    errors.push(`Verse ${v.id} missing Traditional rich translation`);
  }
}

// 4. Verify expected 6 Simplified-merged characters
const simpDups = [...simpSeen.entries()]
  .filter(([, arr]) => arr.length > 1)
  .map(([c]) => c)
  .sort();
const expectedDups = ['云', '并', '发', '戚', '昆', '洁'].sort();
if (JSON.stringify(simpDups) !== JSON.stringify(expectedDups)) {
  errors.push(`Simplified duplicates mismatch. Expected ${expectedDups.join(',')}, got ${simpDups.join(',')}`);
}

// 5. Verify no orphan keys in rich JSON
for (const key of Object.keys(rich)) {
  const n = Number(key);
  if (!Number.isInteger(n) || n < 1 || n > 250) {
    errors.push(`Orphan key in verses.rich.json: ${key}`);
  }
}

// 6. Verify file size budgets
const budgets = [
  ['verses.core.json', corePath, 300 * 1024],
  ['verses.rich.json', richPath, 250 * 1024],
  ['verses.rich.trad.json', richTradPath, 250 * 1024],
  ['characters.meta.json', metaPath, 180 * 1024],
];
for (const [name, p, maxBytes] of budgets) {
  const size = fs.statSync(p).size;
  if (size > maxBytes) {
    errors.push(`${name} exceeds size budget: ${(size / 1024).toFixed(1)} KB > ${(maxBytes / 1024).toFixed(1)} KB`);
  }
}

if (errors.length > 0) {
  console.error('❌ Qianziwen text verification FAILED:\n' + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}

console.log('✅ Qianziwen text verification PASSED');
console.log(`   - Verses: ${core.length}`);
console.log(`   - Unique Traditional characters: ${tradSeen.size} / 1000 (0 duplicates)`);
console.log(`   - Zhuyin bopomofo: ${core.length * 4} syllables verified`);
console.log(`   - Simplified-merged characters (${simpDups.length}): ${simpDups.join('、')}`);
console.log(
  `   - Sizes: core=${(fs.statSync(corePath).size / 1024).toFixed(1)}KB, rich=${(fs.statSync(richPath).size / 1024).toFixed(1)}KB, richTrad=${(fs.statSync(richTradPath).size / 1024).toFixed(1)}KB`
);
