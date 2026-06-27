# Handoff — Bracket Challenge Mondiali 2026

## Contesto del progetto

App web full-stack per pronosticare il tabellone della fase finale dei Mondiali 2026.
Stack: **Next.js 15 (App Router) + Supabase (Postgres, Auth, RLS) + Tailwind + Vercel**.

Cartella locale: `C:\Users\ettor\mondiali-2026-bracket\`

---

## Stato attuale (fine sessione)

### Cosa funziona ✓
- Schema DB completo su Supabase (schema.sql eseguito, seed.sql eseguito)
- Auth con magic link (Gmail SMTP via App Password)
- Tabellone interattivo con cascata: l'utente riempie TUTTI i turni (R32→F)
- Lock-in pronostico: una sola submission, poi read-only con colori verde/rosso
- Classifica live (Supabase Realtime su tabella `matches`)
- Pannello Admin: imposta risultati reali, propaga il vincitore al turno successivo
- Visualizzazione tabelloni altrui dopo il lock
- Protezione anti-escalation: trigger `protect_profile_flags`
- Design a tema Mondiali 2026 (navy + tricolore USA/CAN/MEX)
- 306 bandiere PNG in `/public/flags/` (zero dipendenze esterne)
- Navbar responsive (strip scrollabile su mobile)
- Tabellone con snap-scroll su mobile (colonne 82vw)
- **Codice pushato su GitHub** ✓
- **Deploy su Vercel IN CORSO** (l'utente stava completando il deploy)

### Stato DB Supabase
- **Progetto:** `https://gcazhuehoxeuibwpjvna.supabase.co`
- **Utente admin:** Ettore — `is_admin: true`
- **patch_security_invoker.sql**: DA ESEGUIRE su Supabase (risolve warning "Security Definer View")
- 32 squadre demo caricate, codici ISO a 2 lettere aggiornati nel DB

### Repository GitHub
- **URL:** `https://github.com/magisterzaza/tabellone-mondiali-2026.git`
- Branch: `main`
- Account GitHub: `magisterzaza`

### SMTP Email
- **Provider:** Gmail SMTP via App Password
- **Account mittente:** `98ettorezauli@gmail.com`
- **Configurato in:** Supabase → Authentication → Emails → SMTP Settings
- Host: `smtp.gmail.com`, Port: `587`

---

## Prossimi step da completare

### 1. Completare il deploy su Vercel (IN CORSO)
- Importa repo `magisterzaza/tabellone-mondiali-2026` su vercel.com
- Aggiungi le variabili d'ambiente:
  - `NEXT_PUBLIC_SUPABASE_URL=https://gcazhuehoxeuibwpjvna.supabase.co`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdjYXpodWVob3hldWlid3Bqdm5hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0OTM4OTgsImV4cCI6MjA5ODA2OTg5OH0.mWwqPX3iWU5L0MWvPG7um1e1N6MmHBYsgZXlPNBhPHo`
- Clicca Deploy

### 2. Aggiornare Supabase con l'URL Vercel
Dopo il deploy, vai in **Supabase → Authentication → URL Configuration**:
- **Site URL:** `https://<url-vercel>.vercel.app`
- **Redirect URLs:** aggiungi `https://<url-vercel>.vercel.app/auth/callback`

### 3. Eseguire patch_security_invoker.sql
Nell'SQL Editor di Supabase esegui il contenuto di `supabase/patch_security_invoker.sql`:
```sql
alter view public.leaderboard set (security_invoker = on);
```
Risolve il warning "Security Definer View" nel linter di Supabase.

### 4. Configurare cron-job.org (anti-pausa Supabase)
Dopo il deploy: vai su https://cron-job.org, crea account gratuito,
aggiungi un job che pinga `https://<url-vercel>.vercel.app` ogni 5 giorni.
Previene la pausa automatica di Supabase dopo 7 giorni di inattività.

### 5. Domenica — aggiornare il tabellone con squadre reali
Apri `supabase/seed_real.sql`, riempi:
- 32 nomi squadre + codici ISO a 2 lettere (es. 'it', 'fr', 'gb-eng')
- 16 abbinamenti dei Sedicesimi con i numeri di posizione delle squadre
Incolla nell'SQL Editor di Supabase ed esegui.
**ATTENZIONE:** cancella predictions e risultati esistenti — farlo prima che
qualcuno invii pronostici reali.

---

## Architettura file principali

| File | Ruolo |
|------|-------|
| `supabase/schema.sql` | Schema completo (tipi, tabelle, RLS, trigger, view leaderboard, realtime) |
| `supabase/seed.sql` | 32 squadre demo + 31 match + cablaggio feeds_into |
| `supabase/seed_real.sql` | **Template da compilare domenica** con squadre reali |
| `supabase/patch_scoring.sql` | Patch standalone view leaderboard |
| `supabase/patch_security_invoker.sql` | Fix warning security definer (DA ESEGUIRE) |
| `lib/types.ts` | Tipi TypeScript (Round, Team, Match, LeaderboardRow, ROUNDS) |
| `lib/supabase/client.ts` | createBrowserClient |
| `lib/supabase/server.ts` | createServerClient con cookie |
| `middleware.ts` | Refresh sessione Supabase su ogni request |
| `components/bracket/Bracket.tsx` | Tabellone con cascata picks + componente TeamFlag |
| `components/AdminPanel.tsx` | Pannello admin per impostare risultati reali |
| `components/LeaderboardLive.tsx` | Classifica con Supabase Realtime |
| `components/Nav.tsx` | Navigazione responsive (mobile strip + desktop inline) |
| `components/AuthForm.tsx` | Form login magic link |
| `app/bracket/page.tsx` | Pagina tabellone utente |
| `app/bracket/actions.ts` | Server Action salvataggio pronostici |
| `app/admin/page.tsx` | Pagina admin |
| `app/admin/actions.ts` | setResult() + setLock() |
| `app/leaderboard/page.tsx` | Classifica SSR |
| `app/players/page.tsx` | Lista giocatori (solo dopo lock) |
| `app/players/[id]/page.tsx` | Tabellone read-only di un altro giocatore |
| `public/flags/` | 306 bandiere PNG in locale (codici ISO 2 lettere) |
| `docs/SMTP_SETUP.md` | Guida configurazione SMTP (Brevo/Gmail) |

---

## Scoring model (ad avanzamento)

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

- **Non usare mai la `service_role` key né la password del DB** — solo la `anon key`
- La `anon key` è sicura nel frontend perché il DB è protetto da RLS
- Non cambiare la password di `98ettorezauli@gmail.com` (invalida l'App Password SMTP)

---

## Note tecniche critiche

- **FK disambiguation PostgREST**: usare sempre `teams!team_a_id`, `teams!team_b_id`,
  `teams!winner_team_id` nelle query Supabase
- **Bandiere**: in `/public/flags/{code}.png` con codici ISO a 2 lettere minuscoli.
  Eccezioni: `gb-eng` (Inghilterra), `gb-sct` (Scozia), `gb-wls` (Galles)
- **Cascata bracket**: `participantsOf()` + `normalize()` in `Bracket.tsx` derivano
  i partecipanti dei turni successivi dai picks dell'utente, non dai dati reali
- **Avanzamento admin**: `setResult()` in `admin/actions.ts` aggiorna `winner_team_id`
  E propaga il vincitore nel match del turno successivo via `feeds_into_match_id`
- **Supabase si pausa** dopo 7 giorni di inattività sul free tier — configurare
  cron-job.org per pingare l'app ogni 5 giorni dopo il deploy
- **View leaderboard**: ha `security_invoker = on` nello schema ma VA APPLICATA
  manualmente con `patch_security_invoker.sql` se non già fatto

---

## Rischi noti per il mese del torneo

1. **Supabase pausa** (7 giorni inattività) → fix: cron-job.org
2. **Nessun backup automatico** → fare export manuale prima di inserire risultati reali
3. **Gmail App Password** → non cambiare password account `98ettorezauli@gmail.com`
