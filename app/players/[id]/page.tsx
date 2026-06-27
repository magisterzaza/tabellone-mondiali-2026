import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Bracket from "@/components/bracket/Bracket";
import type { Match } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PlayerBracketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  // Visibile solo dopo la chiusura (coerente con la RLS pred_read_after_lock).
  const { data: settings } = await supabase
    .from("app_settings")
    .select("predictions_locked")
    .eq("id", 1)
    .single();
  if (!settings?.predictions_locked && id !== user.id) redirect("/players");

  const [profileRes, matchesRes, picksRes] = await Promise.all([
    supabase.from("profiles").select("username").eq("id", id).single(),
    supabase
      .from("matches")
      .select(
        `id, round, slot, winner_team_id,
         team_a:teams!team_a_id ( id, name, code, flag ),
         team_b:teams!team_b_id ( id, name, code, flag )`
      )
      .order("round")
      .order("slot"),
    supabase
      .from("predictions")
      .select("match_id, predicted_winner_team_id")
      .eq("user_id", id),
  ]);

  if (!profileRes.data) notFound();

  const matches = (matchesRes.data ?? []) as unknown as Match[];
  const picks = Object.fromEntries(
    (picksRes.data ?? []).map((p) => [p.match_id, p.predicted_winner_team_id])
  );

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <Link href="/players" className="text-sm text-[#9fb3e0] hover:text-white">
          ← Giocatori
        </Link>
        <h1 className="text-xl font-bold text-white">
          Tabellone di {profileRes.data.username}
          {id === user.id && <span className="text-[#3b8bff]"> (tu)</span>}
        </h1>
      </div>
      <Bracket matches={matches} initialPicks={picks} readOnly />
    </div>
  );
}
