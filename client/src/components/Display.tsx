import { useEffect, useState } from "react";
import { getMoveList, type Move } from "../util/utils";

type Match = {
  id: number;
  white: string;
  black: string;
};

type DisplayProps = {
  match: Match | null;
};

export default function Display({ match }: DisplayProps) {
  const [moves, setMoves] = useState<Move[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(match));
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!match) {
      return;
    }

    const controller = new AbortController();
    let isCurrent = true;


    getMoveList(match.id, controller.signal)
      .then((result) => {
        if (!isCurrent || controller.signal.aborted) {
          return;
        }
        setMoves(result);
      })
      .catch((err: unknown) => {
        if (!isCurrent || controller.signal.aborted) {
          return;
        }
        setError(
          err instanceof Error ? err.message : "Failed to load moves."
        );
      })
      .finally(() => {
        if (isCurrent && !controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [match, refreshKey]);

  if (!match) {
    return (
      <div className="display-container" aria-live="polite" aria-busy={isLoading}>
        <h1>No match selected</h1>
        <p>Create a new game to begin your first match.</p>
      </div>
    );
  }

  return (
    <div className="display-container" aria-live="polite" aria-busy={isLoading}>
      <h1>
        {match.white} vs {match.black}
      </h1>
      <p>Game ID: {match.id}</p>

      <button
        type="button"
        className="btn btn-primary" onClick={() => { setIsLoading(true); setError(null); setRefreshKey((key) => key + 1); }}
        disabled={isLoading}
      >
        Refresh moves
      </button>

      {isLoading && <p>Loading moves…</p>}

      {!isLoading && error && <p>Error: {error}</p>}

      {!isLoading && !error && moves.length === 0 && (
        <p>No moves available.</p>
      )}

      {!isLoading && !error && moves.length > 0 && (
        <ol>
          {moves.map((move) => (
            <li key={move.id}>{move.notation}</li>
          ))}
        </ol>
      )}
    </div>
  );
}
