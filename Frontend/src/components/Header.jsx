import React from 'react';
import {
  Cpu,
  Grid3X3,
  LayoutGrid,
  LogIn,
  LogOut,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'studio', label: 'Pixel Studio', icon: Grid3X3 },
  { id: 'devices', label: 'Devices & OTA', icon: Cpu },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Header({
  activeTab,
  onSelectTab,
  isDark,
  onToggleTheme,
  isSandbox,
  isOnline,
  isAuthenticated,
  hasDevice,
  onSignOut,
  onOpenAuth,
}) {
  const statusLabel = isSandbox
    ? 'Online · HTTPS Sync'
    : !hasDevice
      ? 'Awaiting Device'
      : isOnline
        ? 'Online · HTTPS Sync'
        : 'Offline · Idle';

  const statusClasses = isOnline || isSandbox
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30'
    : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/80 dark:text-slate-400 dark:border-slate-700';

  const dotClasses = isOnline || isSandbox
    ? 'bg-emerald-500 dark:bg-emerald-400'
    : 'bg-slate-400 dark:bg-slate-500';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-[#f4f3ee]/90 dark:bg-[#0b1120]/90 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3">
        {/* Desktop & Mobile Row 1 */}
        <div className="flex items-center justify-between gap-3">
          {/* Left: Brand mark + title + optional SANDBOX pill */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 via-sky-500 to-blue-600 flex items-center justify-center shrink-0 shadow-md shadow-sky-500/25"
              aria-hidden="true"
            >
              <div className="grid grid-cols-3 gap-[2.5px]">
                {Array.from({ length: 9 }).map((_, i) => (
                  <span
                    key={i}
                    className={`w-[5px] h-[5px] rounded-[1.5px] ${
                      i % 2 === 0 ? 'bg-white' : 'bg-sky-100/80'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[17px] font-bold tracking-tight text-slate-900 dark:text-white leading-tight truncate">
                  PixelPulse
                </span>
                {/* STRICT: Show amber SANDBOX pill ONLY in unauthenticated demo mode */}
                {isSandbox && (
                  <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded-full border border-amber-400/60 bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/40 shrink-0">
                    SANDBOX
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                ESP32-C3 · 8×8 WS2812B Companion
              </p>
            </div>
          </div>

          {/* Center (Desktop >= 640px): 4 Tabs */}
          <nav
            className="hidden sm:flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-slate-800"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0284c7] text-white shadow-sm shadow-sky-600/30'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="hidden md:inline">{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Theme toggle + Online HTTPS Sync pill + Auth action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 hover:bg-slate-100 dark:bg-[#111827] dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-amber-300 transition-colors cursor-pointer"
            >
              {isDark ? (
                <>
                  <Sun className="w-4 h-4 text-amber-300" />
                  <span className="hidden sm:inline text-slate-200">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-600" />
                  <span className="hidden sm:inline text-slate-700">Dark</span>
                </>
              )}
            </button>

            <div
              className={`hidden sm:flex items-center gap-2 px-3 py-2 rounded-full border text-xs font-medium whitespace-nowrap ${statusClasses}`}
            >
              <span className="relative flex h-2 w-2">
                {(isOnline || isSandbox) && (
                  <span
                    className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${dotClasses}`}
                  />
                )}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${dotClasses}`} />
              </span>
              {statusLabel}
            </div>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="hidden sm:inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 hover:bg-slate-100 dark:bg-[#111827] dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                title="Sign in with Google or GitHub"
                aria-label="Sign in"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 hover:bg-slate-100 dark:bg-[#111827] dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Sign In</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile (< 640px) Row 2: 4 icon-only tabs evenly spaced */}
        <nav
          className="grid sm:hidden grid-cols-4 gap-1 mt-3 p-1 rounded-xl bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-slate-800"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                title={label}
                aria-label={label}
                className={`flex items-center justify-center py-2.5 rounded-lg transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0284c7] text-white shadow-sm shadow-sky-600/30'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-5 h-5" />
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
