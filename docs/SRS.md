# 《中国古典经典交互学习引擎》软件需求说明书（SRS）

| 文档属性 | 内容 |
| --- | --- |
| **文档版本** | v1.0（基于 `qianziwen-studio` V2.3 实战验证基线沉淀） |
| **文档标准** | 参考 ISO/IEC/IEEE 29148 务实裁剪，面向工程直接开发与 AI 辅助复现 |
| **参考实现** | `tgg-netizen/qianziwen-studio`（主站 `1000w.ccwu.cc`） / `qianziwen-mirror`（镜像 `8848.devs.li`） |
| **适用范围** | 任意中国古典文献的交互式静态学习 Web/PWA 应用（韵文、蒙学、诗词、语录、白话小说） |
| **核心理念** | **一套底座引擎，多份个性经典** —— 底层能力只做一次，通过「经典配置包（Classic Profile Pack）」呈现每部经典的独特气质、体裁结构与学习侧重点 |

> [!NOTE]
> 文中示例的明代白话短篇小说集按史实写作 **《警世通言》／《醒世恒言》**（冯梦龙「三言」代表作，常被口语合称为「警世恒言」）。引擎对这两部作品及任意分回叙事经典均原生支持。

---

## 1. 产品目标与核心架构原则

### 1.1 核心公式
```text
一款有灵魂的古典学习产品 = 通用学习引擎 (Engine) + 经典个性配置包 (Classic Profile Pack)
```

- **内容与引擎解耦**：严禁把篇章数量、每句字数（如写死 4 字）、节拍模式、配色、校验规则硬编码进 UI 组件。
- **一个知识单元，多种学习方式**：同一份结构化原文同时驱动「总览导航 / 伴读字幕 / 全屏专注 / 精读赏析 / 书写临摹 / 间隔训练 / 活用导出」。
- **零后端纯静态优先**：默认无登录即开即用，全部进度与断点留在当前设备浏览器（`localStorage`），支持 JSON 导入/导出合并，可零成本托管于 GitHub Pages 双域名镜像。
- **校勘与版权底线**：原文采用公有领域通行底本；字体优先 SIL OFL-1.1 开源字库（支持用户本地导入自有字库）；朗诵使用合法授权录音或神经语音合成并明确披露。

### 1.2 系统分层架构

```mermaid
flowchart TB
  subgraph Pack["Classic Profile Pack (可插拔经典包)"]
    M["manifest.json (元数据/体裁/个性权重/功能开关)"]
    C["units.core.json (原文/繁体/拼音/注音/结构)"]
    R["units.rich.json & .trad.json (译注/典故/人物/评点)"]
    A["audio/* (全篇 MP3 + cues.json 时间轴)"]
    F["fonts/* (按该经典用字子集化的 .woff2)"]
    T["theme (专属色板/印章/意境画卷)"]
  end

  subgraph Engine["Generic Classics Learning Engine (通用底座)"]
    I18N["简繁全语境与注音切换 (i18n + Bopomofo)"]
    PLAY["音频伴读引擎 (断点续读 / 0.9x / 睡眠定时 / 渐弱)"]
    FOC["全屏专注层 (卷轴连读 / 单句聚焦 / Wake Lock)"]
    STU["精读与注释舞台 (按体裁动态装配侧栏)"]
    INK["五字体临摹板 (可选启用 / 描红·临写·背写)"]
    MEM["SM-2 复习与训练引擎 (体裁自适应题型)"]
    EXP["活用转化、摘抄本与印章海报导出"]
    STO["localStorage v3 状态与 LWW 备份"]
  end

  subgraph Pipe["构建与校验流水线 (CI)"]
    GEN["数据生成 / OpenCC / Pinyin→Zhuyin"]
    TTS["Neural TTS / 人工录音打点"]
    SUB["pyftsubset 字体子集化"]
    VER["verify-text.mjs (经典专属校勘断言)"]
  end

  Pipe --> Pack
  Pack --> Engine
  Engine --> GH["GitHub Pages 主站 + 镜像双域名"]
```

---

## 2. 经典配置包（`ClassicProfile`）统一契约

将《千字文》的「句 / 250 句 / 4 字」抽象为通用概念：**「学习单元（`Unit`）」**。

### 2.1 `manifest.json` 接口定义（TypeScript 参考）

```ts
export type ClassicGenre =
  | 'four-char-rhyme'   // 四言韵文（如《千字文》《诗经》四言）
  | 'three-char-primer' // 三言蒙学（如《三字经》《弟子规》）
  | 'poetry-lyric'      // 诗词曲赋（如《唐诗三百首》《宋词》）
  | 'analects-dialogue' // 语录思辨（如《论语》《孟子》《道德经》）
  | 'vernacular-novel'; // 章回白话小说（如《警世通言》《醒世恒言》）

export interface ClassicManifest {
  id: string;                 // 例如 "qianziwen" | "sanzijing" | "jingshitongyan"
  title: { simp: string; trad: string };
  subtitle: { simp: string; trad: string };
  sealChar: string;           // 品牌朱印单字，例如 "千" / "三" / "詩" / "論" / "警"
  author: { simp: string; trad: string };
  era: { simp: string; trad: string };
  genre: ClassicGenre;

  // 层级命名（不同经典叫法不同）
  hierarchyLabels: {
    group: { simp: string; trad: string };   // 篇章 / 卷 / 风雅颂 / 回目
    section: { simp: string; trad: string }; // 节段 / 章 / 折
    unit: { simp: string; trad: string };    // 句 / 联 / 则 / 首 / 段
  };

  // 功能开关与学习侧重权重（决定每部经典的「个性」）
  features: {
    starmapMatrix: boolean;    // 星图/矩阵总览（韵文/蒙学强开启）
    brushBoard: boolean;       // 书法临摹板（千字文强开启；小说默认关闭或收进菜单）
    rhymeFilter: boolean;      // 韵辙筛选（韵文/诗词开启）
    feihuaGame: boolean;       // 飞花令（诗词/千字文开启）
    characterDiff: boolean;    // 简繁归并异体对比（千字文开启）
    speakerTimeline: boolean;  // 人物关系/对话角色标记（论语/小说开启）
    episodeSummary: boolean;   // 情节点/梗概卡（小说开启）
    openingVerse: boolean;     // 入话诗/卷首引诗高亮（三言话本开启）
    comparisonView: boolean;   // 原文与现代场景转化器（格言/千字文/论语强开启）
  };

  // 音频与阅读默认参数
  audioDefaults: {
    defaultRate: number;       // 通用默认 0.9
    beatPattern: '2-2' | '2-1' | '2-2-3' | 'free'; // 二二拍 / 二一拍 / 七言拍 / 自由散拍
    defaultFocusLayout: 'scroll' | 'single';       // 默认卷轴连读
    followReadPauseMs: number; // 跟读停顿毫秒数，如 1500
    voiceLabel: { simp: string; trad: string };
    audioUrl: string | null;
    cuesUrl: string | null;
  };

  // 字体与视觉个性
  themeDefaults: {
    defaultTheme: 'paper' | 'night';
    defaultFontKey: 'kai' | 'yan' | 'li' | 'song' | 'hei';
    paperAccentSeal: string;   // 经典专属点缀色（如朱砂 #b83b2a / 青黛 / 琥珀）
    paperAccentJade: string;
    paperAccentGold: string;
    nightBg: string;
    ogCoverPath: string;
  };

  // 校验规则（传递给 scripts/verify-text.mjs）
  verifyRules: {
    expectedUnitCount?: number;
    expectedCharLengthPerUnit?: number;       // 千字文=4；三字经=3；小说不填（变长）
    requireUniqueTraditionalChars?: boolean;  // 仅《千字文》= true
    expectedSimplifiedDuplicates?: string[];  // 仅《千字文》= ['云','发','并','戚','昆','洁']
    requirePhoneticSync: boolean;             // 强制校验 pinyin/zhuyin 与单元字数匹配
    maxBundleKb: { core: number; rich: number; richTrad: number };
  };
}
```

### 2.2 泛化学习单元（`ClassicUnit`）

```ts
export interface ClassicUnit {
  id: number;                 // 全局顺序 ID (1..N)
  orderCode: string;          // 展示编号，如 "#001" 或 "第一回·03"
  text: string;               // 简体规范文本（可为 3 字、4 字、诗句或一段话）
  trad: string;               // 繁体底本（优先保留古籍用字）
  pinyin: string[];           // 逐字或逐词拼音（仅勘正古音，不随字形偏移）
  zhuyin: string[];           // 由 pinyin 确定性转换的注音符号 (ㄅㄆㄇㄈ)
  groupId: number;
  groupName: { simp: string; trad: string };
  sectionId?: number;
  sectionName?: { simp: string; trad: string };
  rhymeGroup?: { simp: string; trad: string };
  tags: { simp: string[]; trad: string[] };
  difficulty: 1 | 2 | 3;
  // 按体裁选填的个性扩展字段
  polyphoneNote?: { simp: string; trad: string } | null;
  variant?: { simp: string; trad: string } | null;
  speaker?: { simp: string; trad: string } | null;     // 语录/小说：说话人（如 孔子 / 子路 / 白娘子）
  isOpeningPoem?: boolean;                             // 话本：入话诗词标记
  plotBeat?: { simp: string; trad: string } | null;    // 小说：情节节点（起/承/转/合）
  relatedUnitIds?: number[];                           // 知识关联边（典故/对偶/人物/重字）
}
```

---

## 3. 多经典「个性差异化矩阵」

同一套引擎与 SRS，只需更换 `ClassicProfile Pack`，即可长出气质迥异的产品体验：

| 经典名称 | 体裁 | 品牌印章 & 主色 | 节拍与默认阅读 | **重点强化模块（个性亮点）** | **淡化 / 隐藏模块** | 专属校勘门禁（`verify-text`） |
| --- | --- | --- | --- | --- | --- | --- |
| **《千字文》** | 四言韵文 | `千` · 朱砂 + 靛青星夜 | `2-2` 拍 · 卷轴连读 · `0.9x` | 1,000 字收集星图、**简繁 6 对归并字对比**、五字体书法临摹、二二拍木鱼吟诵、现代写作转化器 | 人物关系图、情节梗概 | `250` 句 × `4` 字、**繁体 1,000 字零重复**、6 对归并字精确断言 |
| **《三字经》** | 三言蒙学 | `三` · 丹朱 + 竹青宣纸 | `2-1` 拍 · 卷轴连读 · `0.85x` | **历史朝代时间轴**（五代→清）、童声/温润女声伴读、亲子跟读打卡、楷书启蒙描红 | 简繁零重校验、高深版本异文对比 | 每句 `3` 字、历代续增版本（宋本/明清本/民国本）段落标注 |
| **《诗经》** | 四言乐歌 | `詩` · 蒹葭青 + 素绢白 | `2-2` 拍 · 单句聚焦 · `0.85x` | **风/雅/颂三区导航**、**动植物草木图鉴标签**（比兴意象）、重章叠句对比高亮、古琴泛音伴拍 | 简繁零重校验、现代职场模板 | 每章句式/叠章关系、毛诗注疏与今译来源分离 |
| **《论语》** | 语录思辨 | `論` · 墨玄 + 泥金暖纸 | 自由散拍 · 卷轴连读 · `0.9x` | **弟子/人物对话标签**（子曰/子路/颜渊）、**主题议题聚类**（仁/礼/学/政）、延伸思辨与现代处世卡 | 田字格逐字描红（降为可选）、韵辙筛选、飞花令 | 20 篇结构、`speaker` 字段校验、原句/注疏分层标记 |
| **《警世通言》/《醒世恒言》** | 白话短篇小说 | `警` / `醒` · 绛褐 + 檀木夜灯 | 自由散拍 · **睡前卷轴连读** · `0.95x` | **分卷回目导航**、**入话诗与正文区分排版**、**人物卡与情节节点**、**睡前定时听书**、跨天断点续听 | **隐藏田字格临摹**、隐藏韵辙/飞花令/遮罩默写、简化 SM-2 为「书签/批注/精彩回看」 | 40 卷（每部）回目完整、引诗与对话引号成对闭合 |
| **《增广贤文》/《弟子规》** | 蒙学格言 | `賢` / `規` · 松烟 + 琥珀 | `2-2` / `3-3` 拍 · 卷轴连读 | 场景检索引句（交友/处世/惜时）、家庭共读进度、朱印分享卡片 | 复杂典故剧场、版本异文考据 | 句长与对偶成对校验、俗语引证标注 |

> [!TIP]
> **小说类（如《警世通言》）的特别优化提示**：当 `features.brushBoard === false` 或 `genre === 'vernacular-novel'` 时，底部导航自动从「星图/精读/临摹/训练/化用」裁剪为 **「回目 / 阅读 / 人物 / 书摘」**，并默认突出「睡眠定时 + 跨天续听 + 批注」。这正是同一套 SRS 仍能做出不同个性的关键。

---

## 4. 功能性需求规格（Functional Requirements）

> 优先级说明：**P0** = 引擎最小可用必备；**P1** = 核心体验增强；**P2** = 生态与智能化预留。

### FR-01 总览导航、快速续学与长列表优化（P0）
- **需求描述**：首页不仅是全书目录，更是用户「下一次学习的起点」。
- **具体要求**：
  - 顶部提供「继续第 X 单元」「今日待复习 Y 单元」「最近学习（≤8 条）」「我的收藏」。
  - 单元总数超过 `40` 时，按篇章/回目**默认折叠**（仅自动展开上次学习所在组），并提供搜索框实时展开过滤结果 + 右下角浮动「回到顶部」按钮。
  - 进度统计必须**统一单位**，严禁混用「按字算进度条、按句算数量」；星阶图例直标含义（`青玉·初识 / 泥金·熟悉 / 朱印·化用 / 灰星·未识`）。
- **验收标准**：首屏无需滚动超过 1 屏即可点到「继续上次」或「开始/继续朗诵」；任意关键词/拼音/注音/标签均可毫秒级过滤。

### FR-02 简繁全语境双轨与注音符号体系（P0）
- **需求描述**：点击「简 / 繁」按钮必须切换**整个语境**，而不只是正文大字。
- **具体要求**：
  - 全站 UI 文案（导航、按钮、弹窗、空状态、页脚）、篇章/节段/韵部/标签/异文/详注、`<html lang="zh-CN" | "zh-Hant">`、`document.title` 同步切换。
  - 注音联动提供 4 档策略：`auto`（**简体默认汉语拼音，繁体默认注音符号ㄅㄆㄇㄈ**）、`pinyin`、`zhuyin`、`off`。
  - **数据防偏移红线**：所有多音字读音与 TTS 同音勘正表**必须以规范原文文本为键（text-keyed）**，严禁仅依赖数组序号 ID；`zhuyin` 必须由核校后的 `pinyin` 通过确定性规则生成，保证古音勘正零丢失（如 `辰宿列張 → ㄒㄧㄡˋ`、`說感武丁 → ㄩㄝˋ`、`稽顙再拜 → ㄑㄧˇ`）。
  - 繁体界面字体栈优先匹配 `Noto Sans TC` / `Noto Serif TC` 与覆盖繁简的楷书子集。
- **验收标准**：切至 `繁` 后全屏无残留简体 UI 字词（除对照说明「簡:X」外）；注音符号声调（`ˊ ˇ ˋ ˙`）渲染清晰无豆腐块。

### FR-03 精读赏析与分层注释舞台（P0）
- **需求描述**：将原文、读音、白话译文、典故、异文、朗诵、临摹与收藏整合于同一学习视图，避免频繁跳页。
- **具体要求**：
  - 顶部意境画卷（`InkCanvas`）**默认收起**，且标题/互动控件必须严格匹配当前单元语境（例如禁止在《天地玄黄》显示「日月盈昃」滑块）。
  - 注释按层次展示：原文层 → 标音与多音字徽章 → 译文层 → 版本异文出处 → 典故 3 步剧场（典故原委 / 原句解析 / 今日怎么用）→ 延伸思辨提问（清晰区分古籍原文、传统注疏与现代视角）。
  - 点击正文任一单字可直接跳转临摹板并定位该字（若 `features.brushBoard` 开启）。
- **验收标准**：1280×720 桌面首屏与 390×844 手机首屏均可完整看到当前学习单元、标音、译文与播放控制条。

### FR-04 专业通篇朗诵、逐字字幕与首页伴读（P0）
- **需求描述**：从「被动阅读网站」升级为「主动陪伴式听读应用」。
- **具体要求**：
  - 播放底层采用单一共享 `HTMLAudioElement`，由 `recitation.mp3` + 精确到字符毫秒级的 `recitation.cues.json` 驱动；无音频时平滑降级为 Web Speech API。
  - 首页伴读卡显示：当前单元大字 + 标音 + **卡拉 OK 逐字高亮** + 淡显下一单元 + 可拖动时间轴进度条 + `上一句 / 播放·暂停 / 下一句 / 倍速 / 跟读模式 / 定时 / 从头`。
  - **首次授权三态偏好**：首次进入提示「开启自动朗读 / 暂不开启」，设置内支持 `长期开启 / 仅本次开启 / 关闭`。
  - **自动播放拦截兜底**：当手机浏览器/微信拦截有声 `audio.play()` 时，界面**必须**显式呈现「轻触继续朗读」按钮，严禁静默失败。
  - **跟读停顿模式**：开启后每单元播完自动暂停 `followReadPauseMs`（如 `1500ms`），提示「跟读停顿中…」，留出复诵时间。
  - **播放器收敛**：精读页将朗读/倍速/跟读/定时/单句整合为**单行紧凑播放栏**，传统乐器（木鱼/古琴泛音/磬音）与 BPM 节拍器收纳于「节拍」折叠面板中。
- **验收标准**：播放时高亮字与人声误差 `<= 120ms`；切入/切出专注模式与精读页音频不中断。

### FR-05 全屏专注模式（Desktop & Mobile 真全屏沉浸）（P0）
- **需求描述**：阅读或聆听时一键隐去一切无关元素，手机端尤须极致纯粹。
- **具体要求**：
  - 桌面与手机均提供显眼 **`专注` / `專注`** 按钮（桌面快捷键 `F` 进入、`Esc` 退出、`Space` 播放/暂停、`←/→` 切单元）。
  - 隐藏全部导航栏、搜索、筛选、Hero、统计卡片、画卷、侧栏与页脚。
  - **两种布局可一键切换**：默认 **`卷轴连读`**（纵向多句字幕，当前单元自动居中并高亮；**打开瞬间使用直接 `scrollTop` 定位，切句时平滑滚动**）；可切换为 **`单句聚焦`**（超大字居中 + 上下句淡显）。
  - 底部单手拇指控制栏：`上一句` · `播放/暂停`（`>= 54×54px`）· `下一句` · `倍速` · `定时` · `译`（译文默认隐藏，按需开启）。
  - **移动端兼容**：优先调用 `requestFullscreen()`，对不支持的 iOS Safari / 微信自动无缝降级为 `position: fixed; inset: 0; height: 100dvh; z-index: 120` 并适配 `env(safe-area-inset-*)`。
  - **防熄屏与护眼**：打开时请求 **Screen Wake Lock API**（退出/定时停播时自动释放）；星夜模式下自动压低高亮饱和度与背景亮度。
- **验收标准**：`390×844` 手机视口下零横向溢出；打开时停留在 `#N` 则 `#N` 立即处于视口中央。

### FR-06 默认 `0.9x` 语速与单台设备跨天断点续读（P0）
- **需求描述**：第二天打开应用必须能继续昨天停下的位置往后听/读，而不是重置回第一句。
- **具体要求**：
  - 全局默认播放倍速 **`0.9x`**（允许用户自定义 `0.75x–1.3x` 并记住选择）。
  - 持久化字段：`lastRecitationVerseId`、`lastRecitationTimeMs`、`lastRecitationUpdatedAt`、`completedCycleCount`。
  - **多重落盘策略**：播放期间每 `2s` 节流写入 + `pause` / `seek` / `jump` / `visibilitychange (hidden)` / `pagehide` 立即刷盘。
  - **跨设备/浏览器差异兼容**：在 `<audio>` 的 `loadedmetadata` 回调里执行 `audio.currentTime = savedMs / 1000`（防止 Safari 在元数据未就绪时忽略 seek）。
  - 首页明确显示 **`上次听至 #X · mm:ss`** 与 **`从头`** 重置按钮；播完全篇自动 `completedCycleCount + 1` 并归零至第 1 单元。
- **验收标准**：跳至任意句（如 `#15`）或播放数秒后强制刷新页面/重开标签，仍精确停留在对应句与秒数。

### FR-07 睡前睡眠定时开关（P0）
- **需求描述**：方便睡前听诵，入睡后温和自动停播并保存进度。
- **具体要求**：
  - 首页伴读栏、精读播放栏、专注模式控制栏共用同一 `SleepTimerPopover`。
  - 支持模式：快捷倒计时（`10 / 20 / 30 / 45 / 60 分钟`）、`读完当前句`、`读完本篇`、`指定时刻`（`<input type="time">`，若早于当前时刻自动顺延至明日并明示 `明日`）、`取消定时`。
  - **绝对时间戳驱动**：保存目标 `endAt`（epoch ms），每 `500ms` 比对 `Date.now()`，确保手机熄屏/切后台回来后不漂移。
  - **8 秒线性渐弱（Fade-out）**：到点前 `8s` 将 `audio.volume` 平滑降至 `0` → 暂停 → 立即落盘断点 → 恢复 `audio.volume = 1` → 温和提示 `定时已到，已保存至第 X 句，祝好梦`。
- **验收标准**：开启定时后顶栏与专注模式实时显示剩余 `mm:ss`；到点无突兀中断声且断点已写入本地存储。

### FR-08 五字体临摹板与书写流（P1，按体裁可选）
- **需求描述**：从视觉阅读延伸到肌肉记忆书写。
- **具体要求**：
  - **默认范字为楷书**（如 SIL OFL-1.1 霞鹜文楷 Medium 子集化 `.woff2`），严禁默认用印刷宋体描红。
  - **五字体切换**：`楷书 / 颜体 / 隶书 / 宋体 / 黑体`；对闭源商业字体（如方正颜体、商业隶书）坚持**不打包分发**，改为「系统字库优先 + 开源笔锋子集回退 + **用户本地导入自有 `.ttf/.otf/.woff2`（浏览器 `FontFace` 即时生效，零上传）**」。
  - 标题独占一行、控制按钮排在下方不折行。
  - **三档模式**：`描红`（淡墨范字垫底）/ `临写`（空白格子 + 旁侧范字参照）/ `背写`（隐藏范字只留标音，可点「显示对照」）。
  - Canvas 支持速度感应笔锋粗细、米字格/田字格切换、撤回一笔、清空重写、单字读音；点「完成」**自动跳下一字，整句写完自动进下一单元**。

### FR-09 三阶掌握闭环与 SM-2 进阶训练（P1，按体裁适配）
- **掌握等级**：`L0 灰星·未识` → `L1 青玉·初识`（阅读/临摹 ≥ 1 次）→ `L2 泥金·熟悉`（SM-2 `reps >= 2` 且 `interval >= 3` 天）→ `L3 朱印·化用`（达成 L2 + 通过/保存个人造句或批注）。
- **训练题型**：10 句冷启动自测、**SM-2 间隔闪卡**、渐进式遮罩背诵（遮后半/仅留韵脚/全遮）、听音辨句、古韵飞花令。
- **交互红线**：
  - 闪卡**翻面前必须隐藏 4 个评分按钮**（避免看起来可点及夜间对比度发闷）；
  - 卡片上方实时展示 `今日待复习 X 句 · 今日已完成 Y 句`；
  - 手机与触控端自动隐藏 `Space / 1–4` 桌面快捷键提示。

### FR-10 活用转化、个人摘抄与印章海报（P1）
- 支持按场景标签检索推荐原句（惜时/勉励/山水/修身/友情/职场/治学/处世/祝贺等）、一键复制、写下个人造句盖「朱印」并存入摘抄本。
- 摘抄本支持导出 **Markdown**。
- **Canvas 朱印 PNG 海报导出**：绘制前必须 `await document.fonts.ready`，防止中文字体未就绪回退成系统黑体。

### FR-11 双主题视觉与动态意境（P1）
- **宣纸墨韵（日间默认）**：暖米白宣纸肌理、徽墨文字、朱砂印章、青玉与泥金克制点缀。
- **千机星图（夜间）**：深黛靛蓝夜空（禁用紫底荧光风），柔和暖象牙字色与古铜星轨细线。
- 禁用态按钮在夜间模式下必须保持清晰可读的灰阶对比。

### FR-12 数据备份、偏好设置与关于页（P0）
- 顶栏右上角图标必须配简洁文字标签（**`数据` / `數據`**）。
- 弹窗分两页签：
  - **备份与偏好**：JSON 导出/导入（按 `updatedAt` 字段级 **LWW 时间戳合并**）、重置数据、注音/拼音模式、首页自动朗读偏好、当前断点与通读遍数查看。
  - **关于与校验**：底本来源、校勘与自动化校验说明、音源及多音字勘正披露、五字体开源授权说明、双域名镜像链接（**页脚保持极简留白**）。

---

## 5. 非功能性需求（NFR）

| 编号 | 维度 | 指标 / 约束 |
| --- | --- | --- |
| **NFR-01** | **首屏性能与体积** | 核心应用 JS gzip `<= 150 KB`；CSS gzip `<= 10 KB`；详注 `rich.json` 与 `rich.trad.json` 按需懒加载；单款 `.woff2` 子集 `<= 500 KB`（`font-display: swap`）；全篇 MP3 单轨控制（如 5–6 分钟 `~2 MB`） |
| **NFR-02** | **离线与 PWA** | 提供 `manifest.json`、`favicon.svg`、`sw.js`；Service Worker 预缓存应用外壳、核心楷书子集与 `cues.json`，**放行 `.mp3` Range 请求交由浏览器原生处理**；发布重大版本必须递增 `CACHE` 版本号 |
| **NFR-03** | **多端兼容与无障碍** | 兼容桌面 Chrome/Edge/Safari/Firefox、iOS Safari、Android Chrome、微信 WebView；触控按钮热区 `>= 44×44px`；关键状态含 `aria-label`/`aria-expanded`/`role="dialog"` |
| **NFR-04** | **数据隐私与安全** | 零后端用户追踪、零硬编码 API Key；用户导入的自定义字体与备份文件仅在浏览器本地处理，不外传 |
| **NFR-05** | **版权与学术合规** | 原文仅用公有领域底本；明确标注版本异文与底本来源；严禁抓取第三方视频平台受版权保护音轨 |
| **NFR-06** | **工程质量与可维护性** | 强制 CI 门禁：`npm run verify` + `oxlint`（0 warnings / 0 errors）+ `tsc -b` + `vite build`；多音字与 TTS 映射必须 text-keyed |
| **NFR-07** | **可扩展性（V3 预留）** | 预留 `KnowledgeNode` 关联边 `relatedUnitIds`（为知识关系图谱预留）、Hanzi Writer 矢量笔顺接口、以及 BYOK「AI 上下文追问」插槽 |

---

## 6. 内容与资产构建流水线（参考实现映射）

| 步骤 | 脚本 / 文件（以 `qianziwen-studio` 为例） | 职责与产出 |
| --- | --- | --- |
| 1. 文本建库 | [generate-data.mjs](../scripts/generate-data.mjs) | 生成规范简/繁原文、章节/节段/韵部/标签/译注 (`verses.core.json`, `verses.rich.json`) |
| 2. 繁化与注音 | [pinyin-to-zhuyin.mjs](../scripts/pinyin-to-zhuyin.mjs)、[enrich-trad-and-zhuyin.mjs](../scripts/enrich-trad-and-zhuyin.mjs) | 构建期用 `opencc-js` 生成 `verses.rich.trad.json` 与 `*Trad` 元数据；按原文键勘正古音并生成 1:1 `zhuyin[]` |
| 3. 质量门禁 | [verify-text.mjs](../scripts/verify-text.mjs) | 断言单元数、字数、经典专属规则（如繁体 1,000 字零重复）、拼音/注音合法性、多音字首字命中自身、文件体积预算 |
| 4. 朗诵合成 | [generate-recitation.py](../scripts/generate-recitation.py) | 使用 `edge-tts`（`WordBoundary`）或授权录音打点，导出 `public/audio/*.mp3` + `recitation.cues.json`（含 text-keyed 同音勘正） |
| 5. 字体子集 | `pyftsubset`（构建期离线运行） | 按该经典全部简繁并集字符生成 `public/fonts/*.woff2`（通常从 `15–25 MB` 压缩到 `300–450 KB`） |
| 6. 部署构建 | [deploy.yml](../.github/workflows/deploy.yml) | 自动跑 `verify` → `typecheck` → `vite build` → GitHub Pages 发布（及可选同步镜像仓库） |

---

## 7. 双域名静态部署规范（GitHub Pages）

- **单仓库仅支持 1 个主 `CNAME` 限制**：如需同时绑定两个自定义域名（如 `1000w.ccwu.cc` 与 `8848.devs.li`），采用**主仓库 + 静态镜像仓库**拓扑：
  - 主仓库（源码 + Actions）：`public/CNAME` 写入域名 A，`vite.config.ts` 中 `base: process.env.VITE_BASE || '/'`。
  - 镜像仓库（仅构建产物 + `.nojekyll`）：`CNAME` 写入域名 B，启用 `main /` Pages 发布。
  - 提供 `public/404.html` 将深链回退至 `/#<path>`，避免刷新 404。
- **HTTPS 与 CDN 提醒**：
  - 直连 GitHub Pages（如 `CNAME -> <user>.github.io`）等待校验通过后在 Settings → Pages 勾选 **Enforce HTTPS**；
  - 若经 Cloudflare 橙云代理，建议先设 **SSL/TLS = Full**（或切 DNS Only 让 GitHub 签发证书后再切回橙云 + **Full (strict)**）。
- **自动同步镜像（可选）**：在主仓库 Secrets 配置仅授权镜像库读写的 Fine-grained PAT `MIRROR_DEPLOY_TOKEN`，即可每次推送自动同步构建镜像。

---

## 8. 复用开发手册：5 步上线一部新经典（Playbook）

以接下来要做 **《三字经》** 或 **《警世通言》** 为例：

1. **复制引擎骨架**：复用 `src/` 全部通用组件（`FocusOverlay`、`CompanionPlayer`、`SleepTimerPopover`、`BackupModal`、`BrushBoard`、`i18n`、`storage`、`sm2`、`audio`、`recitation`、`poster`）。
2. **编写 `classic.manifest.json`**：填写书名、作者、印章单字、体裁 `genre`、`features` 开关（如《警世通言》设 `brushBoard: false, episodeSummary: true`）、节拍模式与校勘规则。
3. **准备并校验底本**：校对公有领域底本，运行 `enrich-trad-and-zhuyin` 生成繁体详注与精确注音，并在 `verify-text.mjs` 启用该经典的专属断言。
4. **生成音色与子集字体**：为蒙学选温润女声/童声、为小说选沉稳评书男声生成 MP3 + `cues.json`；用 `pyftsubset` 按该书字表切出专属 `.woff2`（尤其《警世通言》字量较大时仅切高频展示字体或改为懒加载分卷）。
5. **配置封面、域名与上线**：生成一张专属水墨封面 `og-cover.jpg`，设置 `CNAME` 并推送 GitHub Pages，执行桌面 + `390×844` 手机端 QA 验收。

---

## 9. 验收测试矩阵（Acceptance Checklist）

- [ ] **校勘门禁**：`npm run verify`、`npm run lint`（0 warnings / 0 errors）、`npm run build` 全部通过。
- [ ] **首屏与折行**：`1280×720` 与 `390×844` 均无横向溢出；导航、临摹标题与按钮无异常折行。
- [ ] **简繁语境**：切换 `繁` 后 UI、标题、`<html lang="zh-Hant">`、详注、标签全部繁化，且标音自动切换为**注音符号（ㄅㄆㄇㄈ）**。
- [ ] **专注模式**：点击 `专注` 后所有无关 UI 消失；默认 `卷轴连读` 并立即居中定位当前单元；支持切换 `单句聚焦`、`译` 开关、防熄屏与 `Esc` 退出。
- [ ] **默认语速与跨天续读**：新用户默认 `0.9x`；播放/跳至 `#15` 后刷新页面仍精确显示 `上次听至 #15 · mm:ss` 并从该处继续。
- [ ] **睡眠定时**：设定 `10 分钟` 后顶栏/专注模式实时倒计时；指定已过时刻自动顺延明日；触发时平滑渐弱停止并保存断点。
- [ ] **书写与训练**：楷书默认加载正常，五字体切换及本地字体导入生效；闪卡翻面前隐藏评分按钮；手机端隐藏桌面快捷键提示。
- [ ] **PWA 与离线**：Service Worker 正常激活，断网仍可打开应用外壳、阅读已缓存文本与查看 `cues.json`。

---

## 10. V3 长期演进路线（预留接口，不干扰当前精简架构）

1. **多经典书架切换器（Monorepo / Multi-Pack）**：在同一站点顶部增加「藏书阁」，一键切换《千字文》《三字经》《诗经》《论语》《警世通言》，共用一套学习引擎、各自独立进度命名空间（`storageKey = classics_${id}_v3`）。
2. **真·知识关系星图**：基于 `relatedUnitIds` 与 `tags/rhyme/speaker/allusion` 构建可缩放的关联图谱视图（支持二维力导向图或轻量化时间轴）。
3. **笔顺动画与轻量评价**：在开启 `brushBoard` 的经典中按需加载开源矢量笔顺（如 Hanzi Writer），提供落笔重心与结构覆盖率参考。
4. **AI 上下文向导（BYOK 可选）**：由用户自备兼容 API Key（仅存本地 `localStorage`），基于结构化底本约束 AI 回答，强制区分**原文 / 传统注疏 / 现代解读**。
