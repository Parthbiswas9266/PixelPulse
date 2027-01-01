import React, { useState } from 'react';
import { ArrowRight, Moon, ShieldCheck, Sun } from 'lucide-react';
import {
  getRememberMe,
  isSupabaseConfigured,
  setRememberMe,
  supabase,
} from '../lib/supabase';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-5 h-5 shrink-0 fill-current"
      aria-hidden="true"
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

export function AuthScreen({ isDark, onToggleTheme, onEnterSandbox, showToast }) {
  const [rememberMe, setRememberMeState] = useState(() => getRememberMe());
  const [busyProvider, setBusyProvider] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleRememberToggle = (checked) => {
    setRememberMeState(checked);
    setRememberMe(checked);
  };

  const handleOAuthLogin = async (provider) => {
    setErrorMsg('');
    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'Supabase environment variables (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) are not configured.'
      );
      return;
    }

    // Persist Remember Me preference right before initiating OAuth redirect
    setRememberMe(rememberMe);
    setBusyProvider(provider);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) {
        setErrorMsg(error.message);
        showToast?.(error.message, 'warning');
        setBusyProvider(null);
      }
    } catch (err) {
      const message = err?.message || 'Unable to start OAuth sign-in.';
      setErrorMsg(message);
      setBusyProvider(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f3ee] dark:bg-[#0b1120] text-slate-900 dark:text-white flex flex-col justify-center items-center px-4 py-10 relative">
      {/* Top-right theme toggle */}
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className="fixed top-4 right-4 flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111827] text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
      >
        {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-slate-600" />}
        <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
      </button>

      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111827] p-7 sm:p-8 shadow-xl shadow-slate-200/50 dark:shadow-black/40">
        {/* Brand */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-400 via-sky-500 to-blue-600 flex items-center justify-center shadow-lg shadow-sky-500/30 mb-4">
            <div className="grid grid-cols-3 gap-1">
              {Array.from({ length: 9 }).map((_, i) => (
                <span
                  key={i}
                  className={`w-[7px] h-[7px] rounded-[2px] ${
                    i % 2 === 0 ? 'bg-white' : 'bg-sky-100/80'
                  }`}
                />
              ))}
            </div>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">PixelPulse</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            ESP32-C3 · 8×8 WS2812B Companion
          </p>
        </div>

        {/* OAuth Buttons */}
        <div className="space-y-3">
          <button
            type="button"
            disabled={busyProvider !== null}
            onClick={() => handleOAuthLogin('google')}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-[#0b1120] dark:hover:bg-slate-800/80 text-sm font-semibold text-slate-900 dark:text-white transition-all cursor-pointer disabled:opacity-60"
          >
            <GoogleIcon />
            {busyProvider === 'google' ? 'Redirecting to Google...' : 'Continue with Google'}
          </button>

          <button
            type="button"
            disabled={busyProvider !== null}
            onClick={() => handleOAuthLogin('github')}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-[#0b1120] dark:hover:bg-slate-800/80 text-sm font-semibold text-slate-900 dark:text-white transition-all cursor-pointer disabled:opacity-60"
          >
            <GitHubIcon />
            {busyProvider === 'github' ? 'Redirecting to GitHub...' : 'Continue with GitHub'}
          </button>
        </div>

        {/* Remember Me Checkbox */}
        <label className="mt-5 flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#0b1120] border border-slate-200 dark:border-slate-800 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => handleRememberToggle(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-slate-300 dark:border-slate-600 accent-[#0284c7] cursor-pointer"
          />
          <div className="text-xs leading-relaxed">
            <div className="font-semibold text-slate-800 dark:text-slate-100">
              Remember me on this device
            </div>
            <div className="text-slate-500 dark:text-slate-400">
              {rememberMe
                ? 'Session saved in localStorage across browser restarts.'
                : 'Session saved in sessionStorage — closing this tab signs you out.'}
            </div>
          </div>
        </label>

        {errorMsg && (
          <div className="mt-4 p-3 rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Divider */}
        <div className="flex items-center gap-3 my-6">
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          <span className="text-[11px] uppercase tracking-wider font-medium text-slate-400 dark:text-slate-500">
            or explore
          </span>
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>

        {/* Sandbox Demo CTA */}
        <button
          type="button"
          onClick={onEnterSandbox}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0284c7] hover:bg-sky-600 text-white text-sm font-semibold shadow-sm shadow-sky-600/30 transition-all cursor-pointer"
        >
          <span>Try Interactive Sandbox</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Broker-free HTTPS sync · OAuth JWT + Row Level Security</span>
        </div>
      </div>
    </div>
  );
}
