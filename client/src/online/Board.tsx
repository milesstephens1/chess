import { useState } from 'react';
import type { Game } from './types';

const GLYPH: Record<string, string> = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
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
    <div className="board" role="group" aria-label="Chess board">
      {display.map(({ sq, piece }) => {
        const file = FILES.indexOf(sq[0]), rank = +sq[1] - 1;
        const light = (file + rank) % 2 === 1;
        const label = piece ? `${sq} ${piece === piece.toUpperCase() ? 'White' : 'Black'} ${NAME[piece]}` : sq;
        return (
          <button key={sq} type="button" draggable={!disabled && !!piece} disabled={disabled}
            className={`square ${light ? 'light' : 'dark'}${sel === sq ? ' selected' : ''}${targets.includes(sq) ? ' target' : ''}${last && (last.slice(0, 2) === sq || last.slice(2, 4) === sq) ? ' last' : ''}${g.check && kingSq === sq ? ' check' : ''}`}
            aria-label={label} onClick={() => handle(sq)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handle(sq); } }}
            onDragStart={(e) => { setDrag(sq); setSel(sq); e.dataTransfer.setData('text/plain', sq); }}
            onDragOver={(e) => e.preventDefault()} onDrop={() => handle(sq, drag ?? sel)}>
            <span aria-hidden="true" className={piece ? `piece-${piece === piece.toUpperCase() ? 'white' : 'black'}` : undefined}>{piece ? GLYPH[piece.toLowerCase()] : ''}</span>
          </button>
        );
      })}
    </div>
  );
}
