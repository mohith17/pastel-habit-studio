import { useState } from 'react';
import { X, Plus, Trash2, ShieldCheck, Users, Clock } from 'lucide-react';
import type { HabitColumn, ThemeKey, TrackerRecord, Weekday } from '../../types/tracker';
import { BUDDY_COLORS, LIMITS } from '../../data/presets';

interface NewTrackerModalProps {
  currentUserId: string;
  unfinishedCount: number;
  collabCount: number;
  onClose: () => void;
  onCreate: (tracker: Omit<TrackerRecord, 'id' | 'user_id'>) => Promise<void>;
}

const ALL_WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function NewTrackerModal({
  currentUserId,
  unfinishedCount,
  collabCount,
  onClose,
  onCreate,
}: NewTrackerModalProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [emoji, setEmoji] = useState('🌸');
  const [themePreset, setThemePreset] = useState<ThemeKey>('berry');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [strictLock, setStrictLock] = useState(false);
  const [isCollab, setIsCollab] = useState(false);
  const [ownerName, setOwnerName] = useState('You');
  const [ownerColor, setOwnerColor] = useState(BUDDY_COLORS[0].hex);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [habits, setHabits] = useState<HabitColumn[]>([
    {
      id: 'h1',
      label: 'Morning Hydration & Stretch',
      emoji: '💧',
      activeDays: [...ALL_WEEKDAYS],
      offLabel: 'Rest',
      cutoffTime: '',
    },
    {
      id: 'h2',
      label: 'Deep Focus Block',
      emoji: '✨',
      activeDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      offLabel: 'Rest / Weekend',
      cutoffTime: '',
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
    if (habits.length >= LIMITS.MAX_HABITS_PER_TRACKER) {
      setFormError(`Maximum ${LIMITS.MAX_HABITS_PER_TRACKER} items allowed per checklist.`);
      return;
    }
    setFormError(null);
    setHabits((prev) => [
      ...prev,
      {
        id: `h_${Date.now()}`,
        label: 'New Habit',
        emoji: '⭐',
        activeDays: [...ALL_WEEKDAYS],
        offLabel: 'SKIP',
        cutoffTime: '',
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (unfinishedCount >= LIMITS.MAX_UNFINISHED_TRACKERS) {
      setFormError(
        `You already have ${LIMITS.MAX_UNFINISHED_TRACKERS} unfinished checklists. Finish or delete one first!`
      );
      return;
    }

    if (isCollab && collabCount >= LIMITS.MAX_COLLABS_PER_USER) {
      setFormError(
        `You can have at most ${LIMITS.MAX_COLLABS_PER_USER} shared buddy checklists.`
      );
      return;
    }

    setSaving(true);
    const taggedHabits = habits.map((h) => ({
      ...h,
      cutoffTime: h.cutoffTime || undefined,
      ownerId: isCollab ? currentUserId : undefined,
      ownerColor: isCollab ? ownerColor : undefined,
    }));

    await onCreate({
      title: title.trim(),
      subtitle:
        subtitle.trim() ||
        (isCollab ? 'Duo 30-Day Buddy Accountability Challenge' : 'Custom 30-day routine & streak tracker'),
      emoji,
      theme_preset: themePreset,
      start_date: startDate,
      strict_lock: strictLock,
      is_collab: isCollab,
      invite_code: isCollab ? generateInviteCode() : null,
      owner_name: ownerName.trim() || 'Host',
      owner_color: ownerColor,
      habits: taggedHabits,
      guide: {
        kit: taggedHabits.map((h) => ({
          name: `${h.emoji} ${h.label}`,
          actives: `Scheduled: ${h.activeDays.join(', ')}${h.cutoffTime ? ` • Before ${h.cutoffTime}` : ''}`,
          dosage: 'Complete once per scheduled day',
          warning: `Off-days marked as "${h.offLabel}"`,
          synergy: 'Builds 30-day consistency',
        })),
        cadence: ALL_WEEKDAYS.map((day) => ({
          day,
          morning: 'Check active boxes & cutoff times',
          daytime: 'Stay consistent',
          evening:
            taggedHabits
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
          strictLock
            ? 'Strict Deadline Lock is active: missed days and cutoff times lock permanently as ❌.'
            : 'Never skip two scheduled days in a row.',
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
          <div>
            <h2 className="text-lg font-extrabold text-gray-900">✨ Create Custom 30-Day Tracker</h2>
            <p className="text-[11px] text-gray-500">
              Active trackers: {unfinishedCount}/{LIMITS.MAX_UNFINISHED_TRACKERS} • Buddy collabs:{' '}
              {collabCount}/{LIMITS.MAX_COLLABS_PER_USER}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {formError && (
            <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs font-bold text-red-800">
              ⚠️ {formError}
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
                placeholder="e.g., 30-Day Morning Wakeup & Study Sprint"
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
                placeholder="Short goal tagline"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-xs"
                style={{ borderColor: 'var(--border-soft)' }}
              />
            </div>
          </div>

          {/* Feature Toggles: Strict Deadline Lock + Buddy Collab */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  Auto-marks missed days & passed cutoff times (e.g. 10 AM) as <b>❌ Missed</b> so
                  past dates cannot be checked later.
                </p>
              </div>
            </label>

            <label
              className="p-3.5 rounded-2xl border flex items-start gap-3 cursor-pointer transition"
              style={{
                backgroundColor: isCollab ? 'var(--sub)' : 'var(--card-bg)',
                borderColor: isCollab ? 'var(--primary)' : 'var(--border-soft)',
              }}
            >
              <input
                type="checkbox"
                checked={isCollab}
                disabled={!isCollab && collabCount >= LIMITS.MAX_COLLABS_PER_USER}
                onChange={(e) => setIsCollab(e.target.checked)}
                className="mt-1"
              />
              <div>
                <div className="text-xs font-extrabold text-gray-900 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" style={{ color: 'var(--primary)' }} /> Buddy Collab
                  Mode (Max 2)
                </div>
                <p className="text-[11px] text-gray-600 mt-0.5 leading-snug">
                  Share a 6-digit code with 1 buddy. Each picks their own color & items; streak
                  counts only when both complete!
                </p>
              </div>
            </label>
          </div>

          {isCollab && (
            <div
              className="p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3"
              style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-soft)' }}
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-700">Your Collab Name:</span>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Mohith"
                  className="px-2.5 py-1 rounded-lg border bg-white text-xs font-bold w-32"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-gray-700 mr-1">Your Column Color:</span>
                {BUDDY_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.name}
                    onClick={() => setOwnerColor(c.hex)}
                    className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                      ownerColor === c.hex ? 'scale-125 ring-2 ring-offset-1 ring-gray-400' : ''
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Habit Columns Config */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-gray-600">
                {isCollab ? 'Your Habits' : 'Habits'} ({habits.length}/
                {LIMITS.MAX_HABITS_PER_TRACKER})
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
                    title="Optional daily cutoff time (used when Strict Deadline Lock is ON)"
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
              {saving ? 'Saving to Cloud...' : 'Create & Sync Tracker'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}