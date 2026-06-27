# Configurare l'invio email (magic link) per il deploy

L'SMTP di default di Supabase ha un limite di ~2-4 email/ora ed è solo per test.
Per far accedere 9 persone serve un provider SMTP esterno. Questa guida copre
**Resend** (consigliato se possiedi un dominio) e **Brevo** (alternativa senza
dominio).

---

## ⚠️ Prima scegli: hai un dominio tuo?

| Situazione | Provider consigliato | Perché |
|---|---|---|
| **Hai un dominio** (es. `miosito.it`) | **Resend** | Più semplice e pulito; invii da `noreply@miosito.it` |
| **Non hai un dominio** | **Brevo** | Verifica un singolo indirizzo mittente (es. la tua Gmail), niente dominio richiesto |

Motivo: Resend, per inviare a indirizzi diversi dal tuo, richiede la verifica di
un **dominio**. Senza dominio puoi inviare solo a te stesso. Brevo invece permette
la "single sender verification": verifichi un solo indirizzo email e puoi spedire
a chiunque.

---

## Opzione A — Resend (con dominio)

### 1. Crea account
- Vai su https://resend.com → Sign up (free tier: 3.000 email/mese, 100/giorno)

### 2. Verifica il dominio
- Dashboard Resend → **Domains** → **Add Domain** → inserisci `miosito.it`
- Resend mostra alcuni record DNS (SPF, DKIM). Aggiungili nel pannello DNS del
  tuo registrar (Aruba, GoDaddy, Cloudflare, ecc.)
- Aspetta la verifica (di solito pochi minuti, a volte fino a qualche ora)

### 3. Crea API key
- Dashboard Resend → **API Keys** → **Create API Key** → copia la chiave `re_...`
  (la vedi una volta sola)

### 4. Configura SMTP in Supabase
- Supabase → **Authentication** → **Settings** → sezione **SMTP Settings** →
  attiva **Enable Custom SMTP**
- Compila:
  | Campo | Valore |
  |---|---|
  | Sender email | `noreply@miosito.it` (deve essere del dominio verificato) |
  | Sender name | `Mondiali 26` |
  | Host | `smtp.resend.com` |
  | Port | `465` |
  | Username | `resend` |
  | Password | la tua API key `re_...` |
- Salva.

---

## Opzione B — Brevo (senza dominio)

### 1. Crea account
- Vai su https://www.brevo.com → Sign up (free tier: 300 email/giorno)

### 2. Verifica l'indirizzo mittente
- Brevo → **Senders, Domains & Dedicated IPs** → **Senders** → **Add a Sender**
- Inserisci nome e la tua email (es. `galileo.ai2026@gmail.com`)
- Brevo ti manda una mail di conferma: cliccala per verificare

### 3. Prendi le credenziali SMTP
- Brevo → menu in alto a destra → **SMTP & API** → tab **SMTP**
- Annota: **Host** (`smtp-relay.brevo.com`), **Port** (`587`), **Login** (la tua
  email Brevo) e genera/copia la **Master Password (SMTP key)**

### 4. Configura SMTP in Supabase
- Supabase → **Authentication** → **Settings** → **SMTP Settings** →
  **Enable Custom SMTP**
- Compila:
  | Campo | Valore |
  |---|---|
  | Sender email | l'indirizzo verificato (es. `galileo.ai2026@gmail.com`) |
  | Sender name | `Mondiali 26` |
  | Host | `smtp-relay.brevo.com` |
  | Port | `587` |
  | Username | il login SMTP Brevo (la tua email) |
  | Password | la SMTP key di Brevo |
- Salva.

---

## 3. Alza i rate limit (vale per entrambi)

Dopo aver collegato l'SMTP, alza il limite interno di Supabase:
- Supabase → **Authentication** → **Rate Limits**
- **Rate limit for sending emails**: alzalo (es. 30-50/ora; con 9 utenti è
  abbondante)

## 4. Imposta gli URL di redirect (per il deploy su Vercel)

- Supabase → **Authentication** → **URL Configuration**
- **Site URL**: l'URL Vercel (es. `https://mondiali-2026-bracket.vercel.app`)
- **Redirect URLs**: aggiungi `https://<url-vercel>/auth/callback`
  (e, se vuoi testare in locale, anche `http://localhost:3000/auth/callback`)

## 5. Test finale

- Apri l'app deployata in incognito → inserisci una email → controlla che il
  magic link arrivi (anche in spam la prima volta)
- Se non arriva: ricontrolla Sender email (deve combaciare col dominio/indirizzo
  verificato) e guarda i log in **Resend → Logs** / **Brevo → Logs**

---

## Promemoria limiti free tier

| Provider | Email/giorno | Email/mese | Dominio richiesto |
|---|---|---|---|
| Supabase default | ~2-4 / ora | molto basso | no (solo test) |
| Resend | 100 | 3.000 | sì |
| Brevo | 300 | ~9.000 | no (single sender) |

Per 9 persone che accedono qualche volta durante i Mondiali, entrambi i free
tier sono ampiamente sufficienti.
