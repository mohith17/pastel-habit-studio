import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Calendar, BookOpen, Plus, Download, LogOut, Sparkles, RefreshCw } from 'lucide-react';
import { supabase } from './lib/supabase';
import { STARTER_PRESETS } from './data/presets';
import type { DailyLogEntry, ThemeKey, TrackerRecord, Weekday } from './types/tracker';
import { AuthCard } from './components/AuthCard';
import { TrackerDashboard } from './components/TrackerDashboard';
import { ChecklistGrid } from './components/ChecklistGrid';
import { PlaybookView } from './components/PlaybookView';
import { NewTrackerModal } from './components/NewTrackerModal';

const WEEKDAYS: Weekday[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [loadingTrackers, setLoadingTrackers] = useState(false);

  const [theme, setTheme] = useState<ThemeKey>('berry');
  const [trackers, setTrackers] = useState<TrackerRecord[]>([]);
  const [activeTrackerId, setActiveTrackerId] = useState<string>('');
  const [logs, setLogs] = useState<Record<number, DailyLogEntry>>({});
  const [activeTab, setActiveTab] = useState<'tracker' | 'guide'>('tracker');
  const [showNewModal, setShowNewModal] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  const seedStarterTrackers = useCallback(async (userId: string) => {
    setDbError(null);
    const rowsToInsert = STARTER_PRESETS.map((p) => ({
      user_id: userId,
      title: p.title,
      subtitle: p.subtitle,
      emoji: p.emoji,
      theme_preset: p.theme_preset,
      start_date: p.start_date,
      habits: p.habits,
      guide: p.guide,
    }));

    const { data: inserted, error: insertError } = await supabase
      .from('trackers')
      .insert(rowsToInsert)
      .select('*');

    if (insertError) {
      setDbError(`Could not create starter trackers: ${insertError.message}`);
      return;
    }

    if (inserted && inserted.length > 0) {
      setTrackers(inserted as TrackerRecord[]);
      setActiveTrackerId(inserted[0].id);
      setTheme(inserted[0].theme_preset as ThemeKey);
    }
  }, []);

  const initTrackers = useCallback(async () => {
    if (!session?.user) return;
    setLoadingTrackers(true);
    setDbError(null);

    const { data, error } = await supabase
      .from('trackers')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      setDbError(`Database error: ${error.message}`);
      setLoadingTrackers(false);
      return;
    }

    if (!data || data.length === 0) {
      await seedStarterTrackers(session.user.id);
    } else {
      setTrackers(data as TrackerRecord[]);
      setActiveTrackerId((prev) => prev || data[0].id);
      setTheme(data[0].theme_preset as ThemeKey);
    }
    setLoadingTrackers(false);
  }, [session, seedStarterTrackers]);

  useEffect(() => {
    initTrackers();
  }, [initTrackers]);

  const activeTracker = useMemo(
    () => trackers.find((t) => t.id === activeTrackerId) ?? trackers[0],
    [trackers, activeTrackerId]
  );

  useEffect(() => {
    if (!activeTracker?.id) return;

    const loadLogs = async () => {
      const { data, error } = await supabase
        .from('daily_logs')
        .select('day_number, completed_habits, daily_note')
        .eq('tracker_id', activeTracker.id);

      if (error) {
        setDbError(`Could not load daily logs: ${error.message}`);
        return;
      }

      const map: Record<number, DailyLogEntry> = {};
      (data ?? []).forEach((row) => {
        map[row.day_number] = {
          day_number: row.day_number,
          completed_habits: (row.completed_habits as string[]) ?? [],
          daily_note: row.daily_note ?? '',
        };
      });
      setLogs(map);
    };

    loadLogs();
  }, [activeTracker?.id]);

  const handleToggleHabit = async (dayNumber: number, habitId: string) => {
    if (!activeTracker || !session?.user) return;

    const currentEntry = logs[dayNumber] ?? {
      day_number: dayNumber,
      completed_habits: [],
      daily_note: '',
    };

    const exists = currentEntry.completed_habits.includes(habitId);
    const updatedHabits = exists
      ? currentEntry.completed_habits.filter((id) => id !== habitId)
      : [...currentEntry.completed_habits, habitId];

    setLogs((prev) => ({
      ...prev,
      [dayNumber]: { ...currentEntry, completed_habits: updatedHabits },
    }));

    const { error } = await supabase.from('daily_logs').upsert(
      {
        tracker_id: activeTracker.id,
        user_id: session.user.id,
        day_number: dayNumber,
        completed_habits: updatedHabits,
        daily_note: currentEntry.daily_note,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'tracker_id,day_number' }
    );

    if (error) setDbError(`Save failed: ${error.message}`);
  };

  const handleUpdateNote = async (dayNumber: number, note: string) => {
    if (!activeTracker || !session?.user) return;

    const currentEntry = logs[dayNumber] ?? {
      day_number: dayNumber,
      completed_habits: [],
      daily_note: '',
    };

    setLogs((prev) => ({
      ...prev,
      [dayNumber]: { ...currentEntry, daily_note: note },
    }));

    const { error } = await supabase.from('daily_logs').upsert(
      {
        tracker_id: activeTracker.id,
        user_id: session.user.id,
        day_number: dayNumber,
        completed_habits: currentEntry.completed_habits,
        daily_note: note,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'tracker_id,day_number' }
    );

    if (error) setDbError(`Note save failed: ${error.message}`);
  };

  const handleStartDateChange = async (newDate: string) => {
    if (!activeTracker) return;
    setTrackers((prev) =>
      prev.map((t) => (t.id === activeTracker.id ? { ...t, start_date: newDate } : t))
    );
    const { error } = await supabase
      .from('trackers')
      .update({ start_date: newDate })
      .eq('id', activeTracker.id);

    if (error) setDbError(`Date update failed: ${error.message}`);
  };

  const handleCreateTracker = async (newTracker: Omit<TrackerRecord, 'id' | 'user_id'>) => {
    if (!session?.user) return;
    setDbError(null);

    const { data, error } = await supabase
      .from('trackers')
      .insert([{ ...newTracker, user_id: session.user.id }])
      .select('*')
      .single();

    if (error) {
      setDbError(`Could not create tracker: ${error.message}`);
      return;
    }

    if (data) {
      const created = data as TrackerRecord;
      setTrackers((prev) => [...prev, created]);
      setActiveTrackerId(created.id);
      setTheme(created.theme_preset);
    }
  };

  const handleExportJson = () => {
    if (!activeTracker) return;
    const blob = new Blob([JSON.stringify({ tracker: activeTracker, logs }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTracker.title.toLowerCase().replace(/\s+/g, '-')}-30day.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const metrics = useMemo(() => {
    if (!activeTracker) {
      return {
        currentStreak: 0,
        bestStreak: 0,
        daysCompleted: 0,
        weeklyCounts: [0, 0, 0, 0] as [number, number, number, number],
        adherencePct: 0,
      };
    }

    const baseDate = new Date(`${activeTracker.start_date}T00:00:00`);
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

      const activeHabits = activeTracker.habits.filter((h) => h.activeDays.includes(weekday));
      const checked = logs[dayNum]?.completed_habits ?? [];

      totalScheduledTasks += activeHabits.length;
      totalCompletedTasks += activeHabits.filter((h) => checked.includes(h.id)).length;

      const dayDone =
        activeHabits.length > 0 && activeHabits.every((h) => checked.includes(h.id));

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
  }, [activeTracker, logs]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm font-bold text-gray-500">
        Loading your pastel studio... 🌸
      </div>
    );
  }

  if (!session) {
    return <AuthCard theme={theme} onThemeChange={setTheme} />;
  }

  return (
    <div className="min-h-screen pb-14">
      <header
        className="sticky top-0 z-30 border-b bg-white/90 backdrop-blur-md"
        style={{ borderColor: 'var(--border-soft)' }}
      >
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl shadow-xs"
              style={{ backgroundColor: 'var(--sub)' }}
            >
              {activeTracker?.emoji ?? '✨'}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-gray-900">
                  {activeTracker?.title ?? '30-Day Routine Studio'}
                </h1>
                <span
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                  style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}
                >
                  <Sparkles className="w-3 h-3" /> Cloud Synced
                </span>
              </div>
              <p className="text-xs text-gray-500">{activeTracker?.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeTracker?.id ?? ''}
              onChange={(e) => {
                const selected = trackers.find((t) => t.id === e.target.value);
                if (selected) {
                  setActiveTrackerId(selected.id);
                  setTheme(selected.theme_preset);
                }
              }}
              className="px-3 py-2 rounded-xl border text-xs font-bold bg-white cursor-pointer"
              style={{ borderColor: 'var(--border-soft)', color: 'var(--primary)' }}
            >
              {trackers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.emoji} {t.title}
                </option>
              ))}
            </select>

            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeKey)}
              className="px-3 py-2 rounded-xl border text-xs font-bold bg-white cursor-pointer"
              style={{ borderColor: 'var(--border-soft)' }}
            >
              <option value="berry">🌸 Berry Plum</option>
              <option value="sky">💧 Pastel Sky</option>
              <option value="matcha">🍵 Matcha Sage</option>
              <option value="lavender">🪻 Lavender Cloud</option>
            </select>

            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-white shadow-xs cursor-pointer"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              <Plus className="w-3.5 h-3.5" /> New Tracker
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              title="Export JSON backup"
              className="p-2 rounded-xl border bg-white hover:bg-gray-50 cursor-pointer"
              style={{ borderColor: 'var(--border-soft)' }}
            >
              <Download className="w-4 h-4 text-gray-600" />
            </button>

            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              title="Sign out"
              className="p-2 rounded-xl border bg-white hover:bg-red-50 text-gray-600 hover:text-red-600 cursor-pointer"
              style={{ borderColor: 'var(--border-soft)' }}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-6">
        {dbError && (
          <div className="mb-4 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-center justify-between gap-3">
            <span>⚠️ {dbError}</span>
            <button
              type="button"
              onClick={initTrackers}
              className="px-3 py-1.5 rounded-xl bg-red-600 text-white font-bold cursor-pointer inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        )}

        {!activeTracker && !loadingTrackers && (
          <div
            className="rounded-3xl border bg-white p-8 text-center max-w-md mx-auto mt-10 shadow-xs"
            style={{ borderColor: 'var(--border-soft)' }}
          >
            <div className="text-3xl mb-2">🌸</div>
            <h2 className="text-base font-extrabold text-gray-900">No trackers loaded yet</h2>
            <p className="text-xs text-gray-500 mt-1 mb-4">
              Click below to load your 4 starter 30-day templates or create a custom one.
            </p>
            <button
              type="button"
              onClick={() => seedStarterTrackers(session.user.id)}
              className="px-4 py-2.5 rounded-2xl text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              ✨ Load 4 Starter Trackers
            </button>
          </div>
        )}

        {activeTracker && (
          <>
            <TrackerDashboard
              currentStreak={metrics.currentStreak}
              bestStreak={metrics.bestStreak}
              daysCompleted={metrics.daysCompleted}
              weeklyCounts={metrics.weeklyCounts}
              adherencePct={metrics.adherencePct}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div
                className="inline-flex p-1 rounded-2xl border bg-white"
                style={{ borderColor: 'var(--border-soft)' }}
              >
                <button
                  type="button"
                  onClick={() => setActiveTab('tracker')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer"
                  style={{
                    backgroundColor: activeTab === 'tracker' ? 'var(--primary)' : 'transparent',
                    color: activeTab === 'tracker' ? '#FFFFFF' : '#4B5563',
                  }}
                >
                  <Calendar className="w-3.5 h-3.5" /> 30-Day Habit & Streak Tracker
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('guide')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer"
                  style={{
                    backgroundColor: activeTab === 'guide' ? 'var(--primary)' : 'transparent',
                    color: activeTab === 'guide' ? '#FFFFFF' : '#4B5563',
                  }}
                >
                  <BookOpen className="w-3.5 h-3.5" /> Master Kit, Cadence & Rules
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-gray-500">Cycle Start Date:</span>
                <input
                  type="date"
                  value={activeTracker.start_date}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border bg-white font-bold text-gray-700"
                  style={{ borderColor: 'var(--border-soft)' }}
                />
              </div>
            </div>

            {activeTab === 'tracker' ? (
              <ChecklistGrid
                startDate={activeTracker.start_date}
                habits={activeTracker.habits}
                logs={logs}
                defaultNotes={
                  STARTER_PRESETS.find((p) => p.title === activeTracker.title)?.defaultNotes
                }
                onToggleHabit={handleToggleHabit}
                onUpdateNote={handleUpdateNote}
              />
            ) : (
              <PlaybookView guide={activeTracker.guide} />
            )}
          </>
        )}
      </main>

      {showNewModal && (
        <NewTrackerModal
          onClose={() => setShowNewModal(false)}
          onCreate={handleCreateTracker}
        />
      )}
    </div>
  );
}

export default App;