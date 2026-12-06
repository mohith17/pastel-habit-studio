import { useState } from 'react';
import { X, Plus, Trash2, ShieldCheck, Clock } from 'lucide-react';
import type { HabitColumn, ThemeKey, TrackerRecord, Weekday } from '../../types/tracker';
import { LIMITS } from '../../data/presets';
import { supabase, TABLES } from '../../lib/supabase';

interface EditTrackerModalProps {
  tracker: TrackerRecord;
  onClose: () => void;
  onSaved: (updated: TrackerRecord) => void;
}

const ALL_WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function EditTrackerModal({ tracker, onClose, onSaved }: EditTrackerModalProps) {
  const [title, setTitle] = useState(tracker.title);
  const [subtitle, setSubtitle] = useState(tracker.subtitle);
  const [emoji, setEmoji] = useState(tracker.emoji);
  const [themePreset, setThemePreset] = useState<ThemeKey>(tracker.theme_preset);
  const [strictLock, setStrictLock] = useState(Boolean(tracker.strict_lock));
  const [habits, setHabits] = useState<HabitColumn[]>(tracker.habits);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
    if (habits.length >= LIMITS.MAX_HABITS_PER_TRACKER) {
      setErrorMsg(`Maximum ${LIMITS.MAX_HABITS_PER_TRACKER} items allowed per checklist.`);
      return;
    }
    setErrorMsg(null);
    setHabits((prev) => [
      ...prev,
      {
        id: `h_${Date.now()}`,
        label: 'New Habit',
        emoji: '⭐',
        activeDays: [...ALL_WEEKDAYS],
        offLabel: 'Rest',
        cutoffTime: '',
      },
    ]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setErrorMsg(null);

    const cleanedHabits = habits.map((h) => ({
      ...h,
      cutoffTime: h.cutoffTime || undefined,
    }));

    const { data, error } = await supabase
      .from(TABLES.trackers)
      .update({
        title: title.trim(),
        subtitle: subtitle.trim(),
        emoji,
        theme_preset: themePreset,
        strict_lock: strictLock,
        habits: cleanedHabits,
      })
      .eq('id', tracker.id)
      .select('*')
      .single();

    setSaving(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    if (data) {
      onSaved(data as TrackerRecord);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border-2"
        style={{ borderColor: 'var(--border-soft)' }}
      >
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <h2 className="text-lg font-extrabold text-gray-900">✏️ Edit 30-Day Tracker</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 mt-4">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs font-bold text-red-800">
              ⚠️ {errorMsg}
            </div>
          )}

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
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border text-sm font-bold"
                style={{ borderColor: 'var(--border-soft)' }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Pastel Theme</label>
              <select
                value={themePreset}
                onChange={(e) => setThemePreset(e.target.value as ThemeKey)}
                className="w-full px-3 py-2 rounded-xl border text-xs font-semibold"
                style={{ borderColor: 'var(--border-soft)' }}
              >
                <option value="berry">🌸 Berry Plum</option>
                <option value="crimson">❤️ Royal Crimson</option>
                <option value="burgundy">🍷 Imperial Burgundy</option>
                <option value="obsidian">🖤 Velvet Obsidian</option>
                <option value="sky">💧 Pastel Sky</option>
                <option value="matcha">🍵 Matcha Sage</option>
                <option value="lavender">🪻 Lavender Cloud</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Subtitle</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-xs"
                style={{ borderColor: 'var(--border-soft)' }}
              />
            </div>
          </div>

          {/* Strict Deadline Lock Toggle */}
          <label
            className="p-3.5 rounded-2xl border flex items-start gap-3 cursor-pointer transition"
            style={{
              backgroundColor: strictLock ? '#FFF1F2' : 'var(--card-bg)',
              borderColor: strictLock ? '#FDA4AF' : 'var(--border-soft)',
            }}
          >
            <input
              type="checkbox"
              checked={strictLock}
              onChange={(e) => setStrictLock(e.target.checked)}
              className="mt-1 accent-rose-600"
            />
            <div>
              <div className="text-xs font-extrabold text-gray-900 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-rose-600" /> Strict Deadline Lock
              </div>
              <p className="text-[11px] text-gray-600 mt-0.5 leading-snug">
                Auto-marks missed past days & passed daily cutoff times as <b>❌ Missed</b>.
              </p>
            </div>
          </label>

          {/* Habits Editor */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-gray-600">
                Habits & Weekday Schedule ({habits.length}/{LIMITS.MAX_HABITS_PER_TRACKER})
              </span>
              <button
                type="button"
                onClick={addHabit}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}
              >
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </div>

            {habits.map((h, idx) => (
              <div
                key={h.id}
                className="p-3.5 rounded-2xl border space-y-2.5"
                style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-soft)' }}
              >
                <div className="flex flex-wrap items-center gap-2">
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
                    className="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg border bg-white text-xs font-semibold"
                  />
                  <div
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border bg-white"
                    title="Optional daily cutoff time"
                  >
                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                    <input
                      type="time"
                      value={h.cutoffTime ?? ''}
                      onChange={(e) =>
                        setHabits((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, cutoffTime: e.target.value } : item
                          )
                        )
                      }
                      className="text-[11px] font-semibold text-gray-700 outline-none"
                    />
                  </div>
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
                    className="w-24 px-2.5 py-1.5 rounded-lg border bg-white text-[11px]"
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
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}