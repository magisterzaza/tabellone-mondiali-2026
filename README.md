# Bracket Challenge · Mondiali 2026

Gioco a pronostici sulla fase a eliminazione diretta dei Mondiali 2026.
Next.js (App Router) + Supabase (Postgres, Auth, RLS). Mobile-first.

## Funzionalità
- **Login leggero** via magic link (Supabase Auth, OTP email).
- **Tabellone** dai Sedicesimi alla Finale: clicchi la squadra che passa il turno.
- **Lock-in**: un solo invio, poi il tabellone diventa sola lettura (giusto/sbagliato evidenziati).
- **Classifica** live, ordinata per punti, aggiornata in tempo reale via Supabase Realtime.
- **Pannello Admin**: imposta i risultati reali (con avanzamento automatico delle squadre) e apri/chiudi i pronostici.

## Punteggio
| Round | Punti per vincente azzeccata |
|------|------|
| Sedicesimi (R32) | +1 |
| Ottavi (R16) | +2 |
| Quarti (QF) | +3 |
| Semifinali (SF) | +4 |
| Finalista (bonus su vincente SF) | +5 |
| Campione (Finale) | +6 |

> Il +5 finalista si **somma** al +4 della semifinale (una semifinale azzeccata vale 9).
> Tutto è configurabile: punti per round nella tabella `round_points`, bonus finalista nella view `leaderboard` (`supabase/schema.sql`).

## Setup

### 1. Supabase
1. Crea un progetto su [supabase.com](https://supabase.com).
2. SQL Editor → incolla ed esegui `supabase/schema.sql`.
3. SQL Editor → incolla ed esegui `supabase/seed.sql` (32 squadre demo + tabellone).
4. Authentication → Providers → Email: abilita, e (opzionale) disattiva "Confirm email" per i magic link in dev.
5. Per nominare un Admin: Table Editor → `profiles` → metti `is_admin = true` sulla riga del tuo utente (dopo il primo login).

### 2. App
```bash
npm install
cp .env.local.example .env.local   # poi inserisci URL e ANON KEY (Project Settings → API)
npm run dev
```
Apri http://localhost:3000

### 3. Deploy su Vercel
Importa il repo, imposta `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` come Environment Variables.
In Supabase → Authentication → URL Configuration aggiungi il dominio Vercel ai Redirect URLs.

## Struttura
```
app/
  page.tsx              login (magic link)
  bracket/              tabellone + server action di salvataggio
  leaderboard/          classifica live
  admin/                pannello risultati (protetto)
  auth/callback         scambio token magic link
components/             Bracket, AdminPanel, LeaderboardLive, Nav, AuthForm
lib/supabase/           client browser + server (@supabase/ssr)
supabase/               schema.sql + seed.sql
```
