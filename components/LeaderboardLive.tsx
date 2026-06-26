"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { LeaderboardRow } from "@/lib/types";

export default function LeaderboardLive({
  initialRows,
  currentUserId,
}: {
  initialRows: LeaderboardRow[];
  currentUserId: string;
}) {
  const [rows, setRows] = useState(initialRows);

  useEffect(() => {
    const supabase = createClient();

    const refresh = async () => {
      const { data } = await supabase
        .from("leaderboard")
        .select("id, username, total_points");
      if (data) setRows(data as LeaderboardRow[]);
    };

    // Ricarica la classifica ogni volta che l'Admin aggiorna un risultato.
    const channel = supabase
      .channel("leaderboard-updates")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matches" },
        refresh
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const sorted = [...rows].sort((a, b) => b.total_points - a.total_points);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-slate-500">
          <tr>
            <th className="px-4 py-3 w-12">#</th>
            <th className="px-4 py-3">Giocatore</th>
            <th className="px-4 py-3 text-right">Punti</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r, i) => {
            const me = r.id === currentUserId;
            return (
              <tr
                key={r.id}
                className={[
                  "border-t border-slate-100",
                  me ? "bg-emerald-50 font-semibold" : "",
                ].join(" ")}
              >
                <td className="px-4 py-3">
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
                </td>
                <td className="px-4 py-3">
                  {r.username} {me && <span className="text-emerald-600">(tu)</span>}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {r.total_points}
                </td>
              </tr>
            );
          })}
          {sorted.length === 0 && (
            <tr>
              <td colSpan={3} className="px-4 py-6 text-center text-slate-400">
                Nessun punteggio ancora. La classifica si popola man mano che
                l'Admin inserisce i risultati.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
