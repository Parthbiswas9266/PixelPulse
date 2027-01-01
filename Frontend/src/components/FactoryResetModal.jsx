import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export function FactoryResetModal({ isOpen, onClose, onConfirm }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111827] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-500/15 text-[#e11d48] dark:text-[#f43f5e] flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <h2
              id="reset-modal-title"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Factory Reset the Device
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            This will permanently erase stored <strong className="text-slate-900 dark:text-white">Wi-Fi credentials</strong> and the{' '}
            <strong className="text-slate-900 dark:text-white">device pairing secret</strong> from the ESP32-C3 NVS partition. The device will reboot into the open{' '}
            <code className="font-mono text-rose-600 dark:text-rose-400">PixelPulse-Setup</code> AP mode.
          </p>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className="px-4 py-2.5 rounded-xl bg-[#e11d48] hover:bg-rose-700 dark:bg-[#f43f5e] dark:hover:bg-rose-600 text-white text-sm font-semibold shadow-sm shadow-rose-600/25 transition-colors cursor-pointer"
            >
              Confirm & Erase Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
