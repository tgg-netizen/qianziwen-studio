import React, { useMemo, useState } from 'react';
import { Copy, Download, Stamp, FileText, Trash2 } from 'lucide-react';
import type { NotebookEntry, ScriptMode, ThemeMode, VerseCore, VerseProgress, VerseRich } from '../types';
import { exportSealPoster } from '../lib/poster';

interface ApplyViewProps {
  verses: VerseCore[];
  richMap: Record<string, VerseRich>;
  progress: Record<number, VerseProgress>;
  notebook: NotebookEntry[];
  scriptMode: ScriptMode;
  theme: ThemeMode;
  focusVerseId: number;
  onSaveSentence: (verseId: number, sentence: string) => void;
  onDeleteNote: (id: string) => void;
  onSelectVerse: (id: number) => void;
}

const SCENES = ['全部', '惜时', '勉励', '山水', '修身', '友情', '职场', '治学', '处世', '祝贺'];

export const ApplyView: React.FC<ApplyViewProps> = ({
  verses,
  richMap,
  progress,
  notebook,
  scriptMode,
  theme,
  focusVerseId,
  onSaveSentence,
  onDeleteNote,
  onSelectVerse,
}) => {
  const [scene, setScene] = useState('全部');
  const [selectedId, setSelectedId] = useState(focusVerseId);
  const [draft, setDraft] = useState(progress[focusVerseId]?.userSentence || '');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  const selectedVerse = verses[selectedId - 1] || verses[0];
  const selectedRich = richMap[String(selectedVerse.id)];

  const recommendations = useMemo(() => {
    const featured = verses.filter((v) => {
      const r = richMap[String(v.id)];
      if (!r) return false;
      if (scene === '全部') return Boolean(r.allusion);
      return r.scene === scene || v.tags.includes(scene);
    });
    return featured.slice(0, 12);
  }, [verses, richMap, scene]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.trim().length < 4) return;
    onSaveSentence(selectedVerse.id, draft.trim());
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  const handleCopy = (v: VerseCore) => {
    const r = richMap[String(v.id)];
    const txt = `${scriptMode === 'trad' ? v.trad : v.text} —— ${r?.translation || ''}\n化用参考：${r?.modernUsage || ''}`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    setCopiedId(v.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const handleExportMd = () => {
    const lines = [
      '# 我的《千字文》摘抄与化用本',
      '',
      ...notebook.map((n) => {
        const v = verses[n.verseId - 1];
        return `## 第 ${n.verseId} 句 · ${v?.text || ''}\n> 化用造句：${n.sentence}\n- 记录时间：${new Date(n.createdAt).toLocaleDateString('zh-CN')}\n`;
      }),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'qianziwen-notebook.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-label="熟练化用与摘抄本">
      {/* L3 Stamp Workshop */}
      <div className="panel-elev" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
          <div>
            <h2 className="serif" style={{ margin: 0, fontSize: '1.35rem' }}>L3 化用造句 · 加盖朱印</h2>
            <p className="muted" style={{ margin: '0.2rem 0 0', fontSize: '0.88rem' }}>
              选一句《千字文》，结合你的工作、阅读或日常写下一句化用表达，即可为该句加盖「朱印」。
            </p>
          </div>
          <select
            className="select-input"
            value={selectedId}
            onChange={(e) => {
              const id = Number(e.target.value);
              setSelectedId(id);
              setDraft(progress[id]?.userSentence || '');
            }}
            aria-label="选择要化用的诗句"
          >
            {verses.map((v) => (
              <option key={v.id} value={v.id}>
                #{v.id} · {scriptMode === 'trad' ? v.trad : v.text}
              </option>
            ))}
          </select>
        </div>

        <div style={{ margin: '1rem 0', padding: '0.9rem 1rem', borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--line)' }}>
          <div className="serif" style={{ fontSize: '1.35rem', fontWeight: 700, letterSpacing: '0.14em' }}>
            {scriptMode === 'trad' ? selectedVerse.trad : selectedVerse.text}
            <span className="muted" style={{ fontSize: '0.82rem', fontWeight: 400, marginLeft: '0.8rem', letterSpacing: 0 }}>
              {selectedRich?.translation}
            </span>
          </div>
          <div className="muted" style={{ fontSize: '0.84rem', marginTop: '0.35rem' }}>
            化用启发：{selectedRich?.modernUsage}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <textarea
            id="l3-sentence-input"
            className="search-input"
            rows={3}
            style={{ width: '100%', resize: 'vertical', lineHeight: 1.65 }}
            placeholder="例如：写给新一年或项目收尾的一句话——「笃初诚美，慎终宜令，把最后 10% 的细节也打磨到位。」"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', marginTop: '0.75rem' }}>
            <span className="muted" style={{ fontSize: '0.8rem' }}>
              至少 4 个字即可保存至个人摘抄本并点亮 L3 朱印
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  exportSealPoster({
                    verse: selectedVerse,
                    rich: selectedRich,
                    scriptMode,
                    theme,
                    userSentence: draft,
                  })
                }
              >
                <Download size={14} />
                导出朱印海报
              </button>
              <button type="submit" className="btn btn-sm btn-primary" disabled={draft.trim().length < 4}>
                <Stamp size={14} />
                {savedFlag ? '已盖朱印！' : '保存并盖朱印'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Modern Usage Converter */}
      <div style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.85rem' }}>
          <h2 className="serif" style={{ margin: 0, fontSize: '1.25rem' }}>现代写作转化器</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
            {SCENES.map((s) => (
              <button
                key={s}
                type="button"
                className={`btn btn-sm ${scene === s ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setScene(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="apply-grid">
          {recommendations.map((v) => {
            const r = richMap[String(v.id)];
            return (
              <article key={v.id} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="serif"
                    style={{ background: 'none', border: 'none', padding: 0, fontSize: '1.3rem', fontWeight: 700, letterSpacing: '0.12em' }}
                    onClick={() => onSelectVerse(v.id)}
                  >
                    {scriptMode === 'trad' ? v.trad : v.text}
                  </button>
                  <span className="chip">{r?.scene}</span>
                </div>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-soft)' }}>{r?.modernUsage}</p>
                <div style={{ display: 'flex', gap: '0.4rem', marginTop: 'auto', paddingTop: '0.3rem' }}>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => handleCopy(v)}>
                    <Copy size={13} />
                    {copiedId === v.id ? '已复制' : '复制'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => {
                      setSelectedId(v.id);
                      setDraft(progress[v.id]?.userSentence || '');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    化用造句
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => exportSealPoster({ verse: v, rich: r, scriptMode, theme })}
                  >
                    <Download size={13} />
                    卡片
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Personal Notebook */}
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
          <h2 className="serif" style={{ margin: 0, fontSize: '1.2rem' }}>个人摘抄与造句本（{notebook.length}）</h2>
          <button type="button" className="btn btn-sm" onClick={handleExportMd} disabled={notebook.length === 0}>
            <FileText size={14} />
            导出 Markdown
          </button>
        </div>
        {notebook.length === 0 ? (
          <p className="muted" style={{ fontSize: '0.9rem' }}>还没有记录。在上方写下第一句化用表达，即可沉淀你的专属文言表达库。</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {notebook.map((n) => {
              const v = verses[n.verseId - 1];
              return (
                <div
                  key={n.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '0.8rem',
                    padding: '0.75rem 0.9rem',
                    borderRadius: 10,
                    background: 'var(--bg)',
                    border: '1px solid var(--line)',
                  }}
                >
                  <div>
                    <div className="serif" style={{ fontWeight: 700, fontSize: '1rem' }}>
                      #{n.verseId} · {v ? (scriptMode === 'trad' ? v.trad : v.text) : ''}
                    </div>
                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem' }}>{n.sentence}</p>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => onDeleteNote(n.id)}
                    aria-label="删除摘抄"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
