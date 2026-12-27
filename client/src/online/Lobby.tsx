import { useState } from "react";
import Piece from "./Piece";
import type { FormEvent } from "react";
import type { Game, Send } from "./types";

type LobbyProps = {
  games: Game[];
  send: Send;
  select: (id: string) => void;
};

const CLOCKS = ["1+0", "3+2", "5+0", "10+0", "15+10", "30+0", "unlimited"] as const;

export default function Lobby({ games, send, select }: LobbyProps) {
  const [username, setUsername] = useState("");
  const [control, setControl] = useState<string>("3+2");
  const [busy, setBusy] = useState(false);

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await send("create", { username: username.trim(), control });
    } finally {
      setBusy(false);
    }
  };

  const join = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await send("join", { match: id });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card bg-dark text-light border-secondary shadow" aria-labelledby="lobby-heading">
      <div className="card-body p-4">
        <div className="lobby-emblem" aria-hidden="true">
          <span className="piece-black"><Piece kind="r" /></span>
          <span className="piece-white"><Piece kind="n" /></span>
          <span className="piece-black"><Piece kind="p" /></span>
        </div>
        <h2 id="lobby-heading" className="card-title h4 mb-1">Game lobby</h2>
        <p className="card-text text-secondary mb-4">Challenge a member or create a private link.</p>

        <form onSubmit={create} className="row g-3 align-items-start mb-4" aria-label="Create a game">
          <div className="col-12 col-md-5">
            <label htmlFor="lobby-opponent" className="form-label">Opponent username <span className="text-secondary">(optional)</span></label>
            <input
              id="lobby-opponent"
              className="form-control bg-dark text-light border-secondary"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Leave blank for a shareable link"
              autoComplete="off"
            />
            <div className="form-text text-secondary">Leave blank for a single-use invite.</div>
          </div>
          <div className="col-6 col-md-4">
            <label htmlFor="lobby-clock" className="form-label">Clock</label>
            <select
              id="lobby-clock"
              className="form-select bg-dark text-light border-secondary"
              value={control}
              onChange={(e) => setControl(e.target.value)}
            >
              {CLOCKS.map((clock) => (
                <option key={clock} value={clock}>{clock === "unlimited" ? "Unlimited" : clock.replace("+", " min + ") + " sec"}</option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-3 d-grid create">
            <button type="submit" className="btn btn-success" disabled={busy}>Create game</button>
          </div>
        </form>

        {games.length === 0 ? (
          <p className="text-secondary mb-0" role="status">No games yet. Create one to get started.</p>
        ) : (
          <ul className="list-group list-group-flush rounded border border-secondary" aria-label="Games">
            {games.map((game) => {
              const names = game.names.map((name) => name ?? "—").join(" vs ");
              const status = game.invited ? "Invitation pending" : game.joined ? game.phase : "Open";
              return (
                <li key={game.id} className="list-group-item bg-dark text-light border-secondary d-flex flex-wrap gap-2 align-items-center justify-content-between">
                  <div>
                    <span className="fw-semibold">{names}</span>
                    <span className="text-secondary ms-2">{game.control}</span>
                    <span className="badge text-bg-secondary ms-2">{status}</span>
                  </div>
                  {game.invited ? (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => void join(game.id)} disabled={busy}>
                      Join game
                    </button>
                  ) : (
                    <button type="button" className="btn btn-outline-light btn-sm" onClick={() => select(game.id)}>
                      Open
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
