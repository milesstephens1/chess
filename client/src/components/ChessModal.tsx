import { useState, type FormEvent } from "react";
import type { Player } from "../util/utils";

type Props = {
  players: Player[] | null;
  failed: boolean;
  reload: () => void;
  start: (white: number, black: number) => Promise<number>;
};

export default function ChessModal({ players, failed, reload, start }: Props) {
  const [white, setWhite] = useState("");
  const [black, setBlack] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gameId, setGameId] = useState<number | null>(null);

  const reset = () => {
    if (pending) return;
    setWhite("");
    setBlack("");
    setPending(false);
    setError(null);
    setGameId(null);
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    if (!white || !black) {
      setError("Select both a White and a Black player.");
      return;
    }
    if (white === black) {
      setError("White and Black must be different players.");
      return;
    }
    setPending(true);
    setError(null);
    setGameId(null);
    try {
      setGameId(await start(Number(white), Number(black)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start the game. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const options = (value: string, setValue: (v: string) => void, label: string) => (
    <>
      <label className="form-label" htmlFor={`new-game-${label.toLowerCase()}`}>{label}</label>
      <select
        id={`new-game-${label.toLowerCase()}`}
        className="form-select"
        required
        value={value}
        disabled={pending}
        onChange={(e) => setValue(e.target.value)}
      >
        <option value="">Select player</option>
        {players?.map((p) => (
          <option key={p.id} value={p.id}>{p.username}</option>
        ))}
      </select>
    </>
  );

  return (
    <>
      <button type="button" className="btn btn-primary" data-bs-toggle="modal" data-bs-target="#newGameModal" onClick={reset}>
        New Game
      </button>

      <div className="modal fade" id="newGameModal" tabIndex={-1} aria-labelledby="newGameModalLabel" aria-hidden="true">
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title fs-5" id="newGameModalLabel">New Game</h2>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close" disabled={pending} />
            </div>
            <div className="modal-body">
              {failed ? (
                <div className="alert alert-danger" role="alert">
                  <p className="mb-2">Failed to load players.</p>
                  <button type="button" className="btn btn-outline-danger" onClick={reload}>Reload players</button>
                </div>
              ) : players === null ? (
                <p className="text-center" role="status">Loading players&hellip;</p>
              ) : players.length < 2 ? (
                <div className="alert alert-warning" role="alert">
                  <p className="mb-2">At least two players are required to start a game.</p>
                  <button type="button" className="btn btn-outline-warning" onClick={reload}>Reload players</button>
                </div>
              ) : (
                <form onSubmit={onSubmit} noValidate={false}>
                  <div className="mb-3">{options(white, setWhite, "White")}</div>
                  <div className="mb-3">{options(black, setBlack, "Black")}</div>
                  {error && (
                    <div className="alert alert-danger" role="alert">{error}</div>
                  )}
                  {gameId !== null && (
                    <div className="alert alert-success" role="status">Game started. Game ID: {gameId}</div>
                  )}
                  <div className="d-flex gap-2 justify-content-end">
                    <button type="button" className="btn btn-secondary" data-bs-dismiss="modal" aria-label="Close" disabled={pending}>
                      Close
                    </button>
                    <button type="submit" className="btn btn-primary" aria-disabled={pending}>
                      {pending ? "Starting…" : "Start game"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
