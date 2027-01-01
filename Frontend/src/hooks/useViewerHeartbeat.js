import { useEffect } from 'react';
import { supabase } from '../lib/supabase';

const HEARTBEAT_INTERVAL_MS = 60_000;
const ACTIVE_WINDOW_MS = 2 * 60 * 1000;

/**
 * Simplified Adaptive Polling Heartbeat (3 s active / 2 min idle, no night mode):
 * - When the app is open and visible (`document.visibilityState === 'visible'`),
 *   periodically updates `devices.viewer_active_until = NOW() + 2 minutes` in Supabase
 *   so the ESP32-C3 polls every 3 seconds.
 * - When the tab is hidden or closed, stops updating it so the ESP32 falls back
 *   to 2-minute idle polling.
 */
export function useViewerHeartbeat({ enabled, deviceId }) {
  useEffect(() => {
    if (!enabled || !deviceId || !supabase) {
      return undefined;
    }

    let intervalId = null;
    let cancelled = false;

    const sendHeartbeat = async () => {
      if (cancelled || document.visibilityState !== 'visible') return;
      const activeUntil = new Date(Date.now() + ACTIVE_WINDOW_MS).toISOString();
      try {
        await supabase
          .from('devices')
          .update({ viewer_active_until: activeUntil })
          .eq('id', deviceId);
      } catch {
        // Silently ignore transient network or unprovisioned schema errors.
      }
    };

    const startLoop = () => {
      if (intervalId !== null) return;
      sendHeartbeat();
      intervalId = window.setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);
    };

    const stopLoop = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        startLoop();
      } else {
        stopLoop();
      }
    };

    if (document.visibilityState === 'visible') {
      startLoop();
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      stopLoop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, deviceId]);
}
