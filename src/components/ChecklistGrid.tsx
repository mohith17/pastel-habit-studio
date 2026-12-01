import { useState } from 'react';
import { Check } from 'lucide-react';
import type { DailyLogEntry, HabitColumn, Weekday } from '../types/tracker';

interface ChecklistGridProps {
  startDate: string;
  habits: HabitColumn[];
  logs: Record<number, DailyLogEntry>;
  defaultNotes?: Record<number, string>;
  onToggleHabit: (dayNumber: number, habitId: string) => void;
  onUpdateNote: (dayNumber: number, note: string) => void;
}

const WEEKDAYS: Weekday[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ChecklistGrid({
  startDate,
  habits,
  logs,
  defaultNotes = {},
  onToggleHabit,
  onUpdateNote,
}: ChecklistGridProps) {
  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [draftNote, setDraftNote] = useState('');

  // Build 30 calendar rows synced to startDate
  const baseDate = new Date(`${startDate}T00:00:00`);
  let runningStreak = 0;

  const rows = Array.from({ length: 30 }, (_, idx) => {
    const dayNumber = idx + 1;
    const dateObj = new Date(baseDate);
    dateObj.setDate(baseDate.getDate() + idx);

    const weekday = WEEKDAYS[dateObj.getDay()];
    const formattedDate = dateObj.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });

    const activeHabits = habits.filter((h) => h.activeDays.includes(weekday));
    const completedIds = logs[dayNumber]?.completed_habits ?? [];
    const isComplete =
      activeHabits.length > 0 && activeHabits.every((h) => completedIds.includes(h.id));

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

    const noteText =
      logs[dayNumber]?.daily_note !== undefined
        ? logs[dayNumber].daily_note
        : defaultNotes[dayNumber] ?? '';

    return {
      dayNumber,
      formattedDate,
      weekday,
      focusPreview,
      completedIds,
      isComplete,
      streakAtRow: runningStreak,
      noteText,
    };
  });

  // Bottom column totals
  const columnTotals = habits.map((habit) => {
    let count = 0;
    rows.forEach((r) => {
      if (habit.activeDays.includes(r.weekday) && r.completedIds.includes(habit.id)) {
        count += 1;
      }
    });
    return { id: habit.id, count };
  });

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
              {habits.map((h) => (
                <th
                  key={h.id}
                  className="py-3.5 px-3 text-xs font-extrabold text-center whitespace-nowrap"
                >
                  <div>{h.emoji}</div>
                  <div className="mt-0.5">{h.label}</div>
                </th>
              ))}
              <th className="py-3.5 px-3 text-xs font-extrabold uppercase tracking-wider text-center whitespace-nowrap">
                Status
              </th>
              <th className="py-3.5 px-3 text-xs font-extrabold uppercase tracking-wider text-center whitespace-nowrap">
                Streak
              </th>
              <th className="py-3.5 px-4 text-xs font-extrabold uppercase tracking-wider min-w-[240px]">
                Daily Notes & Checkpoints
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 text-sm">
            {rows.map((row, idx) => {
              const rowBg = row.isComplete
                ? 'var(--mint-bg)'
                : idx % 2 === 0
                  ? '#FFFFFF'
                  : 'var(--card-bg)';

              return (
                <tr
                  key={row.dayNumber}
                  style={{ backgroundColor: rowBg }}
                  className="transition-colors duration-200"
                >
                  {/* Day + Date */}
                  <td className="py-3 px-4 whitespace-nowrap font-bold text-gray-800">
                    <span
                      className="inline-block w-7 text-xs font-extrabold"
                      style={{ color: 'var(--primary)' }}
                    >
                      D{row.dayNumber}
                    </span>
                    <span className="text-xs text-gray-600">{row.formattedDate}</span>
                  </td>

                  {/* Weekday + Focus Pill */}
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
                      style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}
                    >
                      {row.weekday} • {row.focusPreview}
                    </span>
                  </td>

                  {/* Dynamic Habit Checkboxes vs Smart Rest/SKIP Pills */}
                  {habits.map((habit) => {
                    const isScheduledToday = habit.activeDays.includes(row.weekday);
                    const checked = row.completedIds.includes(habit.id);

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

                    return (
                      <td key={habit.id} className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => onToggleHabit(row.dayNumber, habit.id)}
                          aria-label={`Toggle ${habit.label} for Day ${row.dayNumber}`}
                          className="w-7 h-7 rounded-xl border-2 inline-flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                          style={{
                            backgroundColor: checked ? 'var(--primary)' : '#FFFFFF',
                            borderColor: checked ? 'var(--primary)' : 'var(--border-soft)',
                            color: '#FFFFFF',
                          }}
                        >
                          {checked && <Check className="w-4 h-4 stroke-[3]" />}
                        </button>
                      </td>
                    );
                  })}

                  {/* Status Pill */}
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

                  {/* Running Streak */}
                  <td className="py-3 px-3 text-center whitespace-nowrap font-extrabold text-xs">
                    {row.streakAtRow > 0 ? (
                      <span style={{ color: 'var(--primary)' }}>🔥 {row.streakAtRow}</span>
                    ) : (
                      <span className="text-gray-400">0</span>
                    )}
                  </td>

                  {/* Click-to-edit Daily Notes */}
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

          {/* Bottom Summary Row */}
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