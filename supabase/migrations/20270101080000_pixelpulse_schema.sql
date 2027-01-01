-- PixelPulse core schema: devices, pairing_codes, animation_slots, ai_generation_logs
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- devices
create table public.devices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'PixelPulse'
    check (char_length(btrim(name)) between 1 and 40 and name !~ '[[:cntrl:]]'),
  device_secret_hash text not null check (device_secret_hash ~ '^[0-9a-f]{64}$'),
  desired_mode text not null default 'clock'
    check (desired_mode in ('clock','pomodoro','slot_1','slot_2','slot_3','slot_4','slot_5')),
  brightness int not null default 80 check (brightness between 10 and 100),
  panel_led_mode text not null default 'synced'
    check (panel_led_mode in ('on','heartbeat','synced','off')),
  clock_24h boolean not null default true,
  sound_enabled boolean not null default true,
  chime_style text not null default 'soft' check (chime_style in ('soft','retro','triad','ping')),
  pomodoro_state jsonb not null default '{}'::jsonb
    check (jsonb_typeof(pomodoro_state) = 'object' and octet_length(pomodoro_state::text) <= 2048),
  pending_chime boolean not null default false,
  viewer_active_until timestamptz,
  last_seen_at timestamptz,
  rssi int check (rssi between -127 and 0),
  uptime_sec bigint check (uptime_sec >= 0),
  free_heap int check (free_heap >= 0),
  ota_slot text check (ota_slot in ('app0','app1')),
  fw_version text check (fw_version ~ '^[0-9A-Za-z][0-9A-Za-z.+_-]{0,31}$'),
  latest_fw_version text check (latest_fw_version ~ '^[0-9A-Za-z][0-9A-Za-z.+_-]{0,31}$'),
  ota_url text check (ota_url ~ '^https://[^[:space:]]{1,500}$'),
  created_at timestamptz not null default now()
);
create index devices_owner_id_idx on public.devices (owner_id);

alter table public.devices enable row level security;

create policy devices_select_own on public.devices for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy devices_update_own on public.devices for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy devices_delete_own on public.devices for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- Column-level privileges: anon gets nothing; owners can never read the secret hash
-- and can never write telemetry, OTA fields, owner_id or the hash.
revoke all on public.devices from anon, authenticated;
grant select (id, owner_id, name, desired_mode, brightness, panel_led_mode, clock_24h,
  sound_enabled, chime_style, pomodoro_state, pending_chime, viewer_active_until,
  last_seen_at, rssi, uptime_sec, free_heap, ota_slot, fw_version, latest_fw_version,
  ota_url, created_at) on public.devices to authenticated;
grant update (name, desired_mode, brightness, panel_led_mode, clock_24h, sound_enabled,
  chime_style, pomodoro_state, pending_chime, viewer_active_until) on public.devices to authenticated;
grant delete on public.devices to authenticated;

-- viewer_active_until may never be pushed more than 5 minutes into the future
create function public.clamp_viewer_active_until() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.viewer_active_until is not null
     and new.viewer_active_until > now() + interval '5 minutes' then
    new.viewer_active_until := now() + interval '5 minutes';
  end if;
  return new;
end $$;
create trigger devices_clamp_viewer before insert or update on public.devices
  for each row execute function public.clamp_viewer_active_until();

-- ---------------------------------------------------------------- pairing_codes
create table public.pairing_codes (
  code text primary key check (code ~ '^[A-Z0-9]{4}-[A-Z0-9]{4}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '10 minutes',
  used boolean not null default false,
  created_at timestamptz not null default now()
);
create index pairing_codes_user_id_idx on public.pairing_codes (user_id);

alter table public.pairing_codes enable row level security;
create policy pairing_codes_select_own on public.pairing_codes for select to authenticated
  using ((select auth.uid()) = user_id);
create policy pairing_codes_insert_own on public.pairing_codes for insert to authenticated
  with check ((select auth.uid()) = user_id and used = false);

revoke all on public.pairing_codes from anon, authenticated;
grant select on public.pairing_codes to authenticated;
grant insert (code, user_id) on public.pairing_codes to authenticated; -- expires_at/used are server-controlled

create function public.limit_pairing_code_rate() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if (select count(*) from public.pairing_codes
      where user_id = new.user_id and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too many pairing codes requested' using errcode = 'PT429';
  end if;
  return new;
end $$;
create trigger pairing_codes_rate_limit before insert on public.pairing_codes
  for each row execute function public.limit_pairing_code_rate();

-- ---------------------------------------------------------------- animation_slots
-- frames: jsonb array (1..8) of 384-char RGB hex strings (64 pixels x RRGGBB, row-major)
create function public.valid_frames(f jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when jsonb_typeof(f) <> 'array' then false
    when jsonb_array_length(f) not between 1 and 8 then false
    else not exists (
      select 1 from jsonb_array_elements(f) e
      where jsonb_typeof(e) <> 'string' or (e #>> '{}') !~ '^[0-9a-fA-F]{384}$'
    )
  end
$$;

create table public.animation_slots (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.devices(id) on delete cascade,
  slot_number int not null check (slot_number between 1 and 5),
  name text not null default 'Slot'
    check (char_length(btrim(name)) between 1 and 40 and name !~ '[[:cntrl:]]'),
  fps int not null default 2 check (fps between 1 and 10),
  frames jsonb not null check (public.valid_frames(frames)),
  updated_at timestamptz not null default now(),
  unique (device_id, slot_number)
);

alter table public.animation_slots enable row level security;
create policy animation_slots_select_own on public.animation_slots for select to authenticated
  using (exists (select 1 from public.devices d where d.id = device_id and d.owner_id = (select auth.uid())));
create policy animation_slots_insert_own on public.animation_slots for insert to authenticated
  with check (exists (select 1 from public.devices d where d.id = device_id and d.owner_id = (select auth.uid())));
create policy animation_slots_update_own on public.animation_slots for update to authenticated
  using (exists (select 1 from public.devices d where d.id = device_id and d.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.devices d where d.id = device_id and d.owner_id = (select auth.uid())));
create policy animation_slots_delete_own on public.animation_slots for delete to authenticated
  using (exists (select 1 from public.devices d where d.id = device_id and d.owner_id = (select auth.uid())));

revoke all on public.animation_slots from anon, authenticated;
grant select, insert, update, delete on public.animation_slots to authenticated;

-- ---------------------------------------------------------------- ai_generation_logs
create table public.ai_generation_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index ai_generation_logs_user_day_idx on public.ai_generation_logs (user_id, created_at desc);

alter table public.ai_generation_logs enable row level security;
create policy ai_logs_select_own on public.ai_generation_logs for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.ai_generation_logs from anon, authenticated;
grant select on public.ai_generation_logs to authenticated; -- writes happen only via service role
