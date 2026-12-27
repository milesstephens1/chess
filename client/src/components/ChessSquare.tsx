import type { FC } from "react";

interface ChessSquareProps {
  light: boolean;
}

const ChessSquare: FC<ChessSquareProps> = ({ light }) => (
  <span className={`square ${light ? "square-light" : "square-dark"}`} aria-hidden="true" />
);

export default ChessSquare;
