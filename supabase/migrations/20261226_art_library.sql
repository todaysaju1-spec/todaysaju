-- Only the authenticated app server writes entries after a paid main reading.
create table if not exists public.saju_art_library (
  user_id uuid not null references auth.users(id) on delete cascade,
  artwork_key text not null,
  selection jsonb not null,
  received_at timestamptz not null default now(),
  primary key (user_id, artwork_key)
);
alter table public.saju_art_library enable row level security;
revoke all on public.saju_art_library from anon, authenticated, public;
grant select, insert, update on public.saju_art_library to service_role;
