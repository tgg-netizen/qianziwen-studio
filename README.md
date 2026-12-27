# 《千字文·千机星图》

一款从 **不熟悉 → 熟悉 → 熟练化用** 的全链路《千字文》多媒体交互学习应用，采用 **宣纸墨韵 × 千机星图** 双主题设计，纯前端零后端部署在 GitHub Pages。

## 在线地址（双自定义域名）

- 主站（`tgg-netizen/qianziwen-studio`）：https://1000w.ccwu.cc
- 镜像（`tgg-netizen/qianziwen-mirror`）：https://8848.devs.li

## 核心特性

1. **学术级文本校验**：
   - 通行繁体本 **250 句 / 1,000 字零重复**（由 `scripts/verify-text.mjs` 在每次构建时严格校验）。
   - 默认简体展示，并明确标注因简化字合并产生的 **6 组重字**（`云/雲`、`发/髮/發`、`昆/崑`、`洁/絜/潔`、`并/並`、`戚/慼`），一键切换简/繁。
   - 收录多音字注音勘正与历史版本异文参考。
2. **千字收集星图**：按 4 大篇章 / 星阶（灰星 → 青玉 → 泥金 → 朱印）/ 韵辙 / 简繁归并字 / 关键词实时筛选。
3. **动态水墨意境画卷**：四大篇章专属交互式 SVG 场景（星轨月相滑块、青松涟漪、云岚视差、四季色盘）。
4. **声律吟诵与田字格临摹**：
   - Web Audio API 实时合成**木鱼 / 古琴泛音 / 磬音**四言「二二拍」节拍器。
   - Web Speech API 逐句朗读（`0.7x–1.5x` 变速、循环跟读与优雅降级）。
   - Canvas 笔锋模拟田字格 / 米字格描红临摹板。
5. **三阶学习闭环**：
   - L1 初识：逐句精读、典故 3 步剧场、临摹记数。
   - L2 熟悉：10 句快速自测、SM-2 间隔重复闪卡（`Space` / `1-4` 快捷键）、渐进式遮罩背诵、听音辨句、古韵飞花令。
   - L3 化用：情境化造句盖「朱印」、现代写作转化器、高分辨率朱印 PNG 海报导出、Markdown 摘抄本导出。
6. **PWA 离线与备份**：内置轻量 Service Worker 离线缓存 + `localStorage` JSON 导出/导入（按时间戳 LWW 合并）。

## 本地开发与校验

```bash
npm install
npm run verify     # 校验 250 句、1000 繁体不重字、6 组简体归并、拼音及体积预算
npm run dev        # 启动开发服务器
npm run build      # 校验 + TypeScript 检查 + Vite 生产构建
```

## DNS 配置说明

- `ccwu.cc`（dnshe 控制台）：添加 `CNAME` 记录 `1000w` → `tgg-netizen.github.io`
- `devs.li`（DigitalOcean DNS）：将 `8848` 的 `CNAME` 记录由占位符 `username.github.io` 修改为 `tgg-netizen.github.io`

> 若希望每次推送 `main` 时自动同步推送 `qianziwen-mirror` 仓库，可在 `qianziwen-studio` 仓库 Secrets 中添加具备 `qianziwen-mirror` 写入权限的 Fine-grained PAT：`MIRROR_DEPLOY_TOKEN`。

## 通用复用与软件需求说明书

本项目已完成架构抽象，可复用为任意中国古典经典的交互学习引擎（《三字经》《诗经》《论语》《警世通言》／《醒世恒言》等）：

- 完整软件需求说明书：[docs/SRS.md](docs/SRS.md)
- 《千字文》参考配置包：[classics/qianziwen.manifest.json](classics/qianziwen.manifest.json)
- 新增经典 5 步手册：[classics/README.md](classics/README.md)
