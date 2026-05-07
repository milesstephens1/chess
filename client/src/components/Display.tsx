import axios from "axios";
import { useEffect, useState } from "react";
const port = Number(process.env.PORT);
const dbHost = process.env.DB_HOST;

const Display = ({ gameID }) => {
  const [moveList, setMoveList] = useState([]);

  async function getMoveList() {
    try {
      const healthCheck = await axios.get(`http://${dbHost}:${port}/health`);
      if (healthCheck.data === "ok") {
        const response = await axios.get(
          `http://${dbHost}:${port}/games/${gameID}/moves`,
        );
        return response.data;
      } else {
        return [];
      }
    } catch (e) {
      console.error("Axios Error (getMoveList): ", e);
      return [];
    }
  }

  useEffect(() => {
    async function load() {
      const moves = await getMoveList();
      setMoveList(moves);
    }
    load();
  }, [gameID]);

  return (
    <div className="display-container">
      <h1>Display</h1>
      <ul>
        <li>{moveList.map((move) => move["notation"])}</li>
      </ul>
    </div>
  );
};

export default Display;
