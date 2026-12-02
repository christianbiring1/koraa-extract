-- Run this once in the Supabase SQL editor.
-- Change the passcode below to your own long, random value BEFORE running.

create extension if not exists pgcrypto;

create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  country text,
  province text,
  city text,
  locality text,
  neighbourhood text,
  place_path text,
  latitude double precision,
  longitude double precision,
  accuracy double precision,
  location_method text,
  ip text,
  user_agent text,
  browser text,
  os text,
  device text,
  screen text,
  viewport text,
  language text,
  languages text,
  timezone text,
  cpu_cores integer,
  device_memory double precision,
  touch boolean,
  referrer text,
  page text
);

create index if not exists visits_created_at_idx
  on public.visits (created_at desc);

alter table public.visits enable row level security;

drop policy if exists "anon can insert visits" on public.visits;

create policy "anon can insert visits"
  on public.visits
  for insert
  to anon
  with check (true);

create or replace function public.get_visits(passcode text)
returns setof public.visits
language plpgsql
security definer
set search_path = public
as $$
begin
  if passcode is distinct from 'CHANGE-ME-TO-A-LONG-RANDOM-PASSCODE' then
    raise exception 'Unauthorized';
  end if;

  return query
    select *
    from public.visits
    order by created_at desc
    limit 500;
end;
$$;

revoke all on function public.get_visits(text) from public;
grant execute on function public.get_visits(text) to anon;
grant insert on public.visits to anon;
