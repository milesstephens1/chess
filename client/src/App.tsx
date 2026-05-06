import ChessBoard from "./components/ChessBoard";
import "./App.css";
import Display from "./components/Display";

const App = () => {
  return (
    <div className="container">
      <div className="board-container">
        <ChessBoard />
        <Display />
      </div>
    </div>
  );
};

export default App;
