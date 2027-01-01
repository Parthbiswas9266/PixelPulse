import React from 'react';
import {
  Activity,
  Clock,
  CloudDownload,
  Layers,
  Plus,
  ShieldCheck,
  Wifi,
  Zap,
} from 'lucide-react';
import { formatUptime } from '../utils/matrixPatterns';

export function DevicesOtaTab({
  device,
  otaProgress,
  onOpenPairing,
  onDeployOta,
}) {
  const signalQuality =
    device.rssi === null
      ? 'No signal'
      : device.rssi >= -65
        ? '2.4 GHz · Good'
        : device.rssi >= -75
          ? '2.4 GHz · Fair'
          : '2.4 GHz · Weak';

  const telemetryCards = [
    {
      label: 'STATUS',
      value: device.online ? 'Online' : device.id ? 'Offline' : 'Unpaired',
      sub:
        device.lastSeenSecondsAgo !== null
          ? `Polled ${device.lastSeenSecondsAgo}s ago`
          : 'Waiting for heartbeat',
      icon: Activity,
      accent: device.online
        ? 'text-emerald-500 dark:text-emerald-400'
        : 'text-slate-400',
    },
    {
      label: 'WI-FI RSSI',
      value: device.rssi !== null ? `${device.rssi} dBm` : '—',
      sub: signalQuality,
      icon: Wifi,
      accent: 'text-sky-500 dark:text-sky-400',
    },
    {
      label: 'UPTIME',
      value: formatUptime(device.uptimeSeconds),
      sub: device.online ? 'No brownouts' : 'Awaiting boot',
      icon: Clock,
      accent: 'text-indigo-500 dark:text-indigo-400',
    },
    {
      label: 'FREE HEAP',
      value: device.freeHeapKb !== null ? `${device.freeHeapKb} KB` : '—',
      sub: 'ESP32-C3 SRAM',
      icon: Zap,
      accent: 'text-cyan-500 dark:text-cyan-400',
    },
    {
      label: 'OTA SLOT',
      value: device.otaSlot || '—',
      sub: device.otaSlot !== '—' ? '1920 KB active' : 'Dual-slot A/B',
      icon: Layers,
      accent: 'text-purple-500 dark:text-purple-400',
    },
    {
      label: 'FIRMWARE',
      value: device.fwVersion || '—',
      sub: 'Dual-Slot A/B',
      icon: ShieldCheck,
      accent: 'text-sky-500 dark:text-sky-400',
    },
  ];

  const isDeploying = otaProgress !== null;
  const upToDate = device.fwVersion !== '—' && device.fwVersion === device.latestVersion;

  return (
    <div className="space-y-6">
      {/* Telemetry Strip (6 Cards) — EXCLUSIVELY on Devices & OTA tab */}
      <section
        className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5"
        aria-label="Device telemetry"
      >
        {telemetryCards.map(({ label, value, sub, icon: Icon, accent }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111827] p-4 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {label}
              </span>
              <Icon className={`w-4 h-4 shrink-0 ${accent}`} />
            </div>
            <div className="text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
              {value}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
              {sub}
            </div>
          </div>
        ))}
      </section>

      {/* Header + Pairing CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Devices & Firmware OTA
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            OAuth device pairing & Cloud Pull OTA updates
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPairing}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0284c7] hover:bg-sky-600 text-white text-sm font-semibold shadow-sm shadow-sky-600/30 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Device</span>
        </button>
      </div>

      {/* Cloud Pull OTA Card */}
      <section className="max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111827] p-5 sm:p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-1.5">
          <CloudDownload className="w-5 h-5 text-sky-500 dark:text-sky-400" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Cloud Pull OTA
          </h3>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
          Pulls signed <code className="font-mono">.ino.bin</code> directly from Supabase Storage into the inactive slot.
        </p>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1120] p-4 space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Running Firmware</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {device.fwVersion}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Latest Available</span>
            <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
              {device.latestVersion}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Binary Size</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {device.binarySize}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        {isDeploying && (
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-sky-600 dark:text-sky-400 font-medium">
                Flashing inactive partition ({device.otaSlot === 'app0' ? 'app1' : 'app0'})...
              </span>
              <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                {otaProgress}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-[#0284c7] transition-all duration-300"
                style={{ width: `${otaProgress}%` }}
              />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onDeployOta}
          disabled={isDeploying || upToDate}
          className="mt-5 w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0284c7] hover:bg-sky-600 text-white text-sm font-semibold shadow-sm shadow-sky-600/30 transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
        >
          {isDeploying
            ? `Deploying OTA (${otaProgress}%)`
            : upToDate
              ? 'Firmware Up to Date'
              : 'Deploy OTA Update'}
        </button>
      </section>
    </div>
  );
}
