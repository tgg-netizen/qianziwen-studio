# Classic Profile Packs（经典个性配置包）

本目录用于存放符合 [软件需求说明书 v2.0 (docs/SRS.md)](../docs/SRS.md) 契约的经典配置清单。

- `qianziwen.manifest.json`：《千字文》参考配置包（`schemaVersion: 2`，四言韵文 / 千字零重校验 / 4 套神经音色 + 45 条校音 / 10 种 Web Audio 音景 / 五字体临摹 / 二二拍吟诵）。

## 新增一部经典（6 步）

1. 复制 `qianziwen.manifest.json` 并修改 `id`、`title`、`sealChar`、`genre`、`contentLoading`、`defaultNavTabs`、`features`、`verifyRules` 等字段。
   - 韵文/蒙学（如《千字文》《三字经》）：`contentLoading: "eager"`、`audioMode: "single-track"`、`brushBoard: true`。
   - 长篇话本/小说（如《警世通言》《醒世恒言》）：`contentLoading: "lazy-by-group"`、`audioMode: "per-chapter"`、`brushBoard: false`、`defaultNavTabs: ["catalog", "reader", "cast", "notes"]`。
2. 准备公有领域简/繁底本与详注，确保多音字与 TTS 勘正表**按原文文本为键**（`scripts/pronunciation-overrides.json`）。
3. 运行数据生成与注音脚本（韵文运行 `enrich-trad-and-zhuyin.mjs` + `verify-text.mjs`；小说运行分卷解析、引号成对校验与体积预算检查）。
4. 使用 `scripts/generate-voice.py` 生成多音色 MP3 + `cues.json` 与 `voices.json`（长篇小说按卷切片放置于 `public/audio/vol-XX/`）；如需自定义展示字体，用 `pyftsubset` 子集化 `.woff2`。
5. 按该经典气质配置 `themeDefaults`、`ambienceDefaults` 与专属封面 `og-cover.jpg`。
6. 配置 GitHub Pages / `CNAME` 并执行桌面 + `390×844` 手机端 QA 验收。
