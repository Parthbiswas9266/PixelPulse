-- Cloud Pull OTA bucket. Public read (HTTPUpdate over HTTPS); uploads only via service role / dashboard
-- (no storage.objects INSERT/UPDATE/DELETE policies exist for anon or authenticated).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('firmware', 'firmware', true, 4194304, array['application/octet-stream'])
on conflict (id) do nothing;
