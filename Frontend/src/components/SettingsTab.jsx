import React from 'react';
import { AlertTriangle, LogIn, LogOut, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import { CHIME_STYLES } from '../utils/matrixPatterns';
import { getRememberMe } from '../lib/supabase';

export function SettingsTab({
  device,
  session,
  isSandbox,
  onUpdateDevice,
  onOpenFactoryReset,
  onSignOut,
  onOpenAuth,
}) {
  const is24h = device.timeFormat24h;
  const rememberMeActive = getRememberMe();

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <h2 className="text-center text-xl font-bold tracking-tight text-slate-900 dark:text-white">
        Device & App Settings
      </h2>

      {/* CLOCK & DISPLAY */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111827] p-5 sm:p-6 shadow-sm space-y-6">
        <div className="text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Clock & Display
        </div>

        <div className="flex flex-col items-center text-center gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Timezone
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              NTP-synced automatically on boot
            </p>
          </div>
          <span className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1120] text-xs font-semibold text-[#0284c7] dark:text-sky-400">
            IST (UTC +05:30)
          </span>
        </div>

        <div className="flex flex-col items-center text-center gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Time Format
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Choose how time is displayed on the matrix
            </p>
          </div>

          {/* Two-sided toggle: 12 Hours left, 24 Hours right */}
          <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1120] w-fit">
            <button
              type="button"
              onClick={() =>
                onUpdateDevice(
                  { timeFormat24h: false },
                  { time_format_24h: false },
                  'Clock format set to 12 Hours'
                )
              }
              className={`text-xs font-semibold cursor-pointer transition-colors ${
                !is24h
                  ? 'text-[#0284c7] dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              12 Hours
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={is24h}
              aria-label="Toggle 12-hour or 24-hour clock format"
              onClick={() =>
                onUpdateDevice(
                  { timeFormat24h: !is24h },
                  { time_format_24h: !is24h },
                  `Clock format set to ${!is24h ? '24 Hours' : '12 Hours'}`
                )
              }
              className="relative w-12 h-6 rounded-full bg-[#0284c7] transition-colors cursor-pointer shrink-0 p-0.5"
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
                  is24h ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateDevice(
                  { timeFormat24h: true },
                  { time_format_24h: true },
                  'Clock format set to 24 Hours'
                )
              }
              className={`text-xs font-semibold cursor-pointer transition-colors ${
                is24h
                  ? 'text-[#0284c7] dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              24 Hours
            </button>
          </div>
        </div>
      </section>

      {/* SOUND & BUZZER (GPIO 4) */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111827] p-5 sm:p-6 shadow-sm space-y-5">
        <div className="text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Sound & Buzzer (GPIO 4)
        </div>

        <div className="flex flex-col items-center text-center gap-4">
          <div className="flex flex-col items-center text-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                device.soundEnabled
                  ? 'bg-sky-100 text-[#0284c7] dark:bg-sky-500/15 dark:text-sky-400'
                  : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
              }`}
            >
              {device.soundEnabled ? (
                <Volume2 className="w-5 h-5" />
              ) : (
                <VolumeX className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {device.soundEnabled ? 'Sound Enabled' : 'Sound Muted'}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Turns the physical GPIO 4 buzzer {device.soundEnabled ? 'ON' : 'OFF'} for chimes and alerts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateDevice(
                { soundEnabled: !device.soundEnabled },
                { sound_enabled: !device.soundEnabled },
                device.soundEnabled ? 'Buzzer sound disabled' : 'Buzzer sound enabled'
              )
            }
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 w-fit ${
              device.soundEnabled
                ? 'bg-[#0284c7] hover:bg-sky-600 text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1120] text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {device.soundEnabled ? 'Disable Sound' : 'Enable Sound'}
          </button>
        </div>

        <div className="flex flex-col items-center text-center gap-3 pt-1">
          <label
            htmlFor="chime-style-select"
            className="text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Chime Style
          </label>
          <select
            id="chime-style-select"
            value={device.chimeStyle}
            disabled={!device.soundEnabled}
            onChange={(e) =>
              onUpdateDevice(
                { chimeStyle: e.target.value },
                { chime_style: e.target.value },
                `Chime style set to ${e.target.value}`
              )
            }
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1120] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {CHIME_STYLES.map((style) => (
              <option key={style} value={style}>
                {style}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* FACTORY RESET THE DEVICE */}
      <section className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-[#fbfaf7] dark:bg-[#111827] p-5 sm:p-6 shadow-sm flex flex-col items-center text-center gap-4">
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-500/15 text-[#e11d48] dark:text-[#f43f5e] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Factory Reset the Device
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Erases Wi-Fi credentials & pairing secret, returning ESP32-C3 to setup AP mode.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenFactoryReset}
          className="px-4 py-2.5 rounded-xl bg-[#e11d48] hover:bg-rose-700 dark:bg-[#f43f5e] dark:hover:bg-rose-600 text-white text-xs font-semibold shadow-sm shadow-rose-600/25 transition-colors cursor-pointer shrink-0 w-fit"
        >
          Factory Reset the Device
        </button>
      </section>

      {/* ACCOUNT & SESSION */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111827] p-5 sm:p-6 shadow-sm flex flex-col items-center text-center gap-4">
        <div className="flex flex-col items-center text-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-emerald-500 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {session ? session.user?.email || 'Authenticated User' : 'Sandbox Demo Mode'}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {session
                ? `Session persistence: ${rememberMeActive ? 'Remember Me (localStorage)' : 'Tab only (sessionStorage)'}`
                : 'Sign in with Google or GitHub to sync with real hardware.'}
            </p>
          </div>
        </div>

        {session && !isSandbox ? (
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-[#0b1120] dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0 w-fit"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0284c7] hover:bg-sky-600 text-white text-xs font-semibold cursor-pointer shrink-0 w-fit"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In
          </button>
        )}
      </section>
    </div>
  );
}
