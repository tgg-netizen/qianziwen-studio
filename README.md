**公益声明**：本项目（《千字文·千机星图》）为完全免费、无广告的开源文化公益项目，旨在为学习者提供传统经典的多媒体交互学习体验。
**Planned Domain**: `qianziwen.ngo.us` (or `1000w.ngo.us`)

# Qianziwen Studio | 《千字文·千机星图》

**Qianziwen Studio** is a free, open-source, non-commercial educational web application dedicated to helping global learners master the classical Chinese text *Thousand Character Classic* (*Qianziwen*, 1,000 unique characters).

## Public Welfare & Non-Commercial Statement（公益与非商业声明）

- **100% Free & Ad-Free**: Permanently free to use with no advertisements, subscriptions, or commercial monetization.
- **Open Knowledge**: Dedicated to public cultural education and classical Chinese heritage preservation.
- **Intended / Planned Domain**: `qianziwen.ngo.us`
- **Live Demo Mirror**: https://1000w.ccwu.cc
- **Contact Email**: `info@yi.fj.kg`

## Core Features（核心功能）

1. **Three-Stage Learning Path (L1 → L2 → L3)**: From initial recognition and pronunciation to SM-2 spaced-repetition memorization and modern writing application.
2. **Interactive Star Map**: Visualizes all 250 four-character verses (1,000 characters) as an interactive progress matrix.
3. **Native Web Multimedia**:
   - **Web Audio API**: Built-in rhythm chanting metronome (wooden fish, guqin harmonics, singing bowl).
   - **Web Speech API**: Adjustable-speed pronunciation (`0.7x–1.5x`) and loop reading.
   - **Canvas Calligraphy Board**: Stroke tracing on traditional rice-paper grid (*tianzige*).
4. **Modern Usage & Allusions**: Interactive allusion cards and scene-based expression converter.

## Ongoing Activities（持续运营与维护）

- Proofreading and structuring the 250 verses, pinyin, polyphonic characters, translations, and historical allusions.
- Developing lightweight, zero-heavy-dependency interactive web modules (Vite + React + TypeScript + Tailwind CSS).
- Maintaining public documentation and gathering learner feedback via GitHub Issues.

## License & Contact

This project is open for public educational use. For inquiries, feedback, or domain verification:

- **Email**: `info@yi.fj.kg`
- **Repository**: https://github.com/tgg-netizen/qianziwen-studio
- 

# 《千字文·千机星图》 v1.0.0 定版

一款从 **不熟悉 → 熟悉 → 熟练化用** 的全链路《千字文》多媒体交互学习应用，采用 **宣纸墨韵 × 千机星图** 双主题设计，纯前端零后端部署在 GitHub Pages。

## 在线地址（双自定义域名）

- 主站（`tgg-netizen/qianziwen-studio`）：https://1000w.ccwu.cc
- 镜像（`tgg-netizen/qianziwen-mirror`）：https://8848.devs.li

## 核心特性（v1.0.0 定版）

1. **学术级文本校验与简繁双轨**：
   - 通行繁体本 **250 句 / 1,000 字零重复**（由 `scripts/verify-text.mjs` 在每次构建时严格校验）。
   - 全语境 **简 / 繁** 一键切换：UI、详注、标签、`<html lang>` 同步切换；简体默认汉语拼音，繁体自动切换台湾**注音符号（ㄅㄆㄇㄈ）**。
   - 明确标注因简化字合并产生的 **6 组重字**（`云/雲`、`发/髮/發`、`昆/崑`、`洁/絜/潔`、`并/並`、`戚/慼`），并附多音字勘正与版本异文出处。
2. **四套神经语音音色 + 自定义 TTS 接口**：
   - 内置 **4 套** 按句/按字时间轴对齐的 MP3 朗诵包（`云扬 · 播音男声`、`晓晓 · 温润女声`、`云希 · 朗诵男声`、`云哲 · 国语男声`），基于 **45 条 text-keyed 古音校音表**重新生成。
   - 默认语速 **`0.9x`**、支持 **跨天单设备断点续读**、**跟读停顿模式**、以及精读页 **`标错读音` → `勘误` 一键导出**闭环。
   - 提供可插拔离线 CLI 生成脚本 `scripts/generate-voice.py`（支持 `edge-tts` 与 `openai-compat`）及页面内 **BYOK `/v1/audio/speech` 单句试听**。
3. **10 种零流量 Web Audio 背景音景与睡眠定时**：
   - **助记专注（5 种）**：细雨书窗、松风竹韵、溪流潺潺、古琴禅韵、α波专注（10 Hz 双耳节拍）。
   - **睡前助眠（5 种）**：深沉褐噪、温和粉噪、深夜海浪、炭炉微火、远山磬钟。
   - 独立双音量滑块（朗诵音量 / 背景音量），暂停朗诵仍可单独播放助眠音；**睡眠定时**（10/20/30/45/60 分钟、读完本句/本篇、指定时刻）到点前 **8 秒双轨同步渐隐**并落盘断点。
4. **全屏专注模式**：
   - 桌面与手机（`100dvh`）一键隐去所有次要 UI，默认 **`卷轴连读`** 并自动居中当前句，支持切换 `单句聚焦`、译文开关及防熄屏 Wake Lock。
5. **五字体书法临摹与三阶掌握闭环**：
   - 默认 SIL OFL-1.1 霞鹜文楷子集（覆盖全部 1,354 简繁用字），支持 **楷书 / 颜体 / 隶书 / 宋体 / 黑体** 切换及本地 `.ttf/.otf/.woff2` 即时导入；**描红 / 临写 / 背写** 三档模式。
   - L0 灰星 → L1 青玉 → L2 泥金（SM-2 间隔闪卡、遮罩背诵、听音辨句、飞花令）→ L3 朱印（情境造句、现代写作转化、朱印 PNG 海报与 Markdown 导出）。
6. **PWA 离线与备份**：Service Worker（`qzw-star-v5`）离线缓存外壳与音色清单，`localStorage v4` JSON 导出/导入（按时间戳 LWW 合并）。

## 本地开发与自定义音色生成

```bash
npm install
npm run verify     # 校验 250 句、1000 繁体不重字、6 组简体归并、拼音/注音及体积预算
npm run dev        # 启动开发服务器
npm run build      # 校验 + TypeScript 检查 + Vite 生产构建

# 生成新的自定义音色包（示例：edge-tts 或 OpenAI 兼容 TTS 接口）
python3 scripts/generate-voice.py --voice zh-CN-YunjianNeural --id yunjian --name "云健 · 评书男声"
TTS_API_KEY=... python3 scripts/generate-voice.py --provider openai-compat --base-url https://api.openai.com/v1 --model gpt-4o-mini-tts --voice onyx --id custom-onyx --name "Onyx 定制"
```

## 通用引擎与下一部经典

本项目已完成架构沉淀，可复用为任意中国古典经典的交互学习引擎（下一部筹备中：《警世通言》独立仓库 `tgg-netizen/jingshitongyan-studio`）：

- 完整软件需求说明书（**v2.0**）：[docs/SRS.md](docs/SRS.md)
- 《千字文》参考配置包：[classics/qianziwen.manifest.json](classics/qianziwen.manifest.json)
- 新增经典与分卷话本指南：[classics/README.md](classics/README.md)
- 版本演进记录：[CHANGELOG.md](CHANGELOG.md)

## DNS 配置说明

- `ccwu.cc`：`CNAME` `1000w` → `tgg-netizen.github.io`
- `devs.li`：`CNAME` `8848` → `tgg-netizen.github.io`
