import ChessSquare from "./ChessSquare";
import { error } from "console";

const ChessBoard = ({ gameID }) => {
  const rows = 8;
  const cols = 8;

  return (
    <div className="board">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div className="row" key={rowIndex}>
          {Array.from({ length: cols }).map((_, colIndex) => {
            const isBlack = (rowIndex + colIndex) % 2 === 1;
            return <ChessSquare key={colIndex} c={isBlack ? "b" : "w"} />;
          })}
        </div>
      ))}
    </div>
  );
};

export default ChessBoard;
