-- =====================================================================
-- PATCH PUNTEGGIO — modello AD AVANZAMENTO (set-based)
-- Sostituisce la view leaderboard su un DB già creato. Rilanciabile.
-- Per ogni turno: punti del turno × (squadre previste vincenti che sono
-- realmente arrivate a quel turno), a prescindere dall'avversario.
-- =====================================================================

create or replace view public.leaderboard with (security_invoker = on) as
with actual as (
  select m.round, m.winner_team_id as team_id
  from public.matches m
  where m.winner_team_id is not null
),
pred as (
  select pr.user_id, m.round, pr.predicted_winner_team_id as team_id
  from public.predictions pr
  join public.matches m on m.id = pr.match_id
),
round_score as (
  select p.user_id, sum(rp.points) as pts
  from pred p
  join actual a       on a.round = p.round and a.team_id = p.team_id
  join public.round_points rp on rp.round = p.round
  group by p.user_id
),
finalist_score as (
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
