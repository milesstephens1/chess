import ChessSquare from "./ChessSquare";

export default function ChessBoard() {
  const squares = Array.from({ length: 64 }, (_, index) => {
    const row = Math.floor(index / 8);
    const col = index % 8;
    return <ChessSquare key={index} light={(row + col) % 2 === 0} />;
  });

  return (
    <div className="board" role="img" aria-label="Empty chess board, eight by eight">
      {squares}
    </div>
  );
}
