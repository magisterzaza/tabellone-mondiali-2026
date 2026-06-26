"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AuthForm() {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${location.origin}/auth/callback`,
        data: username ? { username } : undefined,
      },
    });
    setLoading(false);
    if (error) setError(error.message);
    else setSent(true);
  };

  if (sent) {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
        Ti abbiamo inviato un link magico via email. Aprilo da questo dispositivo
        per accedere.
      </div>
    );
  }

  return (
    <form onSubmit={signIn} className="space-y-3">
      <div>
        <label className="mb-1 block text-sm font-medium">Nickname (per la classifica)</label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="es. Galileo"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@email.com"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <button
        disabled={loading}
        className="w-full rounded-lg bg-emerald-600 py-2.5 font-semibold text-white disabled:opacity-50"
      >
        {loading ? "Invio…" : "Ricevi link di accesso"}
      </button>
    </form>
  );
}
