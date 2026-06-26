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
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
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
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {(players ?? []).map((p) => (
          <Link
            key={p.id}
            href={`/players/${p.id}`}
            className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm first:border-t-0 hover:bg-slate-50"
          >
            <span className="font-medium">
              {p.username} {p.id === user.id && <span className="text-emerald-600">(tu)</span>}
            </span>
            <span className="text-slate-400">vedi tabellone →</span>
          </Link>
        ))}
        {(players ?? []).length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-slate-400">
            Nessun giocatore ha ancora inviato un pronostico.
          </p>
        )}
      </div>
    </div>
  );
}
