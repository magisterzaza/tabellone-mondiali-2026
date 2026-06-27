# Handoff — Bracket Challenge Mondiali 2026

## Contesto del progetto

App web full-stack per pronosticare il tabellone della fase finale dei Mondiali 2026.
Stack: **Next.js 15 (App Router) + Supabase (Postgres, Auth, RLS) + Tailwind + Vercel**.

Cartella locale: `C:\Users\ettor\mondiali-2026-bracket\`

---

## Stato attuale (fine sessione precedente)

### Cosa funziona ✓
- Schema DB completo su Supabase (schema.sql eseguito, seed.sql eseguito)
- Auth con magic link (email OTP via Supabase Auth)
- Tabellone interattivo con cascata: l'utente riempie TUTTI i turni (R32→F) dall'inizio, le scelte a monte propagano quelle a valle
- Lock-in pronostico: una sola submission, poi read-only con colori verde/rosso (corretto/sbagliato) — basato su **avanzamento** (squadra ha davvero raggiunto quel turno, indipendentemente dall'avversario)
- Classifica live (Supabase Realtime su tabella `matches`)
- Pannello Admin: imposta risultati reali, propaga il vincitore al turno successivo
- Visualizzazione tabelloni altrui dopo il lock
- Protezione anti-escalation: trigger `protect_profile_flags` impedisce auto-promozione a `is_admin`

### Stato DB Supabase
- **Progetto:** `https://gcazhuehoxeuibwpjvna.supabase.co`
- **Utente di test:** Ettore — `id: fe169668-9cd7-47ba-af56-adb9d87428df`
  - `has_submitted: true` (pronostico già inviato)
  - `is_admin: false` ← **da impostare a `true`** per testare il pannello Admin
- 32 squadre demo caricate, 31 match cablati (feeds_into completo)

---

## Prossimi step da fare (in ordine)

### 1. Diventa Admin (SQL Editor di Supabase)
```sql
update public.profiles set is_admin = true where username = 'Ettore';
```

### 2. Esegui patch_scoring.sql (se non già fatto)
File: `supabase/patch_scoring.sql`
Incolla il contenuto nell'SQL Editor. Aggiorna la view `leaderboard` al modello ad avanzamento.

### 3. Test Admin + scoring
- Vai su `http://localhost:3000/admin`
- Imposta i vincitori dei Sedicesimi
- Verifica che il vincitore avanzi automaticamente agli Ottavi
- Vai su `/leaderboard` e controlla i punti

### 4. Push su GitHub (account diverso dal progetto precedente)
```bash
cd C:\Users\ettor\mondiali-2026-bracket
git remote add origin https://github.com/TUO_USERNAME/mondiali-2026-bracket.git
git push -u origin main
```

### 5. Deploy su Vercel
- Importa il repo da Vercel dashboard
- Aggiungi le variabili d'ambiente:
  - `NEXT_PUBLIC_SUPABASE_URL=https://gcazhuehoxeuibwpjvna.supabase.co`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdjYXpodWVob3hldWlid3Bqdm5hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0OTM4OTgsImV4cCI6MjA5ODA2OTg5OH0.mWwqPX3iWU5L0MWvPG7um1e1N6MmHBYsgZXlPNBhPHo`
- In Supabase → Authentication → URL Configuration:
  - aggiorna `Site URL` e `Redirect URLs` con l'URL Vercel

---

## Architettura file principali

| File | Ruolo |
|------|-------|
| `supabase/schema.sql` | Schema completo (tipi, tabelle, RLS, trigger, view leaderboard, realtime) |
| `supabase/seed.sql` | 32 squadre + 31 match + cablaggio feeds_into |
| `supabase/patch_scoring.sql` | Patch standalone per view leaderboard ad avanzamento |
| `supabase/patch_b_c.sql` | Policy pred_read_after_lock + trigger protect_profile_flags + realtime |
| `lib/types.ts` | Tipi TypeScript (Round, Team, Match, LeaderboardRow, ROUNDS) |
| `lib/supabase/client.ts` | createBrowserClient |
| `lib/supabase/server.ts` | createServerClient con cookie |
| `middleware.ts` | Refresh sessione Supabase su ogni request |
| `components/bracket/Bracket.tsx` | **Componente principale** — tabellone con cascata picks |
| `components/AdminPanel.tsx` | Pannello admin per impostare risultati reali |
| `components/LeaderboardLive.tsx` | Classifica con Supabase Realtime |
| `components/Nav.tsx` | Navigazione (mostra Admin link se is_admin) |
| `app/bracket/page.tsx` | Pagina tabellone utente |
| `app/bracket/actions.ts` | Server Action salvataggio pronostici |
| `app/admin/page.tsx` | Pagina admin |
| `app/admin/actions.ts` | setResult() + setLock() |
| `app/leaderboard/page.tsx` | Classifica SSR |
| `app/players/page.tsx` | Lista giocatori (solo dopo lock) |
| `app/players/[id]/page.tsx` | Tabellone read-only di un altro giocatore |
| `app/auth/callback/route.ts` | Handler magic link → sessione |
| `app/auth/signout/route.ts` | Logout |

---

## Scoring model (ad avanzamento)

Una squadra guadagna punti per ogni turno in cui è **realmente arrivata**, indipendentemente dall'avversario nel tabellone dell'utente.

| Turno | Punti |
|-------|-------|
| R32 (Sedicesimi) | +1 |
| R16 (Ottavi) | +2 |
| QF (Quarti) | +3 |
| SF (Semifinali) | +4 |
| Finalista (bonus SF) | +5 aggiuntivi |
| Campione (F) | +6 |

---

## Vincoli di sicurezza (non derogare)

- **Non usare mai la `service_role` key né la password del DB** — solo la `anon key` che sta già in `.env.local`
- La `anon key` è sicura nel frontend perché il DB è protetto da RLS

---

## Note tecniche critiche

- **FK disambiguation PostgREST**: `matches` ha 3 FK verso `teams`. Usare sempre `teams!team_a_id`, `teams!team_b_id`, `teams!winner_team_id` nelle query Supabase
- **Anon key**: usare il JWT legacy `eyJ...` (già in `.env.local`), NON la nuova `sb_publishable_*`
- **Cascata bracket**: `participantsOf()` + `normalize()` in `Bracket.tsx` derivano i partecipanti dei turni successivi dai picks dell'utente, non dai dati reali
- **Avanzamento admin**: `setResult()` in `admin/actions.ts` aggiorna `winner_team_id` E propaga il vincitore nel match del turno successivo via `feeds_into_match_id` + `feeds_into_slot`
