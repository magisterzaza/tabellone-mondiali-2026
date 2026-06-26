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
        <h1 className="text-2xl font-bold">Bracket Challenge</h1>
        <p className="mt-1 text-slate-600">
          Pronostica la fase a eliminazione dei Mondiali 2026. Un solo invio,
          poi punti e classifica.
        </p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <AuthForm />
      </div>
    </div>
  );
}
