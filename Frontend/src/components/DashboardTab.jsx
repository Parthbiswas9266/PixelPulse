import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MatrixDisplay } from './MatrixDisplay';
import {
  formatTimer,
  playChimePreview,
  renderCleanClockFrame,
  renderPomodoroFrame,
} from '../utils/matrixPatterns';

const TOP_LED_MODES = [
  { id: 'on', label: 'ON' },
  { id: 'heartbeat', label: 'Heartbeat' },
  { id: 'synced', label: 'Synced' },
  { id: 'off', label: 'OFF' },
];

const POMODORO_DEFAULT_SECONDS = 25 * 60;

export function DashboardTab({
  device,
  slots,
  diffuserOn,
  onToggleDiffuser,
  onUpdateDevice,
  onEditInStudio,
  showToast,
}) {
  const [now, setNow] = useState(() => new Date());
  const [pomoRemaining, setPomoRemaining] = useState(POMODORO_DEFAULT_SECONDS);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [animFrameIdx, setAnimFrameIdx] = useState(0);

  // Tick live IST clock every second when in clock mode
  useEffect(() => {
    if (device.activeMode !== 'clock') return undefined;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [device.activeMode]);

  // Pomodoro countdown timer
  useEffect(() => {
    if (!pomoRunning) return undefined;
    const id = window.setInterval(() => {
      setPomoRemaining((prev) => {
        if (prev <= 1) {
          setPomoRunning(false);
          if (device.soundEnabled) {
            playChimePreview(device.chimeStyle);
          }
          showToast('Pomodoro session complete!', 'success');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomoRunning, device.soundEnabled, device.chimeStyle, showToast]);

  const activeSlotObj = useMemo(
    () => slots.find((s) => s.id === device.activeSlot) || slots[0],
    [slots, device.activeSlot]
  );

  // Animate active saved slot at its configured FPS
  useEffect(() => {
    if (device.activeMode !== 'slot' || !activeSlotObj) return undefined;
    const frameCount = Math.max(1, activeSlotObj.frames.length);
    setAnimFrameIdx(0);
    if (frameCount === 1) return undefined;
    const intervalMs = Math.max(100, Math.round(1000 / Math.max(1, activeSlotObj.fps || 2)));
    const id = window.setInterval(() => {
      setAnimFrameIdx((idx) => (idx + 1) % frameCount);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [device.activeMode, activeSlotObj]);

  const previewPixels = useMemo(() => {
    if (device.activeMode === 'clock') {
      return renderCleanClockFrame(now, device.timeFormat24h);
    }
    if (device.activeMode === 'pomodoro') {
      return renderPomodoroFrame(pomoRemaining, POMODORO_DEFAULT_SECONDS, pomoRunning);
    }
    if (activeSlotObj && activeSlotObj.frames.length > 0) {
      return activeSlotObj.frames[animFrameIdx % activeSlotObj.frames.length];
    }
    return [];
  }, [
    device.activeMode,
    device.timeFormat24h,
    now,
    pomoRemaining,
    pomoRunning,
    activeSlotObj,
    animFrameIdx,
  ]);

  const modeCaption =
    device.activeMode === 'clock'
      ? `Clock Mode (IST UTC+5:30)`
      : device.activeMode === 'pomodoro'
        ? `Pomodoro Focus (${formatTimer(pomoRemaining)})`
        : `Slot ${activeSlotObj?.id || 1}: ${activeSlotObj?.name || 'Animation'}`;

  const sliderPercent = Math.round(((device.brightness - 10) / 90) * 100);

  const handleTestBuzzer = () => {
    if (!device.soundEnabled) {
      showToast('Buzzer is muted — enable Sound in Settings first.', 'warning');
      return;
    }
    playChimePreview(device.chimeStyle);
    onUpdateDevice(
      {},
      { buzzer_test_requested_at: new Date().toISOString() },
      `Playing "${device.chimeStyle}" on GPIO 4 buzzer`
    );
  };

  const pomoProgress =
    ((POMODORO_DEFAULT_SECONDS - pomoRemaining) / POMODORO_DEFAULT_SECONDS) * 100;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Card — Live Enclosure Preview (NO telemetry strip on Dashboard!) */}
      <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111827] p-5 sm:p-6 shadow-sm">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-tight">
              Live Enclosure Preview
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              80 × 80 × 40 mm Blue PLA · WS2812B 8×8
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleDiffuser}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
              diffuserOn
                ? 'border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {diffuserOn ? 'Diffuser: ON' : 'Raw Pixels'}
          </button>
        </div>

        {/* 8x8 Enclosure Simulation */}
        <div className="py-1">
          <MatrixDisplay
            pixels={previewPixels}
            diffuserOn={diffuserOn}
            brightness={device.brightness}
            sizeClass="w-full max-w-[300px] aspect-square"
          />
          <p className="text-center text-xs font-medium text-sky-600 dark:text-sky-400 mt-4">
            {modeCaption}
          </p>
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 mt-5 pt-5 space-y-5">
          {/* Global Brightness Slider (10%-100%) */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Global Brightness</span>
              </div>
              <span className="text-sm font-mono font-semibold text-sky-600 dark:text-sky-400">
                {device.brightness}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={1}
              value={device.brightness}
              onChange={(e) =>
                onUpdateDevice(
                  { brightness: Number(e.target.value) },
                  { brightness: Number(e.target.value) }
                )
              }
              aria-label="Global Brightness"
              className="pp-slider w-full"
              style={{
                background: `linear-gradient(to right, #0ea5e9 0%, #0ea5e9 ${sliderPercent}%, rgba(100,116,139,0.35) ${sliderPercent}%, rgba(100,116,139,0.35) 100%)`,
              }}
            />
          </div>

          {/* Top LED (GPIO 5) mode pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
              Top LED (GPIO 5):
            </span>
            {TOP_LED_MODES.map((mode) => {
              const active = device.topLedMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() =>
                    onUpdateDevice(
                      { topLedMode: mode.id },
                      { top_led_mode: mode.id },
                      `Top LED set to ${mode.label}`
                    )
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0284c7] border-[#0284c7] text-white shadow-sm shadow-sky-600/30'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-[#0b1120] dark:border-slate-700/80 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          {/* Test Buzzer Chime CTA */}
          <button
            type="button"
            onClick={handleTestBuzzer}
            className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
              device.soundEnabled
                ? 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:bg-slate-800 dark:text-slate-100'
                : 'border-slate-200 bg-slate-50/70 text-slate-400 dark:border-slate-800 dark:bg-[#0b1120] dark:text-slate-500'
            }`}
          >
            {device.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-sky-500 dark:text-sky-400" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            <span>{device.soundEnabled ? 'Test Buzzer Chime' : 'Buzzer Muted (Settings)'}</span>
          </button>
        </div>
      </section>

      {/* Right Card — Active Mode Switcher */}
      <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111827] p-5 sm:p-6 shadow-sm">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-tight">
            Active Mode Switcher
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Syncs bidirectionally with the top metallic push button (GPIO 2)
          </p>
        </div>

        {/* Built-in modes: Clock (IST) & Pomodoro */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-5">
          <button
            type="button"
            onClick={() =>
              onUpdateDevice(
                { activeMode: 'clock' },
                { active_mode: 'clock' },
                'Switched to Clock (IST) mode'
              )
            }
            className={`text-left flex items-center gap-3.5 p-4 rounded-xl border transition-all cursor-pointer ${
              device.activeMode === 'clock'
                ? 'border-[#0284c7] bg-sky-50/70 dark:bg-sky-500/10 ring-1 ring-[#0284c7]/40'
                : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-[#0b1120] dark:hover:border-slate-700'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                device.activeMode === 'clock'
                  ? 'bg-sky-500/20 text-sky-600 dark:text-sky-400'
                  : 'bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              <Clock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Clock (IST)
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                NTP-synced · {device.timeFormat24h ? '24h' : '12h'} format
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateDevice(
                { activeMode: 'pomodoro' },
                { active_mode: 'pomodoro' },
                'Switched to Pomodoro timer'
              )
            }
            className={`text-left flex items-center gap-3.5 p-4 rounded-xl border transition-all cursor-pointer ${
              device.activeMode === 'pomodoro'
                ? 'border-[#f43f5e] bg-rose-50/70 dark:bg-rose-500/10 ring-1 ring-[#f43f5e]/40'
                : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-[#0b1120] dark:hover:border-slate-700'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                device.activeMode === 'pomodoro'
                  ? 'bg-rose-500/20 text-[#e11d48] dark:text-[#f43f5e]'
                  : 'bg-rose-100/80 text-rose-500 dark:bg-rose-500/15 dark:text-rose-400'
              }`}
            >
              <Timer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Pomodoro
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {formatTimer(pomoRemaining)} remaining
              </div>
            </div>
          </button>
        </div>

        {/* Contextual Pomodoro Timer Controls when active */}
        {device.activeMode === 'pomodoro' && (
          <div className="mt-4 p-4 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/60 dark:bg-rose-500/5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-wider font-semibold text-[#e11d48] dark:text-[#f43f5e]">
                  Focus Session
                </div>
                <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white">
                  {formatTimer(pomoRemaining)}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPomoRunning((r) => !r)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#e11d48] hover:bg-rose-700 dark:bg-[#f43f5e] dark:hover:bg-rose-600 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  {pomoRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {pomoRunning ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPomoRunning(false);
                    setPomoRemaining(POMODORO_DEFAULT_SECONDS);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#fbfaf7] dark:bg-[#111827] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>
            </div>
            <div className="h-2 rounded-full bg-rose-200/70 dark:bg-rose-950/60 overflow-hidden">
              <div
                className="h-full bg-[#e11d48] dark:bg-[#f43f5e] transition-all duration-300"
                style={{ width: `${pomoProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Saved Animation Slots (1–5) */}
        <div className="mt-7">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Saved Animation Slots (1–5)
            </h3>
            <button
              type="button"
              onClick={onEditInStudio}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300 cursor-pointer"
            >
              <span>Edit in Studio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {slots.map((slot) => {
              const active =
                device.activeMode === 'slot' && Number(device.activeSlot) === slot.id;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() =>
                    onUpdateDevice(
                      { activeMode: 'slot', activeSlot: slot.id },
                      { active_mode: 'slot', active_slot: slot.id },
                      `Playing Slot ${slot.id}: ${slot.name}`
                    )
                  }
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'border-[#0284c7] bg-sky-50/70 dark:bg-sky-500/10 ring-1 ring-[#0284c7]/40'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-[#0b1120] dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Slot {slot.id}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white mt-1.5 truncate">
                    {slot.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {slot.frames.length} {slot.frames.length === 1 ? 'frame' : 'frames'} ·{' '}
                    {slot.fps} FPS
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
