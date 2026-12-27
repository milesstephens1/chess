import { useEffect, useState } from "react";
import ChessBoard from "./components/ChessBoard";
import ChessModal from "./components/ChessModal";
import Display from "./components/Display";
import { getPlayers, postGame, type Player } from "./util/utils";
import "./App.css";

type Match = { id: number; white: string; black: string };

export default function App() {
  const [match, setMatch] = useState<Match | null>(null);
  const [players, setPlayers] = useState<Player[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getPlayers(controller.signal).then(
      list => { if (!controller.signal.aborted) setPlayers(list); },
      () => { if (!controller.signal.aborted) setFailed(true); },
    );
    return () => controller.abort();
  }, [attempt]);

  function reload() {
    setFailed(false);
    setPlayers(null);
    setAttempt(value => value + 1);
  }

  async function start(whiteId: number, blackId: number) {
    const white = players?.find(player => player.id === whiteId);
    const black = players?.find(player => player.id === blackId);
    if (!white || !black) throw new Error("Unknown player");
    const game = await postGame(white.id, black.id);
    setMatch({ id: game.id, white: white.username, black: black.username });
    return game.id;
  }

  return (
    <>
      <div className="container">
        <ChessBoard />
        <Display key={match?.id} match={match} />
      </div>
      <div>
        <ChessModal players={players} failed={failed} reload={reload} start={start} />
      </div>
    </>
  );
}
