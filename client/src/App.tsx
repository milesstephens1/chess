import ChessBoard from "./components/ChessBoard";
import "./App.css";
import Display from "./components/Display";
import axios from "axios";

const port = Number(process.env.PORT);
const dbHost = process.env.DB_HOST;

const App = () => {
  const getGame = async () => {
    try {
      const response = await axios.get(`http://${dbHost}:${port}/games`);
      return response.data;
    } catch (e) {
      console.error("Axios Error (getGame): ", e);
    }
  };

  let gameID = getGame();
  return (
    <div className="container">
      <div className="board-container">
        <ChessBoard gameID={gameID} />
        <Display gameID={gameID} />
      </div>
    </div>
  );
};

export default App;
