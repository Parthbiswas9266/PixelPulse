# PixelPulse

A full-stack IoT LED matrix device built around an **ESP32-C3 SuperMini**, housed in a custom 80 × 80 × 40 mm blue PLA enclosure with a **1.25 mm dead-front diffuser**. Designed for zero-broker, low-maintenance operation using outbound HTTPS polling, dual-slot A/B Over-The-Air (OTA) firmware updates, a **Supabase** backend, and a **React + Vite + Tailwind CSS** web dashboard.

<p align="center">
  <img src="./Images/PixelPulse_IMG-5.png" alt="PixelPulse Hardware View 1" width="48%" />
  <img src="./Images/PixelPulse_IMG-6.png" alt="PixelPulse Hardware View 2" width="48%" />
</p>

---

## Hardware & Enclosure

- **MCU:** ESP32-C3 SuperMini v3 (4 MB Flash)
- **Display:** 8×8 WS2812B Addressable RGB LED Matrix behind a **1.25 mm blue PLA dead-front diffuser** (hides the black PCB when off; glows cleanly when lit)
- **Enclosure:** 80 × 80 × 40 mm boxy blue PLA housing with an internal perfboard carrier and JST connectors for serviceable assembly
- **Power:** External 5.2 V – 5.3 V USB-A / 5 V barrel supply on the left wall (common GND rail); USB-C reserved strictly for initial wired flashing and serial debugging

### Pinout

| Component | ESP32-C3 Pin | Conditioning / Notes |
| :--- | :--- | :--- |
| **8×8 WS2812B Matrix (`DIN`)** | `GPIO 3` | 470 Ω, 1 W series resistor on data line |
| **3.3 V Buzzer (`+`)** | `GPIO 4` | Direct drive; `(-)` to common GND |
| **3 V Blue Panel LED (`+`)** | `GPIO 5` | 100–220 Ω series resistor (top metallic bezel mount) |
| **Momentary Push Button (NO)** | `GPIO 2` | `INPUT_PULLUP`; switched to GND (top metallic mount) |
| **Reserved / Spare** | `GPIO 8`, `GPIO 9` | Onboard LED (`GPIO 8`) & BOOT (`GPIO 9`) kept free |

---

## Verified Firmware & Dual-Slot A/B OTA

Because the electronics are sealed inside the enclosure, firmware updates are delivered wirelessly via dual-slot A/B OTA partitioning.

- **Board Profile:** `ESP32C3 Dev Module` *(generic preset — unlocks all 4 MB OTA partition options)*
- **USB CDC On Boot:** `Enabled` | **Flash Size:** `4MB (32Mb)`
- **Partition Scheme:** `Minimal SPIFFS (1.9MB APP with OTA/190KB SPIFFS)`
  - `app0`: `1920 KB` (`0x010000`)
  - `app1`: `1920 KB` (`0x1F0000`)
- **Current Local OTA:** Live at `http://pixelpulse.local/update` (`WebServer.h` + `Update.h`)
- **Safeguards:** `WiFi.setTxPower(WIFI_POWER_8_5dBm);` to prevent brownout resets and `FastLED.clear(true);` during flash writes

### Working Modes
- Boot LED blink + buzzer melody self-test
- **GitHub Photo Mode:** 4 static high-contrast 8×8 designs with top blue LED locked ON
- **NTP-Synced IST Clock (4 Animated Modes):** Rainbow Clock, Matrix Rain Clock, Plasma Wave, and Bounce Bot (cycled via the `GPIO 2` push button or web UI)

---

## Target Full-Stack Architecture

- **Communication Pattern:** Outbound **HTTPS polling every 2–3 seconds** (no MQTT broker). A single round-trip uploads telemetry (`rssi`, `uptime`, `freeHeap`, physical button sequence) and pulls the desired state plus `latestFirmwareVersion`.
- **Backend:** **Supabase** (Free tier) — Postgres (devices, pixel frames, firmware releases), Auth, Storage for `.ino.bin` files, and a single `device-sync` Edge Function.
- **Frontend:** **React + Vite + Tailwind CSS** deployed on **Vercel** (`main` → `production` branch workflow), featuring:
  - Interactive 8×8 pixel canvas & frame editor (packed as compact 384-char RGB hex strings)
  - Live bidirectional telemetry & mode sync
  - Buzzer melody composer
  - Public read-only **Recruiter Sandbox Mode**
- **OTA Roadmap:** Retain local `/update` + add a `WiFi.softAP("PixelPulse-Recovery")` fallback, then layer in Cloud Pull OTA (`HTTPUpdate.h` + `WiFiClientSecure`).

---

## Repository Structure

```text
PixelPulse/
├── Images/        # Hardware & enclosure photos
├── docs/          # PixelPulse_Hardware_OTA_Reference_v3.1.pdf
├── firmware/      # ESP32-C3 Arduino sketches & OTA manager (planned)
├── supabase/      # SQL migrations & device-sync Edge Function (planned)
└── web/           # React + Vite + Tailwind frontend (planned)
