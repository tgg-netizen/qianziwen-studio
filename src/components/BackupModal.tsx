import React, { useRef, useState } from 'react';
import { Download, Upload, Trash2, X, Globe, Info, Volume2 } from 'lucide-react';
import type { AppState, RecitationAutoPref } from '../types';

interface BackupModalProps {
  state: AppState;
  onImport: (incoming: Partial<AppState>) => void;
  onChangeRecitationPref: (pref: RecitationAutoPref) => void;
  onReset: () => void;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  state,
  onImport,
  onChangeRecitationPref,
  onReset,
  onClose,
}) => {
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
    setMsg('已导出学习进度备份 JSON。');
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const text = await f.text();
      const parsed = JSON.parse(text) as Partial<AppState>;
      onImport(parsed);
      setMsg('已按最新时间戳合并导入进度与收藏！');
    } catch {
      setMsg('导入失败：文件不是有效的备份 JSON。');
    }
    e.target.value = '';
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="数据备份与关于">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
          <h2 className="serif" style={{ margin: 0 }}>数据备份与关于</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </div>

        <div className="modal-tabs">
          <button
            type="button"
            className={`btn btn-sm ${tab === 'data' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('data')}
          >
            备份与偏好
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'about' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('about')}
          >
            <Info size={13} />
            关于与校验
          </button>
        </div>

        {tab === 'data' ? (
          <div>
            <p className="muted" style={{ fontSize: '0.88rem', marginTop: 0 }}>
              所有学习进度、收藏、摘抄均安全保存在你的浏览器本地（<code>localStorage</code>），无需登录。换设备前可导出 JSON 备份并导入合并。
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', marginBottom: '1rem' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleExport}>
                <Download size={14} />
                导出进度 JSON
              </button>
              <button type="button" className="btn btn-sm" onClick={() => fileRef.current?.click()}>
                <Upload size={14} />
                导入合并 JSON
              </button>
              <input ref={fileRef} type="file" accept="application/json" hidden onChange={handleFile} />
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => {
                  if (window.confirm('确定要清空所有本地学习进度、收藏和摘抄吗？建议先导出备份。')) {
                    onReset();
                    setMsg('已重置本地进度。');
                  }
                }}
              >
                <Trash2 size={14} />
                重置数据
              </button>
            </div>

            {msg && <p style={{ fontSize: '0.84rem', color: 'var(--jade)', margin: '0 0 0.85rem' }}>{msg}</p>}

            <hr className="divider" />
            <div style={{ fontSize: '0.86rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, marginBottom: '0.45rem' }}>
                <Volume2 size={14} />
                首页自动朗读偏好
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {([
                  ['always', '长期开启自动朗读'],
                  ['session', '仅本次打开开启'],
                  ['off', '关闭自动朗读'],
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
                提示：部分手机浏览器会拦截有声自动播放，若被拦截，首页会出现「轻触继续朗读」按钮。
              </p>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: '0.86rem', color: 'var(--ink-soft)', lineHeight: 1.75 }}>
            <div><strong>文本基准与校验：</strong>公有领域通行本《千字文》（南朝梁·周兴嗣），构建时自动校验 <strong>250 句 / 繁体 1,000 字零重复</strong>，并明确标注简化字归并的 6 对重字（云、发、并、戚、昆、洁）。</div>
            <div style={{ marginTop: '0.5rem' }}><strong>通篇朗诵音源：</strong>云扬（<code>zh-CN-YunyangNeural</code>，-14% 沉稳吟诵语速），已针对 27 处古汉语多音字做同音勘正，配有 1,000 字精确时间轴字幕（<code>recitation.cues.json</code>）。</div>
            <div style={{ marginTop: '0.5rem' }}><strong>五字体与版权：</strong>楷书（霞鹜文楷 Medium 子集）、宋体（思源宋体）、黑体（思源黑体）均采用 SIL OFL-1.1 开源授权；颜体与隶书优先调用本机字库并配 OFL 笔锋子集回退，亦支持用户本地导入自有授权字体。</div>
            <hr className="divider" />
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, marginBottom: '0.25rem' }}>
              <Globe size={14} />
              双域名 GitHub Pages 镜像
            </div>
            <div>主站：<a href="https://1000w.ccwu.cc" target="_blank" rel="noreferrer"><code>https://1000w.ccwu.cc</code></a>（<code>qianziwen-studio</code>）</div>
            <div>镜像：<a href="https://8848.devs.li" target="_blank" rel="noreferrer"><code>https://8848.devs.li</code></a>（<code>qianziwen-mirror</code>）</div>
          </div>
        )}
      </div>
    </div>
  );
};
