import { useState } from "react";

const ChessSquare = ({ c }: { c: "b" | "w" }) => {
  const [isClicked, setIsClicked] = useState(false);

  return (
    <button
      className={`chess-square-${c}`}
      onClick={() => setIsClicked(!isClicked)}
    ></button>
  );
};

export default ChessSquare;
