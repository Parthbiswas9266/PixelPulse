import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

// POST /functions/v1/device-pair   { "pairingCode": "PX7K-9M2Q" }
// -> 200 { device_id, device_secret } | 400 { error }
// Called by the ESP32-C3 once during captive-portal onboarding (no user JWT), so verify_jwt = false.
// Authorization is the one-time pairing code. The service role key stays server-side.

const CODE_RE = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const MAX_DEVICES_PER_USER = 5;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  // Strict validation: the code is data, never interpolated into anything.
  const raw = (body as { pairingCode?: unknown })?.pairingCode;
  if (typeof raw !== "string") return json({ error: "Invalid or expired pairing code" }, 400);
  const code = raw.trim();
  if (code.length !== 9 || !CODE_RE.test(code)) {
    return json({ error: "Invalid or expired pairing code" }, 400);
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  // Atomic claim: only one caller can flip used=false -> true for an unexpired code.
  const { data: claimed, error: claimErr } = await supabase
    .from("pairing_codes")
    .update({ used: true })
    .eq("code", code)
    .eq("used", false)
    .gt("expires_at", new Date().toISOString())
    .select("user_id")
    .maybeSingle();

  if (claimErr) return json({ error: "Pairing failed" }, 500);
  if (!claimed) return json({ error: "Invalid or expired pairing code" }, 400);

  const release = () => supabase.from("pairing_codes").update({ used: false }).eq("code", code);

  const { count } = await supabase
    .from("devices")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", claimed.user_id);
  if ((count ?? 0) >= MAX_DEVICES_PER_USER) {
    await release();
    return json({ error: `Device limit reached (${MAX_DEVICES_PER_USER})` }, 400);
  }

  // Random 256-bit secret; only its SHA-256 hex digest is stored.
  const secretBytes = crypto.getRandomValues(new Uint8Array(32));
  const deviceSecret = toHex(secretBytes);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(deviceSecret));
  const secretHash = toHex(new Uint8Array(digest));

  const { data: device, error: insertErr } = await supabase
    .from("devices")
    .insert({ owner_id: claimed.user_id, device_secret_hash: secretHash })
    .select("id")
    .single();

  if (insertErr || !device) {
    await release();
    return json({ error: "Pairing failed" }, 500);
  }

  return json({ device_id: device.id, device_secret: deviceSecret }, 200);
});
