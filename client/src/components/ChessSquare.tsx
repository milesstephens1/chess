import { useEffect, useState } from "react";

const ChessSquare = ({ c }) => {
  const [isClicked, setIsClicked] = useState(false);
  useEffect(() => {
    console.log("Clicked!");
  }, [isClicked]);

  return (
    <button
      className={`chess-square-${c}`}
      onClick={() => setIsClicked(!isClicked)}
    ></button>
  );
};

export default ChessSquare;
