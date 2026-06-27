import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AuthForm from "@/components/AuthForm";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect("/bracket");

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-6 text-center">
        <div className="mb-3 text-5xl">🏆</div>
        <h1 className="text-3xl font-bold tracking-tight text-white">
          MONDIALI <span className="text-[#3b8bff]">26</span>
        </h1>
        <p className="mx-auto mt-2 max-w-xs text-sm text-[#9fb3e0]">
          Pronostica la fase a eliminazione diretta. Un solo invio, poi punti e
          classifica live.
        </p>
        <div className="wc-tricolor mx-auto mt-4 h-1 w-24 rounded-full" />
      </div>
      <div className="rounded-2xl border border-[#2a3f7e] bg-[#13235e] p-5 shadow-lg">
        <AuthForm />
      </div>
    </div>
  );
}
