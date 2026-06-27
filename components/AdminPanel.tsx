"use client";
import { useState, useTransition } from "react";
import { Match, Round, ROUNDS } from "@/lib/types";
import { setResult, setLock } from "@/app/admin/actions";

export default function AdminPanel({
  matches,
  locked,
}: {
  matches: Match[];
  locked: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const byRound = (r: Round) =>
    matches.filter((m) => m.round === r).sort((a, b) => a.slot - b.slot);

  const run = (fn: () => Promise<void>) => {
    setError(null);
    startTransition(async () => {
      try {
        await fn();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Errore");
      }
    });
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">Pannello Admin — Risultati reali</h1>
        <button
          onClick={() => run(() => setLock(!locked))}
          disabled={isPending}
          className={[
            "rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50",
            locked ? "bg-emerald-600" : "bg-rose-600",
          ].join(" ")}
        >
          {locked ? "🔒 Pronostici CHIUSI — riapri" : "🔓 Pronostici APERTI — chiudi"}
        </button>
      </div>

      {error && <p className="mb-3 text-sm text-rose-600">{error}</p>}

      <div className="space-y-6">
        {ROUNDS.map(({ key, label, points }) => (
          <section key={key}>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#9fb3e0]">
              {label} <span className="text-[#3b8bff]">· +{points}</span>
            </h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {byRound(key).map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-white p-2 shadow-[0_2px_0_rgba(0,0,0,0.18)]"
                >
                  {[m.team_a, m.team_b].map((t, side) =>
                    t ? (
                      <button
                        key={t.id}
                        disabled={isPending}
                        onClick={() => run(() => setResult(m.id, t.id))}
                        className={[
                          "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-slate-700",
                          m.winner_team_id === t.id
                            ? "bg-[#1b9e4b] font-semibold text-white"
                            : "hover:bg-slate-100",
                        ].join(" ")}
                      >
                        {t.code ? (
                          <img
                            src={`/flags/${t.code.toLowerCase()}.png`}
                            alt={t.name}
                            width={24}
                            height={18}
                            className="h-[18px] w-6 rounded-sm object-cover"
                          />
                        ) : (
                          <span>🏳️</span>
                        )}
                        <span className="flex-1">{t.name}</span>
                        {m.winner_team_id === t.id && <span>✓ vince</span>}
                      </button>
                    ) : (
                      <div
                        key={`e-${m.id}-${side}`}
                        className="px-2 py-1.5 text-sm italic text-slate-300"
                      >
                        — da definire —
                      </div>
                    )
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
