-- Budget Tracker schema.
-- Run this once in the Supabase SQL editor.
-- It replaces the old visit-tracker tables. All app access is server-side
-- through the service role key; browser roles are denied entirely.

create extension if not exists pgcrypto;

-- Supabase already has these roles. The guard keeps the script portable
-- (for example, when testing against a plain Postgres instance).
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit;
  end if;
end
$$;

drop function if exists public.get_visits(text);
drop table if exists public.visits cascade;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_key text not null unique,
  password_hash text not null,
  is_admin boolean not null default false,
  currency text not null default 'RWF' check (currency in ('RWF', 'CDF', 'USD')),
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  token_hash text primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_id_idx on public.sessions (user_id);
create index if not exists sessions_expires_at_idx on public.sessions (expires_at);

create table if not exists public.months (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  salary numeric(14, 2) not null default 0 check (salary >= 0),
  notes text,
  created_at timestamptz not null default now(),
  unique (user_id, month)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  month_id uuid not null references public.months(id) on delete cascade,
  name text not null,
  amount numeric(14, 2) not null check (amount > 0),
  subcategory text not null,
  date date not null default current_date,
  paid_with text check (paid_with in ('Cash', 'Mobile money', 'Bank', 'Card')),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists transactions_month_idx on public.transactions (month_id);
create index if not exists transactions_user_date_idx on public.transactions (user_id, date desc);
create index if not exists transactions_month_date_idx on public.transactions (month_id, date desc);
create index if not exists transactions_month_category_idx on public.transactions (month_id, subcategory);
create index if not exists transactions_user_category_idx on public.transactions (user_id, subcategory);
create index if not exists transactions_month_paid_idx on public.transactions (month_id, paid_with);

-- Borrowing from savings is stored as a transaction with subcategory 'borrowed'.
-- Repayments are recorded against that borrowing transaction.
create table if not exists public.savings_repayments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  borrowing_id uuid not null references public.transactions(id) on delete cascade,
  month_id uuid references public.months(id) on delete set null,
  amount numeric(14, 2) not null check (amount > 0),
  notes text,
  paid_at timestamptz not null default now()
);

create index if not exists savings_repayments_user_idx on public.savings_repayments (user_id, paid_at desc);
create index if not exists savings_repayments_borrowing_idx on public.savings_repayments (borrowing_id);

alter table public.users enable row level security;
alter table public.sessions enable row level security;
alter table public.months enable row level security;
alter table public.transactions enable row level security;
alter table public.savings_repayments enable row level security;

revoke all on public.users from anon, authenticated;
revoke all on public.sessions from anon, authenticated;
revoke all on public.months from anon, authenticated;
revoke all on public.transactions from anon, authenticated;
revoke all on public.savings_repayments from anon, authenticated;
