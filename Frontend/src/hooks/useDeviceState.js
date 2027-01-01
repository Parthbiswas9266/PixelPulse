import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  DEFAULT_SLOTS,
  cloneFrame,
  decodeHex384ToFrame,
  encodeFrameToHex384,
  generatePairingCodeString,
  generateSandboxAnimation,
} from '../utils/matrixPatterns';

const POLL_INTERVAL_MS = 3000;
const LATEST_OTA_VERSION = 'v3.2.0-beta';
const LATEST_OTA_SIZE = '1.28 MB';

function cloneDefaultSlots() {
  return DEFAULT_SLOTS.map((slot) => ({
    ...slot,
    frames: slot.frames.map(cloneFrame),
  }));
}

function createInitialSandboxDevice() {
  return {
    id: 'sandbox-esp32-c3',
    name: 'PixelPulse Desk Unit',
    online: true,
    lastSeenSecondsAgo: 2,
    rssi: -61,
    uptimeSeconds: 4 * 86400 + 12 * 3600,
    freeHeapKb: 215,
    otaSlot: 'app0',
    fwVersion: 'v3.1.0',
    latestVersion: LATEST_OTA_VERSION,
    binarySize: LATEST_OTA_SIZE,
    activeMode: 'clock', // 'clock' | 'pomodoro' | 'slot'
    activeSlot: 1,
    brightness: 80,
    topLedMode: 'synced', // 'on' | 'heartbeat' | 'synced' | 'off'
    timeFormat24h: true,
    soundEnabled: true,
    chimeStyle: 'Soft Double Beep',
  };
}

function createUnpairedDeviceState() {
  return {
    id: null,
    name: 'Unpaired Device',
    online: false,
    lastSeenSecondsAgo: null,
    rssi: null,
    uptimeSeconds: null,
    freeHeapKb: null,
    otaSlot: '—',
    fwVersion: '—',
    latestVersion: LATEST_OTA_VERSION,
    binarySize: LATEST_OTA_SIZE,
    activeMode: 'clock',
    activeSlot: 1,
    brightness: 80,
    topLedMode: 'synced',
    timeFormat24h: true,
    soundEnabled: true,
    chimeStyle: 'Soft Double Beep',
  };
}

function mapRowToDevice(row) {
  const lastSeenMs = row.last_seen_at ? new Date(row.last_seen_at).getTime() : 0;
  const ageSec = lastSeenMs
    ? Math.max(0, Math.floor((Date.now() - lastSeenMs) / 1000))
    : null;
  const isOnline = ageSec !== null && ageSec < 15;

  return {
    id: row.id,
    name: row.name || 'PixelPulse Device',
    online: isOnline,
    lastSeenSecondsAgo: ageSec,
    rssi: row.rssi ?? null,
    uptimeSeconds: row.uptime_seconds ?? row.uptime ?? null,
    freeHeapKb:
      row.free_heap_kb ??
      (typeof row.free_heap === 'number' ? Math.round(row.free_heap / 1024) : null),
    otaSlot: row.active_ota_slot || row.ota_slot || 'app0',
    fwVersion: row.fw_version || row.firmware_version || 'v3.1.0',
    latestVersion: row.latest_fw_version || LATEST_OTA_VERSION,
    binarySize: row.ota_binary_size || LATEST_OTA_SIZE,
    activeMode: row.active_mode || 'clock',
    activeSlot: Number(row.active_slot || 1),
    brightness: Number(row.brightness ?? 80),
    topLedMode: row.top_led_mode || 'synced',
    timeFormat24h: row.time_format_24h !== false,
    soundEnabled: row.sound_enabled !== false,
    chimeStyle: row.chime_style || 'Soft Double Beep',
  };
}

function parseSlotFrames(rawFrames) {
  if (!Array.isArray(rawFrames) || rawFrames.length === 0) return null;
  return rawFrames.map((item) => {
    if (typeof item === 'string') return decodeHex384ToFrame(item);
    if (Array.isArray(item)) return cloneFrame(item);
    return decodeHex384ToFrame('');
  });
}

export function useDeviceState({ isSandbox, session, showToast }) {
  const [device, setDevice] = useState(() =>
    isSandbox ? createInitialSandboxDevice() : createUnpairedDeviceState()
  );
  const [slots, setSlots] = useState(() => cloneDefaultSlots());
  const [syncError, setSyncError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [aiQuotaLeft, setAiQuotaLeft] = useState(5);
  const [otaProgress, setOtaProgress] = useState(null);
  const hasShownErrorRef = useRef(false);

  // Switch between Sandbox demo state and real Supabase state cleanly
  useEffect(() => {
    hasShownErrorRef.current = false;
    setSyncError(null);
    if (isSandbox) {
      setDevice(createInitialSandboxDevice());
      setSlots(cloneDefaultSlots());
      setAiQuotaLeft(5);
    } else if (!session) {
      setDevice(createUnpairedDeviceState());
      setSlots(cloneDefaultSlots());
    }
  }, [isSandbox, session?.user?.id]);

  // Fetch authenticated user's device + slots from Supabase
  const fetchFromSupabase = useCallback(async () => {
    if (isSandbox || !session || !supabase) return;

    try {
      const { data: devicesData, error: deviceErr } = await supabase
        .from('devices')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(1);

      if (deviceErr) {
        setSyncError(
          deviceErr.code === '42P01' || deviceErr.message?.includes('does not exist')
            ? 'Supabase schema not provisioned yet (devices table missing). Pair after running migrations.'
            : deviceErr.message || 'Unable to sync with Supabase.'
        );
        return;
      }

      setSyncError(null);

      if (!devicesData || devicesData.length === 0) {
        setDevice(createUnpairedDeviceState());
        return;
      }

      const row = devicesData[0];
      setDevice(mapRowToDevice(row));

      // Optionally load saved animation slots if table exists
      const { data: slotRows, error: slotErr } = await supabase
        .from('animation_slots')
        .select('*')
        .eq('device_id', row.id)
        .order('slot_index', { ascending: true });

      if (!slotErr && Array.isArray(slotRows) && slotRows.length > 0) {
        setSlots((prev) =>
          prev.map((slot) => {
            const match = slotRows.find(
              (r) => Number(r.slot_index ?? r.slot_id) === slot.id
            );
            if (!match) return slot;
            const parsedFrames = parseSlotFrames(match.frames);
            return {
              ...slot,
              name: match.name || slot.name,
              fps: Number(match.fps || slot.fps),
              frames: parsedFrames || slot.frames,
            };
          })
        );
      }
    } catch (err) {
      setSyncError(err?.message || 'Network error while syncing with Supabase.');
    }
  }, [isSandbox, session]);

  // Initial fetch + 3 s polling when tab is visible in authenticated mode
  useEffect(() => {
    if (isSandbox || !session || !supabase) return undefined;

    let cancelled = false;
    setIsLoading(true);
    fetchFromSupabase().finally(() => {
      if (!cancelled) setIsLoading(false);
    });

    const tick = () => {
      if (document.visibilityState === 'visible') {
        fetchFromSupabase();
      }
    };

    const intervalId = window.setInterval(tick, POLL_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchFromSupabase();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isSandbox, session, fetchFromSupabase]);

  // Helper to update device fields optimistically + persist to Supabase when authenticated
  const updateDeviceState = useCallback(
    async (localPatch, dbPatch, toastMessage) => {
      setDevice((prev) => ({ ...prev, ...localPatch }));

      if (toastMessage) {
        showToast(toastMessage);
      }

      if (isSandbox || !session || !supabase || !device.id) return;

      try {
        const { error } = await supabase
          .from('devices')
          .update(dbPatch)
          .eq('id', device.id);

        if (error) {
          if (!hasShownErrorRef.current) {
            showToast(`Sync notice: ${error.message}`, 'warning');
            hasShownErrorRef.current = true;
          }
        } else {
          hasShownErrorRef.current = false;
        }
      } catch (err) {
        showToast(err?.message || 'Failed to push update to Supabase.', 'warning');
      }
    },
    [isSandbox, session, device.id, showToast]
  );

  const pushAnimationSlot = useCallback(
    async ({ slotId, name, fps, frames }) => {
      setSlots((prev) =>
        prev.map((slot) =>
          slot.id === slotId
            ? {
                ...slot,
                name: name || slot.name,
                fps,
                frames: frames.map(cloneFrame),
              }
            : slot
        )
      );

      setDevice((prev) => ({
        ...prev,
        activeMode: 'slot',
        activeSlot: slotId,
      }));

      if (isSandbox || !session || !supabase || !device.id) {
        showToast(`Pushed animation to Slot ${slotId} (${frames.length} frames @ ${fps} FPS)`);
        return;
      }

      const encodedFrames = frames.map(encodeFrameToHex384);

      try {
        await supabase.from('animation_slots').upsert(
          {
            device_id: device.id,
            slot_index: slotId,
            name: name || `Slot ${slotId}`,
            fps,
            frames: encodedFrames,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'device_id,slot_index' }
        );

        await supabase
          .from('devices')
          .update({
            active_mode: 'slot',
            active_slot: slotId,
            custom_frame: encodedFrames[0],
          })
          .eq('id', device.id);

        showToast(`Pushed animation to Slot ${slotId} on PixelPulse`);
      } catch (err) {
        showToast(`Saved locally; sync pending: ${err?.message || 'check schema'}`, 'warning');
      }
    },
    [isSandbox, session, device.id, showToast]
  );

  const createPairingCode = useCallback(async () => {
    const code = generatePairingCodeString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    if (isSandbox || !session || !supabase) {
      return { code, expiresAt, persisted: false };
    }

    try {
      const { error } = await supabase.from('pairing_codes').insert({
        code,
        user_id: session.user.id,
        expires_at: expiresAt,
      });

      if (error) {
        showToast(`Pairing code generated locally (${error.message})`, 'warning');
        return { code, expiresAt, persisted: false, error: error.message };
      }

      return { code, expiresAt, persisted: true };
    } catch (err) {
      return { code, expiresAt, persisted: false, error: err?.message };
    }
  }, [isSandbox, session, showToast]);

  const generateAiAnimation = useCallback(
    async (prompt) => {
      if (aiQuotaLeft <= 0) {
        showToast('Daily AI generation limit reached (5 / 5 used today).', 'warning');
        return null;
      }

      if (isSandbox || !session || !supabase) {
        await new Promise((res) => setTimeout(res, 650));
        const generated = generateSandboxAnimation(prompt);
        setAiQuotaLeft((q) => Math.max(0, q - 1));
        showToast(`Generated "${generated.name}" (${generated.frames.length} frames)`);
        return generated;
      }

      try {
        const { data, error } = await supabase.functions.invoke('generate-animation', {
          body: { prompt },
        });

        if (error) {
          showToast(`AI generator unavailable: ${error.message}`, 'warning');
          return null;
        }

        const frames = parseSlotFrames(data?.frames);
        if (!frames || frames.length === 0) {
          showToast('AI returned an empty animation payload.', 'warning');
          return null;
        }

        setAiQuotaLeft((q) =>
          typeof data?.remaining === 'number' ? data.remaining : Math.max(0, q - 1)
        );
        const result = {
          name: data?.name || prompt.slice(0, 18) || 'AI Animation',
          fps: Number(data?.fps || 3),
          frames,
        };
        showToast(`Generated "${result.name}" (${result.frames.length} frames)`);
        return result;
      } catch (err) {
        showToast(err?.message || 'Failed to reach generate-animation Edge Function.', 'warning');
        return null;
      }
    },
    [aiQuotaLeft, isSandbox, session, showToast]
  );

  const deployOtaUpdate = useCallback(async () => {
    if (otaProgress !== null) return;
    setOtaProgress(8);
    showToast(`Cloud Pull OTA started (${device.latestVersion})`);

    if (!isSandbox && session && supabase && device.id) {
      try {
        await supabase
          .from('devices')
          .update({ ota_target_version: device.latestVersion })
          .eq('id', device.id);
      } catch {
        // Non-fatal; UI still shows update progress.
      }
    }

    const steps = [24, 46, 68, 86, 100];
    steps.forEach((value, idx) => {
      window.setTimeout(() => {
        setOtaProgress(value);
        if (value === 100) {
          setDevice((prev) => ({
            ...prev,
            fwVersion: prev.latestVersion,
            otaSlot: prev.otaSlot === 'app0' ? 'app1' : 'app0',
          }));
          showToast(`OTA complete — running ${device.latestVersion}`);
          window.setTimeout(() => setOtaProgress(null), 1200);
        }
      }, (idx + 1) * 550);
    });
  }, [otaProgress, device.latestVersion, device.id, isSandbox, session, showToast]);

  const requestFactoryReset = useCallback(async () => {
    if (isSandbox || !session || !supabase || !device.id) {
      showToast('Factory reset queued — device returning to PixelPulse-Setup AP');
      return;
    }

    try {
      const { error } = await supabase
        .from('devices')
        .update({ factory_reset_requested: true })
        .eq('id', device.id);
      if (error) {
        showToast(`Reset request failed: ${error.message}`, 'warning');
        return;
      }
      showToast('Factory reset queued — device will erase Wi-Fi & pairing secret');
    } catch (err) {
      showToast(err?.message || 'Failed to send factory reset request.', 'warning');
    }
  }, [isSandbox, session, device.id, showToast]);

  return {
    device,
    slots,
    isLoading,
    syncError,
    aiQuotaLeft,
    otaProgress,
    updateDeviceState,
    pushAnimationSlot,
    createPairingCode,
    generateAiAnimation,
    deployOtaUpdate,
    requestFactoryReset,
    refresh: fetchFromSupabase,
  };
}
