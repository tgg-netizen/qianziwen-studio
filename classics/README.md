# Classic Profile Packs（经典个性配置包）

本目录用于存放符合 [软件需求说明书 (docs/SRS.md)](../docs/SRS.md) 契约的经典配置清单。

- `qianziwen.manifest.json`：《千字文》参考配置包（四言韵文 / 千字零重校验 / 五字体临摹 / 二二拍吟诵）。

## 新增一部经典（5 步）

1. 复制 `qianziwen.manifest.json` 并修改 `id`、`title`、`sealChar`、`genre`、`features`、`verifyRules` 等字段。
2. 准备公有领域简/繁底本与详注，确保多音字与 TTS 勘正表**按原文文本为键**。
3. 运行 `enrich-trad-and-zhuyin.mjs` 生成 `zhuyin[]` 与繁体详注，并运行 `verify-text.mjs` 校验。
4. 按该书气质生成朗诵 MP3 + `cues.json`，并用 `pyftsubset` 生成专属 `.woff2` 字体子集。
5. 配置封面图 `og-cover.jpg` 与双域名 `CNAME`，推送 GitHub Pages 完成部署验收。
