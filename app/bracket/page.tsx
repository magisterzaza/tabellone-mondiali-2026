import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Bracket from "@/components/bracket/Bracket";
import { savePredictions } from "./actions";
import type { Match } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function BracketPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const [matchesRes, profileRes, picksRes] = await Promise.all([
    supabase
      .from("matches")
      .select(
        `id, round, slot, winner_team_id,
         team_a:teams!team_a_id ( id, name, code, flag ),
         team_b:teams!team_b_id ( id, name, code, flag )`
      )
      .order("round")
      .order("slot"),
    supabase.from("profiles").select("has_submitted").eq("id", user.id).single(),
    supabase
      .from("predictions")
      .select("match_id, predicted_winner_team_id")
      .eq("user_id", user.id),
  ]);

  const matches = (matchesRes.data ?? []) as unknown as Match[];
  const readOnly = !!profileRes.data?.has_submitted;
  const initialPicks = Object.fromEntries(
    (picksRes.data ?? []).map((p) => [p.match_id, p.predicted_winner_team_id])
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">Il tuo tabellone</h1>
        {readOnly && (
          <span className="rounded-full border border-[#2a3f7e] bg-[#13235e] px-3 py-1 text-xs font-medium text-[#cdd9f5]">
            🔒 Pronostico inviato — sola lettura
          </span>
        )}
      </div>
      <Bracket
        matches={matches}
        initialPicks={initialPicks}
        readOnly={readOnly}
        onSubmit={readOnly ? undefined : savePredictions}
      />
    </div>
  );
}
