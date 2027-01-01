-- Postgres regex repetition is capped at 255, so the 384-char length is checked separately.
create or replace function public.valid_frames(f jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when jsonb_typeof(f) <> 'array' then false
    when jsonb_array_length(f) not between 1 and 8 then false
    else not exists (
      select 1 from jsonb_array_elements(f) e
      where jsonb_typeof(e) <> 'string'
         or char_length(e #>> '{}') <> 384
         or (e #>> '{}') !~ '^[0-9a-fA-F]+$'
    )
  end
$$;
