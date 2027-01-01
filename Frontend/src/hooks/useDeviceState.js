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
const SANDBOX_LATEST_VERSION = 'v3.2.0-beta';
const SANDBOX_BINARY_SIZE = '1.28 MB';

// UI chime labels <-> DB ids (devices.chime_style check constraint)
const CHIME_TO_DB = {
  'Soft Double Beep': 'soft',
  'Retro Pixel Chime': 'retro',
  'Ascending Triad': 'triad',
  'Single Crisp Ping': 'ping',
};
const CHIME_FROM_DB = Object.fromEntries(Object.entries(CHIME_TO_DB).map(([k, v]) => [v, k]));

// Explicit column list: device_secret_hash is not readable by clients, so never select('*').
const DEVICE_COLUMNS =
  'id,name,desired_mode,brightness,panel_led_mode,clock_24h,sound_enabled,chime_style,' +
  'last_seen_at,rssi,uptime_sec,free_heap,ota_slot,fw_version,latest_fw_version,ota_url,created_at';

const withV = (v) => (v ? (String(v).startsWith('v') ? String(v) : `v${v}`) : null);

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
    latestVersion: SANDBOX_LATEST_VERSION,
    otaUrl: 'sandbox',
    binarySize: SANDBOX_BINARY_SIZE,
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
    latestVersion: '—',
    otaUrl: null,
    binarySize: '—',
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
  const ageSec = lastSeenMs ? Math.max(0, Math.floor((Date.now() - lastSeenMs) / 1000)) : null;
  const mode = row.desired_mode || 'clock';
  const slotMatch = /^slot_([1-5])$/.exec(mode);

  return {
    id: row.id,
    name: row.name || 'PixelPulse',
    online: ageSec !== null && ageSec < 15,
    lastSeenSecondsAgo: ageSec,
    rssi: row.rssi ?? null,
    uptimeSeconds: row.uptime_sec ?? null,
    freeHeapKb: typeof row.free_heap === 'number' ? Math.round(row.free_heap / 1024) : null,
    otaSlot: row.ota_slot || '—',
    fwVersion: withV(row.fw_version) || '—',
    latestVersion: withV(row.latest_fw_version) || '—',
    otaUrl: row.ota_url || null,
    binarySize: '—',
    activeMode: slotMatch ? 'slot' : mode,
    activeSlot: slotMatch ? Number(slotMatch[1]) : 1,
    brightness: Number(row.brightness ?? 80),
    topLedMode: row.panel_led_mode || 'synced',
    timeFormat24h: row.clock_24h !== false,
    soundEnabled: row.sound_enabled !== false,
    chimeStyle: CHIME_FROM_DB[row.chime_style] || 'Soft Double Beep',
  };
}

// Translate UI-level patches into real column names, allowlisted (owner-writable columns only).
function toDbPatch(patch) {
  const out = {};
  if ('brightness' in patch) out.brightness = Math.min(100, Math.max(10, Math.round(patch.brightness)));
  if ('top_led_mode' in patch) out.panel_led_mode = patch.top_led_mode;
  if ('time_format_24h' in patch) out.clock_24h = Boolean(patch.time_format_24h);
  if ('sound_enabled' in patch) out.sound_enabled = Boolean(patch.sound_enabled);
  if ('chime_style' in patch && CHIME_TO_DB[patch.chime_style]) out.chime_style = CHIME_TO_DB[patch.chime_style];
  if ('active_mode' in patch) {
    out.desired_mode =
      patch.active_mode === 'slot' ? `slot_${Number(patch.active_slot) || 1}` : patch.active_mode;
  }
  if ('buzzer_test_requested_at' in patch) out.pending_chime = true;
  return out;
}

function parseSlotFrames(rawFrames) {
  if (!Array.isArray(rawFrames) || rawFrames.length === 0) return null;
  return rawFrames.map((item) => {
    if (typeof item === 'string') return decodeHex384ToFrame(item);
    if (Array.isArray(item)) return cloneFrame(item);
    return decodeHex384ToFrame('');
  });
}

function cleanName(value, fallback) {
  // eslint-disable-next-line no-control-regex
  const cleaned = String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 40);
  return cleaned || fallback;
}

function secureRandomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint8Array(8);
  crypto.getRandomValues(buf);
  const pick = (from, len) =>
    Array.from(buf.slice(from, from + len), (b) => chars[b % chars.length]).join('');
  return `${pick(0, 4)}-${pick(4, 4)}`;
}

async function readFunctionError(error) {
  try {
    const body = await error?.context?.json?.();
    if (body?.error) return String(body.error);
  } catch {
    // fall through
  }
  return error?.message || 'Request failed';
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
    } else {
      setDevice(createUnpairedDeviceState());
      setSlots(cloneDefaultSlots());
    }
  }, [isSandbox, session?.user?.id]);

  const refreshQuota = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('ai_quota_remaining');
    if (!error && typeof data === 'number') setAiQuotaLeft(data);
  }, []);

  // Fetch authenticated user's device + slots from Supabase (RLS scopes to auth.uid())
  const fetchFromSupabase = useCallback(async () => {
    if (isSandbox || !session || !supabase) return;

    try {
      const { data: devicesData, error: deviceErr } = await supabase
        .from('devices')
        .select(DEVICE_COLUMNS)
        .order('created_at', { ascending: true })
        .limit(1);

      if (deviceErr) {
        setSyncError(deviceErr.message || 'Unable to sync with Supabase.');
        return;
      }
      setSyncError(null);

      if (!devicesData || devicesData.length === 0) {
        setDevice(createUnpairedDeviceState());
        return;
      }

      const row = devicesData[0];
      setDevice(mapRowToDevice(row));

      const { data: slotRows, error: slotErr } = await supabase
        .from('animation_slots')
        .select('slot_number,name,fps,frames')
        .eq('device_id', row.id)
        .order('slot_number', { ascending: true });

      if (!slotErr && Array.isArray(slotRows) && slotRows.length > 0) {
        setSlots((prev) =>
          prev.map((slot) => {
            const match = slotRows.find((r) => Number(r.slot_number) === slot.id);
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

  // Initial fetch + 3 s polling while the tab is visible
  useEffect(() => {
    if (isSandbox || !session || !supabase) return undefined;

    let cancelled = false;
    setIsLoading(true);
    fetchFromSupabase().finally(() => {
      if (!cancelled) setIsLoading(false);
    });
    refreshQuota();

    const tick = () => {
      if (document.visibilityState === 'visible') fetchFromSupabase();
    };
    const intervalId = window.setInterval(tick, POLL_INTERVAL_MS);
    document.addEventListener('visibilitychange', tick);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [isSandbox, session, fetchFromSupabase, refreshQuota]);

  // Optimistic local update + persist to Supabase when authenticated
  const updateDeviceState = useCallback(
    async (localPatch, dbPatch, toastMessage) => {
      setDevice((prev) => ({ ...prev, ...localPatch }));
      if (toastMessage) showToast(toastMessage);

      if (isSandbox || !session || !supabase || !device.id) return;

      const payload = toDbPatch(dbPatch || {});
      if (Object.keys(payload).length === 0) return;

      const { error } = await supabase.from('devices').update(payload).eq('id', device.id);
      if (error) {
        if (!hasShownErrorRef.current) {
          showToast(`Sync notice: ${error.message}`, 'warning');
          hasShownErrorRef.current = true;
        }
      } else {
        hasShownErrorRef.current = false;
      }
    },
    [isSandbox, session, device.id, showToast]
  );

  const pushAnimationSlot = useCallback(
    async ({ slotId, name, fps, frames }) => {
      const safeName = cleanName(name, `Slot ${slotId}`);
      setSlots((prev) =>
        prev.map((slot) =>
          slot.id === slotId
            ? { ...slot, name: safeName, fps, frames: frames.map(cloneFrame) }
            : slot
        )
      );
      setDevice((prev) => ({ ...prev, activeMode: 'slot', activeSlot: slotId }));

      if (isSandbox || !session || !supabase || !device.id) {
        showToast(`Pushed animation to Slot ${slotId} (${frames.length} frames @ ${fps} FPS)`);
        return;
      }

      const { error: slotError } = await supabase.from('animation_slots').upsert(
        {
          device_id: device.id,
          slot_number: slotId,
          name: safeName,
          fps,
          frames: frames.map(encodeFrameToHex384),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'device_id,slot_number' }
      );
      if (slotError) {
        showToast(`Push failed: ${slotError.message}`, 'warning');
        return;
      }

      const { error: modeError } = await supabase
        .from('devices')
        .update({ desired_mode: `slot_${slotId}` })
        .eq('id', device.id);
      if (modeError) {
        showToast(`Saved slot, but mode switch failed: ${modeError.message}`, 'warning');
        return;
      }
      showToast(`Pushed animation to Slot ${slotId} on PixelPulse`);
    },
    [isSandbox, session, device.id, showToast]
  );

  const createPairingCode = useCallback(async () => {
    if (isSandbox || !session || !supabase) {
      return {
        code: generatePairingCodeString(),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        persisted: false,
      };
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const code = secureRandomCode();
      const { data, error } = await supabase
        .from('pairing_codes')
        .insert({ code, user_id: session.user.id })
        .select('expires_at')
        .single();

      if (!error) return { code, expiresAt: data.expires_at, persisted: true };
      if (error.code !== '23505') {
        showToast(`Could not create pairing code: ${error.message}`, 'warning');
        return { code: '', expiresAt: null, persisted: false, error: error.message };
      }
    }
    showToast('Could not create a unique pairing code, try again.', 'warning');
    return { code: '', expiresAt: null, persisted: false };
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

      const { data, error } = await supabase.functions.invoke('generate-animation', {
        body: { prompt },
      });
      if (error) {
        showToast(await readFunctionError(error), 'warning');
        refreshQuota();
        return null;
      }

      const frames = parseSlotFrames(data?.frames);
      if (!frames || frames.length === 0) {
        showToast('AI returned an empty animation payload.', 'warning');
        return null;
      }
      if (typeof data?.remaining === 'number') setAiQuotaLeft(data.remaining);
      const result = {
        name: cleanName(data?.name, 'AI Animation'),
        fps: Math.min(10, Math.max(1, Number(data?.fps) || 3)),
        frames,
      };
      showToast(`Generated "${result.name}" (${result.frames.length} frames)`);
      return result;
    },
    [aiQuotaLeft, isSandbox, session, showToast, refreshQuota]
  );

  const deployOtaUpdate = useCallback(async () => {
    if (otaProgress !== null) return;

    // Real mode: the firmware pulls ota_url itself when latest_fw_version != fw_version
    // (returned by device_sync). The owner cannot write ota_url/latest_fw_version from the browser.
    if (!isSandbox) {
      if (device.latestVersion === '—' || !device.otaUrl) {
        showToast('No firmware release has been published for this device yet.', 'warning');
      } else if (device.latestVersion === device.fwVersion) {
        showToast('Firmware is already up to date.');
      } else {
        showToast(`${device.latestVersion} is queued; the device pulls it on its next sync.`);
      }
      return;
    }

    setOtaProgress(8);
    showToast(`Cloud Pull OTA started (${device.latestVersion})`);
    [24, 46, 68, 86, 100].forEach((value, idx) => {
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
  }, [otaProgress, device.latestVersion, device.fwVersion, device.otaUrl, isSandbox, showToast]);

  // Factory reset = unpair: deleting the row invalidates device_secret, so the next device_sync
  // returns 401 and the firmware wipes Wi-Fi + secret and returns to PixelPulse-Setup AP mode.
  const requestFactoryReset = useCallback(async () => {
    if (isSandbox || !session || !supabase || !device.id) {
      showToast('Factory reset queued — device returning to PixelPulse-Setup AP');
      return;
    }
    const { error } = await supabase.from('devices').delete().eq('id', device.id);
    if (error) {
      showToast(`Reset failed: ${error.message}`, 'warning');
      return;
    }
    setDevice(createUnpairedDeviceState());
    setSlots(cloneDefaultSlots());
    showToast('Device unpaired — it will erase Wi-Fi & pairing secret on its next sync');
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
