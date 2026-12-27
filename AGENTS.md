# 《千字文·千机星图》开发约定（AGENTS.md）

本文件供 Google Antigravity Remote Agents 及其他 AI 编程助手在新会话中自动加载。

## 1. 仓库与部署拓扑

- **主仓（源码 + GitHub Actions）**：`tgg-netizen/qianziwen-studio` → 自定义域名 `1000w.ccwu.cc`（Pages `build_type: workflow`）。
- **静态镜像仓（仅 `dist/` 产物）**：`tgg-netizen/qianziwen-mirror` → 自定义域名 `8848.devs.li`（Pages `main /`，**同步时必须保留 `CNAME` 与 `.nojekyll`**）。
- **规范与配置包**：
  - 软件需求说明书（v2.0）：`docs/SRS.md`
  - 经典配置清单（`schemaVersion: 2`）：`classics/qianziwen.manifest.json`
  - 多音色清单：`public/audio/voices.json`（内置 4 套神经音色：云扬 / 晓晓 / 云希 / 云哲）
  - 校音勘正表：`scripts/pronunciation-overrides.json`（45 条）

## 2. 必须遵守的工程红线

1. **构建门禁**：每次修改代码后必须通过：
   ```bash
   npm run lint       # oxlint，要求 0 warnings / 0 errors
   npm run typecheck  # tsc -b --noEmit
   npm run build      # 含 scripts/verify-text.mjs（250 句 / 1,000 繁体不重字 / 6 对简体归并 / 注音校验）
   ```
2. **多音字与 TTS 校音**：`scripts/pronunciation-overrides.json` 与 `zhuyin` 生成**必须按规范原句文本为键（text-keyed）**，严禁仅依赖数组下标偏移。
3. **缓存更新**：变更音频、清单或关键外壳资源时，同步更新 `?v=` 查询参数与 `public/sw.js` 中的 `CACHE` 版本号。
4. **新老读者隔离**：`src/lib/storage.ts` 的 `defaultState()` 默认睡前预设（专注 + 卷轴连读 + `译` + `0.75x` + `xiaoxiao` 90% + `guqin` 75% + `30m / 23:30` 双保险定时）**仅对无 `localStorage` 记录的新读者生效**，严禁覆盖老用户已保存的偏好。
5. **浏览器安全与密钥**：
   - 首次自动打开的专注层不得无手势调用 `requestFullscreen()`。
   - 严禁硬编码 API Key 或要求用户在对话中粘贴明文密钥；BYOK TTS 接口密钥仅存本地 `localStorage` 或通过 `Network secrets` / `TTS_API_KEY` 注入。
   - 闭源商业字体不得打包入仓库，仅分发 SIL OFL-1.1 开源字库子集。

## 3. 常用脚本

```bash
npm run dev
npm run verify
npm run data:gen
# 生成新音色包（需要时再执行: pip3 install --user edge-tts）
python3 scripts/generate-voice.py --voice zh-CN-YunjianNeural --id yunjian --name "云健 · 评书男声"
```
