import { useState } from 'react';
import { Sparkles, Mail, Lock, ArrowRight, Heart } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { ThemeKey } from '../../types/tracker';

interface AuthCardProps {
  theme: ThemeKey;
  onThemeChange: (theme: ThemeKey) => void;
}

const THEME_DOTS: { key: ThemeKey; label: string; color: string }[] = [
  { key: 'berry', label: 'Berry', color: '#8B4A63' },
  { key: 'crimson', label: 'Royal Crimson', color: '#9B111E' },
  { key: 'burgundy', label: 'Imperial Burgundy', color: '#5E0B22' },
  { key: 'obsidian', label: 'Velvet Obsidian', color: '#141318' },
  { key: 'sky', label: 'Sky', color: '#4A7BB7' },
  { key: 'matcha', label: 'Matcha', color: '#4E7A5B' },
  { key: 'lavender', label: 'Lavender', color: '#6D599A' },
];

export function AuthCard({ theme, onThemeChange }: AuthCardProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'ok'; text: string } | null>(null);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setMessage({ type: 'error', text: error.message });
      } else {
        setMessage({
          type: 'ok',
          text: 'Account created! If email confirmation is off, you are signing in now — otherwise check your inbox ✨',
        });
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage({ type: 'error', text: error.message });
      }
    }
    setLoading(false);
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setMessage({ type: 'error', text: error.message });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Soft pastel decorative blobs */}
      <div
        className="absolute -top-24 -left-24 w-80 h-80 rounded-full opacity-40 blur-3xl pointer-events-none"
        style={{ backgroundColor: 'var(--sub)' }}
      />
      <div
        className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full opacity-40 blur-3xl pointer-events-none"
        style={{ backgroundColor: 'var(--sub)' }}
      />

      <div
        className="w-full max-w-md rounded-3xl bg-white/95 backdrop-blur-md shadow-xl p-8 border-2 relative z-10"
        style={{ borderColor: 'var(--border-soft)' }}
      >
        {/* Top Theme Pill Bar */}
        <div className="flex items-center justify-between mb-6">
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
            style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}
          >
            <Sparkles className="w-3.5 h-3.5" /> Bloomm
          </span>

          <div className="flex items-center gap-1.5 bg-gray-50 px-2.5 py-1 rounded-full border border-gray-100">
            {THEME_DOTS.map((t) => (
              <button
                key={t.key}
                type="button"
                title={t.label}
                onClick={() => onThemeChange(t.key)}
                className={`w-4 h-4 rounded-full transition-transform ${
                  theme === t.key ? 'scale-125 ring-2 ring-offset-1 ring-gray-300' : 'opacity-70 hover:opacity-100'
                }`}
                style={{ backgroundColor: t.color }}
              />
            ))}
          </div>
        </div>

        {/* Cute Welcome Header */}
        <div className="text-center mb-6">
          <div
            className="w-16 h-16 rounded-2xl mx-auto mb-3 flex items-center justify-center text-3xl shadow-sm"
            style={{ backgroundColor: 'var(--card-bg)', border: '1.5px solid var(--border-soft)' }}
          >
            🌸
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
            {isSignUp ? 'Create Your Habit Space' : 'Welcome Back, Glow-Getter'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {isSignUp
              ? 'Sync your 30-day checklists, streaks & playbooks everywhere'
              : 'Sign in to check off today’s routine and keep your streak alive'}
          </p>
        </div>

        {/* Google One-Tap Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full py-3 px-4 rounded-2xl border-2 font-semibold text-sm text-gray-700 bg-white hover:bg-gray-50 transition flex items-center justify-center gap-2.5 shadow-xs cursor-pointer"
          style={{ borderColor: 'var(--border-soft)' }}
        >
          <span className="text-base">G</span>
          Continue with Google
        </button>

        <div className="flex items-center gap-3 my-5">
          <div className="h-px flex-1 bg-gray-200" />
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">or with email</span>
          <div className="h-px flex-1 bg-gray-200" />
        </div>

        {/* Email + Password Form */}
        <form onSubmit={handleEmailAuth} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1 ml-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm border outline-none transition"
                style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-soft)' }}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1 ml-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm border outline-none transition"
                style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-soft)' }}
              />
            </div>
          </div>

          {message && (
            <div
              className="p-3 rounded-2xl text-xs font-semibold"
              style={{
                backgroundColor: message.type === 'ok' ? 'var(--mint-bg)' : '#FEE2E2',
                color: message.type === 'ok' ? 'var(--mint-text)' : '#991B1B',
              }}
            >
              {message.text}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl text-white font-bold text-sm shadow-md hover:opacity-95 transition flex items-center justify-center gap-2 cursor-pointer"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            {loading ? 'Please wait...' : isSignUp ? 'Create My Cute Tracker' : 'Enter My Studio'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Toggle Sign In / Sign Up */}
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setMessage(null);
            }}
            className="text-xs font-bold hover:underline cursor-pointer"
            style={{ color: 'var(--primary)' }}
          >
            {isSignUp ? 'Already have an account? Sign in here' : 'New here? Create a free account'}
          </button>
        </div>

        <p className="mt-5 text-[11px] text-center text-gray-400 flex items-center justify-center gap-1">
          Powered by Supabase Postgres <Heart className="w-3 h-3 text-pink-400 fill-pink-400" />
        </p>
      </div>
    </div>
  );
}