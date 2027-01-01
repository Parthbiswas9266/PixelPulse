# PixelPulse Supabase backend

Project ref: `nszfnaiinpyufynddiah`

## Firmware endpoints

| Purpose | Method + URL |
| :--- | :--- |
| Pair (once) | `POST https://nszfnaiinpyufynddiah.supabase.co/functions/v1/device-pair` |
| Sync (every 3 s / 120 s) | `POST https://nszfnaiinpyufynddiah.supabase.co/rest/v1/rpc/device_sync` |

### device-pair
Request `{ "pairingCode": "PX7K-9M2Q" }` -> `200 { "device_id", "device_secret" }` or `400 { "error" }`.
No JWT needed (`verify_jwt = false`); the one-time code is the credential. Store both values in NVS.

### device_sync
Headers: `apikey: <anon/publishable key>`, `x-device-id`, `x-device-secret`, `Content-Type: application/json`.
Body (all optional): `{ "rssi": -61, "uptime_sec": 3600, "free_heap": 215000, "ota_slot": "app0", "fw_version": "3.1.0", "button_mode": null }`.
`button_mode`, if set, must be `clock | pomodoro | slot_1..slot_5` and becomes the new `desired_mode`.
Errors: `401` bad credentials (wipe NVS and re-pair), `400` invalid field.

Response:
```json
{ "desired_mode": "clock", "brightness": 80, "panel_led_mode": "synced", "clock_24h": true,
  "sound_enabled": true, "chime_style": "soft", "pending_chime": false, "pomodoro_state": {},
  "poll_interval_sec": 3, "latest_fw_version": null, "ota_url": null,
  "active_slot_frames": { "slot": 2, "name": "...", "fps": 3, "frames": ["<384 hex chars>", "..."] } }
```
- `poll_interval_sec` is `3` while a browser tab keeps `viewer_active_until` in the future, otherwise `120`.
- A frame is 64 pixels x `RRGGBB` (384 hex chars), row-major, 1-8 frames per slot.
- `chime_style` is one of `soft | retro | triad | ping`.
- If `latest_fw_version` differs from the running version and `ota_url` is set, pull it (`HTTPUpdate`).

## Layout
- `migrations/` - schema, RLS, `device_sync`, AI quota helpers, `firmware` bucket.
- `functions/device-pair`, `functions/generate-animation` - Edge Functions.

## Secrets (server side only)
`GEMINI_API_KEY` must be set in Dashboard -> Edge Functions -> Secrets. `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` are injected automatically. None of these go in the frontend.

## Publishing firmware
Upload a `.ino.bin` to the public `firmware` bucket (dashboard or service role), then set
`latest_fw_version` and `ota_url` on the device row with the service role / SQL editor.
Browser users cannot write those columns.
