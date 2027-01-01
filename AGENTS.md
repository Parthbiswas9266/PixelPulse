# PixelPulse — Agent Reference (`AGENTS.md`)

Concise architecture, contract, and workflow reference for AI coding agents working in this repository.

## 1. Monorepo Layout

```text
PixelPulse/
├── Frontend/          # React 19 + Vite 6 + Tailwind CSS v4 companion web app (Vercel Root Directory)
├── supabase/          # Postgres SQL migrations, RLS policies, RPCs, and Deno Edge Functions
│   ├── migrations/    # Schema, device_sync RPC, AI quota helpers, firmware bucket
│   └── functions/     # device-pair/ and generate-animation/ Edge Functions
├── Firmware/          # ESP32-C3 Arduino firmware & OTA manager
├── Documents/         # UI & hardware architecture specs
├── Images/            # Enclosure, hardware & PCB renders
└── PCB/               # Custom carrier board schematic, Gerbers, BOM & CPL
```

## 2. Git & CI/CD Workflow

- **`main`**: Active development branch. Always commit, test (`npm run test`), and build (`npm run build`) here first.
- **`production`**: Vercel deployment branch (Vercel Root Directory is set to `Frontend`). Only merge `main` → `production` after tests and production build pass cleanly.
- Never commit `.env` or local secrets; only `Frontend/.env.example` is tracked.

## 3. Tech Stack & Backend Contract

- **Frontend**: React 19, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite` + `@custom-variant dark (&:where(.dark, .dark *));`), `lucide-react`, `@supabase/supabase-js`, Vitest + Testing Library.
- **Supabase Project ID**: `nszfnaiinpyufynddiah` (`https://nszfnaiinpyufynddiah.supabase.co`).
- **Storage Bucket**: `firmware` (public read for ESP32 `HTTPUpdate`, service-role write only, 4 MB limit).
- **Database Tables**:
  - `public.devices` (RLS: `auth.uid() = owner_id`; column-level grants hide `device_secret_hash` and keep telemetry / `ota_url` / `latest_fw_version` server-only).
  - `public.pairing_codes` (10-min TTL `XXXX-XXXX` one-time codes; RLS scoped to `user_id`; max 10/hour trigger).
  - `public.animation_slots` (slots 1–5 per device; 1–8 frames, each a 384-char RGB hex string; 1–10 FPS).
  - `public.ai_generation_logs` (5/day UTC cap per user enforced via `claim_ai_generation` / `refund_ai_generation`).
- **Firmware Endpoints**:
  - **One-Time Pair**: `POST /functions/v1/device-pair` (`verify_jwt = false`). Body: `{ "pairingCode": "XXXX-XXXX" }`. Validates unused/unexpired code, creates device row with SHA-256 `device_secret_hash`, returns `{ "device_id", "device_secret" }`.
  - **Runtime Sync**: `POST /rest/v1/rpc/device_sync` (`SECURITY DEFINER`, callable with `apikey`, `x-device-id`, `x-device-secret`). Validates SHA-256 hash, updates telemetry (`rssi`, `uptime_sec`, `free_heap`, `ota_slot`, `fw_version`, optional `button_mode`), resets `pending_chime` after returning it once, and returns desired state + `active_slot_frames` + `poll_interval_sec`.
  - **Adaptive Polling (No Night Mode)**:
    - `poll_interval_sec = 3` when `devices.viewer_active_until > now()` (frontend updates `viewer_active_until = NOW() + 2 minutes` every 60 s while `document.visibilityState === 'visible'`).
    - `poll_interval_sec = 120` when idle / tab hidden or closed.
  - **AI Generator**: `POST /functions/v1/generate-animation` (`verify_jwt = true`). Enforces 5/day UTC cap and calls Gemini Flash using server-side `GEMINI_API_KEY`.

## 4. Auth, UI & Security Rules

- **Secrets Isolation**: Frontend uses **only** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` via `import.meta.env`. Never place `service_role` keys or `GEMINI_API_KEY` in `Frontend/`.
- **OAuth & Remember Me**: Google and GitHub OAuth via Supabase Auth. `adaptiveAuthStorage` in `Frontend/src/lib/supabase.js` stores sessions in `localStorage` when **Remember me** is checked (default) and in `sessionStorage` when unchecked (clearing `sb-*` keys from `localStorage`).
- **Input Security & XSS**:
  - Strictly parameterized queries / Supabase query builder — no dynamic SQL concatenation.
  - Server-side `CHECK` constraints & allowlists (`desired_mode`, `panel_led_mode`, `brightness` 10–100, `fps` 1–10, `slot_number` 1–5, `pairingCode` `^[A-Z0-9]{4}-[A-Z0-9]{4}$`, plain-text `name` ≤ 40 chars).
  - Never use `dangerouslySetInnerHTML`, `eval()`, or `new Function()` in React components.
- **UI Invariants**:
  - **`SANDBOX` pill**: Render **only** in unauthenticated demo mode (`isSandbox === true`); never show when authenticated.
  - **Telemetry Strip (6 cards)**: Lives **exclusively** on the `Devices & OTA` tab — never on `Dashboard`.
  - **Theme**: Dark mode default (`#0b1120` / `#111827`), warm off-white light mode (`#f4f3ee` / `#fbfaf7`), persisted in `localStorage` (`pixelpulse_theme`).
  - **Mobile (~390px)**: Header stacks into 2 rows (brand + theme toggle on row 1; 4 icon-only tabs on row 2).

## 5. Test & Build Commands

Run inside `Frontend/`:

```bash
npm install
npm run dev      # Local Vite dev server (http://localhost:5173)
npm run test     # Vitest smoke test suite (vitest run)
npm run build    # Production Vite build (must pass with zero errors)
```
