import React, { useState } from 'react';
import { Volume2, CloudRain, Moon, Sparkles, X, KeyRound, Play, Copy, Check, Flag, Trash2 } from 'lucide-react';
import type {
  AmbienceId,
  ByokTtsConfig,
  PronunciationIssue,
  ScriptMode,
  VoicePackEntry,
} from '../types';
import { AMBIENCE_PRESETS } from '../lib/ambience';
import { auditionWithByokTts, formatTimeMs } from '../lib/recitation';

interface AudioMixerModalProps {
  scriptMode: ScriptMode;
  voices: VoicePackEntry[];
  activeVoiceId: string;
  voiceVolume: number;
  ambienceId: AmbienceId;
  ambienceVolume: number;
  activeVerseText: string;
  byokTts?: ByokTtsConfig;
  issues: PronunciationIssue[];
  onSelectVoice: (voiceId: string) => void;
  onChangeVoiceVolume: (v: number) => void;
  onSelectAmbience: (id: AmbienceId) => void;
  onChangeAmbienceVolume: (v: number) => void;
  onSaveByok: (cfg: ByokTtsConfig) => void;
  onClearIssues: () => void;
  onClose: () => void;
}

export const AudioMixerModal: React.FC<AudioMixerModalProps> = ({
  scriptMode,
  voices,
  activeVoiceId,
  voiceVolume,
  ambienceId,
  ambienceVolume,
  activeVerseText,
  byokTts,
  issues,
  onSelectVoice,
  onChangeVoiceVolume,
  onSelectAmbience,
  onChangeAmbienceVolume,
  onSaveByok,
  onClearIssues,
  onClose,
}) => {
  const isTrad = scriptMode === 'trad';
  const [tab, setTab] = useState<'voices' | 'ambience' | 'api' | 'issues'>('voices');
  const [baseUrl, setBaseUrl] = useState(byokTts?.baseUrl || 'https://api.openai.com/v1');
  const [model, setModel] = useState(byokTts?.model || 'tts-1-hd');
  const [voice, setVoice] = useState(byokTts?.voice || 'alloy');
  const [apiKey, setApiKey] = useState(byokTts?.apiKey || '');
  const [testMsg, setTestMsg] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [copied, setCopied] = useState(false);

  const focusSounds = AMBIENCE_PRESETS.filter((p) => p.category === 'focus');
  const sleepSounds = AMBIENCE_PRESETS.filter((p) => p.category === 'sleep');

  const handleTestByok = async () => {
    setTesting(true);
    setTestMsg(null);
    const cfg = { baseUrl, model, voice, apiKey };
    onSaveByok(cfg);
    try {
      await auditionWithByokTts(cfg, activeVerseText);
      setTestMsg(isTrad ? '已儲存設定並試聽成功。' : '已保存配置并试听成功。');
    } catch (err) {
      setTestMsg(
        isTrad
          ? `試聽失敗（${String(err)}），請確認介面位址、金鑰及瀏覽器跨域（CORS）。`
          : `试听失败（${String(err)}），请确认接口地址、密钥及浏览器跨域（CORS）。`
      );
    } finally {
      setTesting(false);
    }
  };

  const handleCopyIssues = () => {
    const text = issues
      .map((it) => `#${it.verseId} ${it.text} [${it.voiceId}]：${it.note || '读音/对齐有误'}`)
      .join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ zIndex: 145 }}>
      <div
        className="modal-card"
        style={{ maxWidth: 560 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isTrad ? '聲音與背景音景' : '声音与背景音景'}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
          <strong className="serif" style={{ fontSize: '1.15rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <Volume2 size={17} color="var(--seal)" />
            {isTrad ? '聲音樣式與背景音景' : '声音样式与背景音景'}
          </strong>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={isTrad ? '關閉' : '关闭'}>
            <X size={16} />
          </button>
        </div>

        {/* Independent Dual Volume Sliders */}
        <div className="mixer-sliders">
          <label className="mixer-slider-row">
            <span>{isTrad ? '朗誦音量' : '朗诵音量'}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(voiceVolume * 100)}
              onChange={(e) => onChangeVoiceVolume(Number(e.target.value) / 100)}
              style={{ flex: 1, accentColor: 'var(--seal)' }}
            />
            <span className="muted" style={{ width: 38, textAlign: 'right' }}>{Math.round(voiceVolume * 100)}%</span>
          </label>
          <label className="mixer-slider-row">
            <span>{isTrad ? '背景音量' : '背景音量'}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(ambienceVolume * 100)}
              onChange={(e) => onChangeAmbienceVolume(Number(e.target.value) / 100)}
              style={{ flex: 1, accentColor: 'var(--jade)' }}
            />
            <span className="muted" style={{ width: 38, textAlign: 'right' }}>{Math.round(ambienceVolume * 100)}%</span>
          </label>
        </div>

        <div className="modal-tabs" style={{ flexWrap: 'wrap' }}>
          <button type="button" className={`btn btn-sm ${tab === 'voices' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('voices')}>
            {isTrad ? '朗誦音色' : '朗诵音色'}
          </button>
          <button type="button" className={`btn btn-sm ${tab === 'ambience' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('ambience')}>
            <CloudRain size={13} />
            {isTrad ? '背景聲音' : '背景声音'}
          </button>
          <button type="button" className={`btn btn-sm ${tab === 'api' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('api')}>
            <KeyRound size={13} />
            {isTrad ? '聲音介面' : '声音接口'}
          </button>
          <button type="button" className={`btn btn-sm ${tab === 'issues' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('issues')}>
            <Flag size={13} />
            {isTrad ? `勘誤 (${issues.length})` : `勘误 (${issues.length})`}
          </button>
        </div>

        {/* 1. Voice Packs */}
        {tab === 'voices' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {voices.map((v) => {
              const active = v.id === activeVoiceId;
              return (
                <button
                  key={v.id}
                  type="button"
                  className={`mixer-item ${active ? 'active' : ''}`}
                  onClick={() => onSelectVoice(v.id)}
                >
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <span>{v.label[scriptMode]}</span>
                      <span className={`chip ${active ? 'chip-seal' : ''}`} style={{ fontSize: '0.7rem', padding: '0.08rem 0.45rem' }}>
                        {v.tag[scriptMode]}
                      </span>
                    </div>
                    <div className="muted" style={{ fontSize: '0.78rem', marginTop: '0.15rem' }}>
                      {v.desc[scriptMode]} · {formatTimeMs(v.durationMs)}
                    </div>
                  </div>
                  <span className="chip">{active ? (isTrad ? '使用中' : '使用中') : (isTrad ? '切換' : '切换')}</span>
                </button>
              );
            })}
            <p className="muted" style={{ fontSize: '0.76rem', margin: '0.2rem 0 0' }}>
              {isTrad
                ? '切換音色時會自動保持當前句號並懶載入對應音訊，不影響首屏速度。'
                : '切换音色时会自动保持当前句号并懒加载对应音频，不影响首屏速度。'}
            </p>
          </div>
        )}

        {/* 2. Background Ambience (10 procedural Web Audio sounds) */}
        {tab === 'ambience' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.6rem' }}>
              <span className="muted" style={{ fontSize: '0.8rem', flex: 1 }}>
                {isTrad
                  ? '純 Web Audio 即時合成 · 零流量離線可用 · 暫停朗誦時仍可單獨播放助眠'
                  : '纯 Web Audio 实时合成 · 零流量离线可用 · 暂停朗诵时仍可单独播放助眠'}
              </span>
              {ambienceId !== 'off' && (
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
                  onClick={() => onSelectAmbience('off')}
                >
                  {isTrad ? '關閉背景音' : '关闭背景音'}
                </button>
              )}
            </div>

            <div className="mixer-cat-title">
              <Sparkles size={13} color="var(--jade)" />
              {isTrad ? '幫助記憶 · 專注研讀' : '帮助记忆 · 专注研读'}
            </div>
            <div className="ambience-grid">
              {focusSounds.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`ambience-tile ${ambienceId === s.id ? 'active' : ''}`}
                  onClick={() => onSelectAmbience(ambienceId === s.id ? 'off' : s.id)}
                  title={s.note ? `${s.desc[scriptMode]}（${s.note[scriptMode]}）` : s.desc[scriptMode]}
                >
                  <strong>{s.label[scriptMode]}</strong>
                  <span>{s.note ? s.note[scriptMode] : s.desc[scriptMode]}</span>
                </button>
              ))}
            </div>

            <div className="mixer-cat-title" style={{ marginTop: '0.85rem' }}>
              <Moon size={13} color="var(--gold)" />
              {isTrad ? '有益睡眠 · 睡前安神' : '有益睡眠 · 睡前安神'}
            </div>
            <div className="ambience-grid">
              {sleepSounds.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`ambience-tile ${ambienceId === s.id ? 'active' : ''}`}
                  onClick={() => onSelectAmbience(ambienceId === s.id ? 'off' : s.id)}
                  title={s.desc[scriptMode]}
                >
                  <strong>{s.label[scriptMode]}</strong>
                  <span>{s.desc[scriptMode]}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 3. Custom TTS Interface (BYOK + CLI Instructions) */}
        {tab === 'api' && (
          <div style={{ fontSize: '0.84rem' }}>
            <p className="muted" style={{ marginTop: 0 }}>
              {isTrad
                ? '支援任何相容 OpenAI /v1/audio/speech 的 TTS 介面（金鑰僅儲存於本機 localStorage，不會上傳至倉庫）。'
                : '支持任何兼容 OpenAI /v1/audio/speech 的 TTS 接口（密钥仅存储在本地 localStorage，不会上传至仓库）。'}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <input className="search-input" placeholder="Base URL（例如 https://api.openai.com/v1）" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <input className="search-input" placeholder="Model（如 tts-1-hd）" value={model} onChange={(e) => setModel(e.target.value)} />
                <input className="search-input" placeholder="Voice（如 alloy）" value={voice} onChange={(e) => setVoice(e.target.value)} />
              </div>
              <input className="search-input" type="password" placeholder="API Key（僅存本機瀏覽器）" value={apiKey} onChange={(e) => setApiKey(e.target.value)} />
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-sm btn-primary" disabled={testing} onClick={handleTestByok}>
                  <Play size={13} />
                  {testing ? (isTrad ? '合成中…' : '合成中…') : (isTrad ? `試聽「${activeVerseText}」` : `试听「${activeVerseText}」`)}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    onSaveByok({ baseUrl, model, voice, apiKey });
                    setTestMsg(isTrad ? '已儲存介面設定。' : '已保存接口配置。');
                  }}
                >
                  {isTrad ? '僅儲存' : '仅保存'}
                </button>
              </div>
              {testMsg && <p style={{ margin: 0, color: 'var(--jade)', fontSize: '0.8rem' }}>{testMsg}</p>}
            </div>

            <hr className="divider" />
            <div className="muted" style={{ fontSize: '0.76rem', lineHeight: 1.65 }}>
              <strong>{isTrad ? '批次產生全篇新音色包（CLI）：' : '批量生成全篇新音色包（CLI）：'}</strong>
              <pre className="cli-snippet">
{`TTS_API_KEY=*** python3 scripts/generate-voice.py \\
  --provider openai-compat \\
  --base-url ${baseUrl} --model ${model} --voice ${voice} \\
  --id my-voice --label-simp "我的定制音色"`}
              </pre>
            </div>
          </div>
        )}

        {/* 4. Pronunciation Feedback Queue */}
        {tab === 'issues' && (
          <div style={{ fontSize: '0.84rem' }}>
            {issues.length === 0 ? (
              <p className="muted">
                {isTrad
                  ? '尚未標記任何讀音問題。在精讀頁點擊「標錯讀音」，可快速收集並一鍵複製回饋給作者精校。'
                  : '尚未标记任何读音问题。在精读页点击「标错读音」，可快速收集并一键复制反馈给作者精校。'}
              </p>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem', gap: '0.4rem' }}>
                  <button type="button" className="btn btn-sm btn-primary" onClick={handleCopyIssues}>
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    {copied ? (isTrad ? '已複製清單' : '已复制清单') : (isTrad ? '複製全部勘誤' : '复制全部勘误')}
                  </button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={onClearIssues}>
                    <Trash2 size={13} />
                    {isTrad ? '清空' : '清空'}
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {issues.map((it, idx) => (
                    <div key={`${it.verseId}-${idx}`} className="quick-box" style={{ padding: '0.55rem 0.75rem' }}>
                      <strong>#{it.verseId} {it.text}</strong>
                      <span className="muted" style={{ fontSize: '0.76rem' }}>
                        {it.voiceId} · {it.note || (isTrad ? '讀音/對齊有誤' : '读音/对齐有误')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
