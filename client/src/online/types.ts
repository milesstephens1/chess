export type Send = (action: string, data?: Record<string, unknown>) => Promise<void>;
export interface Game {
  id: string;
  names: (string | null)[];
  side: number;
  control: string;
  phase: "lobby" | "countdown" | "active" | "ended";
  invited: boolean;
  joined: boolean;
  version: number;
  ready: number[];
  remaining: number[];
  since: number | null;
  turn: number;
  absent: Record<string, number>;
  paused: boolean;
  check: boolean;
  legal: string[];
  fen: string;
  moves: string[];
  notation: string[];
  result: string | null;
  reason: string | null;
  claimable: boolean;
  offer: number | null;
}
export interface Snapshot {
  me: { id: number; username: string; admin: boolean };
  members: { username: string; disabled: boolean }[];
  tickets: { id: string; issuer: string; kind: string }[];
  matches: Game[];
  now: number;
}
