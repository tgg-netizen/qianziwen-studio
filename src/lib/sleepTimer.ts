import type { SleepTimerMode } from '../types';

export function createDualSleepTimer(countdownMinutes = 30, clockTime = '23:30'): Extract<SleepTimerMode, { kind: 'dual' }> {
  const now = new Date();
  const countdownEndAt = now.getTime() + countdownMinutes * 60 * 1000;
  const [hh, mm] = clockTime.split(':').map(Number);
  const target = new Date(now);
  target.setHours(Number.isInteger(hh) ? hh : 23, Number.isInteger(mm) ? mm : 30, 0, 0);
  let isTomorrow = false;
  if (target.getTime() <= now.getTime() + 5000) {
    target.setDate(target.getDate() + 1);
    isTomorrow = true;
  }
  const clockEndAt = target.getTime();
  const winner: 'countdown' | 'clock' = clockEndAt <= countdownEndAt ? 'clock' : 'countdown';
  return {
    kind: 'dual',
    endAt: winner === 'clock' ? clockEndAt : countdownEndAt,
    countdownMinutes,
    clockTime: `${String(target.getHours()).padStart(2, '0')}:${String(target.getMinutes()).padStart(2, '0')}`,
    winner,
    isTomorrow,
  };
}
