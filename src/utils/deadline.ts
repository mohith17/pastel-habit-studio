import type { HabitColumn } from '../types/tracker';

export type CellDeadlineState =
  | { status: 'checked' }
  | { status: 'open' }
  | { status: 'missed_day' }
  | { status: 'missed_cutoff'; cutoffLabel: string }
  | { status: 'upcoming' };

export function formatCutoffTime(hhmm?: string): string {
  if (!hhmm) return '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function evaluateHabitDeadline(params: {
  strictLock: boolean;
  rowDate: Date;
  now: Date;
  habit: HabitColumn;
  isChecked: boolean;
}): CellDeadlineState {
  const { strictLock, rowDate, now, habit, isChecked } = params;

  if (isChecked) return { status: 'checked' };
  if (!strictLock) return { status: 'open' };

  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const rowMidnight = new Date(
    rowDate.getFullYear(),
    rowDate.getMonth(),
    rowDate.getDate()
  ).getTime();

  // Day is already over -> auto X'ed off
  if (rowMidnight < todayMidnight) {
    return { status: 'missed_day' };
  }

  // Future day -> locked until that date arrives
  if (rowMidnight > todayMidnight) {
    return { status: 'upcoming' };
  }

  // Today -> check optional habit cutoff time (e.g., "10:00" = Before 10:00 AM)
  if (habit.cutoffTime) {
    const [hStr, mStr] = habit.cutoffTime.split(':');
    const h = Number(hStr);
    const m = Number(mStr);
    if (!Number.isNaN(h) && !Number.isNaN(m)) {
      const cutoffStamp = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        h,
        m,
        0
      ).getTime();

      if (now.getTime() > cutoffStamp) {
        return {
          status: 'missed_cutoff',
          cutoffLabel: formatCutoffTime(habit.cutoffTime),
        };
      }
    }
  }

  return { status: 'open' };
}