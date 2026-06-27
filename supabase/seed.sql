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
-- code = ISO 3166-1 alpha-2 (usato per flagcdn.com)
-- Eccezioni: gb-eng (Inghilterra), gb-wls (Galles), gb-sct (Scozia)
insert into public.teams (name, code, flag) values
  ('Italia','it','🇮🇹'),('Francia','fr','🇫🇷'),('Brasile','br','🇧🇷'),('Argentina','ar','🇦🇷'),
  ('Spagna','es','🇪🇸'),('Germania','de','🇩🇪'),('Inghilterra','gb-eng','🏴󠁧󠁢󠁥󠁮󠁧󠁿'),('Portogallo','pt','🇵🇹'),
  ('Olanda','nl','🇳🇱'),('Belgio','be','🇧🇪'),('Croazia','hr','🇭🇷'),('Uruguay','uy','🇺🇾'),
  ('USA','us','🇺🇸'),('Messico','mx','🇲🇽'),('Giappone','jp','🇯🇵'),('Corea del Sud','kr','🇰🇷'),
  ('Marocco','ma','🇲🇦'),('Senegal','sn','🇸🇳'),('Colombia','co','🇨🇴'),('Danimarca','dk','🇩🇰'),
  ('Svizzera','ch','🇨🇭'),('Polonia','pl','🇵🇱'),('Serbia','rs','🇷🇸'),('Australia','au','🇦🇺'),
  ('Canada','ca','🇨🇦'),('Ecuador','ec','🇪🇨'),('Ghana','gh','🇬🇭'),('Camerun','cm','🇨🇲'),
  ('Nigeria','ng','🇳🇬'),('Cile','cl','🇨🇱'),('Norvegia','no','🇳🇴'),('Austria','at','🇦🇹');

-- Scheletro del tabellone (31 partite) -------------------------------
insert into public.matches (round, slot)
  select 'R32'::round_type, g from generate_series(1,16) g
  union all select 'R16'::round_type, g from generate_series(1,8) g
  union all select 'QF'::round_type,  g from generate_series(1,4) g
  union all select 'SF'::round_type,  g from generate_series(1,2) g
  union all select 'F'::round_type,   1;

-- Cablaggio feeds_into -----------------------------------------------
with nextr (cur, nxt) as (
  values ('R32'::round_type,'R16'::round_type),
         ('R16'::round_type,'QF'::round_type),
         ('QF'::round_type,'SF'::round_type),
         ('SF'::round_type,'F'::round_type)
)
update public.matches m
set feeds_into_match_id = parent.id,
    feeds_into_slot     = case when m.slot % 2 = 1 then 'a' else 'b' end
from nextr n
join public.matches parent on parent.round = n.nxt
where m.round = n.cur
  and parent.slot = ((m.slot + 1) / 2);

-- Assegna le 32 squadre ai Sedicesimi --------------------------------
update public.matches m
set team_a_id = (m.slot * 2) - 1,
    team_b_id = (m.slot * 2)
where m.round = 'R32'::round_type;
