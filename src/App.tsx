import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel, Session } from '@supabase/supabase-js';
import {
  Calendar,
  BookOpen,
  Plus,
  Download,
  LogOut,
  Sparkles,
  RefreshCw,
  Trash2,
  Users,
  Pencil,
  HeartHandshake,
} from 'lucide-react';
import { supabase, TABLES, isDevDatabase } from './lib/supabase';
import { STARTER_PRESETS } from './data/presets';
import type { DailyLogEntry, ThemeKey, TrackerRecord, Weekday } from './types/tracker';
import { computeTrackerMetrics, isDayComplete } from './utils/metrics';
import { AuthCard } from './features/auth/AuthCard';
import { TrackerDashboard } from './features/dashboard/TrackerDashboard';
import { ChecklistGrid } from './features/tracker/ChecklistGrid';
import { NewTrackerModal } from './features/tracker/NewTrackerModal';
import { EditTrackerModal } from './features/tracker/EditTrackerModal';
import { BuddyCollabModal } from './features/collab/BuddyCollabModal';
import { PlaybookView } from './features/playbook/PlaybookView';
import {
  CelebrationOverlay,
  type CelebrationState,
} from './features/celebration/CelebrationOverlay';

const WEEKDAYS: Weekday[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const ITEM_CHEERS = [
  'Nice! One step closer ✨',
  'Momentum locked in 🔥',
  'Smooth progress! Keep going 🌸',
  'Crushed that habit 💪',
];

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [loadingTrackers, setLoadingTrackers] = useState(false);

  const [theme, setTheme] = useState<ThemeKey>('berry');
  const [trackers, setTrackers] = useState<TrackerRecord[]>([]);
  const [activeTrackerId, setActiveTrackerId] = useState<string>('');
  const [allLogs, setAllLogs] = useState<DailyLogEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'tracker' | 'guide'>('tracker');
  const [showNewModal, setShowNewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCollabModal, setShowCollabModal] = useState(false);

  const [celebration, setCelebration] = useState<CelebrationState | null>(null);
  const celebTimer = useRef<number | null>(null);
  const liveChannelRef = useRef<RealtimeChannel | null>(null);

  // Tracks which days (1..30) were already complete so BOTH buddies get the Day Complete popup
  const completedDaysRef = useRef<Set<number>>(new Set());
  const logsHydratedRef = useRef<boolean>(false);

  const triggerCelebration = useCallback((next: CelebrationState) => {
    setCelebration(next);
    if (celebTimer.current) window.clearTimeout(celebTimer.current);
    celebTimer.current = window.setTimeout(
      () => setCelebration(null),
      next.type === 'day' ? 3450 : 2200
    );
  }, []);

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
      strict_lock: false,
      is_collab: false,
      habits: p.habits,
      guide: p.guide,
    }));

    const { data: inserted, error: insertError } = await supabase
      .from(TABLES.trackers)
      .insert(rowsToInsert)
      .select('*');

    if (insertError) {
      setDbError(`Could not create starter trackers: ${insertError.message}`);
      return;
    }

    localStorage.setItem(`seeded_${userId}_${TABLES.trackers}`, 'true');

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
      .from(TABLES.trackers)
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      setDbError(`Database error: ${error.message}`);
      setLoadingTrackers(false);
      return;
    }

    const seedFlagKey = `seeded_${session.user.id}_${TABLES.trackers}`;
    const alreadySeeded = localStorage.getItem(seedFlagKey) === 'true';

    if ((!data || data.length === 0) && !alreadySeeded) {
      await seedStarterTrackers(session.user.id);
    } else {
      if (data && data.length > 0) {
        localStorage.setItem(seedFlagKey, 'true');
      }
      setTrackers((data as TrackerRecord[]) ?? []);
      if (data && data.length > 0) {
        setActiveTrackerId((prev) => prev || data[0].id);
        setTheme(data[0].theme_preset as ThemeKey);
      }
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

  // Helper to compute which days (1..30) are currently 100% complete
  const computeCompletedDaySet = useCallback(
    (tracker: TrackerRecord, logsList: DailyLogEntry[]) => {
      const doneSet = new Set<number>();
      const baseDate = new Date(`${tracker.start_date}T00:00:00`);
      for (let idx = 0; idx < 30; idx++) {
        const dayNum = idx + 1;
        const d = new Date(baseDate);
        d.setDate(baseDate.getDate() + idx);
        const weekday = WEEKDAYS[d.getDay()];
        if (isDayComplete(tracker, dayNum, weekday, logsList)) {
          doneSet.add(dayNum);
        }
      }
      return doneSet;
    },
    []
  );

  // Realtime subscription for live checkmarks, tracker updates, and Buddy Cheer pings
  useEffect(() => {
    if (!activeTracker?.id || !session?.user) {
      setAllLogs([]);
      return;
    }

    logsHydratedRef.current = false;
    completedDaysRef.current = new Set();

    const loadLogs = async (isInitial = false) => {
      const { data, error } = await supabase
        .from(TABLES.dailyLogs)
        .select('user_id, day_number, completed_habits, daily_note')
        .eq('tracker_id', activeTracker.id);

      if (error) {
        setDbError(`Could not load daily logs: ${error.message}`);
        return;
      }

      const mapped: DailyLogEntry[] = (data ?? []).map((row) => ({
        user_id: row.user_id,
        day_number: row.day_number,
        completed_habits: (row.completed_habits as string[]) ?? [],
        daily_note: row.daily_note ?? '',
      }));

      setAllLogs(mapped);

      if (isInitial) {
        completedDaysRef.current = computeCompletedDaySet(activeTracker, mapped);
        logsHydratedRef.current = true;
      }
    };

    loadLogs(true);

    const channel = supabase
      .channel(`live-tracker-${activeTracker.id}`, {
        config: { broadcast: { self: false } },
      })
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: TABLES.dailyLogs,
          filter: `tracker_id=eq.${activeTracker.id}`,
        },
        () => {
          loadLogs(false);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: TABLES.trackers,
          filter: `id=eq.${activeTracker.id}`,
        },
        (payload) => {
          const updated = payload.new as TrackerRecord;
          setTrackers((prev) =>
            prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t))
          );
        }
      )
      .on('broadcast', { event: 'buddy_cheer' }, (msg) => {
        const sender = (msg.payload?.sender as string) || 'Your Buddy';
        triggerCelebration({
          type: 'cheer',
          title: `🙌 High-Five from ${sender}!`,
          subtitle: 'Cheering you on — keep that streak glowing!',
        });
      })
      .subscribe();

    liveChannelRef.current = channel;

    return () => {
      liveChannelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [activeTracker?.id, session?.user, computeCompletedDaySet, triggerCelebration]);

  // Trigger Day Complete + High-Five celebration on BOTH screens whenever any day newly hits 100%
  useEffect(() => {
    if (!activeTracker || !logsHydratedRef.current) return;

    const latestSet = computeCompletedDaySet(activeTracker, allLogs);
    const prevSet = completedDaysRef.current;

    let newlyCompletedDay: number | null = null;
    latestSet.forEach((dayNum) => {
      if (!prevSet.has(dayNum)) {
        newlyCompletedDay = dayNum;
      }
    });

    completedDaysRef.current = latestSet;

    if (newlyCompletedDay !== null) {
      triggerCelebration({
        type: 'day',
        isCollab: activeTracker.is_collab,
        title: activeTracker.is_collab
          ? `🙌 High-Five! Day ${newlyCompletedDay} Complete!`
          : `Day ${newlyCompletedDay} Complete!`,
        subtitle: activeTracker.is_collab
          ? `${activeTracker.owner_name || 'Host'} & ${
              activeTracker.buddy_name || 'Buddy'
            } crushed every goal together!`
          : 'All scheduled habits ticked — your streak just grew!',
      });
    }
  }, [allLogs, activeTracker, computeCompletedDaySet, triggerCelebration]);

  const handleSendBuddyCheer = async () => {
    if (!activeTracker || !session?.user || !liveChannelRef.current) return;
    const amOwner = activeTracker.user_id === session.user.id;
    const myName = amOwner
      ? activeTracker.owner_name || 'Your Buddy'
      : activeTracker.buddy_name || 'Your Buddy';
    const partnerName = amOwner
      ? activeTracker.buddy_name || 'your buddy'
      : activeTracker.owner_name || 'your buddy';

    await liveChannelRef.current.send({
      type: 'broadcast',
      event: 'buddy_cheer',
      payload: { sender: myName },
    });

    triggerCelebration({
      type: 'cheer',
      title: `🙌 High-Five sent to ${partnerName}!`,
      subtitle: 'Live encouragement pinged to their screen',
    });
  };

  const handleToggleHabit = async (dayNumber: number, habitId: string) => {
    if (!activeTracker || !session?.user) return;
    const myId = session.user.id;

    const existingMine = allLogs.find(
      (l) => l.day_number === dayNumber && (!l.user_id || l.user_id === myId)
    ) ?? {
      user_id: myId,
      day_number: dayNumber,
      completed_habits: [],
      daily_note: '',
    };

    const wasChecked = existingMine.completed_habits.includes(habitId);
    const updatedHabits = wasChecked
      ? existingMine.completed_habits.filter((id) => id !== habitId)
      : [...existingMine.completed_habits, habitId];

    const nextLogs: DailyLogEntry[] = [
      ...allLogs.filter((l) => !(l.day_number === dayNumber && (!l.user_id || l.user_id === myId))),
      { ...existingMine, user_id: myId, completed_habits: updatedHabits },
    ];

    setAllLogs(nextLogs);

    // If checking a single item (and the whole day isn't complete yet), show encouraging toast
    if (!wasChecked) {
      const baseDate = new Date(`${activeTracker.start_date}T00:00:00`);
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + (dayNumber - 1));
      const weekday = WEEKDAYS[d.getDay()];

      if (!isDayComplete(activeTracker, dayNumber, weekday, nextLogs)) {
        const habitLabel =
          activeTracker.habits.find((h) => h.id === habitId)?.label ?? 'Habit';
        const cheer = ITEM_CHEERS[Math.floor(Math.random() * ITEM_CHEERS.length)];
        triggerCelebration({
          type: 'item',
          title: cheer,
          subtitle: `${habitLabel} checked for Day ${dayNumber}`,
        });
      }
    }

    const { error } = await supabase.from(TABLES.dailyLogs).upsert(
      {
        tracker_id: activeTracker.id,
        user_id: myId,
        day_number: dayNumber,
        completed_habits: updatedHabits,
        daily_note: existingMine.daily_note,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'tracker_id,user_id,day_number' }
    );

    if (error) setDbError(`Save failed: ${error.message}`);
  };

  const handleUpdateNote = async (dayNumber: number, note: string) => {
    if (!activeTracker || !session?.user) return;
    const myId = session.user.id;

    const existingMine = allLogs.find(
      (l) => l.day_number === dayNumber && (!l.user_id || l.user_id === myId)
    ) ?? {
      user_id: myId,
      day_number: dayNumber,
      completed_habits: [],
      daily_note: '',
    };

    setAllLogs((prev) => [
      ...prev.filter((l) => !(l.day_number === dayNumber && (!l.user_id || l.user_id === myId))),
      { ...existingMine, user_id: myId, daily_note: note },
    ]);

    const { error } = await supabase.from(TABLES.dailyLogs).upsert(
      {
        tracker_id: activeTracker.id,
        user_id: myId,
        day_number: dayNumber,
        completed_habits: existingMine.completed_habits,
        daily_note: note,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'tracker_id,user_id,day_number' }
    );

    if (error) setDbError(`Note save failed: ${error.message}`);
  };

  const handleStartDateChange = async (newDate: string) => {
    if (!activeTracker) return;
    setTrackers((prev) =>
      prev.map((t) => (t.id === activeTracker.id ? { ...t, start_date: newDate } : t))
    );
    const { error } = await supabase
      .from(TABLES.trackers)
      .update({ start_date: newDate })
      .eq('id', activeTracker.id);

    if (error) setDbError(`Date update failed: ${error.message}`);
  };

  const handleCreateTracker = async (newTracker: Omit<TrackerRecord, 'id' | 'user_id'>) => {
    if (!session?.user) return;
    setDbError(null);

    const { data, error } = await supabase
      .from(TABLES.trackers)
      .insert([{ ...newTracker, user_id: session.user.id }])
      .select('*')
      .single();

    if (error) {
      setDbError(error.message);
      return;
    }

    if (data) {
      localStorage.setItem(`seeded_${session.user.id}_${TABLES.trackers}`, 'true');
      const created = data as TrackerRecord;
      setTrackers((prev) => [...prev, created]);
      setActiveTrackerId(created.id);
      setTheme(created.theme_preset);
    }
  };

  const handleDeleteActiveTracker = async () => {
    if (!activeTracker || !session?.user) return;
    if (activeTracker.user_id !== session.user.id) {
      setDbError('Only the tracker creator can delete a shared collab tracker.');
      return;
    }
    const ok = window.confirm(
      `Delete "${activeTracker.title}" and all its 30-day checkmarks?`
    );
    if (!ok) return;

    const { error } = await supabase
      .from(TABLES.trackers)
      .delete()
      .eq('id', activeTracker.id);

    if (error) {
      setDbError(`Delete failed: ${error.message}`);
      return;
    }

    const remaining = trackers.filter((t) => t.id !== activeTracker.id);
    setTrackers(remaining);
    const next = remaining[0];
    setActiveTrackerId(next?.id ?? '');
    if (next) setTheme(next.theme_preset);
  };

  const handleExportJson = () => {
    if (!activeTracker) return;
    const blob = new Blob([JSON.stringify({ tracker: activeTracker, logs: allLogs }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTracker.title.toLowerCase().replace(/\s+/g, '-')}-30day.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const metrics = useMemo(
    () => computeTrackerMetrics(activeTracker, allLogs),
    [activeTracker, allLogs]
  );

  // Sync is_finished flag when a tracker reaches 30/30 completed days
  useEffect(() => {
    if (!activeTracker || !session?.user) return;
    const finished = metrics.daysCompleted === 30;
    if (Boolean(activeTracker.is_finished) !== finished && activeTracker.user_id === session.user.id) {
      supabase
        .from(TABLES.trackers)
        .update({ is_finished: finished })
        .eq('id', activeTracker.id)
        .then(() => {
          setTrackers((prev) =>
            prev.map((t) => (t.id === activeTracker.id ? { ...t, is_finished: finished } : t))
          );
        });
    }
  }, [activeTracker, metrics.daysCompleted, session?.user]);

  const unfinishedCount = useMemo(
    () => trackers.filter((t) => t.user_id === session?.user?.id && !t.is_finished).length,
    [trackers, session?.user?.id]
  );

  const collabCount = useMemo(
    () => trackers.filter((t) => t.is_collab).length,
    [trackers]
  );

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
      <CelebrationOverlay event={celebration} />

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
                {isDevDatabase ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-900">
                    DEV DB
                  </span>
                ) : (
                  <span
                    className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                    style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}
                  >
                    <Sparkles className="w-3 h-3" /> Cloud Synced
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500">{activeTracker?.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {trackers.length > 0 && (
              <>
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
                      {t.emoji} {t.title} {t.is_collab ? '🤝' : ''}
                    </option>
                  ))}
                </select>

                {/* Solo Tracker Edit Button */}
                {activeTracker && !activeTracker.is_collab && (
                  <button
                    type="button"
                    onClick={() => setShowEditModal(true)}
                    title="Edit tracker habits & deadlines"
                    className="p-2 rounded-xl border bg-white hover:bg-gray-50 text-gray-600 cursor-pointer"
                    style={{ borderColor: 'var(--border-soft)' }}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleDeleteActiveTracker}
                  title="Delete current tracker"
                  className="p-2 rounded-xl border bg-white hover:bg-red-50 text-gray-500 hover:text-red-600 cursor-pointer"
                  style={{ borderColor: 'var(--border-soft)' }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}

            {/* One-Tap Send Cheer Button in Buddy Collab Mode */}
            {activeTracker?.is_collab && (
              <button
                type="button"
                onClick={handleSendBuddyCheer}
                title="Send a live High-Five cheer popup to your buddy's screen"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-transform active:scale-95"
                style={{ backgroundColor: 'var(--mint-bg)', color: 'var(--mint-text)' }}
              >
                <HeartHandshake className="w-3.5 h-3.5" /> Send Cheer 🙌
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowCollabModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-extrabold bg-white hover:bg-gray-50 cursor-pointer"
              style={{ borderColor: 'var(--border-soft)', color: 'var(--primary)' }}
            >
              <Users className="w-3.5 h-3.5" /> Buddy Collab
            </button>

            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeKey)}
              className="px-3 py-2 rounded-xl border text-xs font-bold bg-white cursor-pointer"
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
            <h2 className="text-base font-extrabold text-gray-900">Your studio is clean and ready</h2>
            <p className="text-xs text-gray-500 mt-1 mb-5">
              Create a custom 30-day tracker, join a buddy collab, or load starter templates.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="px-4 py-2.5 rounded-2xl text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                + Create Custom Tracker
              </button>
              <button
                type="button"
                onClick={() => setShowCollabModal(true)}
                className="px-4 py-2.5 rounded-2xl text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}
              >
                🤝 Join Buddy Code
              </button>
            </div>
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
              strictLock={activeTracker.strict_lock}
              isCollab={activeTracker.is_collab}
              ownerName={activeTracker.owner_name}
              buddyName={activeTracker.buddy_name}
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
                  disabled={activeTracker.user_id !== session.user.id}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border bg-white font-bold text-gray-700"
                  style={{ borderColor: 'var(--border-soft)' }}
                />
              </div>
            </div>

            {activeTab === 'tracker' ? (
              <ChecklistGrid
                tracker={activeTracker}
                currentUserId={session.user.id}
                allLogs={allLogs}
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
          currentUserId={session.user.id}
          unfinishedCount={unfinishedCount}
          collabCount={collabCount}
          onClose={() => setShowNewModal(false)}
          onCreate={handleCreateTracker}
        />
      )}

      {showEditModal && activeTracker && !activeTracker.is_collab && (
        <EditTrackerModal
          tracker={activeTracker}
          onClose={() => setShowEditModal(false)}
          onSaved={(updated) => {
            setTrackers((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
            setTheme(updated.theme_preset);
          }}
        />
      )}

      {showCollabModal && (
        <BuddyCollabModal
          currentUserId={session.user.id}
          activeTracker={activeTracker}
          collabCount={collabCount}
          onClose={() => setShowCollabModal(false)}
          onTrackerUpdated={(updated) => {
            setTrackers((prev) => {
              const exists = prev.some((t) => t.id === updated.id);
              return exists
                ? prev.map((t) => (t.id === updated.id ? updated : t))
                : [...prev, updated];
            });
            setActiveTrackerId(updated.id);
          }}
        />
      )}
    </div>
  );
}

export default App;