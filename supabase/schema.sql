-- Aeronic-only objects. Existing ClipBridge objects are not modified.
create table public.aeronic_waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  consent_at timestamptz not null default now(),
  consent_version text not null default '2026-10-19',
  created_at timestamptz not null default now(),
  removal_token_hash text not null unique,
  constraint aeronic_email_normalized check (email = lower(btrim(email)) and length(email) between 5 and 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
  constraint aeronic_token_hash_valid check (removal_token_hash ~ '^[a-f0-9]{64}$')
);
create table public.aeronic_waitlist_limits (
  bucket text primary key,
  hits integer not null check (hits > 0),
  expires_at timestamptz not null
);
create index aeronic_waitlist_limits_expiry on public.aeronic_waitlist_limits(expires_at);
alter table public.aeronic_waitlist enable row level security;
alter table public.aeronic_waitlist_limits enable row level security;
revoke all on public.aeronic_waitlist, public.aeronic_waitlist_limits from public, anon, authenticated;
grant select, insert, update, delete on public.aeronic_waitlist, public.aeronic_waitlist_limits to service_role;
create policy aeronic_service_access on public.aeronic_waitlist for all to service_role using (true) with check (true);
create policy aeronic_limits_service_access on public.aeronic_waitlist_limits for all to service_role using (true) with check (true);

create function public.aeronic_waitlist_action(
  p_action text,
  p_email text,
  p_token_hash text,
  p_fingerprint text,
  p_consent boolean
) returns jsonb
language plpgsql security invoker set search_path = ''
as $function$
declare
  v_hits integer;
  v_inserted uuid;
  v_now timestamptz := now();
begin
  if p_action is null or p_action not in ('join', 'remove')
     or p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$'
     or p_fingerprint is null or p_fingerprint !~ '^[a-f0-9]{64}$' then
    return jsonb_build_object('status', 'invalid');
  end if;
  if p_action = 'join' and (p_consent is distinct from true or p_email is null
     or length(p_email) not between 5 and 254
     or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$') then
    return jsonb_build_object('status', 'invalid');
  end if;
  -- Both counters are atomically updated. They persist across function isolates.
  delete from public.aeronic_waitlist_limits where expires_at < v_now;
  insert into public.aeronic_waitlist_limits(bucket, hits, expires_at)
  values ('global:' || p_action, 1, v_now + interval '1 hour')
  on conflict (bucket) do update set hits = aeronic_waitlist_limits.hits + 1
  returning hits into v_hits;
  if v_hits > 300 then return jsonb_build_object('status', 'rate_limited'); end if;
  insert into public.aeronic_waitlist_limits(bucket, hits, expires_at)
  values ('network:' || p_action || ':' || p_fingerprint, 1, v_now + interval '15 minutes')
  on conflict (bucket) do update set hits = aeronic_waitlist_limits.hits + 1
  returning hits into v_hits;
  if v_hits > 12 then return jsonb_build_object('status', 'rate_limited'); end if;
  if p_action = 'remove' then
    delete from public.aeronic_waitlist where removal_token_hash = p_token_hash;
    return jsonb_build_object('status', 'ok');
  end if;
  insert into public.aeronic_waitlist(email, removal_token_hash)
  values (lower(btrim(p_email)), p_token_hash)
  on conflict (email) do nothing
  returning id into v_inserted;
  return jsonb_build_object('status', 'ok', 'created', v_inserted is not null);
end
$function$;
revoke all on function public.aeronic_waitlist_action(text,text,text,text,boolean) from public, anon, authenticated;
grant execute on function public.aeronic_waitlist_action(text,text,text,text,boolean) to service_role;
comment on table public.aeronic_waitlist is 'Aeronic email waitlist. No public reads or direct browser writes. Managed through the aeronic-waitlist Edge Function.';
notify pgrst, 'reload schema';

