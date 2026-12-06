import type { DailyLogEntry, TrackerRecord, Weekday } from '../types/tracker';

const WEEKDAYS: Weekday[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function isHabitCheckedForDay(
  tracker: TrackerRecord,
  habitId: string,
  habitOwnerId: string | undefined,
  dayNumber: number,
  allLogs: DailyLogEntry[]
): boolean {
  const targetUser = habitOwnerId || tracker.user_id;
  const entry = allLogs.find(
    (l) => l.day_number === dayNumber && (l.user_id ? l.user_id === targetUser : true)
  );
  return entry?.completed_habits?.includes(habitId) ?? false;
}

export function isDayComplete(
  tracker: TrackerRecord,
  dayNumber: number,
  weekday: Weekday,
  allLogs: DailyLogEntry[]
): boolean {
  const activeHabits = tracker.habits.filter((h) => h.activeDays.includes(weekday));
  if (activeHabits.length === 0) return false;

  // In Buddy Collab mode, BOTH buddies must complete all of their scheduled habits for the day!
  return activeHabits.every((h) =>
    isHabitCheckedForDay(tracker, h.id, h.ownerId, dayNumber, allLogs)
  );
}

export function computeTrackerMetrics(tracker: TrackerRecord | undefined, allLogs: DailyLogEntry[]) {
  if (!tracker) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      daysCompleted: 0,
      weeklyCounts: [0, 0, 0, 0] as [number, number, number, number],
      adherencePct: 0,
    };
  }

  const baseDate = new Date(`${tracker.start_date}T00:00:00`);
  let running = 0;
  let best = 0;
  let latestActiveStreak = 0;
  let completedDays = 0;
  let totalScheduledTasks = 0;
  let totalCompletedTasks = 0;
  const weeks: [number, number, number, number] = [0, 0, 0, 0];

  for (let idx = 0; idx < 30; idx++) {
    const dayNum = idx + 1;
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + idx);
    const weekday = WEEKDAYS[d.getDay()];

    const activeHabits = tracker.habits.filter((h) => h.activeDays.includes(weekday));
    totalScheduledTasks += activeHabits.length;

    const doneCount = activeHabits.filter((h) =>
      isHabitCheckedForDay(tracker, h.id, h.ownerId, dayNum, allLogs)
    ).length;

    totalCompletedTasks += doneCount;

    const dayDone = activeHabits.length > 0 && doneCount === activeHabits.length;

    if (dayDone) {
      completedDays += 1;
      running += 1;
      latestActiveStreak = running;
      if (running > best) best = running;

      if (dayNum <= 7) weeks[0] += 1;
      else if (dayNum <= 14) weeks[1] += 1;
      else if (dayNum <= 21) weeks[2] += 1;
      else weeks[3] += 1;
    } else {
      running = 0;
    }
  }

  const adherence =
    totalScheduledTasks > 0 ? (totalCompletedTasks / totalScheduledTasks) * 100 : 0;

  return {
    currentStreak: latestActiveStreak,
    bestStreak: best,
    daysCompleted: completedDays,
    weeklyCounts: weeks,
    adherencePct: adherence,
  };
}