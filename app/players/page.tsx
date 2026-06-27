import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PlayersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const { data: settings } = await supabase
    .from("app_settings")
    .select("predictions_locked")
    .eq("id", 1)
    .single();

  if (!settings?.predictions_locked) {
    return (
      <div>
        <h1 className="mb-4 text-xl font-bold">Giocatori</h1>
        <div className="rounded-lg border border-[#2a3f7e] bg-[#13235e] p-4 text-sm text-[#ffd24a]">
          I tabelloni degli altri giocatori saranno visibili dopo la chiusura
          dei pronostici.
        </div>
      </div>
    );
  }

  const { data: players } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("has_submitted", true)
    .order("username");

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">Giocatori</h1>
      <div className="overflow-hidden rounded-2xl border border-[#2a3f7e] bg-[#13235e] shadow-lg">
        {(players ?? []).map((p) => (
          <Link
            key={p.id}
            href={`/players/${p.id}`}
            className="flex items-center justify-between border-t border-[#2a3f7e] px-4 py-3 text-sm first:border-t-0 hover:bg-[#1b2d6b]"
          >
            <span className="font-medium text-[#cdd9f5]">
              {p.username} {p.id === user.id && <span className="text-[#3b8bff]">(tu)</span>}
            </span>
            <span className="text-[#9fb3e0]">vedi tabellone →</span>
          </Link>
        ))}
        {(players ?? []).length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-[#9fb3e0]">
            Nessun giocatore ha ancora inviato un pronostico.
          </p>
        )}
      </div>
    </div>
  );
}
