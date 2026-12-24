import { getMoveList } from "../util/utils";
import { useEffect, useState } from "react";

const Display = ({ gameID, player1, player2 }) => {
  const [moveList, setMoveList] = useState([]);

  useEffect(() => {
    async function load() {
      const moves = await getMoveList(gameID);
      setMoveList(moves);
    }
    load();
  }, [gameID]);

  return (
    <div className="display-container">
      <h1>{`${player1} vs. ${player2}`}</h1>
      <ul>
        <li>{moveList.map((move) => move["notation"])}</li>
      </ul>
    </div>
  );
};

export default Display;
