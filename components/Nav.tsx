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

  const links = [
    { href: "/bracket", label: "Tabellone", accent: false },
    { href: "/leaderboard", label: "Classifica", accent: false },
    { href: "/players", label: "Giocatori", accent: false },
    ...(isAdmin ? [{ href: "/admin", label: "Admin", accent: true }] : []),
  ];

  const linkClass = (accent: boolean) =>
    accent
      ? "whitespace-nowrap font-medium text-[#ff6b6b] transition hover:text-[#ff9d9d]"
      : "whitespace-nowrap text-[#9fb3e0] transition hover:text-white";

  return (
    <nav className="sticky top-0 z-20 bg-[#06123a]/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4">
        {/* Riga principale: logo + link (desktop) + auth */}
        <div className="flex items-center gap-4 py-3 text-sm">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 font-semibold tracking-wide"
          >
            <span className="text-xl">🏆</span>
            <span className="text-white">
              MONDIALI <span className="text-[#3b8bff]">26</span>
            </span>
          </Link>

          {/* Link inline solo da sm in su */}
          {user && (
            <div className="hidden items-center gap-5 sm:flex">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className={linkClass(l.accent)}>
                  {l.label}
                </Link>
              ))}
            </div>
          )}

          <div className="ml-auto shrink-0">
            {user ? (
              <form action="/auth/signout" method="post">
                <button className="text-[#9fb3e0] transition hover:text-white">
                  Esci
                </button>
              </form>
            ) : (
              <Link href="/" className="font-medium text-[#3b8bff] hover:text-white">
                Accedi
              </Link>
            )}
          </div>
        </div>

        {/* Strip link scrollabile solo su mobile */}
        {user && (
          <div className="-mx-4 flex gap-5 overflow-x-auto px-4 pb-2.5 text-sm sm:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className={linkClass(l.accent)}>
                {l.label}
              </Link>
            ))}
          </div>
        )}
      </div>
      <div className="wc-tricolor h-[3px] w-full" />
    </nav>
  );
}
