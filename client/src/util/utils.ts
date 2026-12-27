import axios from "axios";

const host = import.meta.env?.VITE_DB_HOST || "127.0.0.1";
const port = import.meta.env?.VITE_PORT || "8000";
const origin = `http://${host}:${port}`;

export type Player = { id: number; username: string };
export type Game = { id: number; white_player_id: number; black_player_id: number };
export type Move = { id: number; game_id: number; move_number: number; notation: string };

export async function getPlayers(signal?: AbortSignal) {
  const players: Player[] = [];
  for (;;) {
    const { data } = await axios.get<Player[]>(`${origin}/players`, {
      params: { skip: players.length, limit: 100 }, signal,
    });
    players.push(...data);
    if (data.length < 100) return players;
  }
}

export async function getGame() {
  return (await axios.get<Game[]>(`${origin}/games`)).data;
}

export async function postGame(white: number, black: number) {
  if (![white, black].every(id => Number.isSafeInteger(id) && id > 0) || white === black) {
    throw new Error("Choose two different players.");
  }
  const { status, data } = await axios.post<Game>(`${origin}/games`, {
    white_player_id: white,
    black_player_id: black,
  });
  if (status !== 201 || !Number.isSafeInteger(data.id) || data.id <= 0 ||
      data.white_player_id !== white || data.black_player_id !== black) {
    throw new Error("Invalid game response.");
  }
  return data;
}

export async function getMoveList(gameID: number | null, signal?: AbortSignal) {
  if (gameID === null) return [];
  const { data } = await axios.get<Move[]>(`${origin}/games/${gameID}/moves`, { signal });
  return data;
}
