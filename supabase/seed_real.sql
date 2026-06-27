-- =====================================================================
-- Bracket Challenge · Mondiali 2026 — SEED REALE
-- Da eseguire domenica quando arriva il tabellone ufficiale.
--
-- ISTRUZIONI:
-- 1. Riempi i 32 nomi e i codici ISO (colonna `code`) qui sotto.
--    code = codice ISO 3166-1 alpha-2 minuscolo (es. 'it', 'fr', 'us')
--    Eccezioni: Inghilterra='gb-eng', Galles='gb-wls', Scozia='gb-sct'
--    Riferimento: https://flagcdn.com  (cerca la nazione per verificare)
--
-- 2. Riempi gli abbinamenti R32 nella sezione "Abbinamenti Sedicesimi".
--    Ogni riga = una partita. L'ordine conta: team_a vs team_b.
--    Il cablaggio feeds_into è calcolato automaticamente dallo stesso
--    algoritmo del seed demo (slot dispari → slot 'a', pari → slot 'b').
--
-- 3. Incolla l'intero file nell'SQL Editor di Supabase ed eseguilo.
--    ATTENZIONE: cancella predictions e risultati esistenti!
-- =====================================================================

-- Reset dati di gioco (mantiene profili/utenti) ----------------------
delete from public.predictions;
update public.matches set winner_team_id = null, team_a_id = null, team_b_id = null;
delete from public.matches;
delete from public.teams;
alter sequence public.teams_id_seq restart with 1;
alter sequence public.matches_id_seq restart with 1;
update public.profiles set has_submitted = false;
update public.app_settings set predictions_locked = false where id = 1;

-- =====================================================================
-- 32 SQUADRE — riempi nome e codice ISO
-- Mantieni l'ordine: la posizione nella INSERT determina l'id (1-32),
-- che viene usato negli abbinamenti sotto.
-- =====================================================================
insert into public.teams (name, code, flag) values
--  Slot  Nome             ISO      Emoji (opzionale, lascia invariato se non sai)
  /* 01 */ ('???',         '??',    '🏳️'),
  /* 02 */ ('???',         '??',    '🏳️'),
  /* 03 */ ('???',         '??',    '🏳️'),
  /* 04 */ ('???',         '??',    '🏳️'),
  /* 05 */ ('???',         '??',    '🏳️'),
  /* 06 */ ('???',         '??',    '🏳️'),
  /* 07 */ ('???',         '??',    '🏳️'),
  /* 08 */ ('???',         '??',    '🏳️'),
  /* 09 */ ('???',         '??',    '🏳️'),
  /* 10 */ ('???',         '??',    '🏳️'),
  /* 11 */ ('???',         '??',    '🏳️'),
  /* 12 */ ('???',         '??',    '🏳️'),
  /* 13 */ ('???',         '??',    '🏳️'),
  /* 14 */ ('???',         '??',    '🏳️'),
  /* 15 */ ('???',         '??',    '🏳️'),
  /* 16 */ ('???',         '??',    '🏳️'),
  /* 17 */ ('???',         '??',    '🏳️'),
  /* 18 */ ('???',         '??',    '🏳️'),
  /* 19 */ ('???',         '??',    '🏳️'),
  /* 20 */ ('???',         '??',    '🏳️'),
  /* 21 */ ('???',         '??',    '🏳️'),
  /* 22 */ ('???',         '??',    '🏳️'),
  /* 23 */ ('???',         '??',    '🏳️'),
  /* 24 */ ('???',         '??',    '🏳️'),
  /* 25 */ ('???',         '??',    '🏳️'),
  /* 26 */ ('???',         '??',    '🏳️'),
  /* 27 */ ('???',         '??',    '🏳️'),
  /* 28 */ ('???',         '??',    '🏳️'),
  /* 29 */ ('???',         '??',    '🏳️'),
  /* 30 */ ('???',         '??',    '🏳️'),
  /* 31 */ ('???',         '??',    '🏳️'),
  /* 32 */ ('???',         '??',    '🏳️');

-- =====================================================================
-- SCHELETRO DEL TABELLONE (31 partite) — non toccare
-- =====================================================================
insert into public.matches (round, slot)
  select 'R32'::round_type, g from generate_series(1,16) g
  union all select 'R16'::round_type, g from generate_series(1,8) g
  union all select 'QF'::round_type,  g from generate_series(1,4) g
  union all select 'SF'::round_type,  g from generate_series(1,2) g
  union all select 'F'::round_type,   1;

-- Cablaggio feeds_into (automatico) — non toccare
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

-- =====================================================================
-- ABBINAMENTI SEDICESIMI (R32) — riempi con le 16 partite reali
-- slot 1 → vincitore va all'Ottavo slot 1 lato 'a'
-- slot 2 → vincitore va all'Ottavo slot 1 lato 'b'
-- slot 3 → vincitore va all'Ottavo slot 2 lato 'a'  ... e così via
--
-- team_a_id e team_b_id = id della squadra (posizione nella INSERT sopra)
-- =====================================================================
update public.matches m set
  team_a_id = v.a,
  team_b_id = v.b
from (values
  --  slot  team_a  team_b   (sostituisci con gli id reali)
  (1,  1,  2),   -- partita 1: squadra 1 vs squadra 2
  (2,  3,  4),   -- partita 2
  (3,  5,  6),
  (4,  7,  8),
  (5,  9,  10),
  (6,  11, 12),
  (7,  13, 14),
  (8,  15, 16),
  (9,  17, 18),
  (10, 19, 20),
  (11, 21, 22),
  (12, 23, 24),
  (13, 25, 26),
  (14, 27, 28),
  (15, 29, 30),
  (16, 31, 32)
) as v(slot, a, b)
where m.round = 'R32' and m.slot = v.slot;
