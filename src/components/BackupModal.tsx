import React, { useRef, useState } from 'react';
import { Download, Upload, Trash2, X, Globe } from 'lucide-react';
import type { AppState } from '../types';

interface BackupModalProps {
  state: AppState;
  onImport: (incoming: Partial<AppState>) => void;
  onReset: () => void;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({ state, onImport, onReset, onClose }) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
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
      setMsg('已按最新时间戳合并导入进度！');
    } catch {
      setMsg('导入失败：文件不是有效的备份 JSON。');
    }
    e.target.value = '';
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="数据备份与站点信息">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
          <h2 className="serif" style={{ margin: 0 }}>数据备份与站点信息</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </div>

        <p className="muted" style={{ fontSize: '0.88rem', marginTop: 0 }}>
          纯静态 GitHub Pages 部署模式下，所有学习进度与摘抄默认安全保存在你的浏览器本地（<code>localStorage</code>），无需登录即可使用。换设备前可导出 JSON 备份。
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
              if (window.confirm('确定要清空所有本地学习进度和摘抄吗？建议先导出备份。')) {
                onReset();
                setMsg('已重置本地进度。');
              }
            }}
          >
            <Trash2 size={14} />
            重置数据
          </button>
        </div>

        {msg && <p style={{ fontSize: '0.84rem', color: 'var(--jade)', margin: '0 0 0.8rem' }}>{msg}</p>}

        <hr className="divider" />
        <div style={{ fontSize: '0.84rem', color: 'var(--ink-soft)', lineHeight: 1.7 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, marginBottom: '0.3rem' }}>
            <Globe size={14} />
            双域名 GitHub Pages 镜像
          </div>
          <div>主站：<code>https://1000w.ccwu.cc</code>（仓库 <code>qianziwen-studio</code>）</div>
          <div>镜像：<code>https://8848.devs.li</code>（仓库 <code>qianziwen-mirror</code>）</div>
          <div className="muted" style={{ marginTop: '0.35rem', fontSize: '0.78rem' }}>
            文本基准：公有领域通行本《千字文》· 繁体 1,000 字零重复校验通过
          </div>
        </div>
      </div>
    </div>
  );
};
