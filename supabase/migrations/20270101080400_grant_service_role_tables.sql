-- Edge Functions use the service role; explicitly grant table access (Data API default grants are off).
grant select, insert, update, delete on public.devices, public.pairing_codes,
  public.animation_slots, public.ai_generation_logs to service_role;
