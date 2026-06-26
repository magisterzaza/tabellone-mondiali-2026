"use client";
import { useState } from "react";
import { Match, Round, ROUNDS } from "@/lib/types";

type Picks = Record<number, number>; // match_id -> team_id scelto

export default function Bracket({
  matches,
  initialPicks = {},
  readOnly = false,
  onSubmit,
}: {
  matches: Match[];
  initialPicks?: Picks;
  readOnly?: boolean;
  onSubmit?: (picks: Picks) => Promise<void>;
}) {
  const [picks, setPicks] = useState<Picks>(initialPicks);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = (matchId: number, teamId: number) => {
    if (readOnly) return;
    setPicks((p) => ({ ...p, [matchId]: teamId }));
  };

  const byRound = (r: Round) =>
    matches.filter((m) => m.round === r).sort((a, b) => a.slot - b.slot);

  const allPicked = Object.keys(picks).length >= matches.length;

  const submit = async () => {
    if (!onSubmit) return;
    setSaving(true);
    setError(null);
    try {
      await onSubmit(picks);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Errore nel salvataggio");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full">
      <div className="flex gap-4 overflow-x-auto pb-4 snap-x">
        {ROUNDS.map(({ key, label, points }) => (
          <section key={key} className="w-[260px] shrink-0 snap-start">
            <header className="sticky top-0 z-10 mb-2 rounded-md bg-slate-800 px-3 py-2 text-sm font-semibold text-white">
              {label} <span className="text-slate-400">· +{points}</span>
            </header>
            <div className="flex flex-col gap-3">
              {byRound(key).map((m) => (
                <MatchCard
                  key={m.id}
                  match={m}
                  picked={picks[m.id]}
                  readOnly={readOnly}
                  onPick={pick}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      {!readOnly && onSubmit && (
        <div className="sticky bottom-0 mt-2 bg-slate-100/80 py-3 backdrop-blur">
          {error && <p className="mb-2 text-sm text-rose-600">{error}</p>}
          <button
            disabled={saving || !allPicked}
            onClick={submit}
            className="w-full rounded-lg bg-emerald-600 py-3 font-semibold text-white disabled:opacity-40"
          >
            {saving
              ? "Salvataggio…"
              : allPicked
                ? "Salva pronostico (definitivo)"
                : `Completa tutti i match (${Object.keys(picks).length}/${matches.length})`}
          </button>
        </div>
      )}
    </div>
  );
}

function MatchCard({
  match,
  picked,
  readOnly,
  onPick,
}: {
  match: Match;
  picked?: number;
  readOnly: boolean;
  onPick: (matchId: number, teamId: number) => void;
}) {
  const teams = [match.team_a, match.team_b];

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      {teams.map((t, i) => {
        if (!t) {
          return (
            <div
              key={`empty-${i}`}
              className="px-3 py-2 text-sm italic text-slate-300"
            >
              — da definire —
            </div>
          );
        }

        const isPicked = picked === t.id;
        const decided = readOnly && match.winner_team_id != null;
        const correct = decided && isPicked && match.winner_team_id === t.id;
        const wrong = decided && isPicked && match.winner_team_id !== t.id;

        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onPick(match.id, t.id)}
            disabled={readOnly}
            className={[
              "flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition",
              i === 0 ? "border-b border-slate-100" : "",
              isPicked ? "font-semibold" : "font-normal",
              correct
                ? "bg-emerald-100 text-emerald-800"
                : wrong
                  ? "bg-rose-100 text-rose-800"
                  : isPicked
                    ? "bg-slate-900 text-white"
                    : "hover:bg-slate-50",
            ].join(" ")}
          >
            <span className="text-lg leading-none">{t.flag ?? "🏳️"}</span>
            <span className="flex-1">{t.name}</span>
            {correct && <span>✓</span>}
            {wrong && <span>✗</span>}
          </button>
        );
      })}
    </div>
  );
}
