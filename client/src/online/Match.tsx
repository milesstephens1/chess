import Board from './Board';
import type { Game } from './types';

type Props = {
  game: Game;
  now: number;
  act: (action: string, move?: string) => Promise<void>;
  busy: boolean;
  connected: boolean;
  uid: number;
};

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export default function Match({ game: g, now, act, busy, connected, uid }: Props) {
  const ownSide = g.side;
  const opponentSide = 1 - ownSide;
  const ownTurn = g.turn === ownSide;
  const paused = Boolean(g.paused);
  const running = g.phase === 'active' && !paused && g.since !== null && g.since !== undefined;
  const countdownSeconds = g.since === null || g.since === undefined ? 0 : Math.max(0, Math.ceil(g.since - now));
  const opponentAbsentSince = g.absent ? g.absent[String(opponentSide)] : undefined;

  const clockFor = (side: 0 | 1): string => {
    if (g.control === 'unlimited' || !g.remaining || g.remaining[side] === null || g.remaining[side] === undefined) {
      return '∞';
    }
    let seconds = g.remaining[side];
    if (running && g.turn === side && g.since !== null && g.since !== undefined) {
      seconds = Math.max(0, seconds - (now - g.since));
    }
    return formatClock(seconds);
  };

  const boardDisabled = !(g.phase === 'active' && ownTurn && connected && !busy && !paused);
  const actionsAllowed = g.phase === 'active' && connected && !busy && !paused;
  const canResign = actionsAllowed;
  const canOffer = actionsAllowed && g.offer === null;
  const canRespondOffer = actionsAllowed && g.offer === opponentSide;
  const canClaim = actionsAllowed && Boolean(g.claimable) && ownTurn;

  const canAbandon = (() => {
    if (!actionsAllowed) return false;
    if (g.moves.length < 2) {
      return !ownTurn && g.since !== null && g.since !== undefined && now - g.since > 30;
    }
    return (
      g.control === 'unlimited' &&
      opponentAbsentSince !== null &&
      opponentAbsentSince !== undefined &&
      now - opponentAbsentSince >= 120
    );
  })();

  const statusText =
    g.phase === 'lobby'
      ? 'Lobby. Waiting for both players to ready up.'
      : g.phase === 'countdown'
        ? `Countdown. Game starts in ${countdownSeconds} seconds.`
        : g.phase === 'active'
          ? paused
            ? 'Game paused.'
            : ownTurn
              ? 'Your turn.'
              : 'Opponent turn.'
          : g.phase === 'ended'
            ? `Game ended. ${g.reason ?? ''} ${g.result ?? ''}`.trim()
            : 'Game.';

  const showReady = g.phase === 'lobby' && g.joined && !g.ready.includes(uid);
  const showWaiting = g.phase === 'lobby' && (!g.joined || g.ready.includes(uid));

  return (
    <div className="match-grid">
      <Board game={g} play={(uci) => void act('move', uci)} disabled={boardDisabled} />
      <aside className="match-aside" aria-label="Match information">
        <h2 className="panel-label"><i aria-hidden="true" />{g.control === "unlimited" ? "Unlimited" : g.control} <span>Match</span></h2>
        <p role="status" aria-live="polite">
          {statusText}
        </p>

        <div className="match-players">
          {([0, 1] as const).map((side) => (
            <div key={side} className={`match-player ${g.turn === side && g.phase === 'active' ? 'is-active' : ''}`}>
              <span>
                {side === 0 ? 'White' : 'Black'}: {g.names[side] ?? 'Waiting for player'}
                {side === ownSide ? ' (you)' : ''}
              </span>
              <strong aria-label={`${side === 0 ? 'White' : 'Black'} clock`}>{clockFor(side)}</strong>
            </div>
          ))}
        </div>

        {paused && g.phase === 'active' && (
          <div className="alert alert-warning" role="status">
            Game paused. Clocks are frozen.
          </div>
        )}

        {g.phase === 'lobby' && (
          <div className="match-lobby">
            {showReady && (
              <button type="button" className="btn btn-primary" disabled={!connected || busy} onClick={() => void act('ready')}>
                Ready
              </button>
            )}
            {showWaiting && <p className="mb-0">Waiting for both players to be ready…</p>}
          </div>
        )}

        {g.phase === 'countdown' && (
          <p key={countdownSeconds} className="match-countdown" aria-label={`Game starts in ${countdownSeconds} seconds`}>
            Game starts in {countdownSeconds} second{countdownSeconds === 1 ? '' : 's'}…
          </p>
        )}

        {g.phase === 'ended' && (
          <div className="match-ended">
            <h3>Game over</h3>
            {g.reason && <p className="mb-1">Reason: {g.reason}</p>}
            {g.result && <p className="mb-0">Result: {g.result}</p>}
          </div>
        )}

        {g.phase === 'active' && (
          <div className="match-actions">
            <button type="button" className="btn btn-outline-danger" disabled={!canResign} onClick={() => { if (window.confirm('Resign this game?')) void act('resign'); }}>
              Resign
            </button>
            {canAbandon && (<button type="button" className="btn btn-outline-secondary" disabled={!canAbandon} onClick={() => void act('abandon')}> Abandon </button>)}
            {canOffer && (
              <button type="button" className="btn btn-outline-success" disabled={!canOffer} onClick={() => void act('offer')}>
                Offer draw
              </button>
            )}
            {canRespondOffer && (
              <>
                <button type="button" className="btn btn-success" disabled={!canRespondOffer} onClick={() => void act('accept')}>
                  Accept draw
                </button>
                <button type="button" className="btn btn-outline-secondary" disabled={!canRespondOffer} onClick={() => void act('decline')}>
                  Decline draw
                </button>
              </>
            )}
            {canClaim && (
              <button type="button" className="btn btn-success" disabled={!canClaim} onClick={() => void act('claim')}>
                Claim draw
              </button>
            )}
            {g.offer !== null && g.offer !== undefined && g.offer !== opponentSide && (
              <p className="mb-0">Draw offer pending.</p>
            )}
          </div>
        )}

        <section className="match-notation" aria-label="Moves">
          <h3>Moves</h3>
          {g.notation.length === 0 ? (
            <p className="mb-0">No moves yet.</p>
          ) : (
            <ol className="match-moves">
              {g.notation.map((san, index) => (
                <li key={`${index}-${san}`}>{san}</li>
              ))}
            </ol>
          )}
        </section>
      </aside>
    </div>
  );
}
