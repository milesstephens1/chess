import { useRef, useLayoutEffect, useState } from 'react';
import type { Game } from './types';

import Piece from "./Piece";
const NAME: Record<string, string> = { K: 'King', Q: 'Queen', R: 'Rook', B: 'Bishop', N: 'Knight', P: 'Pawn', k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn' };
const FILES = 'abcdefgh';

export default function Board({ game: g, play, disabled }: { game: Game; play: (uci: string) => void; disabled: boolean }) {
  const [sel, setSel] = useState<string | null>(null);
  const [drag, setDrag] = useState<string | null>(null);


  const board: { sq: string; piece: string | null }[] = [];
  let idx = 0;
  for (const row of g.fen.split(' ')[0].split('/')) for (const c of row) {
    if (/\d/.test(c)) { for (let i = 0; i < +c; i++) { board.push({ sq: FILES[idx % 8] + (8 - Math.floor(idx / 8)), piece: null }); idx++; } }
    else { board.push({ sq: FILES[idx % 8] + (8 - Math.floor(idx / 8)), piece: c }); idx++; }
  }

  const display = g.side === 1 ? [...board].reverse() : board;
  const last = g.moves[g.moves.length - 1];
  const grid = useRef<HTMLDivElement>(null);
  const previousPly = useRef(g.moves.length);
  useLayoutEffect(() => {
    const advanced = g.moves.length === previousPly.current + 1;
    previousPly.current = g.moves.length;
    if (!advanced || !last || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const piece = grid.current?.querySelector<HTMLElement>(`[data-sq="${last.slice(2,4)}"] span`);
    const source = grid.current?.querySelector<HTMLElement>(`[data-sq="${last.slice(0,2)}"]`);
    if (!piece || !source || !piece.animate) return;
    const target = piece.parentElement!;
    const x = source.offsetLeft - target.offsetLeft;
    const y = source.offsetTop - target.offsetTop;
    const travel = piece.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: "none" }],
      { duration: 180, easing: "cubic-bezier(.2,.75,.3,1)" });
    return () => travel.cancel();
  }, [g.moves.length, last]);
  const targets = sel ? g.legal.filter((m) => m.slice(0, 2) === sel).map((m) => m.slice(2, 4)) : [];
  const kingSq = board.find((s) => s.piece === (g.turn === 0 ? 'K' : 'k'))?.sq;

  const handle = (sq: string, from?: string | null) => {
    if (disabled) return;
    const origin = from ?? sel;
    if (origin) {
      const candidates = g.legal.filter((m) => m.slice(0, 2) === origin && m.slice(2, 4) === sq);
      if (candidates.length) {
        let uci = candidates[0];
        if (candidates.length > 1) {
          const p = window.prompt('Promote to? (q, r, b, n)', 'q')?.toLowerCase();
          const choice = candidates.find((m) => m[4] === p); if (!choice) return; uci = choice;
        }
        setSel(null); setDrag(null); play(uci); return;
      }
    }
    const piece = board.find((s) => s.sq === sq)?.piece;
    const own = piece && (g.turn === 0 ? piece === piece.toUpperCase() : piece === piece.toLowerCase());
    setSel(own ? sq : null); setDrag(null);
  };

  return (
    <div ref={grid} className="board" role="group" aria-label="Chess board">
      {display.map(({ sq, piece }) => {
        const file = FILES.indexOf(sq[0]), rank = +sq[1] - 1;
        const light = (file + rank) % 2 === 1;
        const label = piece ? `${sq} ${piece === piece.toUpperCase() ? 'White' : 'Black'} ${NAME[piece]}` : sq;
        return (
          <button data-sq={sq} key={sq} type="button" draggable={!disabled && !!piece} disabled={disabled}
            className={`square ${light ? 'light' : 'dark'}${sel === sq ? ' selected' : ''}${targets.includes(sq) ? ' target' : ''}${last && (last.slice(0, 2) === sq || last.slice(2, 4) === sq) ? ' last' : ''}${g.check && kingSq === sq ? ' check' : ''}`}
            aria-label={label + (targets.includes(sq) ? ", legal target" : "") + (g.check && kingSq === sq ? ", check" : "")}
            aria-pressed={sel === sq} onClick={() => handle(sq)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handle(sq); } }}
            onDragStart={(e) => { setDrag(sq); setSel(sq); e.dataTransfer.setData('text/plain', sq); }}
            onDragOver={(e) => e.preventDefault()} onDragEnd={() => setDrag(null)} onDrop={e => { e.preventDefault(); if (drag) handle(sq, drag); }}>
            {sq[0] === (g.side ? "h" : "a") && <i className="rank" data-coordinate={sq[1]} aria-hidden="true" />}
            {sq[1] === (g.side ? "8" : "1") && <i className="file" data-coordinate={sq[0]} aria-hidden="true" />}
            <span key={last?.slice(2, 4) === sq ? g.moves.length : 0} aria-hidden="true" className={piece ? `piece-${piece === piece.toUpperCase() ? 'white' : 'black'}` : undefined}>{piece ? <Piece kind={piece.toLowerCase()} /> : ''}</span>
          </button>
        );
      })}
    </div>
  );
}
