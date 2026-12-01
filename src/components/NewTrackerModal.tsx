import { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import type { HabitColumn, ThemeKey, TrackerRecord, Weekday } from '../types/tracker';

interface NewTrackerModalProps {
  onClose: () => void;
  onCreate: (tracker: Omit<TrackerRecord, 'id' | 'user_id'>) => Promise<void>;
}

const ALL_WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function NewTrackerModal({ onClose, onCreate }: NewTrackerModalProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [emoji, setEmoji] = useState('🌸');
  const [themePreset, setThemePreset] = useState<ThemeKey>('berry');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [saving, setSaving] = useState(false);

  const [habits, setHabits] = useState<HabitColumn[]>([
    {
      id: 'h1',
      label: 'Core Daily Habit',
      emoji: '✨',
      activeDays: [...ALL_WEEKDAYS],
      offLabel: 'Rest',
    },
    {
      id: 'h2',
      label: 'Weekly Sunday Reset',
      emoji: '🧖',
      activeDays: ['Sun'],
      offLabel: 'Rest / Weekly',
    },
  ]);

  const toggleDay = (habitIdx: number, day: Weekday) => {
    setHabits((prev) =>
      prev.map((h, i) => {
        if (i !== habitIdx) return h;
        const exists = h.activeDays.includes(day);
        return {
          ...h,
          activeDays: exists ? h.activeDays.filter((d) => d !== day) : [...h.activeDays, day],
        };
      })
    );
  };

  const addHabit = () => {
    setHabits((prev) => [
      ...prev,
      {
        id: `h_${Date.now()}`,
        label: 'New Habit',
        emoji: '⭐',
        activeDays: [...ALL_WEEKDAYS],
        offLabel: 'SKIP',
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    await onCreate({
      title: title.trim(),
      subtitle: subtitle.trim() || 'Custom 30-day routine & streak tracker',
      emoji,
      theme_preset: themePreset,
      start_date: startDate,
      habits,
      guide: {
        kit: habits.map((h) => ({
          name: `${h.emoji} ${h.label}`,
          actives: `Scheduled on: ${h.activeDays.join(', ')}`,
          dosage: 'Complete once per scheduled day',
          warning: `Off-days marked as "${h.offLabel}"`,
          synergy: 'Builds 30-day consistency',
        })),
        cadence: ALL_WEEKDAYS.map((day) => ({
          day,
          morning: 'Review active checkboxes',
          daytime: 'Stay hydrated & consistent',
          evening:
            habits
              .filter((h) => h.activeDays.includes(day))
              .map((h) => h.label)
              .join(' + ') || 'Protected Rest Day',
        })),
        deepResetTitle: 'Weekly Reset Checklist',
        deepResetSteps: [
          'Review completed rows from the past 7 days.',
          'Prep tools and workspace for Monday morning.',
        ],
        timeline: [
          { phase: 'Week 1', milestone: 'Foundation', focus: 'Zero missed active days.' },
          { phase: 'Week 2', milestone: 'Momentum', focus: 'Routine feels automatic.' },
          { phase: 'Week 3', milestone: 'Refinement', focus: 'Visible progress & higher energy.' },
          { phase: 'Week 4', milestone: '30-Day Mastery', focus: 'Complete final milestone review.' },
        ],
        goldenRules: [
          'Never skip two scheduled days in a row.',
          'Respect your scheduled Rest / SKIP badges so recovery stays built-in.',
        ],
      },
    });
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border-2"
        style={{ borderColor: 'var(--border-soft)' }}
      >
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <h2 className="text-lg font-extrabold text-gray-900">✨ Create Custom 30-Day Tracker</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Icon</label>
              <input
                type="text"
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-center text-lg"
                style={{ borderColor: 'var(--border-soft)' }}
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-gray-600 mb-1">Tracker Title</label>
              <input
                type="text"
                required
                placeholder="e.g., 30-Day Badminton Footwork & Core"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border text-sm"
                style={{ borderColor: 'var(--border-soft)' }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-xs"
                style={{ borderColor: 'var(--border-soft)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Pastel Theme</label>
              <select
                value={themePreset}
                onChange={(e) => setThemePreset(e.target.value as ThemeKey)}
                className="w-full px-3 py-2 rounded-xl border text-xs font-semibold"
                style={{ borderColor: 'var(--border-soft)' }}
              >
                <option value="berry">Berry Plum & Blush</option>
                <option value="sky">Pastel Sky & Ice Blue</option>
                <option value="matcha">Matcha Sage & Cream</option>
                <option value="lavender">Lavender Lilac & Cloud</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Subtitle</label>
              <input
                type="text"
                placeholder="Short goal tagline"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-xs"
                style={{ borderColor: 'var(--border-soft)' }}
              />
            </div>
          </div>

          {/* Habit Columns Config */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-gray-600">
                Habits & Weekday Schedule
              </span>
              <button
                type="button"
                onClick={addHabit}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}
              >
                <Plus className="w-3.5 h-3.5" /> Add Column
              </button>
            </div>

            {habits.map((h, idx) => (
              <div
                key={h.id}
                className="p-3.5 rounded-2xl border space-y-2.5"
                style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-soft)' }}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={h.emoji}
                    onChange={(e) =>
                      setHabits((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, emoji: e.target.value } : item))
                      )
                    }
                    className="w-10 px-2 py-1.5 rounded-lg border bg-white text-center text-sm"
                  />
                  <input
                    type="text"
                    value={h.label}
                    onChange={(e) =>
                      setHabits((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                      )
                    }
                    className="flex-1 px-3 py-1.5 rounded-lg border bg-white text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={h.offLabel}
                    placeholder="Off-day pill"
                    onChange={(e) =>
                      setHabits((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, offLabel: e.target.value } : item
                        )
                      )
                    }
                    className="w-28 px-2.5 py-1.5 rounded-lg border bg-white text-[11px]"
                  />
                  {habits.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setHabits((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 text-red-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ALL_WEEKDAYS.map((day) => {
                    const active = h.activeDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(idx, day)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition"
                        style={{
                          backgroundColor: active ? 'var(--primary)' : '#FFFFFF',
                          color: active ? '#FFFFFF' : '#6B7280',
                        }}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white shadow-sm cursor-pointer"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              {saving ? 'Saving to Cloud...' : 'Create & Sync Tracker'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}