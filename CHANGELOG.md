# Changelog

All notable changes to 《千字文·千机星图》 (`qianziwen-studio`) are documented here.

## v1.0.0（2026-12-27）— 正式定版

- **收录第 4 套神经语音音色包**：`雲哲 · 國語男聲`（`zh-TW-YunJheNeural`，`430.5 s` / 2.5 MB / 250 cues / 45 条古音校音），与 `云扬`、`晓晓`、`云希` 组成完整 4 音色矩阵。
- **UI 细节修复**：修复 `AudioMixerModal` 背景声音页签中 `关闭背景音` 按钮折行问题（添加 `flex-shrink: 0; white-space: nowrap;`）。
- **契约与文档定版**：
  - `package.json` 版本升至 `1.0.0`，Service Worker 升至 `qzw-star-v5`。
  - `classics/qianziwen.manifest.json` 升级至 `schemaVersion: 2`（多音色清单、背景音景默认项、校音表路径）。
  - 《中国古典经典交互学习引擎》软件需求说明书（[docs/SRS.md](docs/SRS.md)）升级至 **v2.0**，新增多音色、BYOK TTS、在线勘误、10 种背景音景及长篇白话小说分卷架构规格。

## V2.4（2026-12-26）

- 诊断并修复古典多音字/生僻字读音偏差，新增 `scripts/pronunciation-overrides.json`（45 条 text-keyed 校音规则）及精读页 **`标错读音` → `勘误 (N)`** 闭环。
- 新增可插拔离线批量生成脚本 `scripts/generate-voice.py`（支持 `edge-tts` / `openai-compat`）与页面内 BYOK `/v1/audio/speech` 试听。
- 新增纯 Web Audio API **10 种背景音景**（助记专注 5 种 + 睡前助眠 5 种）、双独立音量滑块与睡眠定时 8 秒双轨同步渐隐。
- `localStorage` 状态协议升级至 `v4`。

## V2.3（2026-12-26）

- 全屏沉浸专注模式（桌面 + 手机 `100dvh`，默认 `卷轴连读` 并立即居中定位，支持 `单句聚焦`、Wake Lock 防熄屏）。
- 全语境简繁双轨 i18n 与确定性台湾注音符号（`ㄅㄆㄇㄈ`）；修复第 4 篇多音字 `+2` 偏移问题并加入文本锚定断言。
- 默认播放倍速调整为 `0.9x`，新增跨天单设备断点续读与 `SleepTimerPopover` 睡眠定时开关（含明日顺延与 8 秒渐弱）。

## V2.1 / V2.2（2026-12-26）

- 神经语音通篇朗诵与逐字卡拉 OK 时间轴字幕；3 款 SIL OFL-1.1 字体子集化（霞鹜文楷覆盖全部 1,354 简繁用字）。
- 五字体书法临摹板（楷/颜/隶/宋/黑 + 本地字体导入 + 描红/临写/背写三档）。
- 精读页紧凑播放栏、默认收起画卷、训练页翻面前隐藏评分按钮、星图长列表按篇折叠与 `数据` / `关于与校验` 入口。

## V1.0（2026-12-26）

- 初始上线：250 句 / 1,000 繁体不重字权威底本、6 对简体归并标识、宣纸墨韵 × 千机星图双主题、StarMap、InkCanvas、BrushBoard、SM-2 练习、朱印海报与 Markdown 导出、PWA 与双域名部署。
