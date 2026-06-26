import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function Nav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;
  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", user.id)
      .single();
    isAdmin = !!data?.is_admin;
  }

  return (
    <nav className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 text-sm">
        <Link href="/" className="font-bold">
          🏆 Mondiali 2026
        </Link>
        {user && (
          <>
            <Link href="/bracket" className="text-slate-600 hover:text-slate-900">
              Tabellone
            </Link>
            <Link href="/leaderboard" className="text-slate-600 hover:text-slate-900">
              Classifica
            </Link>
            <Link href="/players" className="text-slate-600 hover:text-slate-900">
              Giocatori
            </Link>
            {isAdmin && (
              <Link href="/admin" className="text-rose-600 hover:text-rose-800">
                Admin
              </Link>
            )}
          </>
        )}
        <div className="ml-auto">
          {user ? (
            <form action="/auth/signout" method="post">
              <button className="text-slate-500 hover:text-slate-900">Esci</button>
            </form>
          ) : (
            <Link href="/" className="font-medium text-emerald-600">
              Accedi
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
