import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminPanel from "@/components/AdminPanel";
import type { Match } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();
  if (!profile?.is_admin) redirect("/bracket");

  const [matchesRes, settingsRes] = await Promise.all([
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
      .from("app_settings")
      .select("predictions_locked")
      .eq("id", 1)
      .single(),
  ]);

  return (
    <AdminPanel
      matches={(matchesRes.data ?? []) as unknown as Match[]}
      locked={!!settingsRes.data?.predictions_locked}
    />
  );
}
