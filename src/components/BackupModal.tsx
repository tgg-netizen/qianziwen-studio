import React, { useRef, useState } from 'react';
import { Download, Upload, Trash2, X, Globe, Info, Volume2, Languages } from 'lucide-react';
import type { AppState, PhoneticMode, RecitationAutoPref } from '../types';
import { formatTimeMs } from '../lib/recitation';

interface BackupModalProps {
  state: AppState;
  onImport: (incoming: Partial<AppState>) => void;
  onChangeRecitationPref: (pref: RecitationAutoPref) => void;
  onChangePhoneticMode: (mode: PhoneticMode) => void;
  onReset: () => void;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  state,
  onImport,
  onChangeRecitationPref,
  onChangePhoneticMode,
  onReset,
  onClose,
}) => {
  const isTrad = state.scriptMode === 'trad';
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<'data' | 'about'>('data');
  const [msg, setMsg] = useState<string | null>(null);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qianziwen-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg(isTrad ? '已匯出學習進度備份 JSON。' : '已导出学习进度备份 JSON。');
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const text = await f.text();
      const parsed = JSON.parse(text) as Partial<AppState>;
      onImport(parsed);
      setMsg(isTrad ? '已按最新時間戳合併匯入進度與斷點！' : '已按最新时间戳合并导入进度与断点！');
    } catch {
      setMsg(isTrad ? '匯入失敗：檔案不是有效的備份 JSON。' : '导入失败：文件不是有效的备份 JSON。');
    }
    e.target.value = '';
  };

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ zIndex: 140 }}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={isTrad ? '數據備份與關於' : '数据备份与关于'}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
          <h2 className="serif" style={{ margin: 0 }}>{isTrad ? '數據備份與關於' : '数据备份与关于'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={isTrad ? '關閉' : '关闭'}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-tabs">
          <button type="button" className={`btn btn-sm ${tab === 'data' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('data')}>
            {isTrad ? '備份與偏好' : '备份与偏好'}
          </button>
          <button type="button" className={`btn btn-sm ${tab === 'about' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('about')}>
            <Info size={13} />
            {isTrad ? '關於與校驗' : '关于与校验'}
          </button>
        </div>

        {tab === 'data' ? (
          <div>
            <p className="muted" style={{ fontSize: '0.86rem', marginTop: 0 }}>
              {isTrad
                ? `所有學習進度、收藏、摘抄與朗誦斷點均儲存在本機瀏覽器（localStorage）。目前朗誦斷點：第 ${state.lastRecitationVerseId} 句 · ${formatTimeMs(state.lastRecitationTimeMs)}（已通讀 ${state.completedCycleCount} 遍）。`
                : `所有学习进度、收藏、摘抄与朗诵断点均保存在本机浏览器（localStorage）。当前朗诵断点：第 ${state.lastRecitationVerseId} 句 · ${formatTimeMs(state.lastRecitationTimeMs)}（已通读 ${state.completedCycleCount} 遍）。`}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', marginBottom: '1rem' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleExport}>
                <Download size={14} />
                {isTrad ? '匯出進度 JSON' : '导出进度 JSON'}
              </button>
              <button type="button" className="btn btn-sm" onClick={() => fileRef.current?.click()}>
                <Upload size={14} />
                {isTrad ? '匯入合併 JSON' : '导入合并 JSON'}
              </button>
              <input ref={fileRef} type="file" accept="application/json" hidden onChange={handleFile} />
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => {
                  const ok = window.confirm(
                    isTrad
                      ? '確定要清空所有本機學習進度、收藏與摘抄嗎？建議先匯出備份。'
                      : '确定要清空所有本地学习进度、收藏和摘抄吗？建议先导出备份。'
                  );
                  if (ok) {
                    onReset();
                    setMsg(isTrad ? '已重置本機進度。' : '已重置本地进度。');
                  }
                }}
              >
                <Trash2 size={14} />
                {isTrad ? '重置數據' : '重置数据'}
              </button>
            </div>

            {msg && <p style={{ fontSize: '0.84rem', color: 'var(--jade)', margin: '0 0 0.85rem' }}>{msg}</p>}

            <hr className="divider" />
            <div style={{ fontSize: '0.86rem', marginBottom: '0.9rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, marginBottom: '0.45rem' }}>
                <Languages size={14} />
                {isTrad ? '注音 / 拼音顯示方式' : '注音 / 拼音显示方式'}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {([
                  ['auto', isTrad ? '跟隨簡繁（繁體用注音）' : '跟随简繁（繁体用注音）'],
                  ['pinyin', isTrad ? '始終拼音' : '始终拼音'],
                  ['zhuyin', isTrad ? '始終注音 (ㄅㄆㄇ)' : '始终注音 (ㄅㄆㄇ)'],
                  ['off', isTrad ? '隱藏標音' : '隐藏标音'],
                ] as [PhoneticMode, string][]).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className={`btn btn-sm ${state.phoneticMode === k ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => onChangePhoneticMode(k)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ fontSize: '0.86rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, marginBottom: '0.45rem' }}>
                <Volume2 size={14} />
                {isTrad ? '首頁自動朗讀偏好' : '首页自动朗读偏好'}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {([
                  ['always', isTrad ? '長期開啟自動朗讀' : '长期开启自动朗读'],
                  ['session', isTrad ? '僅本次開啟' : '仅本次开启'],
                  ['off', isTrad ? '關閉自動朗讀' : '关闭自动朗读'],
                ] as [RecitationAutoPref, string][]).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className={`btn btn-sm ${state.recitationPref === k ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => onChangeRecitationPref(k)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="muted" style={{ fontSize: '0.78rem', margin: '0.45rem 0 0' }}>
                {isTrad
                  ? '提示：手機瀏覽器常限制有聲自動播放，若被攔截，首頁會顯示「輕觸繼續朗讀」按鈕。'
                  : '提示：手机浏览器常限制有声自动播放，若被拦截，首页会显示「轻触继续朗读」按钮。'}
              </p>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: '0.86rem', color: 'var(--ink-soft)', lineHeight: 1.75 }}>
            <div>
              <strong>{isTrad ? '文本基準與校驗：' : '文本基准与校验：'}</strong>
              {isTrad
                ? '公有領域通行本《千字文》（南朝梁·周興嗣），構建時自動校驗 250 句 / 繁體 1,000 字零重複、1,000 組注音符號，並標註簡化字歸併的 6 對重字。'
                : '公有领域通行本《千字文》（南朝梁·周兴嗣），构建时自动校验 250 句 / 繁体 1,000 字零重复、1,000 组注音符号，并标注简化字归并的 6 对重字。'}
            </div>
            <div style={{ marginTop: '0.5rem' }}>
              <strong>{isTrad ? '通篇朗誦音源：' : '通篇朗诵音源：'}</strong>
              {isTrad
                ? '雲揚（zh-CN-YunyangNeural，預設 0.9x 播放），已針對 27 處古漢語多音字做同音勘正（並修復第四篇多音字索引對齊），附 1,000 字精確時間軸字幕。'
                : '云扬（zh-CN-YunyangNeural，默认 0.9x 播放），已针对 27 处古汉语多音字做同音勘正（并修复第四篇多音字索引对齐），附 1,000 字精确时间轴字幕。'}
            </div>
            <div style={{ marginTop: '0.5rem' }}>
              <strong>{isTrad ? '五字體與授權：' : '五字体与授权：'}</strong>
              {isTrad
                ? '楷書（霞鶩文楷 Medium 子集）、宋體（思源宋體）、黑體（思源黑體）皆採 SIL OFL-1.1 開源授權；顏體與隸書優先呼叫本機字庫並附 OFL 子集回退，亦支援匯入自有字型。'
                : '楷书（霞鹜文楷 Medium 子集）、宋体（思源宋体）、黑体（思源黑体）均采用 SIL OFL-1.1 开源授权；颜体与隶书优先调用本机字库并配 OFL 子集回退，亦支持导入自有字体。'}
            </div>
            <hr className="divider" />
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, marginBottom: '0.25rem' }}>
              <Globe size={14} />
              {isTrad ? '雙域名 GitHub Pages 鏡像' : '双域名 GitHub Pages 镜像'}
            </div>
            <div>{isTrad ? '主站：' : '主站：'}<a href="https://1000w.ccwu.cc" target="_blank" rel="noreferrer"><code>https://1000w.ccwu.cc</code></a>（<code>qianziwen-studio</code>）</div>
            <div>{isTrad ? '鏡像：' : '镜像：'}<a href="https://8848.devs.li" target="_blank" rel="noreferrer"><code>https://8848.devs.li</code></a>（<code>qianziwen-mirror</code>）</div>
          </div>
        )}
      </div>
    </div>
  );
};
