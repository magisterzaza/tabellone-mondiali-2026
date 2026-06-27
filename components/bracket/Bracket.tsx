"use client";
import { useMemo, useState } from "react";
import { Match, Round, Team, ROUNDS } from "@/lib/types";

type Picks = Record<number, number>; // match_id -> team_id scelto come vincente

const ORDER: Round[] = ["R32", "R16", "QF", "SF", "F"];
const PREV: Record<Round, Round | null> = {
  R32: null,
  R16: "R32",
  QF: "R16",
  SF: "QF",
  F: "SF",
};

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
  // ---- Lookup statici (squadre, match per round/slot) ----
  const { teamsById, matchAt, matchesByRound } = useMemo(() => {
    const teams: Record<number, Team> = {};
    const byRoundSlot: Record<string, Match> = {};
    const byRound: Record<string, Match[]> = {};
    for (const m of matches) {
      if (m.team_a) teams[m.team_a.id] = m.team_a;
      if (m.team_b) teams[m.team_b.id] = m.team_b;
      byRoundSlot[`${m.round}:${m.slot}`] = m;
      (byRound[m.round] ||= []).push(m);
    }
    for (const r of ORDER) (byRound[r] ||= []).sort((a, b) => a.slot - b.slot);
    return {
      teamsById: teams,
      matchAt: (r: Round, slot: number) => byRoundSlot[`${r}:${slot}`] ?? null,
      matchesByRound: byRound,
    };
  }, [matches]);

  // ---- Risultati reali per turno (per la colorazione in read-only) ----
  const { actualByRound, decidedByRound } = useMemo(() => {
    const actual: Record<string, Set<number>> = {};
    const total: Record<string, number> = {};
    const won: Record<string, number> = {};
    for (const m of matches) {
      total[m.round] = (total[m.round] ?? 0) + 1;
      actual[m.round] ||= new Set();
      if (m.winner_team_id != null) {
        actual[m.round].add(m.winner_team_id);
        won[m.round] = (won[m.round] ?? 0) + 1;
      }
    }
    const decided: Record<string, boolean> = {};
    for (const r of ORDER)
      decided[r] = (total[r] ?? 0) > 0 && (won[r] ?? 0) === total[r];
    return { actualByRound: actual, decidedByRound: decided };
  }, [matches]);

  // Partecipanti di un match: per R32 sono fissi; per i turni successivi
  // sono i vincenti scelti dall'utente nei due match che vi confluiscono.
  const participantsOf = (m: Match, p: Picks): [Team | null, Team | null] => {
    if (m.round === "R32") return [m.team_a, m.team_b];
    const pr = PREV[m.round]!;
    const fa = matchAt(pr, m.slot * 2 - 1);
    const fb = matchAt(pr, m.slot * 2);
    const ta = fa && p[fa.id] != null ? teamsById[p[fa.id]] ?? null : null;
    const tb = fb && p[fb.id] != null ? teamsById[p[fb.id]] ?? null : null;
    return [ta, tb];
  };

  // Rimuove a cascata le scelte diventate impossibili dopo un cambio a monte.
  const normalize = (p: Picks): Picks => {
    const out: Picks = { ...p };
    for (const r of ORDER) {
      if (r === "R32") continue;
      for (const m of matchesByRound[r] ?? []) {
        const [a, b] = participantsOf(m, out);
        const w = out[m.id];
        if (w != null && w !== a?.id && w !== b?.id) delete out[m.id];
      }
    }
    return out;
  };

  const [picks, setPicks] = useState<Picks>(() => normalize(initialPicks));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onPick = (matchId: number, teamId: number) => {
    if (readOnly) return;
    setPicks((prev) => normalize({ ...prev, [matchId]: teamId }));
  };

  const filled = matches.filter((m) => picks[m.id] != null).length;
  const allPicked = filled === matches.length;

  const finalMatch = matchesByRound["F"]?.[0];
  const champion =
    finalMatch && picks[finalMatch.id] != null
      ? teamsById[picks[finalMatch.id]]
      : null;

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
      {champion && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#2a3f7e] bg-[#13235e] px-4 py-3 text-sm font-semibold">
          <span className="text-lg">🏆</span>
          <span className="text-[#ffd24a]">Campione del mondo:</span>
          <TeamFlag code={champion.code} name={champion.name} />
          <span className="text-white">{champion.name}</span>
        </div>
      )}

      <div className="mb-2 flex items-center justify-center gap-2 text-xs text-[#9fb3e0] sm:hidden">
        <span>←</span>
        <span>scorri tra i turni</span>
        <span>→</span>
      </div>

      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">
        {ROUNDS.map(({ key, label, points }) => (
          <section
            key={key}
            className="w-[82vw] max-w-[260px] shrink-0 snap-start sm:w-[260px]"
          >
            <header className="mb-3 flex items-center justify-between rounded-lg bg-[#1b2d6b] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-white">
              <span>{label}</span>
              <span className="text-[#3b8bff]">+{points}</span>
            </header>
            <div className="flex flex-col gap-3">
              {(matchesByRound[key] ?? []).map((m) => {
                const [a, b] = participantsOf(m, picks);
                return (
                  <MatchCard
                    key={m.id}
                    teamA={a}
                    teamB={b}
                    picked={picks[m.id]}
                    readOnly={readOnly}
                    decided={decidedByRound[m.round]}
                    actualWinners={actualByRound[m.round]}
                    onPick={(teamId) => onPick(m.id, teamId)}
                  />
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {!readOnly && onSubmit && (
        <div className="sticky bottom-0 mt-2 bg-[#0a1a4f]/85 py-3 backdrop-blur">
          {error && <p className="mb-2 text-sm text-[#ff9d9d]">{error}</p>}
          <button
            disabled={saving || !allPicked}
            onClick={submit}
            className="w-full rounded-xl bg-[#1b9e4b] py-3 font-semibold text-white transition hover:bg-[#178a41] disabled:bg-[#1b2d6b] disabled:text-[#9fb3e0] disabled:opacity-100"
          >
            {saving
              ? "Salvataggio…"
              : allPicked
                ? "Salva pronostico (definitivo)"
                : `Completa tutto il tabellone (${filled}/${matches.length})`}
          </button>
        </div>
      )}
    </div>
  );
}

function TeamFlag({ code, name }: { code: string | null; name: string }) {
  if (!code) return <span className="text-lg leading-none">🏳️</span>;
  return (
    <img
      src={`/flags/${code.toLowerCase()}.png`}
      alt={name}
      width={24}
      height={18}
      className="h-[18px] w-6 rounded-sm object-cover"
    />
  );
}

function MatchCard({
  teamA,
  teamB,
  picked,
  readOnly,
  decided,
  actualWinners,
  onPick,
}: {
  teamA: Team | null;
  teamB: Team | null;
  picked?: number;
  readOnly: boolean;
  decided: boolean;
  actualWinners?: Set<number>;
  onPick: (teamId: number) => void;
}) {
  const teams: (Team | null)[] = [teamA, teamB];

  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-[0_2px_0_rgba(0,0,0,0.18)]">
      {teams.map((t, i) => {
        if (!t) {
          return (
            <div
              key={`empty-${i}`}
              className={
                "flex items-center gap-2 px-3 py-2.5 text-sm italic text-slate-400" +
                (i === 0 ? " border-b border-slate-100" : "")
              }
            >
              <span className="inline-block h-[18px] w-6 rounded-sm border border-dashed border-slate-300" />
              da definire
            </div>
          );
        }

        const isPicked = picked === t.id;
        const correct = readOnly && isPicked && !!actualWinners?.has(t.id);
        const wrong =
          readOnly && isPicked && decided && !actualWinners?.has(t.id);

        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onPick(t.id)}
            disabled={readOnly}
            className={[
              "flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm transition",
              i === 0 ? "border-b border-slate-100" : "",
              isPicked ? "font-semibold" : "font-normal",
              correct
                ? "bg-[#1b9e4b] text-white"
                : wrong
                  ? "bg-rose-500 text-white"
                  : isPicked
                    ? "bg-[#1763d6] text-white"
                    : "text-slate-700 hover:bg-slate-50",
            ].join(" ")}
          >
            <TeamFlag code={t.code} name={t.name} />
            <span className="flex-1">{t.name}</span>
            {correct && <span>✓</span>}
            {wrong && <span>✗</span>}
          </button>
        );
      })}
    </div>
  );
}
