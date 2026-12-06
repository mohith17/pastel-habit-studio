import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, X, Lock, Clock } from 'lucide-react';
import type {
  DailyLogEntry,
  HabitColumn,
  TrackerRecord,
  Weekday,
} from '../../types/tracker';
import { evaluateHabitDeadline, formatCutoffTime } from '../../utils/deadline';
import { isHabitCheckedForDay } from '../../utils/metrics';

interface ChecklistGridProps {
  tracker: TrackerRecord;
  currentUserId: string;
  allLogs: DailyLogEntry[];
  defaultNotes?: Record<number, string>;
  onToggleHabit: (dayNumber: number, habitId: string) => void;
  onUpdateNote: (dayNumber: number, note: string) => void;
}

const WEEKDAYS: Weekday[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ChecklistGrid({
  tracker,
  currentUserId,
  allLogs,
  defaultNotes = {},
  onToggleHabit,
  onUpdateNote,
}: ChecklistGridProps) {
  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const [now, setNow] = useState(() => new Date());
  const todayRowRef = useRef<HTMLTableRowElement | null>(null);

  // Re-evaluate cutoff times every 30 seconds automatically
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Automatically scroll smoothly to the TODAY row when opening or switching trackers
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      todayRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 180);
    return () => window.clearTimeout(timeout);
  }, [tracker.id, tracker.start_date]);

  // Interleave User 1 & User 2 columns side-by-side in Buddy Collab mode
  const orderedHabits = useMemo(() => {
    if (!tracker.is_collab) return tracker.habits;
    const hostHabits = tracker.habits.filter(
      (h) => (h.ownerId || tracker.user_id) === tracker.user_id
    );
    const buddyHabits = tracker.habits.filter(
      (h) => h.ownerId && h.ownerId !== tracker.user_id
    );
    const interleaved: HabitColumn[] = [];
    const maxLen = Math.max(hostHabits.length, buddyHabits.length);
    for (let i = 0; i < maxLen; i++) {
      if (hostHabits[i]) interleaved.push(hostHabits[i]);
      if (buddyHabits[i]) interleaved.push(buddyHabits[i]);
    }
    return interleaved;
  }, [tracker.is_collab, tracker.habits, tracker.user_id]);

  const baseDate = new Date(`${tracker.start_date}T00:00:00`);
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  let runningStreak = 0;

  const rows = Array.from({ length: 30 }, (_, idx) => {
    const dayNumber = idx + 1;
    const dateObj = new Date(baseDate);
    dateObj.setDate(baseDate.getDate() + idx);
    const rowMidnight = new Date(
      dateObj.getFullYear(),
      dateObj.getMonth(),
      dateObj.getDate()
    ).getTime();

    const isToday = rowMidnight === todayMidnight;
    const weekday = WEEKDAYS[dateObj.getDay()];
    const formattedDate = dateObj.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });

    const activeHabits = orderedHabits.filter((h) => h.activeDays.includes(weekday));
    const isComplete =
      activeHabits.length > 0 &&
      activeHabits.every((h) =>
        isHabitCheckedForDay(tracker, h.id, h.ownerId, dayNumber, allLogs)
      );

    if (isComplete) {
      runningStreak += 1;
    } else {
      runningStreak = 0;
    }

    const focusPreview =
      activeHabits.length > 0
        ? activeHabits
            .slice(0, 2)
            .map((h) => h.label.split(' ')[0])
            .join(' + ')
        : 'Rest Day';

    const myLog = allLogs.find(
      (l) => l.day_number === dayNumber && (!l.user_id || l.user_id === currentUserId)
    );
    const noteText =
      myLog?.daily_note !== undefined ? myLog.daily_note : defaultNotes[dayNumber] ?? '';

    return {
      dayNumber,
      dateObj,
      isToday,
      formattedDate,
      weekday,
      focusPreview,
      isComplete,
      streakAtRow: runningStreak,
      noteText,
    };
  });

  const columnTotals = orderedHabits.map((habit) => {
    let count = 0;
    rows.forEach((r) => {
      if (
        habit.activeDays.includes(r.weekday) &&
        isHabitCheckedForDay(tracker, habit.id, habit.ownerId, r.dayNumber, allLogs)
      ) {
        count += 1;
      }
    });
    return { id: habit.id, count };
  });

  const getBuddyBadge = (ownerId?: string) => {
    if (!tracker.is_collab) return null;
    const isOwner = !ownerId || ownerId === tracker.user_id;
    return {
      name: isOwner ? tracker.owner_name || 'Host' : tracker.buddy_name || 'Buddy',
      color: isOwner ? tracker.owner_color || '#8B4A63' : tracker.buddy_color || '#4A7BB7',
    };
  };

  return (
    <div
      className="rounded-3xl border overflow-hidden shadow-sm bg-white"
      style={{ borderColor: 'var(--border-soft)' }}
    >
      <div className="overflow-x-auto max-h-[72vh]">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-20">
            <tr style={{ backgroundColor: 'var(--primary)', color: '#FFFFFF' }}>
              <th className="py-3.5 px-4 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap">
                Day & Date
              </th>
              <th className="py-3.5 px-3 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap">
                Daily Focus
              </th>
              {orderedHabits.map((h) => {
                const badge = getBuddyBadge(h.ownerId);
                return (
                  <th
                    key={h.id}
                    style={badge ? { backgroundColor: badge.color } : undefined}
                    className="py-3 px-3 text-xs font-extrabold text-center whitespace-nowrap border-l border-white/15"
                  >
                    {badge && (
                      <div className="inline-block px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold mb-1">
                        {badge.name}
                      </div>
                    )}
                    <div>{h.emoji}</div>
                    <div className="mt-0.5">{h.label}</div>
                    {h.cutoffTime && (
                      <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/20 text-[10px] font-bold">
                        <Clock className="w-2.5 h-2.5" /> Before {formatCutoffTime(h.cutoffTime)}
                      </div>
                    )}
                  </th>
                );
              })}
              <th className="py-3.5 px-3 text-xs font-extrabold uppercase tracking-wider text-center whitespace-nowrap">
                Status
              </th>
              <th className="py-3.5 px-3 text-xs font-extrabold uppercase tracking-wider text-center whitespace-nowrap">
                Streak
              </th>
              <th className="py-3.5 px-4 text-xs font-extrabold uppercase tracking-wider min-w-[230px]">
                Daily Notes & Checkpoints
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 text-sm">
            {rows.map((row, idx) => {
              const rowBg = row.isComplete
                ? 'var(--mint-bg)'
                : idx % 2 === 0
                  ? 'var(--surface)'
                  : 'var(--card-bg)';

              return (
                <tr
                  key={row.dayNumber}
                  ref={row.isToday ? todayRowRef : undefined}
                  style={{ backgroundColor: rowBg }}
                  className={`transition-colors duration-200 ${
                    row.isToday ? 'ring-2 ring-inset ring-amber-400/70' : ''
                  }`}
                >
                  <td className="py-3 px-4 whitespace-nowrap font-bold text-gray-800">
                    <span
                      className="inline-block w-7 text-xs font-extrabold"
                      style={{ color: 'var(--primary)' }}
                    >
                      D{row.dayNumber}
                    </span>
                    <span className="text-xs text-gray-600">{row.formattedDate}</span>
                    {row.isToday && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                        TODAY
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-3 whitespace-nowrap">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
                      style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}
                    >
                      {row.weekday} • {row.focusPreview}
                    </span>
                  </td>

                  {orderedHabits.map((habit) => {
                    const isScheduledToday = habit.activeDays.includes(row.weekday);
                    if (!isScheduledToday) {
                      return (
                        <td key={habit.id} className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            className="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold select-none"
                            style={{
                              backgroundColor: 'var(--rest-bg)',
                              color: 'var(--rest-text)',
                            }}
                          >
                            {habit.offLabel || 'Rest / NA'}
                          </span>
                        </td>
                      );
                    }

                    const checked = isHabitCheckedForDay(
                      tracker,
                      habit.id,
                      habit.ownerId,
                      row.dayNumber,
                      allLogs
                    );

                    const deadline = evaluateHabitDeadline({
                      strictLock: tracker.strict_lock,
                      rowDate: row.dateObj,
                      now,
                      habit,
                      isChecked: checked,
                    });

                    const isMine =
                      !tracker.is_collab ||
                      (habit.ownerId || tracker.user_id) === currentUserId;

                    const buddyBadge = getBuddyBadge(habit.ownerId);
                    const activeColor = buddyBadge?.color || 'var(--primary)';

                    if (deadline.status === 'missed_day') {
                      return (
                        <td key={habit.id} className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            title="Strict Deadline Lock: Day ended without completion"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-100 text-rose-800 select-none"
                          >
                            <X className="w-3 h-3 stroke-[3]" /> Missed
                          </span>
                        </td>
                      );
                    }

                    if (deadline.status === 'missed_cutoff') {
                      return (
                        <td key={habit.id} className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            title={`Missed daily cutoff (${deadline.cutoffLabel})`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-100 text-rose-800 select-none"
                          >
                            <X className="w-3 h-3 stroke-[3]" /> {deadline.cutoffLabel}
                          </span>
                        </td>
                      );
                    }

                    if (deadline.status === 'upcoming') {
                      return (
                        <td key={habit.id} className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            title="Strict Deadline Lock: Unlocks on this calendar date"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-gray-100 text-gray-400 select-none"
                          >
                            <Lock className="w-3 h-3" /> Locked
                          </span>
                        </td>
                      );
                    }

                    return (
                      <td key={habit.id} className="py-3 px-3 text-center">
                        <button
                          type="button"
                          disabled={!isMine}
                          onClick={() => isMine && onToggleHabit(row.dayNumber, habit.id)}
                          title={
                            isMine
                              ? `Toggle ${habit.label} for Day ${row.dayNumber}`
                              : `View only — belongs to ${buddyBadge?.name}`
                          }
                          className={`w-7 h-7 rounded-xl border-2 inline-flex items-center justify-center transition-transform ${
                            isMine
                              ? 'active:scale-90 cursor-pointer'
                              : 'opacity-70 cursor-not-allowed'
                          }`}
                          style={{
                            backgroundColor: checked ? activeColor : 'var(--surface)',
                            borderColor: checked ? activeColor : 'var(--border-soft)',
                            color: '#FFFFFF',
                          }}
                        >
                          {checked && <Check className="w-4 h-4 stroke-[3]" />}
                        </button>
                      </td>
                    );
                  })}

                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    <span
                      className="inline-block px-3 py-1 rounded-full text-xs font-extrabold"
                      style={{
                        backgroundColor: row.isComplete ? '#BBF7D0' : 'var(--amber-bg)',
                        color: row.isComplete ? 'var(--mint-text)' : 'var(--amber-text)',
                      }}
                    >
                      {row.isComplete ? '✅ Complete' : '⏳ Pending'}
                    </span>
                  </td>

                  <td className="py-3 px-3 text-center whitespace-nowrap font-extrabold text-xs">
                    {row.streakAtRow > 0 ? (
                      <span style={{ color: 'var(--primary)' }}>🔥 {row.streakAtRow}</span>
                    ) : (
                      <span className="text-gray-400">0</span>
                    )}
                  </td>

                  <td className="py-3 px-4 text-xs text-gray-700">
                    {editingDay === row.dayNumber ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          autoFocus
                          value={draftNote}
                          onChange={(e) => setDraftNote(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              onUpdateNote(row.dayNumber, draftNote);
                              setEditingDay(null);
                            }
                          }}
                          className="w-full px-2.5 py-1 rounded-lg border bg-white text-xs outline-none"
                          style={{ borderColor: 'var(--primary)' }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateNote(row.dayNumber, draftNote);
                            setEditingDay(null);
                          }}
                          className="px-2.5 py-1 rounded-lg text-white font-bold text-[11px] cursor-pointer"
                          style={{ backgroundColor: 'var(--primary)' }}
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => {
                          setEditingDay(row.dayNumber);
                          setDraftNote(row.noteText);
                        }}
                        title="Click to edit note"
                        className="cursor-pointer hover:underline min-h-[20px] flex items-center"
                      >
                        {row.noteText || (
                          <span className="text-gray-400 italic">+ Add milestone note...</span>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>

          <tfoot>
            <tr
              className="font-extrabold text-xs border-t-2"
              style={{
                backgroundColor: 'var(--sub)',
                color: 'var(--sub-text)',
                borderColor: 'var(--border-soft)',
              }}
            >
              <td colSpan={2} className="py-3.5 px-4 uppercase tracking-wider">
                Monthly Habit Totals
              </td>
              {columnTotals.map((col) => (
                <td key={col.id} className="py-3.5 px-3 text-center">
                  {col.count} done
                </td>
              ))}
              <td colSpan={3} className="py-3.5 px-4 text-right">
                Auto-saved to Supabase Cloud ☁️
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}