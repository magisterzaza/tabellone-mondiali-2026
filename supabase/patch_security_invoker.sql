-- =====================================================================
-- PATCH SICUREZZA — risolve il warning "Security Definer View"
-- Imposta security_invoker=on sulla view leaderboard: la view rispetta
-- l'RLS di chi interroga, non quella del creatore.
--
-- Sicuro perché dopo il lock la policy pred_read_after_lock consente a
-- tutti di leggere i pronostici (classifica completa). Prima del lock i
-- punti sono comunque 0 (nessun risultato reale ancora inserito).
--
-- Incolla nell'SQL Editor di Supabase ed esegui. Rilanciabile.
-- =====================================================================

alter view public.leaderboard set (security_invoker = on);
