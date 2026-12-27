import React, { useState } from 'react';
import { Moon, X } from 'lucide-react';
import type { ScriptMode, SleepTimerMode } from '../types';
import { createDualSleepTimer } from '../lib/sleepTimer';

interface SleepTimerPopoverProps {
  scriptMode: ScriptMode;
  timer: SleepTimerMode;
  activeVerseId: number;
  activeChapterId: number;
  remainingLabel: string | null;
  onSetTimer: (next: SleepTimerMode) => void;
  onClose: () => void;
}

const PRESETS = [10, 20, 30, 45, 60];

export const SleepTimerPopover: React.FC<SleepTimerPopoverProps> = ({
  scriptMode,
  timer,
  activeVerseId,
  activeChapterId,
  remainingLabel,
  onSetTimer,
  onClose,
}) => {
  const isTrad = scriptMode === 'trad';
  const [timeVal, setTimeVal] = useState('23:30');

  const setMinutes = (min: number) => {
    onSetTimer({
      kind: 'countdown',
      endAt: Date.now() + min * 60 * 1000,
      label: isTrad ? `${min} 分鐘` : `${min} 分钟`,
    });
    onClose();
  };

  const setDual = () => {
    onSetTimer(createDualSleepTimer(30, timeVal || '23:30'));
    onClose();
  };

  const setSpecificTime = () => {
    const [hh, mm] = timeVal.split(':').map(Number);
    if (!Number.isInteger(hh) || !Number.isInteger(mm)) return;
    const now = new Date();
    const target = new Date(now);
    target.setHours(hh, mm, 0, 0);
    let isTomorrow = false;
    if (target.getTime() <= now.getTime() + 5000) {
      target.setDate(target.getDate() + 1);
      isTomorrow = true;
    }
    onSetTimer({
      kind: 'time',
      endAt: target.getTime(),
      label: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
      isTomorrow,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ zIndex: 140 }}>
      <div
        className="modal-card"
        style={{ maxWidth: 400 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isTrad ? '睡前定時開關' : '睡前定时开关'}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
          <strong className="serif" style={{ fontSize: '1.1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <Moon size={16} color="var(--gold)" />
            {isTrad ? '睡前定時關閉' : '睡前定时关闭'}
          </strong>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={isTrad ? '關閉' : '关闭'}>
            <X size={16} />
          </button>
        </div>

        <p className="muted" style={{ fontSize: '0.84rem', marginTop: 0 }}>
          {isTrad
            ? '到點前 8 秒音量平滑漸弱，並自動儲存當前句與秒數，明日打開可接著往後聽。'
            : '到点前 8 秒音量平滑渐弱，并自动保存当前句与秒数，明日打开可接着往后听。'}
        </p>

        {timer.kind !== 'off' && (
          <div className="companion-prompt-bar" style={{ marginTop: 0, marginBottom: '0.85rem' }}>
            <span>
              {isTrad ? '目前定時：' : '当前定时：'}
              <strong>{remainingLabel || (timer.kind === 'verse' ? (isTrad ? '讀完本句' : '读完本句') : (isTrad ? '讀完本篇' : '读完本篇'))}</strong>
              {timer.kind === 'time' && timer.isTomorrow && (isTrad ? '（明日）' : '（明日）')}
              {timer.kind === 'dual' && (
                <span className="muted" style={{ fontSize: '0.74rem', display: 'block' }}>
                  {isTrad
                    ? `雙保險：${timer.countdownMinutes} 分鐘 / ${timer.isTomorrow ? '明日 ' : ''}${timer.clockTime}（${timer.winner === 'clock' ? '時刻先到' : '倒數先到'}）`
                    : `双保险：${timer.countdownMinutes} 分钟 / ${timer.isTomorrow ? '明日 ' : ''}${timer.clockTime}（${timer.winner === 'clock' ? '时刻先到' : '倒计时先到'}）`}
                </span>
              )}
            </span>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
              onClick={() => {
                onSetTimer({ kind: 'off' });
                onClose();
              }}
            >
              {isTrad ? '取消定時' : '取消定时'}
            </button>
          </div>
        )}

        <button
          type="button"
          className="btn btn-sm btn-primary"
          style={{ width: '100%', marginBottom: '0.8rem' }}
          onClick={setDual}
        >
          {isTrad ? `雙保險：30 分鐘 / ${timeVal || '23:30'} 先到停止` : `双保险：30 分钟 / ${timeVal || '23:30'} 先到停止`}
        </button>

        <div className="muted" style={{ fontSize: '0.78rem', marginBottom: '0.4rem' }}>
          {isTrad ? '倒數分鐘' : '倒计时分钟'}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.45rem', marginBottom: '0.9rem' }}>
          {PRESETS.map((m) => (
            <button key={m} type="button" className="btn btn-sm" onClick={() => setMinutes(m)}>
              {m} {isTrad ? '分鐘' : '分钟'}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              onSetTimer({ kind: 'verse', targetVerseId: activeVerseId });
              onClose();
            }}
          >
            {isTrad ? '讀完本句' : '读完本句'}
          </button>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          style={{ width: '100%', marginBottom: '0.9rem' }}
          onClick={() => {
            onSetTimer({ kind: 'chapter', targetChapterId: activeChapterId });
            onClose();
          }}
        >
          {isTrad ? '讀完本篇自動停止' : '读完本篇自动停止'}
        </button>

        <hr className="divider" />
        <div className="muted" style={{ fontSize: '0.78rem', marginBottom: '0.4rem' }}>
          {isTrad ? '指定時刻停止（若已過今日則設於明日）' : '指定时刻停止（若已过今日则设于明日）'}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <input
            type="time"
            className="search-input"
            value={timeVal}
            onChange={(e) => setTimeVal(e.target.value)}
            aria-label={isTrad ? '停止時間' : '停止时间'}
          />
          <button type="button" className="btn btn-sm btn-primary" onClick={setSpecificTime}>
            {isTrad ? '設定時刻' : '设定时刻'}
          </button>
        </div>
      </div>
    </div>
  );
};
