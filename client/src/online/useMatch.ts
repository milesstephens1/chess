import { useCallback, useEffect, useRef, useState } from "react";
import type { Send, Snapshot } from "./types";

const seconds = () => Date.now() / 1000;

async function api(path: string, data?: Record<string, unknown>) {
  const response = await fetch("/api/" + path, data ? {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  } : { cache: "no-store" });
  if (!data && response.status === 401) return null;
  const value = await response.json();
  if (!response.ok) throw Error(typeof value.detail === "string" ? value.detail : "Request rejected");
  return value;
}

export function useMatch() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [selected, setSelected] = useState(location.hash.startsWith("#game/") ? location.hash.slice(6) : "");
  function select(id: string) {
    setSelected(id);
    history.replaceState(null, "", id ? "/#game/" + id : "/");
  }
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);
  const [now, setNow] = useState(seconds);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const sequence = useRef(0);
  const offset = useRef(0);
  const [entry, setEntry] = useState(() => {
    const [mode, token] = location.hash.slice(1).split("/");
    return {mode: mode || "login", token: token || ""};
  });
  const uid = snapshot?.me.id;
  useEffect(() => {
    function navigate() { location.reload(); }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);

  const refresh = useCallback(async () => {
    const seq = ++sequence.current;
    const state: Snapshot | null = await api("state");
    if (seq !== sequence.current) return;
    if (state) {
      offset.current = state.now - seconds();
      setNow(state.now);
    }
    setSnapshot(state);
  }, []);

  useEffect(() => {
    let stopped = false;
    let socket: WebSocket;
    let retry: number;
    let delay = 500;
    const sync = () => refresh().catch(() => {
      if (!stopped) setError("Could not refresh. Reconnecting...");
    });
    function connect() {
      if (stopped) return;
      socket = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/live");
      socket.onopen = () => {
        if (!stopped) setConnected(true);
        delay = 500;
      };
      socket.onmessage = event => {
        if (event.data === "ping") socket.send("ping");
        else void sync();
      };
      socket.onclose = event => {
        if (stopped) return;
        setConnected(false);
        if (event.code === 1008) return void sync();
        retry = window.setTimeout(connect, delay);
        delay = Math.min(8000, delay * 2);
      };
    }
    if (uid) connect();
    else void sync();
    return () => {
      stopped = true;
      socket?.close();
      clearTimeout(retry);
    };
  }, [uid, refresh]);

  const game = snapshot?.matches.find(g => g.id === selected);
  const ticking = game?.phase === "active" || game?.phase === "countdown";
  useEffect(() => {
    if (!ticking) return;
    const tick = window.setInterval(() => setNow(seconds() + offset.current), 250);
    return () => clearInterval(tick);
  }, [ticking]);

  const send: Send = async (action, data = {}) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setLink("");
    try {
      let reply = await api(action, data);
      if (["login", "register", "setup", "recover", "join"].includes(action)) {
        setEntry({mode: "login", token: ""});
        history.replaceState(null, "", "/");
        if (action === "login" && entry.mode === "join" && entry.token)
          reply = await api("join", { token: entry.token });
      }
      if (reply.token) {
        const mode = action === "reset" ? "recover" : action === "create" ? "join" : "invite";
        setLink(location.origin + "/#" + mode + "/" + reply.token);
      }
      if (reply.match) select(reply.match);
      if (action === "logout") {
        select("");
        location.replace("/");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Connection failed");
    } finally {
      await refresh().catch(() => setError("Could not refresh. Reload to retry."));
      pending.current = false;
      setBusy(false);
    }
  };

  const act = (action: string, move = "") =>
    send(action, { match: game?.id, version: game?.version, move });
  return {snapshot, game, select, send, act, busy, connected, now, entry, link, error};
}
