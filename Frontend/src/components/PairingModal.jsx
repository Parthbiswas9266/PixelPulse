import React, { useEffect, useState } from 'react';
import { Check, Clock, Copy, RefreshCw, Wifi, X } from 'lucide-react';
import { formatTimer } from '../utils/matrixPatterns';

export function PairingModal({ isOpen, onClose, onCreateCode, isSandbox, showToast }) {
  const [code, setCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  const issueNewCode = async () => {
    setLoading(true);
    setCopied(false);
    const result = await onCreateCode();
    setCode(result?.code || '');
    if (result?.code) {
      const left = result.expiresAt
        ? Math.floor((new Date(result.expiresAt).getTime() - Date.now()) / 1000)
        : 600;
      setSecondsLeft(Math.min(600, Math.max(0, left)));
    } else {
      setSecondsLeft(0);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    issueNewCode();
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || secondsLeft <= 0) return undefined;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, secondsLeft]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      showToast?.('Pairing code copied to clipboard');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast?.('Select the code manually to copy', 'warning');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pairing-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111827] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-500/15 text-[#0284c7] dark:text-sky-400 flex items-center justify-center">
              <Wifi className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="pairing-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Add New Device
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                10-minute one-time pairing code
              </p>
            </div>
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
          {/* Code box */}
          <div className="rounded-2xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/70 dark:bg-[#0b1120] p-5 text-center">
            <div className="text-[11px] uppercase tracking-widest font-semibold text-sky-600 dark:text-sky-400 mb-2">
              One-Time Pairing Code
            </div>
            <div className="font-mono text-3xl sm:text-4xl font-bold tracking-[0.18em] text-slate-900 dark:text-white py-1">
              {loading ? '····-····' : code || '----'}
            </div>
            <div className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span>
                {secondsLeft > 0
                  ? `Expires in ${formatTimer(secondsLeft)}`
                  : 'Code expired — regenerate below'}
              </span>
            </div>
          </div>

          {/* Copy / Regenerate actions */}
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!code || secondsLeft <= 0}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0284c7] hover:bg-sky-600 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy Code'}
            </button>
            <button
              type="button"
              onClick={issueNewCode}
              disabled={loading}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="Generate new code"
              aria-label="Generate new code"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Setup instructions */}
          <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1120] p-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <div className="font-semibold text-slate-900 dark:text-white">
              Captive Portal Pairing Steps
            </div>
            <ol className="list-decimal list-inside space-y-1">
              <li>
                Power on the ESP32-C3 (or hold <code className="font-mono text-sky-600 dark:text-sky-400">GPIO 2</code> for 5 s).
              </li>
              <li>
                Join the open Wi-Fi network{' '}
                <code className="font-mono text-sky-600 dark:text-sky-400">PixelPulse-Setup</code>.
              </li>
              <li>
                Open{' '}
                <code className="font-mono text-sky-600 dark:text-sky-400">http://192.168.4.1</code>, enter your 2.4 GHz Wi-Fi credentials and the code above.
              </li>
            </ol>
            {isSandbox && (
              <p className="pt-1 text-[11px] text-amber-600 dark:text-amber-400">
                Sandbox preview: sign in with Google or GitHub to persist codes in Supabase.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
