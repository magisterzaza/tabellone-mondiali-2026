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
    <div className="overflow-hidden rounded-2xl border border-[#2a3f7e] bg-[#13235e] shadow-lg">
      <table className="w-full text-sm">
        <thead className="bg-[#1b2d6b] text-left text-xs uppercase tracking-wider text-[#9fb3e0]">
          <tr>
            <th className="w-12 px-4 py-3 font-medium">#</th>
            <th className="px-4 py-3 font-medium">Giocatore</th>
            <th className="px-4 py-3 text-right font-medium">Punti</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r, i) => {
            const me = r.id === currentUserId;
            return (
              <tr
                key={r.id}
                className={[
                  "border-t border-[#2a3f7e]",
                  me ? "bg-[#1763d6]/25 font-semibold text-white" : "text-[#cdd9f5]",
                ].join(" ")}
              >
                <td className="px-4 py-3 text-lg">
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : (
                    <span className="text-sm text-[#9fb3e0]">{i + 1}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {r.username} {me && <span className="text-[#3b8bff]">(tu)</span>}
                </td>
                <td className="px-4 py-3 text-right text-base font-semibold tabular-nums text-[#ffd24a]">
                  {r.total_points}
                </td>
              </tr>
            );
          })}
          {sorted.length === 0 && (
            <tr>
              <td colSpan={3} className="px-4 py-6 text-center text-[#9fb3e0]">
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
