import { ShieldCheck, Users } from 'lucide-react';

interface TrackerDashboardProps {
  currentStreak: number;
  bestStreak: number;
  daysCompleted: number;
  weeklyCounts: [number, number, number, number];
  adherencePct: number;
  strictLock: boolean;
  isCollab: boolean;
  ownerName?: string;
  buddyName?: string;
}

export function TrackerDashboard({
  currentStreak,
  bestStreak,
  daysCompleted,
  weeklyCounts,
  adherencePct,
  strictLock,
  isCollab,
  ownerName,
  buddyName,
}: TrackerDashboardProps) {
  const getPhaseBadge = (pct: number) => {
    if (pct >= 85) return '👑 Phase 4: Peak Radiance';
    if (pct >= 60) return '💎 Phase 3: Refinement';
    if (pct >= 30) return '✨ Phase 2: Clarification';
    return '🌱 Phase 1: Habit Building';
  };

  return (
    <div className="space-y-3 mb-6">
      {/* Mode Status Pills */}
      {(strictLock || isCollab) && (
        <div className="flex flex-wrap items-center gap-2">
          {strictLock && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-rose-50 text-rose-800 border border-rose-200">
              <ShieldCheck className="w-3.5 h-3.5" /> Strict Deadline Lock ON — Missed days & cutoffs auto-lock ❌
            </span>
          )}
          {isCollab && (
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border"
              style={{
                backgroundColor: 'var(--sub)',
                color: 'var(--sub-text)',
                borderColor: 'var(--border-soft)',
              }}
            >
              <Users className="w-3.5 h-3.5" /> Duo Collab: {ownerName || 'Host'} +{' '}
              {buddyName || 'Waiting for Buddy...'} (Joint Streak Mode)
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          className="rounded-2xl p-4 border shadow-xs"
          style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-soft)' }}
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-500">
            <span>{isCollab ? 'Joint Streak' : 'Current Streak'}</span>
            <span className="text-lg">🔥</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold" style={{ color: 'var(--primary)' }}>
              {currentStreak}
            </span>
            <span className="text-xs font-semibold text-gray-500">
              {currentStreak === 1 ? 'Day' : 'Days'} unbroken
            </span>
          </div>
          <p className="mt-2 text-[11px] text-gray-500">
            {isCollab
              ? 'Counts only when BOTH buddies complete today'
              : 'Scheduled rest days never break your streak'}
          </p>
        </div>

        <div
          className="rounded-2xl p-4 border shadow-xs"
          style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-soft)' }}
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-500">
            <span>Personal Record</span>
            <span className="text-lg">🏆</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold" style={{ color: 'var(--primary)' }}>
              {bestStreak}
            </span>
            <span className="text-xs font-semibold text-gray-500">
              {bestStreak === 1 ? 'Day' : 'Days'} best run
            </span>
          </div>
          <p className="mt-2 text-[11px] text-gray-500">Longest consecutive 100% streak this cycle</p>
        </div>

        <div
          className="rounded-2xl p-4 border shadow-xs"
          style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-soft)' }}
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-500">
            <span>Days Completed</span>
            <span className="text-lg">🎯</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold" style={{ color: 'var(--primary)' }}>
              {daysCompleted}
            </span>
            <span className="text-sm font-bold text-gray-500">/ 30 Days</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {[
              `W1: ${weeklyCounts[0]}/7`,
              `W2: ${weeklyCounts[1]}/7`,
              `W3: ${weeklyCounts[2]}/7`,
              `W4+: ${weeklyCounts[3]}/9`,
            ].map((pill) => (
              <span
                key={pill}
                className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}
              >
                {pill}
              </span>
            ))}
          </div>
        </div>

        <div
          className="rounded-2xl p-4 border shadow-xs"
          style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-soft)' }}
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-500">
            <span>Overall Adherence</span>
            <span className="text-lg">✨</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold" style={{ color: 'var(--primary)' }}>
              {adherencePct.toFixed(1)}%
            </span>
          </div>
          <div className="mt-2">
            <span
              className="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold"
              style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}
            >
              {getPhaseBadge(adherencePct)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}