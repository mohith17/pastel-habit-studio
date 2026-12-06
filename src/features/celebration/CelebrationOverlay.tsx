import type { CSSProperties } from 'react';
import { Sparkles, Flame, Trophy, HeartHandshake } from 'lucide-react';

export interface CelebrationState {
  type: 'item' | 'day' | 'cheer';
  title: string;
  subtitle: string;
  isCollab?: boolean;
}

interface CelebrationOverlayProps {
  event: CelebrationState | null;
}

const CONFETTI_PIECES = Array.from({ length: 24 }, (_, i) => ({
  left: `${4 + ((i * 4.1) % 92)}%`,
  delay: `${(i % 6) * 0.12}s`,
  color: ['#FF6B9D', '#4A7BB7', '#34D399', '#FBBF24', '#A78BFA', '#FB7185'][i % 6],
  isCircle: i % 3 === 0,
}));

const SPARK_VECTORS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * 30 * Math.PI) / 180;
  const dist = i % 2 === 0 ? 115 : 85;
  return {
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist)}px`,
    color: ['#FBBF24', '#FF6B9D', '#38BDF8', '#34D399', '#C084FC', '#FB923C'][i % 6],
  };
});

export function CelebrationOverlay({ event }: CelebrationOverlayProps) {
  if (!event) return null;

  if (event.type === 'item' || event.type === 'cheer') {
    const isCheer = event.type === 'cheer';
    return (
      <div className="fixed bottom-6 right-6 z-50 animate-bounce pointer-events-none">
        <div
          className="px-5 py-3.5 rounded-2xl shadow-xl border-2 bg-white/95 backdrop-blur-md flex items-center gap-3"
          style={{ borderColor: 'var(--primary)' }}
        >
          <span
            className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
            style={{ backgroundColor: isCheer ? 'var(--mint-bg)' : 'var(--sub)' }}
          >
            {isCheer ? '🙌' : '✨'}
          </span>
          <div>
            <div className="text-xs font-extrabold" style={{ color: 'var(--primary)' }}>
              {event.title}
            </div>
            <div className="text-[11px] font-semibold text-gray-600">{event.subtitle}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none p-4 overflow-hidden">
      {/* Falling Pastel Confetti Shower */}
      {CONFETTI_PIECES.map((c, idx) => (
        <span
          key={`conf-${idx}`}
          style={{
            left: c.left,
            animationDelay: c.delay,
            backgroundColor: c.color,
          }}
          className={`fixed top-0 w-2.5 h-3.5 animate-confetti-piece ${
            c.isCircle ? 'rounded-full' : 'rounded-xs'
          }`}
        />
      ))}

      {/* Left Firecracker Burst */}
      <div className="fixed left-[18%] top-[28%]">
        {SPARK_VECTORS.map((s, idx) => (
          <span
            key={`fw-l-${idx}`}
            style={
              {
                '--tx': s.tx,
                '--ty': s.ty,
                backgroundColor: s.color,
                animationDelay: '0.08s',
              } as CSSProperties
            }
            className="absolute w-2.5 h-2.5 rounded-full animate-firework-spark shadow-sm"
          />
        ))}
      </div>

      {/* Right Firecracker Burst */}
      <div className="fixed right-[18%] top-[24%]">
        {SPARK_VECTORS.map((s, idx) => (
          <span
            key={`fw-r-${idx}`}
            style={
              {
                '--tx': s.tx,
                '--ty': s.ty,
                backgroundColor: s.color,
                animationDelay: '0.28s',
              } as CSSProperties
            }
            className="absolute w-2.5 h-2.5 rounded-full animate-firework-spark shadow-sm"
          />
        ))}
      </div>

      {/* Main Popup Card: Bounces 3 times, then fades out smoothly */}
      <div
        className="max-w-sm w-full rounded-3xl bg-white p-6 text-center shadow-2xl border-2 animate-celeb-card relative z-10"
        style={{ borderColor: 'var(--primary)' }}
      >
        <div
          className="w-16 h-16 rounded-2xl mx-auto mb-3 flex items-center justify-center text-3xl shadow-sm"
          style={{ backgroundColor: 'var(--mint-bg)' }}
        >
          {event.isCollab ? '🙌' : '🎆'}
        </div>
        <div
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold mb-2"
          style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}
        >
          <Sparkles className="w-3.5 h-3.5" />{' '}
          {event.isCollab ? 'DUO HIGH-FIVE • 100% COMPLETE' : '100% DAY COMPLETED'}
        </div>
        <h3 className="text-xl font-extrabold text-gray-900">{event.title}</h3>
        <p className="text-xs font-semibold text-gray-600 mt-1">{event.subtitle}</p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold">
          <span
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full"
            style={{ backgroundColor: 'var(--mint-bg)', color: 'var(--mint-text)' }}
          >
            <Flame className="w-3.5 h-3.5" /> {event.isCollab ? 'Joint Streak +1' : 'Streak +1'}
          </span>
          <span
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full"
            style={{ backgroundColor: 'var(--card-bg)', color: 'var(--primary)' }}
          >
            {event.isCollab ? (
              <>
                <HeartHandshake className="w-3.5 h-3.5" /> Team Victory!
              </>
            ) : (
              <>
                <Trophy className="w-3.5 h-3.5" /> Unstoppable!
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}