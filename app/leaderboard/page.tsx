import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LeaderboardLive from "@/components/LeaderboardLive";
import type { LeaderboardRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const { data } = await supabase
    .from("leaderboard")
    .select("id, username, total_points");

  const rows = (data ?? []) as LeaderboardRow[];

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold text-white">Classifica</h1>
      <LeaderboardLive initialRows={rows} currentUserId={user.id} />
    </div>
  );
}
