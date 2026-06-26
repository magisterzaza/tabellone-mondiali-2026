export type Round = "R32" | "R16" | "QF" | "SF" | "F";

export interface Team {
  id: number;
  name: string;
  code: string | null;
  flag: string | null;
}

export interface Match {
  id: number;
  round: Round;
  slot: number;
  team_a: Team | null;
  team_b: Team | null;
  winner_team_id: number | null; // risultato reale (impostato dall'Admin)
}

export const ROUNDS: { key: Round; label: string; points: number }[] = [
  { key: "R32", label: "Sedicesimi", points: 1 },
  { key: "R16", label: "Ottavi", points: 2 },
  { key: "QF", label: "Quarti", points: 3 },
  { key: "SF", label: "Semifinali", points: 4 },
  { key: "F", label: "Finale", points: 6 },
];

export interface LeaderboardRow {
  id: string;
  username: string;
  total_points: number;
}
