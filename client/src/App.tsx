import ChessBoard from "./components/ChessBoard";
import "./App.css";
import Display from "./components/Display";
import { useEffect, useState } from "react";
import { getPlayers } from "./util/utils";
import ChessModal from "./components/ChessModal";

const App = () => {
  const [gameID, setGameID] = useState<number | null>(null);
  const [player1, setPlayer1] = useState<string | null>(null);
  const [player2, setPlayer2] = useState<string | null>(null);
  const [timer, setTimer] = useState<int>(0);

  useEffect(() => {
    let intervalId;

    const timeoutId = setTimeout(() => {
      intervalId = setInterval(() => {
        setTimer((prev: int) => prev + 1);
        setPlayer1(getPlayers);
      }, 1000);
    }, 2000);

    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
    };
  }, []);

  return (
    <>
      <div className="container">
        <ChessBoard gameID={gameID} />
        <Display gameID={gameID} player1={player1} player2={player2} />
      </div>
      <div>
        <ChessModal gameID={gameID} setGameID={setGameID} />
      </div>
    </>
  );
};

export default App;
