"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function assertAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Non autenticato");
  const { data } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();
  if (!data?.is_admin) throw new Error("Accesso riservato all'Admin");
  return supabase;
}

// Imposta il vincitore reale di un match e propaga la squadra al round successivo.
export async function setResult(matchId: number, winnerTeamId: number) {
  const supabase = await assertAdmin();

  const { data: match, error: mErr } = await supabase
    .from("matches")
    .select("id, feeds_into_match_id, feeds_into_slot")
    .eq("id", matchId)
    .single();
  if (mErr || !match) throw new Error(mErr?.message ?? "Match non trovato");

  const { error } = await supabase
    .from("matches")
    .update({ winner_team_id: winnerTeamId })
    .eq("id", matchId);
  if (error) throw new Error(error.message);

  // Fa avanzare il vincitore nello slot del match successivo (per il tabellone reale).
  if (match.feeds_into_match_id && match.feeds_into_slot) {
    const col = match.feeds_into_slot === "a" ? "team_a_id" : "team_b_id";
    await supabase
      .from("matches")
      .update({ [col]: winnerTeamId })
      .eq("id", match.feeds_into_match_id);
  }

  // La classifica (view) si aggiorna da sola alla prossima lettura.
  revalidatePath("/admin");
  revalidatePath("/leaderboard");
  revalidatePath("/bracket");
}

// Apre/chiude la fase di inserimento dei pronostici.
export async function setLock(locked: boolean) {
  const supabase = await assertAdmin();
  const { error } = await supabase
    .from("app_settings")
    .update({ predictions_locked: locked })
    .eq("id", 1);
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
}
