"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function savePredictions(picks: Record<number, number>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Non autenticato");

  // Validazioni server-side prima di scrivere.
  const { data: settings } = await supabase
    .from("app_settings")
    .select("predictions_locked")
    .eq("id", 1)
    .single();
  if (settings?.predictions_locked) throw new Error("I pronostici sono chiusi.");

  const { data: profile } = await supabase
    .from("profiles")
    .select("has_submitted")
    .eq("id", user.id)
    .single();
  if (profile?.has_submitted) throw new Error("Hai già inviato il tuo pronostico.");

  const { count } = await supabase
    .from("matches")
    .select("id", { count: "exact", head: true });
  if (!count || Object.keys(picks).length !== count) {
    throw new Error("Devi compilare tutti i match prima di salvare.");
  }

  const rows = Object.entries(picks).map(([match_id, team_id]) => ({
    user_id: user.id,
    match_id: Number(match_id),
    predicted_winner_team_id: team_id,
  }));

  // L'insert è protetto anche dalle RLS (torneo aperto + non già inviato).
  const { error } = await supabase.from("predictions").insert(rows);
  if (error) throw new Error(error.message);

  await supabase
    .from("profiles")
    .update({ has_submitted: true })
    .eq("id", user.id);

  revalidatePath("/bracket");
}
