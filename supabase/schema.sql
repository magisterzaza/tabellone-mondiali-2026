-- =====================================================================
-- Bracket Challenge · Mondiali 2026 — SCHEMA
-- Esegui questo file nell'SQL Editor di Supabase (una sola volta).
-- =====================================================================

create type round_type as enum ('R32','R16','QF','SF','F');

-- 1.1 PROFILI (estende auth.users) -----------------------------------
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  username      text unique not null,
  is_admin      boolean not null default false,
  has_submitted boolean not null default false,   -- lock-in per utente
  created_at    timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base  text;
  final text;
  n     int := 0;
begin
  base := coalesce(nullif(new.raw_user_meta_data->>'username', ''), split_part(new.email, '@', 1));
  final := base;
  -- Garantisce l'unicità del nickname (la colonna username è UNIQUE).
  while exists (select 1 from public.profiles where username = final) loop
    n := n + 1;
    final := base || n::text;
  end loop;
  insert into public.profiles (id, username) values (new.id, final);
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 1.2 SQUADRE ---------------------------------------------------------
create table public.teams (
  id   serial primary key,
  name text not null,
  code text,
  flag text
);

-- 1.3 PARTITE ---------------------------------------------------------
create table public.matches (
  id                  serial primary key,
  round               round_type not null,
  slot                int not null,
  team_a_id           int references teams(id),
  team_b_id           int references teams(id),
  winner_team_id      int references teams(id),       -- RISULTATO REALE (Admin)
  feeds_into_match_id int references matches(id),
  feeds_into_slot     char(1) check (feeds_into_slot in ('a','b')),
  unique (round, slot)
);

-- 1.4 CONFIG PUNTEGGIO -----------------------------------------------
create table public.round_points (
  round  round_type primary key,
  points int not null
);
insert into public.round_points (round, points) values
  ('R32',1),('R16',2),('QF',3),('SF',4),('F',6);

-- 1.5 PRONOSTICI ------------------------------------------------------
create table public.predictions (
  user_id                  uuid references profiles(id) on delete cascade,
  match_id                 int  references matches(id)  on delete cascade,
  predicted_winner_team_id int  references teams(id) not null,
  created_at               timestamptz default now(),
  primary key (user_id, match_id)
);

-- 1.6 IMPOSTAZIONI GLOBALI -------------------------------------------
create table public.app_settings (
  id                 int primary key default 1,
  predictions_locked boolean not null default false,
  lock_at            timestamptz,
  constraint single_row check (id = 1)
);
insert into public.app_settings (id) values (1);

-- =====================================================================
-- HELPER
-- =====================================================================
create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- Anti-escalation: protegge is_admin e impedisce di riaprire un pronostico.
create or replace function public.protect_profile_flags()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() IS NULL => operazione server/dashboard (service_role): consentita.
  if auth.uid() is null then
    return new;
  end if;

  if new.is_admin is distinct from old.is_admin and not public.is_admin() then
    raise exception 'Solo un admin puo modificare is_admin';
  end if;

  if old.has_submitted = true and new.has_submitted = false and not public.is_admin() then
    raise exception 'Non puoi riaprire un pronostico gia inviato';
  end if;

  return new;
end; $$;

create trigger trg_protect_profile_flags
  before update on public.profiles
  for each row execute function public.protect_profile_flags();

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table public.profiles     enable row level security;
alter table public.teams        enable row level security;
alter table public.matches      enable row level security;
alter table public.round_points enable row level security;
alter table public.predictions  enable row level security;
alter table public.app_settings enable row level security;

create policy "profiles_read"   on public.profiles for select using (true);
create policy "profiles_update" on public.profiles for update
  using (auth.uid() = id) with check (auth.uid() = id);

create policy "teams_read"    on public.teams        for select using (true);
create policy "teams_admin"   on public.teams        for all using (is_admin()) with check (is_admin());
create policy "matches_read"  on public.matches      for select using (true);
create policy "matches_admin" on public.matches      for all using (is_admin()) with check (is_admin());
create policy "rp_read"       on public.round_points for select using (true);
create policy "rp_admin"      on public.round_points for all using (is_admin()) with check (is_admin());
create policy "settings_read" on public.app_settings for select using (true);
create policy "settings_admin"on public.app_settings for all using (is_admin()) with check (is_admin());

create policy "pred_read_own" on public.predictions for select
  using (auth.uid() = user_id);
-- Dopo la chiusura (lock) tutti possono leggere i pronostici altrui (sola lettura).
create policy "pred_read_after_lock" on public.predictions for select
  using ((select predictions_locked from public.app_settings where id = 1));
create policy "pred_insert_own" on public.predictions for insert
  with check (
    auth.uid() = user_id
    and not (select predictions_locked from public.app_settings where id = 1)
    and not (select has_submitted     from public.profiles     where id = auth.uid())
  );
-- Nessuna UPDATE/DELETE sui pronostici => lock-in garantito dal DB.

-- =====================================================================
-- CLASSIFICA (sempre live)
-- =====================================================================
-- Punteggio AD AVANZAMENTO: per ogni turno, conta le squadre che l'utente ha
-- previsto come vincenti di quel turno e che vi sono ARRIVATE davvero, a
-- prescindere dall'avversario. Il tabellone dell'utente può divergere da quello reale.
create or replace view public.leaderboard with (security_invoker = on) as
with actual as (   -- squadre realmente vincenti, per turno
  select m.round, m.winner_team_id as team_id
  from public.matches m
  where m.winner_team_id is not null
),
pred as (          -- squadre previste come vincenti dall'utente, per turno
  select pr.user_id, m.round, pr.predicted_winner_team_id as team_id
  from public.predictions pr
  join public.matches m on m.id = pr.match_id
),
round_score as (   -- punti del turno per ogni avanzamento azzeccato
  select p.user_id, sum(rp.points) as pts
  from pred p
  join actual a       on a.round = p.round and a.team_id = p.team_id
  join public.round_points rp on rp.round = p.round
  group by p.user_id
),
finalist_score as ( -- bonus +5 per ogni finalista (vincente di semifinale) azzeccato
  select p.user_id, 5 * count(*) as pts
  from pred p
  join actual a on a.round = p.round and a.team_id = p.team_id
  where p.round = 'SF'
  group by p.user_id
)
select prof.id, prof.username,
       coalesce((select pts from round_score    rs where rs.user_id = prof.id), 0)
     + coalesce((select pts from finalist_score fs where fs.user_id = prof.id), 0) as total_points
from public.profiles prof
order by total_points desc;

grant select on public.leaderboard to authenticated;

-- =====================================================================
-- REALTIME: abilita gli eventi su `matches` (classifica live)
-- =====================================================================
do $$ begin
  alter publication supabase_realtime add table public.matches;
exception when duplicate_object then null;
end $$;
