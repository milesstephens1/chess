import axios from "axios";
const port = Number(import.meta.env.VITE_PORT);
const dbHost = import.meta.env.VITE_DB_HOST;

export async function getGame() {
  try {
    const response = await axios.get(`http://${dbHost}:${port}/games`);
    return response.data;
  } catch (e) {
    console.error("Axios Error (getGame): ", e);
  }
};

export async function postGame(w_player_id: int, b_player_id: int) {
  if (Number.isInteger(w_player_id) || Number.isInteger(b_player_id)) {
    console.warn('white and black player ids must be an integer');
    w_player_id = Number(w_player_id);
    b_player_id = Number(b_player_id);
  }
  try {
    const response = await axios.post(`http://${dbHost}:${port}/games`, {
      white_player_id: w_player_id,
      black_player_id: b_player_id 
    });
    return response.data;
  } catch (e) {
    console.error("Axios error (postGame): ", e);
    return [];
  }
}

export async function getMoveList(gameID) {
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

export async function getPlayers() {
  try {
    const response = await axios.get(`https://${dbHost}:${port}/players`);
    return response.data;
  } catch(e) {
    console.error("Axios Error (getPlayers(): ", e);
    return [];
  } 
}