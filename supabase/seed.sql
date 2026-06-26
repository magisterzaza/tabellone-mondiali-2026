-- =====================================================================
-- Bracket Challenge · Mondiali 2026 — SEED (demo)
-- Crea: 32 squadre demo, lo scheletro completo del tabellone (31 match)
-- con il cablaggio feeds_into, e assegna le 32 squadre ai Sedicesimi.
-- Esegui DOPO schema.sql. Rilanciabile (fa prima un reset dei dati di gioco).
-- =====================================================================

-- Reset (mantiene profili/utenti) ------------------------------------
delete from public.predictions;
update public.matches set winner_team_id = null, team_a_id = null, team_b_id = null;
delete from public.matches;
delete from public.teams;
alter sequence public.teams_id_seq restart with 1;
alter sequence public.matches_id_seq restart with 1;

-- 32 squadre demo -----------------------------------------------------
insert into public.teams (name, code, flag) values
  ('Italia','ITA','🇮🇹'),('Francia','FRA','🇫🇷'),('Brasile','BRA','🇧🇷'),('Argentina','ARG','🇦🇷'),
  ('Spagna','ESP','🇪🇸'),('Germania','GER','🇩🇪'),('Inghilterra','ENG','🏴'),('Portogallo','POR','🇵🇹'),
  ('Olanda','NED','🇳🇱'),('Belgio','BEL','🇧🇪'),('Croazia','CRO','🇭🇷'),('Uruguay','URU','🇺🇾'),
  ('USA','USA','🇺🇸'),('Messico','MEX','🇲🇽'),('Giappone','JPN','🇯🇵'),('Corea del Sud','KOR','🇰🇷'),
  ('Marocco','MAR','🇲🇦'),('Senegal','SEN','🇸🇳'),('Colombia','COL','🇨🇴'),('Danimarca','DEN','🇩🇰'),
  ('Svizzera','SUI','🇨🇭'),('Polonia','POL','🇵🇱'),('Serbia','SRB','🇷🇸'),('Australia','AUS','🇦🇺'),
  ('Canada','CAN','🇨🇦'),('Ecuador','ECU','🇪🇨'),('Ghana','GHA','🇬🇭'),('Camerun','CMR','🇨🇲'),
  ('Nigeria','NGA','🇳🇬'),('Cile','CHI','🇨🇱'),('Norvegia','NOR','🇳🇴'),('Austria','AUT','🇦🇹');

-- Scheletro del tabellone (31 partite) -------------------------------
insert into public.matches (round, slot)
  select 'R32', g from generate_series(1,16) g
  union all select 'R16', g from generate_series(1,8) g
  union all select 'QF',  g from generate_series(1,4) g
  union all select 'SF',  g from generate_series(1,2) g
  union all select 'F',   1;

-- Cablaggio feeds_into: slot S del round corrente -> slot ceil(S/2) del successivo
with nextr (cur, nxt) as (
  values ('R32'::round_type,'R16'::round_type),
         ('R16','QF'),('QF','SF'),('SF','F')
)
update public.matches m
set feeds_into_match_id = parent.id,
    feeds_into_slot     = case when m.slot % 2 = 1 then 'a' else 'b' end
from nextr n
join public.matches parent on parent.round = n.nxt
where m.round = n.cur
  and parent.slot = ((m.slot + 1) / 2);

-- Assegna le 32 squadre ai 16 match dei Sedicesimi (team 1 vs 2, 3 vs 4, ...)
update public.matches m
set team_a_id = (m.slot * 2) - 1,
    team_b_id = (m.slot * 2)
where m.round = 'R32';
