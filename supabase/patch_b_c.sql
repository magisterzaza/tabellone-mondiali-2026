-- =====================================================================
-- PATCH (b) + (c) — esegui su un DB già creato con schema.sql
--   (b) lettura dei pronostici altrui SOLO dopo la chiusura (lock)
--   (c) hardening anti-escalation del flag is_admin + anti-riapertura
-- Idempotente: si può rilanciare senza errori.
-- =====================================================================

-- (b) ---------------------------------------------------------------
drop policy if exists "pred_read_after_lock" on public.predictions;
create policy "pred_read_after_lock" on public.predictions for select
  using ((select predictions_locked from public.app_settings where id = 1));

-- (c) ---------------------------------------------------------------
create or replace function public.protect_profile_flags()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() IS NULL => operazione server/dashboard (service_role): consentita.
  if auth.uid() is null then
    return new;
  end if;

  -- Solo un admin può modificare is_admin (di chiunque, incluso sé stesso).
  if new.is_admin is distinct from old.is_admin and not public.is_admin() then
    raise exception 'Solo un admin puo modificare is_admin';
  end if;

  -- Nessuno (tranne admin) può riaprire un pronostico già inviato.
  if old.has_submitted = true and new.has_submitted = false and not public.is_admin() then
    raise exception 'Non puoi riaprire un pronostico gia inviato';
  end if;

  return new;
end; $$;

drop trigger if exists trg_protect_profile_flags on public.profiles;
create trigger trg_protect_profile_flags
  before update on public.profiles
  for each row execute function public.protect_profile_flags();

-- Realtime per la classifica live (se non già abilitato).
do $$ begin
  alter publication supabase_realtime add table public.matches;
exception when duplicate_object then null;
end $$;
