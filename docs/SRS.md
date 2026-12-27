# 《中国古典经典交互学习引擎》软件需求说明书（SRS）

| 文档属性 | 内容 |
| --- | --- |
| **文档版本** | **v2.0**（基于 `qianziwen-studio v1.0.0` 正式定版 / V2.4 实战验证基线全面升级） |
| **文档标准** | 参考 ISO/IEC/IEEE 29148 务实裁剪，面向工程直接开发与 AI 辅助复现 |
| **参考实现** | `tgg-netizen/qianziwen-studio` `v1.0.0`（主站 `1000w.ccwu.cc`） / `qianziwen-mirror`（镜像 `8848.devs.li`） |
| **下一参考实例** | `tgg-netizen/jingshitongyan-studio`（《警世通言》分卷白话小说版） |
| **适用范围** | 任意中国古典文献的交互式静态学习 Web/PWA 应用（韵文、蒙学、诗词、语录、长篇白话话本小说） |
| **核心理念** | **一套底座引擎，多份个性经典** —— 底层能力只做一次，通过「经典配置包（Classic Profile Pack）」呈现每部经典的独特气质、体裁结构、加载策略与学习侧重点 |

> [!NOTE]
> 文中示例的明代白话短篇小说集按史实写作 **《警世通言》／《醒世恒言》**（冯梦龙「三言」代表作，常被口语合称为「警世恒言」）。v2.0 已针对分卷长篇话本补充**按卷懒加载、章节级音频切片、入话诗/正话/对白/赞诗排版、人物卡与书签批注**的完整架构规格。

---

## 1. 产品目标与核心架构原则

### 1.1 核心公式
```text
一款有灵魂的古典学习产品 = 通用学习引擎 (Engine) + 经典个性配置包 (Classic Profile Pack)
```

- **内容与引擎解耦**：严禁把篇章数量、每句字数（如写死 4 字）、音色数量、节拍模式、配色、校验规则硬编码进 UI 组件。
- **一个知识单元，多种学习方式**：同一份结构化原文同时驱动「总览/回目导航 · 多音色伴读 · 助记/助眠音景 · 全屏专注 · 精读赏析 · 书写临摹（可选）· 间隔训练（按体裁裁剪）· 摘抄海报导出」。
- **零后端纯静态优先**：默认无登录即开即用，全部进度、混音偏好、断点与勘误记录留在当前设备浏览器（`localStorage v4`），支持 JSON 导入/导出 LWW 合并，可零成本托管于 GitHub Pages 双域名镜像。
- **校勘与版权底线**：原文采用公有领域通行底本；字体优先 SIL OFL-1.1 开源字库（长篇小说可回退系统衬线栈并支持用户本地导入字库）；朗诵采用合法授权录音或神经语音合成（及用户 BYOK 接口），严禁盗取第三方视频平台受版权保护音轨。

### 1.2 系统分层架构（v2.0）

```mermaid
flowchart TB
  subgraph Pack["Classic Profile Pack (可插拔经典包 v2)"]
    M["manifest.json (schemaVersion: 2 / 体裁 / 功能开关 / 加载策略)"]
    C["units.core.json 或 catalog.json + vol-XX.json"]
    R["units.rich.json & .trad.json (译注 / 典故 / 人物 / 评点)"]
    A["audio/voices.json + 多音色 MP3 + cues.json (整轨或按卷切片)"]
    P["pronunciation-overrides.json (text-keyed 校音勘正表)"]
    F["fonts/* (韵文子集 .woff2 / 小说展示字子集+系统衬线)"]
    T["theme (专属色板 / 印章 / 意境画卷 / 默认音景)"]
  end

  subgraph Engine["Generic Classics Learning Engine v2.0 (通用底座)"]
    I18N["简繁全语境与注音切换 (i18n + Bopomofo)"]
    PLAY["多音色伴读引擎 (断点续读 / 0.9x / 切换保断点 / 睡眠定时)"]
    AMB["Web Audio 10 音景混音器 (专注5 + 助眠5 / 双独立滑块 / 8s双轨渐隐)"]
    BYOK["可插拔 TTS 试听 (BYOK /v1/audio/speech) & 勘误反馈闭环"]
    FOC["全屏专注层 (卷轴连读 / 单句聚焦 / Wake Lock)"]
    STU["精读/听读舞台 (按体裁动态装配侧栏与排版)"]
    INK["五字体临摹板 (可选启用 / 描红·临写·背写)"]
    MEM["SM-2 复习与训练引擎 / 小说书签批注"]
    EXP["活用转化、摘抄本与印章海报导出"]
    STO["localStorage v4 状态与 LWW 备份"]
  end

  subgraph Pipe["构建与校验流水线 (CI)"]
    GEN["数据生成 / OpenCC / Pinyin→Zhuyin"]
    TTS["scripts/generate-voice.py (edge-tts / openai-compat)"]
    SUB["pyftsubset 字体子集化"]
    VER["verify-text.mjs / verify-novel.mjs (经典专属校勘断言)"]
  end

  Pipe --> Pack
  Pack --> Engine
  Engine --> GH["GitHub Pages 主站 + 镜像双域名"]
```

---

## 2. 经典配置包（`ClassicProfile` v2）统一契约

将具体经典的学习单位抽象为通用概念：**「学习单元（`Unit`）」**（在韵文中为「句」，在诗词中为「联/首」，在语录中为「章/则」，在白话小说中为「段/节」）。

### 2.1 `manifest.json` 接口定义（`schemaVersion: 2`）

```ts
export type ClassicGenre =
  | 'four-char-rhyme'   // 四言韵文（如《千字文》《诗经》四言）
  | 'three-char-primer' // 三言蒙学（如《三字经》《弟子规》）
  | 'poetry-lyric'      // 诗词曲赋（如《唐诗三百首》《宋词》）
  | 'analects-dialogue' // 语录思辨（如《论语》《孟子》《道德经》）
  | 'vernacular-novel'; // 长篇分卷白话小说（如《警世通言》《醒世恒言》）

export interface ClassicManifestV2 {
  schemaVersion: 2;
  id: string;                     // "qianziwen" | "sanzijing" | "jingshitongyan"
  releaseVersion?: string;        // 例如 "1.0.0"
  title: { simp: string; trad: string };
  subtitle: { simp: string; trad: string };
  sealChar: string;               // 品牌朱印单字，如 "千" / "三" / "警"
  author: { simp: string; trad: string };
  era: { simp: string; trad: string };
  genre: ClassicGenre;

  // 内容加载策略（短篇一次加载；长篇小说必须按卷懒加载）
  contentLoading: 'eager' | 'lazy-by-group';

  // 层级命名（不同经典叫法不同）
  hierarchyLabels: {
    group: { simp: string; trad: string };   // 篇章 / 卷 / 风雅颂 / 回目
    section: { simp: string; trad: string }; // 节段 / 章 / 折
    unit: { simp: string; trad: string };    // 句 / 联 / 则 / 首 / 段
  };

  // 默认顶栏/底栏导航裁剪（按体裁突出核心入口）
  defaultNavTabs: string[];       // 韵文: ["starmap","study","brush","practice","apply"]
                                  // 小说: ["catalog","reader","cast","notes"]

  // 功能开关（决定每部经典的「个性」）
  features: {
    starmapMatrix: boolean;       // 星图/矩阵总览（韵文/蒙学强开启）
    brushBoard: boolean;          // 书法临摹板（千字文开启；小说默认关闭）
    rhymeFilter: boolean;         // 韵辙筛选
    feihuaGame: boolean;          // 飞花令
    characterDiff: boolean;       // 简繁归并异体对比（千字文开启）
    speakerTimeline: boolean;     // 人物卡/对话角色标记（论语/小说开启）
    episodeSummary: boolean;      // 情节点/梗概卡（小说开启）
    openingVerse: boolean;        // 入话诗/卷首引诗与收尾赞诗特殊排版（话本开启）
    comparisonView: boolean;      // 原文与现代场景转化器
    byokTtsEnabled: boolean;      // 浏览器端 BYOK /v1/audio/speech 试听
    pronunciationFlagging: boolean;// 在线「标错读音 → 勘误」闭环
  };

  // 多音色音频与阅读默认参数
  audioDefaults: {
    audioMode: 'single-track' | 'per-chapter';     // 短篇整轨 / 小说分卷切片
    defaultRate: number;                           // 通用默认 0.9
    beatPattern: '2-2' | '2-1' | '2-2-3' | 'free'; // 节拍模式
    defaultFocusLayout: 'scroll' | 'single';       // 默认卷轴连读
    followReadPauseMs: number;                     // 跟读停顿毫秒数
    defaultVoiceId: string;                        // 默认音色 ID（如 "yunyang"）
    voicesManifestUrl: string | null;              // 例如 "/audio/voices.json?v=2"
    pronunciationOverridesPath?: string;           // "scripts/pronunciation-overrides.json"
  };

  // Web Audio 背景音景默认配置
  ambienceDefaults: {
    enabled: boolean;
    defaultId: 'off' | 'rain' | 'wind' | 'brook' | 'guqin' | 'alpha'
      | 'brown' | 'pink' | 'ocean' | 'hearth' | 'bell';
    defaultVolume: number;        // 建议 0.18–0.25，默认 0.22
  };

  // 字体与视觉个性
  themeDefaults: {
    defaultTheme: 'paper' | 'night';
    defaultFontKey: 'kai' | 'yan' | 'li' | 'song' | 'hei';
    paperAccentSeal: string;      // 经典专属印色（如千字文 #b83b2a / 警世通言 #8a3324）
    paperAccentJade: string;
    paperAccentGold: string;
    nightBg: string;              // 夜间底色（如星夜 #0c1320 / 檀木 #14100d）
    ogCoverPath: string;
  };

  // 校验规则（传递给 scripts/verify-*.mjs）
  verifyRules: {
    expectedGroupCount?: number;              // 如《警世通言》= 40 卷
    expectedUnitCount?: number;               // 如《千字文》= 250 句
    expectedCharLengthPerUnit?: number;       // 千字文=4；三字经=3；小说不填（变长）
    requireUniqueTraditionalChars?: boolean;  // 仅《千字文》= true
    expectedSimplifiedDuplicates?: string[];  // 仅《千字文》= ['云','并','发','戚','昆','洁']
    requireBalancedQuotes?: boolean;          // 小说/话本 = true（「」成对闭合）
    requirePhoneticSync: boolean;             // 强制校验 pinyin/zhuyin 与单元字数匹配
    maxBundleKb: {
      core: number;
      rich: number;
      richTrad: number;
      perChapterMaxKb?: number;               // 小说单卷 JSON gzip 上限（如 60 KB）
    };
  };
}
```

### 2.2 泛化学习单元（`ClassicUnit` v2）

```ts
export type SegmentType =
  | 'title'         // 卷题/篇题
  | 'opening-poem'  // 话本入话诗词 / 引子诗
  | 'prologue'      // 话本入话议论 / 典故引子
  | 'narrative'     // 正文叙事
  | 'dialogue'      // 人物对话
  | 'closing-poem'  // 话本收尾赞诗 / 警世结语
  | 'commentary';   // 评点/注疏

export interface ClassicUnit {
  id: number;                 // 卷内或全局顺序 ID (1..N)
  orderCode: string;          // 展示编号，如 "#001" 或 "卷一·03"
  text: string;               // 简体规范文本
  trad: string;               // 繁体底本（优先保留古籍用字）
  pinyin?: string[];          // 短篇逐字必填；长篇小说按难字/多音字选填（词注表驱动）
  zhuyin?: string[];          // 由核校后的 pinyin 确定性转换（ㄅㄆㄇㄈ）
  groupId: number;
  groupName: { simp: string; trad: string };
  sectionId?: number;
  sectionName?: { simp: string; trad: string };
  rhymeGroup?: { simp: string; trad: string };
  tags: { simp: string[]; trad: string[] };
  difficulty: 1 | 2 | 3;
  // 体裁扩展字段
  segmentType?: SegmentType;                           // 话本排印层级
  polyphoneNote?: { simp: string; trad: string } | null;
  variant?: { simp: string; trad: string } | null;
  speaker?: { simp: string; trad: string } | null;     // 语录/小说：说话人
  characterRefs?: string[];                            // 小说：本段出场人物 ID
  plotBeat?: { simp: string; trad: string } | null;    // 小说：情节节点（起/承/转/合）
  glosses?: Array<{                                    // 小说：明代俗语/典故行内词注
    term: string;
    pinyin?: string;
    meaning: { simp: string; trad: string };
  }>;
  relatedUnitIds?: number[];                           // 知识关联边
}
```

### 2.3 多音色清单契约（`public/audio/voices.json` v2）

```ts
export interface VoicePackEntry {
  id: string;                     // "yunyang" | "xiaoxiao" | "yunxi" | "yunjhe" | ...
  label: { simp: string; trad: string };
  tag: { simp: string; trad: string };
  desc: { simp: string; trad: string };
  audioUrl: string;               // 支持 ?v=2 防缓存参数；分卷模式使用模板或分卷清单
  cuesUrl: string;
  durationMs: number;
  provider: 'edge-tts' | 'openai-compat' | 'human-recording';
  voiceCode: string;              // 如 "zh-CN-YunyangNeural"
}

export interface VoicesManifest {
  version: string;
  defaultVoiceId: string;
  voices: VoicePackEntry[];
}
```

---

## 3. 多经典「个性差异化矩阵」

同一套引擎与 SRS，只需更换 `ClassicProfile Pack`，即可长出气质迥异的产品体验：

| 经典名称 | 体裁 / 加载策略 | 印章 & 主色 | 默认导航裁剪 | 音频与音景建议 | **重点强化亮点** | **专属校勘门禁** |
| --- | --- | --- | --- | --- | --- | --- |
| **《千字文》**（已定版 `v1.0.0`） | 四言韵文 · `eager` / `single-track` | `千` · 朱砂 + 靛青星夜 | `星图 / 精读 / 临摹 / 训练 / 化用` | `2-2` 拍 · 4 套音色 · `0.9x` | 1,000 字收集星图、**简繁 6 对归并字**、五字体书法临摹、木鱼吟诵、现代写作转化器 | `250` 句 × `4` 字、**繁体 1,000 字零重复**、6 对归并字、45 条 text-keyed 校音 |
| **《三字经》** | 三言蒙学 · `eager` / `single-track` | `三` · 丹朱 + 竹青宣纸 | `星图 / 精读 / 临摹 / 训练 / 化用` | `2-1` 拍 · 温润女声/童声 · `0.85x` | 历代朝代时间轴、亲子跟读打卡、楷书启蒙描红 | 每句 `3` 字、宋/明清/民国增补版本标记 |
| **《诗经》** | 四言乐歌 · `eager` / `per-chapter` | `詩` · 蒹葭青 + 素绢白 | `目录 / 赏析 / 意象 / 诵读` | `2-2` 拍 · 古琴禅韵 · `0.85x` | 风/雅/颂三区、草木比兴图鉴、重章叠句对比高亮 | 叠章关联、毛诗注疏与今译来源分离 |
| **《论语》** | 语录思辨 · `eager` / `per-chapter` | `論` · 墨玄 + 泥金暖纸 | `目录 / 精读 / 弟子 / 摘录` | 自由散拍 · `0.9x` | 弟子对话标签、仁/礼/学/政主题聚类、延伸思辨卡 | 20 篇结构、`speaker` 字段校验 |
| **《警世通言》/《醒世恒言》**（筹备中） | 白话短篇小说 · **`lazy-by-group` / `per-chapter`** | `警` / `醒` · **绛褐 + 檀木夜灯** | **`回目 / 听读 / 人物 / 书摘`** | 自由散拍 · 评书男声/温润女声 · `0.95x` + 睡前褐噪/海浪/古琴 | **40 卷总目 + 按卷懒加载**、**入话诗/正话/对白/赞诗排版**、**人物卡与情节脉络**、**睡前双轨渐隐听书** | 40 卷目录完整、**「」引号成对闭合**、段级 `segmentType` 合法、单卷 JSON ≤ 60 KB gzip |
| **《增广贤文》/《弟子规》** | 蒙学格言 · `eager` / `single-track` | `賢` / `規` · 松烟 + 琥珀 | `星图 / 精读 / 临摹 / 训练 / 化用` | `2-2` / `3-3` 拍 | 场景检索引句、家庭共读进度、朱印分享卡片 | 句长与对偶成对校验 |

---

## 4. 功能性需求规格（Functional Requirements）

> 优先级说明：**P0** = 引擎必备核心；**P1** = 核心体验增强；**P2** = 生态与智能化预留。

### FR-01 总览导航、快速续学与长列表优化（P0）
- 首页顶部提供「继续第 X 单元 / 第 X 卷」「今日待复习 Y 单元」「最近学习（≤8 条）」「我的收藏 / 书签」。
- 单元总数超过 `40` 时按篇章/回目**默认折叠**（自动展开上次所在组），提供毫秒级关键词/标签搜索过滤与「回到顶部」按钮。
- 进度统计**统一单位**（严禁混用按字进度条与按句计数）；星阶图例直标 `灰星·未识 / 青玉·初识 / 泥金·熟悉 / 朱印·化用`。

### FR-02 简繁全语境双轨与注音符号体系（P0）
- 切换 `简 / 繁` 必须同步切换：全站 UI、篇章/标签/异文/详注、`<html lang="zh-CN" | "zh-Hant">`、`document.title`。
- 注音策略 4 档：`auto`（**简→汉语拼音，繁→台湾注音符号ㄅㄆㄇㄈ**）、`pinyin`、`zhuyin`、`off`。
- **防偏移红线**：多音字与 TTS 校音必须**以规范原文文本为键（text-keyed）**；`zhuyin` 必须由核校后的 `pinyin` 确定性生成。

### FR-03 精读/听读舞台与分层注释（P0）
- 意境画卷（`InkCanvas`）默认收起且语境严格匹配当前单元。
- 韵文模式展示：原文 → 标音与多音字徽章 → 译文 → 版本异文 → 典故 3 步剧场 → 延伸思辨提问。
- 小说模式展示：卷题 → **入话诗词（居中韵排）→ 入话引子 → 正话叙事 / 人物对白（缩进与说话人标记）→ 收尾赞诗**；点击难词/俗语弹出解释气泡。
- 精读页提供 **`标错读音`** 按钮，直接记入本地勘误清单（见 FR-14）。

### FR-04 伴读播放器与首页主动陪伴（P0）
- 单一共享 `HTMLAudioElement` 由 MP3 + 精确字符/段落时间轴 `cues.json` 驱动；无音频时平滑降级为 Web Speech API。
- 首页伴读卡支持：当前单元大字 + 卡拉 OK 逐字高亮 + 淡显下一单元 + 拖动进度条 + `上一单元 / 播放·暂停 / 下一单元 / 倍速 / 跟读模式 / 定时 / 音色·背景 / 从头`。
- 首次授权三态（长期开启 / 仅本次开启 / 关闭）；被手机浏览器拦截自动播放时显式提示「轻触继续朗读」。
- 精读页将播放控件收敛为紧凑播放栏，节拍器（木鱼/古琴泛音/磬音）收纳于可折叠面板。

### FR-05 全屏专注模式（Desktop & Mobile 真全屏沉浸）（P0）
- 桌面与手机均提供显眼 `专注 / 專注` 按钮（快捷键 `F` 进入、`Esc` 退出、`Space` 播放/暂停、`←/→` 切换）。
- 隐藏所有导航栏、筛选、统计与页脚；默认 **`卷轴连读`**（打开瞬间直接用 `scrollTop` 精准居中当前单元，切句时平滑滚动），可切 `单句聚焦`。
- 底部单手控制栏包含：`上一单元 · 播放/暂停 (≥54×54px) · 下一单元 · 倍速 · 定时 · 音景 · 译文开关`。
- 优先调用 `requestFullscreen()`，iOS Safari / 微信无缝降级 `position: fixed; inset: 0; height: 100dvh`，适配安全区并请求 **Screen Wake Lock API** 防熄屏。

### FR-06 默认 `0.9x` 语速与单台设备跨天断点续读（P0）
- 默认播放倍速 **`0.9x`**（支持 `0.75x–1.3x` 记忆）。
- 持久化字段（`localStorage v4`）：`lastRecitationVerseId`（或小说 `lastChapterId` + `lastParagraphId`）、`lastRecitationTimeMs`、`lastRecitationUpdatedAt`、`completedCycleCount`。
- 多重落盘：播放期 `2s` 节流写入 + `pause / seek / jump / visibilitychange (hidden) / pagehide` 立即刷盘；在 `<audio>` 的 **`loadedmetadata`** 中执行 seek，兼容 Safari。

### FR-07 睡前睡眠定时开关（双轨 8 秒渐隐）（P0）
- 首页、精读页、专注模式共用 `SleepTimerPopover`：`10 / 20 / 30 / 45 / 60 分钟`、`读完当前句/段`、`读完本篇/本卷`、`指定时刻`（早于当前时刻自动顺延明日）、**`双保险（30 分钟 / 23:30 先到停止）`**、`取消定时`。
- 以绝对时间戳 `endAt`（epoch ms）驱动，防止手机熄屏漂移；`dual` 模式取倒计时与指定时刻中更早者并在界面明示触发来源。
- **新读者首次打开默认预设**（仅无本地缓存时生效，老用户偏好不受影响）：自动进入 CSS `100dvh` 专注模式（不无手势强调 `requestFullscreen()`）、`卷轴连读`、`译/释` 开启、默认倍速 `0.75x`、`xiaoxiao` 温润女声 `90%`、背景音景 `guqin`（古琴禅韵）`75%`（首个用户手势自动唤醒 `AudioContext`）、并启用 **`30 分钟 / 23:30` 双保险定时**。
- **v2.0 升级要求**：到点前 **8 秒**对 **朗诵音轨音量 (`voiceVolume`) 与 Web Audio 背景音景音量 (`ambienceVolume`) 执行同步线性渐隐至 0** → 暂停双轨 → 落盘断点 → 恢复原音量设定 → 提示 `定时已到，已保存至第 X 句/卷，祝好梦`。

### FR-08 五字体临摹板与书写流（P1，按体裁可选）
- `features.brushBoard === true` 时启用；默认范字必须为楷书（SIL OFL-1.1 霞鹜文楷 Medium 子集），支持 `楷书 / 颜体 / 隶书 / 宋体 / 黑体` 切换及用户本地导入自有 `.ttf/.otf/.woff2`（`FontFace` 零上传）。
- 标题独占一行不折行；提供 `描红 / 临写 / 背写` 三档；米字格/田字格切换、撤回、清空、点「完成」自动进下一字/句。

### FR-09 三阶掌握闭环与 SM-2 进阶训练（P1，按体裁适配）
- 韵文/蒙学/诗词：`L0 灰星 → L1 青玉 → L2 泥金（SM-2）→ L3 朱印（化用造句）`；提供 10 句自测、SM-2 闪卡（翻面前必须隐藏评分按钮、手机端隐藏键盘提示）、渐进遮罩背诵、听音辨句、飞花令。
- 小说体裁：降维转化为 **阅读进度 + 书签/划线批注 + 精彩段落回看 + 人物关系梳理**。

### FR-10 活用转化、个人摘抄与印章海报（P1）
- 支持按场景检索、写个人造句/书评盖「朱印」、摘抄本导出 **Markdown**。
- Canvas 朱印 PNG 海报导出绘制前必须 `await document.fonts.ready`。

### FR-11 双主题视觉与动态意境（P1）
- 每部经典配置专属日间宣纸点缀色与夜间深色底（如《千字文》「宣纸墨韵 × 靛青星夜」；《警世通言》「绛褐 × 檀木夜灯」）。

### FR-12 数据备份、偏好设置与关于页（P0）
- 顶栏提供带文字标签的 **`数据 / 數據`** 按钮，弹窗含「备份与偏好（LWW 合并导入/导出、重置、注音模式、自动朗读偏好、断点信息）」与「关于与校验（底本来源、音色与多音字披露、字体授权、双域名镜像）」。

### FR-13 多音色包、切换保断点与可插拔 TTS 接口（P0，v2.0 新增）
- **多音色清单**：通过 `public/audio/voices.json` 声明全部内置及定制音色，音频与 `.cues.json` 按需懒加载，URL 带 `?v=` 防缓存。
- **切换体验**：在 `AudioMixerModal → 朗诵音色` 切换音色时，**必须保留当前正在听/读的单元 ID**，无缝加载新音色并定位至对应单元的 `startMs`（若原处于播放状态则继续播放）。
- **离线批量生成器**：仓库内置 `scripts/generate-voice.py`，支持：
  - `--provider edge-tts`（免费神经语音，自动输出 `WordBoundary` 精确时间轴）
  - `--provider openai-compat`（兼容任意 OpenAI `/v1/audio/speech` 接口，通过环境变量 `TTS_API_KEY` 注入密钥，严禁硬编码）
  - 运行后自动更新 `voices.json`。
- **浏览器端 BYOK 单句试听**：`AudioMixerModal → 声音接口` 提供自定义 `baseUrl / model / voice / apiKey` 输入（仅存本地 `localStorage`，不上传服务器），支持实时合成并试听当前句/段，并附一键复制的 CLI 批量生成命令模板。

### FR-14 text-keyed 校音表与在线勘误闭环（P0，v2.0 新增）
- **校音规则文件**：`scripts/pronunciation-overrides.json` 以规范简体原句/短语为键映射至精确同音读字（如 `千字文` 已内置 **45 条**，修正 `佐时阿衡 → 啊改吖`、`楼观飞惊 → 观改灌`、`弁转疑星 → 弁改变`、`稽颡再拜 → 启嗓` 等）。
- **在线标错**：精读/听读页提供 `标错读音` 按钮，点击即刻记录 `{ verseId, text, trad, voiceId, note, createdAt }` 至本地 `pronunciationIssues`。
- **勘误导出**：`AudioMixerModal → 勘误 (N)` 页签支持查看、清空及**一键复制 Markdown/JSON 勘误清单**，便于作者定期回填校音表并重生成音色包。

### FR-15 助记/助眠背景音景与独立混音器（P0，v2.0 新增）
- **纯 Web Audio API 实时合成**：零额外 MP3 体积、断网离线可用，内置 **10 种音景**：
  - **帮助记忆 · 专注研读（5 种）**：`rain`（细雨书窗）、`wind`（松风竹韵）、`brook`（溪流潺潺）、`guqin`（古琴禅韵）、`alpha`（α波专注，10 Hz 立体声双耳节拍，提示佩戴耳机低音量）。
  - **有益睡眠 · 睡前安神（5 种）**：`brown`（深沉褐噪）、`pink`（温和粉噪）、`ocean`（深夜海浪）、`hearth`（炭炉微火）、`bell`（远山磬钟）。
- **双独立音量滑块**：`朗诵音量`（默认 `100%`）与 `背景音量`（默认 `22%`），互不干扰并实时持久化。
- **独立运行与防折行**：暂停朗诵时背景音景仍可单独播放助眠；开关按钮设置 `flex-shrink: 0; white-space: nowrap;` 防止多行折行。
- **跨模块入口**：首页伴读栏、精读播放栏、全屏专注模式均提供直达 **`音色/背景` / `音景`** 按钮，并显示当前激活音景名。

---

## 5. 非功能性需求（NFR）与存储协议

### 5.1 核心指标与约束
| 编号 | 维度 | 指标 / 约束 |
| --- | --- | --- |
| **NFR-01** | **首屏性能与体积** | 应用核心 JS gzip `<= 150 KB`；CSS gzip `<= 12 KB`；`rich.json` 与音色包均按需懒加载；单款 `.woff2` 子集 `<= 500 KB`（`font-display: swap`）；短篇单轨 MP3 `~2–3 MB` / 轨；**长篇小说单卷 JSON gzip `<= 60 KB`，单卷音频按需独立下载** |
| **NFR-02** | **离线与 PWA** | Service Worker 预缓存应用外壳、核心展示字体子集与 `voices.json`；**放行 `.mp3` Range 请求交由浏览器原生处理**；发布版本必递增 `CACHE` 版本号（如 `qzw-star-v5`） |
| **NFR-03** | **多端兼容与无障碍** | 兼容桌面 Chrome/Edge/Safari/Firefox、iOS Safari、Android Chrome、微信 WebView；触控热区 `>= 44×44px`；弹窗带 `role="dialog"` / `aria-label` |
| **NFR-04** | **数据隐私与密钥安全** | 零后端追踪、零硬编码 API Key；BYOK TTS Key、自定义字体与备份仅存浏览器本地，**严禁要求用户在对话中粘贴明文密钥** |
| **NFR-05** | **版权与学术合规** | 原文采用公有领域底本并注明版本来源；闭源字体不打包分发；严禁抓取第三方平台音轨 |
| **NFR-06** | **工程质量门禁** | 每次发布必须通过：`npm run verify` + `oxlint`（0 warnings / 0 errors）+ `tsc -b` + `vite build` |
| **NFR-07** | **可扩展性** | 预留 `relatedUnitIds` 关系图谱、Hanzi Writer 笔顺接口、以及 BYOK「AI 上下文追问」插槽 |

### 5.2 `localStorage v4` 状态协议概要
```ts
export interface AppStateV4 {
  version: 4;
  theme: 'paper' | 'night';
  script: 'simp' | 'trad';
  phoneticMode: 'auto' | 'pinyin' | 'zhuyin' | 'off';
  fontKey: 'kai' | 'yan' | 'li' | 'song' | 'hei';
  // 学习与掌握进度
  lastVerseId: number;            // 小说扩展为 lastChapterId + lastParagraphId
  recentIds: number[];
  bookmarks: number[];
  records: Record<string, UnitProgressRecord>;
  // 伴读、断点与音色
  autoReadPref: 'ask' | 'always' | 'session' | 'off';
  speechRate: number;             // 默认 0.9
  followRead: boolean;
  lastRecitationVerseId: number;
  lastRecitationTimeMs: number;
  lastRecitationUpdatedAt: number;
  completedCycleCount: number;
  // v2.0 新增：多音色、混音、BYOK 与勘误
  voiceId: string;                // 默认 "yunyang"
  voiceVolume: number;            // 0..1，默认 1.0
  ambienceId: AmbienceId;         // 默认 "off"
  ambienceVolume: number;         // 0..1，默认 0.22
  byokTts?: { baseUrl: string; model: string; voice: string; apiKey: string };
  pronunciationIssues: PronunciationIssue[];
}
```

---

## 6. 内容构建流水线与长篇话本专项架构

### 6.1 通用资产流水线（以 `qianziwen-studio v1.0.0` 为例）
| 步骤 | 脚本 / 文件 | 职责与产出 |
| --- | --- | --- |
| 1. 文本建库 | `scripts/generate-data.mjs` | 规范简/繁原文、章节、韵部、标签、译注 |
| 2. 繁化与注音 | `scripts/pinyin-to-zhuyin.mjs`、`scripts/enrich-trad-and-zhuyin.mjs` | `opencc-js` 生成繁体详注与 `*Trad` 元数据；按原文键勘正古音并生成 1:1 `zhuyin[]` |
| 3. 质量门禁 | `scripts/verify-text.mjs` | 断言单元数、字数、专属规则（如繁体 1,000 字零重复）、多音字自校验、体积预算 |
| 4. 多音色与校音 | `scripts/pronunciation-overrides.json`、`scripts/generate-voice.py` | 45 条 text-keyed 校音表；可插拔合成多套 MP3 + `cues.json` 并维护 `voices.json` |
| 5. 字体子集 | `pyftsubset`（构建期离线运行） | 生成轻量化 `.woff2`（霞鹜文楷覆盖 `1,354/1,354` 简繁用字仅 `335 KB`） |
| 6. 部署与镜像 | `.github/workflows/deploy.yml` | 跑门禁 → GitHub Pages 发布（并支持同步镜像仓库） |

### 6.2 长篇白话小说专项架构（面向《警世通言》《醒世恒言》《三言二拍》）
长篇小说与短篇韵文体量差异巨大（《警世通言》40 卷约 30 万字，单卷 4,000–12,000 字），**严禁套用单文件全量加载与单轨全书 MP3**：

1. **目录与正文分离**：
   - `data/catalog.json`（< 15 KB gzip）：记录全部 40 卷元数据（卷号、简繁篇名、主题分类、状态 `ready | planned`、预估字数/时长、主要人物摘要、梗概）。
   - `data/chapters/vol-XX.json`：按卷懒加载，仅在用户进入该卷时请求；内含 `segments[]`（按 `title / opening-poem / prologue / narrative / dialogue / closing-poem` 标注）、`characters[]`、`plotBeats[]`、`glosses[]`。
2. **分卷音频切片**：
   - `public/audio/vol-XX/<voiceId>.mp3` + `<voiceId>.cues.json`（段落级时间轴为主，保证体积可控、跳转丝滑）。
   - 首期优先选用 `edge-tts` 生成 `yunyang`（沉稳说书男声）或 `xiaoxiao`（温润女声），并完整复用 `generate-voice.py` 与 `pronunciation-overrides.json` 机制。
3. **字体与阅读排版策略**：
   - 仅对高频展示标题/印章/入话诗做小体积楷书子集（可选）；**正文阅读优先采用高可读系统衬线/宋体栈（`Songti SC`, `Noto Serif SC/TC`, `Source Han Serif`）**，提供字号（`小/中/大/特大`）、行距与纸张亮度调节，适合睡前长时阅读。
4. **小说专属校验门禁（`verify-novel.mjs`）**：
   - 断言 `catalog.json` 卷数等于 `expectedGroupCount`（如 40 卷）且无重复卷号；
   - 断言每卷 `segments[]` 引号 `「」` / `『』` 成对闭合（`requireBalancedQuotes`）；
   - 断言 `segmentType`、`characterRefs` 引用完整性；
   - 断言单卷 JSON gzip 体积不超预算（`perChapterMaxKb <= 60`）。

---

## 7. 双域名静态部署规范（GitHub Pages）

- 单仓库仅支持 1 个主 `CNAME`，双域名采用 **主仓库（源码 + Actions）+ 镜像仓库（构建产物 + `.nojekyll` + 域名 B `CNAME`）** 拓扑。
- 提供 `public/404.html` 将深链回退至 `/#<path>`；`vite.config.ts` 保持 `base: process.env.VITE_BASE || '/'`。
- DNS 直连 GitHub Pages 待校验通过后勾选 **Enforce HTTPS**；经 Cloudflare 代理建议使用 **Full** 或 **Full (strict)**。

---

## 8. 复用开发手册：6 步上线一部新经典

1. **创建独立仓库并复用引擎骨架**（如 `tgg-netizen/jingshitongyan-studio`），保留 `FocusOverlay`、`SleepTimerPopover`、`AudioMixerModal`、`ambience.ts`、`recitation.ts`、`i18n.ts`、`storage.ts`、`BackupModal`、`poster.ts`。
2. **编写 `classic.manifest.json`（`schemaVersion: 2`）**，明确 `contentLoading`、`audioMode`、`defaultNavTabs`、`features` 与 `themeDefaults`。
3. **采集并校勘公有领域底本**（维基文库 / CText），运行对应脚本生成简繁双轨数据与注音/词注，跑通 `verify-*.mjs`。
4. **生成音色包与校音表**（韵文整轨、小说按卷切片），编写 `scripts/pronunciation-overrides.json`。
5. **配置专属视觉主题、封面 `og-cover.jpg` 与 PWA `sw.js`**。
6. **上线 GitHub Pages 并执行桌面 + `390×844` 手机端 QA 验收**（打正式 Release Tag）。

---

## 9. 验收测试矩阵（Acceptance Checklist v2.0）

- [ ] **校勘与构建门禁**：`npm run verify`、`npm run lint`（0 warnings / 0 errors）、`npm run typecheck`、`npm run build` 全部通过。
- [ ] **首屏与折行**：`1280×720` 与 `390×844` 均无横向溢出；导航、临摹标题与混音弹窗按钮（含 `关闭背景音`）无异常折行。
- [ ] **简繁全语境**：切换 `繁` 后 UI、标题、`<html lang="zh-Hant">`、详注、音色说明全部繁化，且标音自动切换为**注音符号（ㄅㄆㄇㄈ）**。
- [ ] **专注模式**：点击 `专注` 隐去一切无关 UI；默认 `卷轴连读` 并用 `scrollTop` 立即居中定位；支持 `单句聚焦`、`译` 开关、防熄屏与 `Esc` 退出。
- [ ] **默认语速与跨天续读**：默认 `0.9x`；跳至任意单元播放数秒后刷新页面，仍精确显示 `上次听至 #X · mm:ss` 并从此续读。
- [ ] **多音色切换与校音**：切换全部内置音色（如《千字文》4 音色）均能保留当前单元断点并正常播放；`?v=` 参数生效；无错位读音。
- [ ] **BYOK 接口与勘误闭环**：`声音接口` 表单与 CLI 命令模板正常展示；精读页点 `标错读音` 后，`勘误 (N)` 计数递增且可复制导出/清空。
- [ ] **10 种背景音景与双轨睡眠定时**：5 种专注音 + 5 种助眠音均可单独开启与停止（暂停朗诵时不中断）；双滑块独立生效；定时到点前 **8 秒同步渐隐朗诵与背景音**并保存断点。
- [ ] **书写与训练 / 长篇懒加载**：韵文模式验证楷书默认加载与翻面前隐藏评分按钮；小说模式验证 40 卷目录秒开、单卷正文/音频按需懒加载、引号闭合与入话诗排版。
- [ ] **PWA 与离线**：Service Worker（如 `qzw-star-v5`）正常激活，断网可打开外壳与清单。

---

## 10. V3 长期演进路线

1. **多经典「藏书阁」聚合入口**：各独立仓库均遵循 `ClassicManifestV2` 与统一 `storageKey = classics_${id}_v4`，后续可无痛挂接总导航站。
2. **真·知识关系星图**：基于 `relatedUnitIds`、`characterRefs`、`tags` 构建二维可缩放人物/典故关系图谱。
3. **笔顺动画与书写轻量评价**：在开启 `brushBoard` 的经典中按需加载开源矢量笔顺（如 Hanzi Writer）。
4. **AI 上下文向导（BYOK 可选）**：严格区分**原文 / 传统注疏 / 现代解读**，严禁把模型推演伪装为古籍原文。
