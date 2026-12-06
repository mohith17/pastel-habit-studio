import { useState } from 'react';
import { X, Users, Copy, Check, UserPlus, Plus, Trash2, Clock } from 'lucide-react';
import type { HabitColumn, TrackerRecord, Weekday } from '../../types/tracker';
import { BUDDY_COLORS, LIMITS } from '../../data/presets';
import { supabase, isDevDatabase } from '../../lib/supabase';

interface BuddyCollabModalProps {
  currentUserId: string;
  activeTracker?: TrackerRecord;
  collabCount: number;
  onClose: () => void;
  onTrackerUpdated: (updated: TrackerRecord) => void;
}

const ALL_WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function BuddyCollabModal({
  currentUserId,
  activeTracker,
  collabCount,
  onClose,
  onTrackerUpdated,
}: BuddyCollabModalProps) {
  const isCurrentCollab = Boolean(activeTracker?.is_collab);
  const [tab, setTab] = useState<'manage' | 'join'>(isCurrentCollab ? 'manage' : 'join');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  // Join form state
  const [inviteInput, setInviteInput] = useState('');
  const [joinName, setJoinName] = useState('');
  const [joinColor, setJoinColor] = useState(BUDDY_COLORS[1].hex);

  // Manage my habits in active collab
  const amOwner = activeTracker?.user_id === currentUserId;
  const [myName, setMyName] = useState(
    amOwner ? activeTracker?.owner_name || 'Host' : activeTracker?.buddy_name || 'Buddy'
  );
  const [myColor, setMyColor] = useState(
    amOwner
      ? activeTracker?.owner_color || BUDDY_COLORS[0].hex
      : activeTracker?.buddy_color || BUDDY_COLORS[1].hex
  );

  const initialMyHabits = (activeTracker?.habits ?? []).filter(
    (h) => (h.ownerId || activeTracker?.user_id) === currentUserId
  );
  const otherHabitsCount = (activeTracker?.habits ?? []).length - initialMyHabits.length;

  const [myHabits, setMyHabits] = useState<HabitColumn[]>(
    initialMyHabits.length > 0
      ? initialMyHabits
      : [
          {
            id: `h_${Date.now()}`,
            label: 'My Daily Goal 1',
            emoji: '🌟',
            activeDays: [...ALL_WEEKDAYS],
            offLabel: 'Rest',
            ownerId: currentUserId,
          },
        ]
  );

  const copyCode = () => {
    if (!activeTracker?.invite_code) return;
    navigator.clipboard.writeText(activeTracker.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleJoinCollab = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setOkMsg(null);
    if (collabCount >= LIMITS.MAX_COLLABS_PER_USER) {
      setErrorMsg(`You have reached the maximum of ${LIMITS.MAX_COLLABS_PER_USER} shared checklists.`);
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc('join_buddy_collab', {
      p_invite_code: inviteInput.trim(),
      p_buddy_name: joinName.trim() || 'Buddy',
      p_buddy_color: joinColor,
      p_is_dev: isDevDatabase,
    });
    setBusy(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    if (data) {
      onTrackerUpdated(data as TrackerRecord);
      setOkMsg('Joined! Switch to "My Collab Items" to add your habits & color.');
      setTab('manage');
    }
  };

  const handleSaveMyCollabHabits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTracker) return;
    setErrorMsg(null);
    setOkMsg(null);

    if (otherHabitsCount + myHabits.length > LIMITS.MAX_HABITS_PER_TRACKER) {
      setErrorMsg(`Combined habits cannot exceed ${LIMITS.MAX_HABITS_PER_TRACKER} items.`);
      return;
    }

    setBusy(true);
    const prepared = myHabits.map((h) => ({
      ...h,
      cutoffTime: h.cutoffTime || undefined,
      ownerId: currentUserId,
      ownerColor: myColor,
    }));

    const { data, error } = await supabase.rpc('save_buddy_habits', {
      p_tracker_id: activeTracker.id,
      p_my_habits: prepared,
      p_my_name: myName.trim() || 'Buddy',
      p_my_color: myColor,
      p_is_dev: isDevDatabase,
    });
    setBusy(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    if (data) {
      onTrackerUpdated(data as TrackerRecord);
      setOkMsg('Saved your collab items & pastel color!');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border-2"
        style={{ borderColor: 'var(--border-soft)' }}
      >
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5" style={{ color: 'var(--primary)' }} />
            <h2 className="text-lg font-extrabold text-gray-900">Buddy Collab Hub (Max 2)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="flex gap-2 mt-4">
          {isCurrentCollab && (
            <button
              type="button"
              onClick={() => setTab('manage')}
              className="px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
              style={{
                backgroundColor: tab === 'manage' ? 'var(--primary)' : 'var(--card-bg)',
                color: tab === 'manage' ? '#FFFFFF' : '#4B5563',
              }}
            >
              🎨 My Collab Items & Invite Code
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('join')}
            className="px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer inline-flex items-center gap-1"
            style={{
              backgroundColor: tab === 'join' ? 'var(--primary)' : 'var(--card-bg)',
              color: tab === 'join' ? '#FFFFFF' : '#4B5563',
            }}
          >
            <UserPlus className="w-3.5 h-3.5" /> Join a Buddy's Code ({collabCount}/
            {LIMITS.MAX_COLLABS_PER_USER})
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 p-3 rounded-2xl bg-red-50 border border-red-200 text-xs font-bold text-red-800">
            ⚠️ {errorMsg}
          </div>
        )}
        {okMsg && (
          <div
            className="mt-4 p-3 rounded-2xl text-xs font-bold"
            style={{ backgroundColor: 'var(--mint-bg)', color: 'var(--mint-text)' }}
          >
            ✅ {okMsg}
          </div>
        )}

        {tab === 'join' ? (
          <form onSubmit={handleJoinCollab} className="space-y-4 mt-4">
            <p className="text-xs text-gray-600">
              Ask your buddy to create a tracker with <b>Buddy Collab Mode</b> enabled and send
              you their 6-character code.
            </p>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">
                6-Character Invite Code
              </label>
              <input
                type="text"
                required
                maxLength={6}
                placeholder="e.g. GLOW42"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                className="w-full px-4 py-2.5 rounded-xl border text-sm font-extrabold tracking-widest uppercase"
                style={{ borderColor: 'var(--border-soft)' }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">Your Display Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Karna"
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border text-xs font-bold"
                  style={{ borderColor: 'var(--border-soft)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Choose Your Pastel Color
                </label>
                <div className="flex items-center gap-2 pt-1.5">
                  {BUDDY_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setJoinColor(c.hex)}
                      className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                        joinColor === c.hex ? 'scale-125 ring-2 ring-offset-1 ring-gray-400' : ''
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-2xl text-xs font-extrabold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              {busy ? 'Joining...' : 'Join Buddy Collab'}
            </button>
          </form>
        ) : (
          activeTracker && (
            <form onSubmit={handleSaveMyCollabHabits} className="space-y-4 mt-4">
              {/* Shareable Invite Code Box */}
              <div
                className="p-4 rounded-2xl border flex items-center justify-between gap-3"
                style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-soft)' }}
              >
                <div>
                  <div className="text-[11px] font-bold uppercase text-gray-500">
                    Buddy Invite Code (Max 2 People)
                  </div>
                  <div
                    className="text-xl font-extrabold tracking-widest"
                    style={{ color: 'var(--primary)' }}
                  >
                    {activeTracker.invite_code}
                  </div>
                  <div className="text-[11px] text-gray-500 mt-0.5">
                    Partner:{' '}
                    <b>
                      {activeTracker.buddy_id
                        ? activeTracker.buddy_name || 'Connected!'
                        : 'Waiting for buddy to join...'}
                    </b>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={copyCode}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Code'}
                </button>
              </div>

              {/* My Name & Color */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-600">My Name:</span>
                  <input
                    type="text"
                    value={myName}
                    onChange={(e) => setMyName(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border text-xs font-bold w-32"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-gray-600 mr-1">My Color:</span>
                  {BUDDY_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setMyColor(c.hex)}
                      className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                        myColor === c.hex ? 'scale-125 ring-2 ring-offset-1 ring-gray-400' : ''
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              {/* My Habits Editor */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-gray-700">
                    My Columns ({myHabits.length} • Total Combined:{' '}
                    {otherHabitsCount + myHabits.length}/{LIMITS.MAX_HABITS_PER_TRACKER})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setMyHabits((prev) => [
                        ...prev,
                        {
                          id: `h_${Date.now()}`,
                          label: 'My Habit',
                          emoji: '✨',
                          activeDays: [...ALL_WEEKDAYS],
                          offLabel: 'Rest',
                          ownerId: currentUserId,
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold cursor-pointer"
                    style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add My Item
                  </button>
                </div>

                {myHabits.map((h, idx) => (
                  <div
                    key={h.id}
                    className="p-3 rounded-2xl border space-y-2"
                    style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-soft)' }}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={h.emoji}
                        onChange={(e) =>
                          setMyHabits((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, emoji: e.target.value } : it))
                          )
                        }
                        className="w-10 px-2 py-1 rounded-lg border bg-white text-center text-sm"
                      />
                      <input
                        type="text"
                        value={h.label}
                        onChange={(e) =>
                          setMyHabits((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it))
                          )
                        }
                        className="flex-1 px-3 py-1 rounded-lg border bg-white text-xs font-bold"
                      />
                      <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border bg-white">
                        <Clock className="w-3 h-3 text-gray-400" />
                        <input
                          type="time"
                          value={h.cutoffTime ?? ''}
                          onChange={(e) =>
                            setMyHabits((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, cutoffTime: e.target.value } : it
                              )
                            )
                          }
                          className="text-[11px]"
                        />
                      </div>
                      {myHabits.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setMyHabits((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1 text-red-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {ALL_WEEKDAYS.map((day) => {
                        const active = h.activeDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() =>
                              setMyHabits((prev) =>
                                prev.map((it, i) => {
                                  if (i !== idx) return it;
                                  const exists = it.activeDays.includes(day);
                                  return {
                                    ...it,
                                    activeDays: exists
                                      ? it.activeDays.filter((d) => d !== day)
                                      : [...it.activeDays, day],
                                  };
                                })
                              )
                            }
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer"
                            style={{
                              backgroundColor: active ? myColor : '#FFFFFF',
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

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-2xl text-xs font-extrabold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                {busy ? 'Updating...' : 'Save My Collab Items & Color'}
              </button>
            </form>
          )
        )}
      </div>
    </div>
  );
}