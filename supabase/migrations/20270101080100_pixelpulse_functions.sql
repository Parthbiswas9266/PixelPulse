-- device_sync RPC (ESP32-C3), AI quota helpers
-- ---------------------------------------------------------------- device_sync
-- Called by the ESP32-C3 with: apikey (anon), x-device-id, x-device-secret.
-- SECURITY DEFINER is intentional: the caller is anon, identity is proven by the secret hash.
-- No dynamic SQL; every value is a bound parameter or validated against an allowlist.
create function public.device_sync(
  rssi int default null,
  uptime_sec bigint default null,
  free_heap int default null,
  ota_slot text default null,
  fw_version text default null,
  button_mode text default null
) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  hdrs json;
  v_id_text text;
  v_secret text;
  v_id uuid;
  d public.devices;
  v_mode text;
  v_chime boolean;
  v_interval int;
  v_slot jsonb := null;
begin
  begin
    hdrs := coalesce(current_setting('request.headers', true), '{}')::json;
  exception when others then
    hdrs := '{}'::json;
  end;
  v_id_text := hdrs ->> 'x-device-id';
  v_secret := hdrs ->> 'x-device-secret';

  if v_id_text is null or v_secret is null
     or v_id_text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     or char_length(v_secret) not between 16 and 256 then
    raise exception 'invalid device credentials' using errcode = 'PT401';
  end if;
  v_id := v_id_text::uuid;

  select * into d from public.devices where id = v_id for update;
  if not found
     or d.device_secret_hash <> encode(extensions.digest(convert_to(v_secret, 'UTF8'), 'sha256'), 'hex') then
    raise exception 'invalid device credentials' using errcode = 'PT401';
  end if;

  -- input validation (allowlists, never trusted as code)
  if device_sync.button_mode is not null and device_sync.button_mode not in
     ('clock','pomodoro','slot_1','slot_2','slot_3','slot_4','slot_5') then
    raise exception 'invalid button_mode' using errcode = 'PT400';
  end if;
  if device_sync.ota_slot is not null and device_sync.ota_slot not in ('app0','app1') then
    raise exception 'invalid ota_slot' using errcode = 'PT400';
  end if;
  if device_sync.fw_version is not null
     and device_sync.fw_version !~ '^[0-9A-Za-z][0-9A-Za-z.+_-]{0,31}$' then
    raise exception 'invalid fw_version' using errcode = 'PT400';
  end if;

  v_mode := coalesce(device_sync.button_mode, d.desired_mode);
  v_chime := d.pending_chime;

  update public.devices set
    last_seen_at = now(),
    rssi = coalesce(case when device_sync.rssi between -127 and 0 then device_sync.rssi end, devices.rssi),
    uptime_sec = coalesce(case when device_sync.uptime_sec >= 0 then device_sync.uptime_sec end, devices.uptime_sec),
    free_heap = coalesce(case when device_sync.free_heap >= 0 then device_sync.free_heap end, devices.free_heap),
    ota_slot = coalesce(device_sync.ota_slot, devices.ota_slot),
    fw_version = coalesce(device_sync.fw_version, devices.fw_version),
    desired_mode = v_mode,
    pending_chime = false
  where devices.id = v_id;

  v_interval := case when d.viewer_active_until is not null and d.viewer_active_until > now()
                     then 3 else 120 end;

  if v_mode like 'slot\_%' then
    select jsonb_build_object('slot', s.slot_number, 'name', s.name, 'fps', s.fps, 'frames', s.frames)
      into v_slot
      from public.animation_slots s
     where s.device_id = v_id and s.slot_number = substring(v_mode from 6)::int;
  end if;

  return jsonb_build_object(
    'desired_mode', v_mode,
    'brightness', d.brightness,
    'panel_led_mode', d.panel_led_mode,
    'clock_24h', d.clock_24h,
    'sound_enabled', d.sound_enabled,
    'chime_style', d.chime_style,
    'pending_chime', v_chime,
    'pomodoro_state', d.pomodoro_state,
    'poll_interval_sec', v_interval,
    'latest_fw_version', d.latest_fw_version,
    'ota_url', d.ota_url,
    'active_slot_frames', v_slot
  );
end $$;

revoke all on function public.device_sync(int, bigint, int, text, text, text) from public;
grant execute on function public.device_sync(int, bigint, int, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------- AI daily cap (5/day, UTC)
create function public.claim_ai_generation(p_user uuid, p_cap int default 5) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_count int; v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  select count(*) into v_count from public.ai_generation_logs
   where user_id = p_user
     and created_at >= (date_trunc('day', now() at time zone 'utc') at time zone 'utc');
  if v_count >= p_cap then
    return null;
  end if;
  insert into public.ai_generation_logs (user_id) values (p_user) returning id into v_id;
  return v_id;
end $$;

create function public.refund_ai_generation(p_id uuid) returns void
language sql security definer set search_path = public, pg_temp as $$
  delete from public.ai_generation_logs where id = p_id;
$$;

revoke all on function public.claim_ai_generation(uuid, int) from public, anon, authenticated;
revoke all on function public.refund_ai_generation(uuid) from public, anon, authenticated;
grant execute on function public.claim_ai_generation(uuid, int) to service_role;
grant execute on function public.refund_ai_generation(uuid) to service_role;

-- Remaining generations today for the signed-in user (SECURITY INVOKER, RLS-scoped)
create function public.ai_quota_remaining() returns int
language sql stable security invoker set search_path = public, pg_temp as $$
  select greatest(0, 5 - count(*))::int from public.ai_generation_logs
   where user_id = (select auth.uid())
     and created_at >= (date_trunc('day', now() at time zone 'utc') at time zone 'utc');
$$;
revoke all on function public.ai_quota_remaining() from public, anon;
grant execute on function public.ai_quota_remaining() to authenticated;
