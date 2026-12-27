import { useEffect, useRef, useState } from "react";
import type { Game } from "./types";

const tunes = {
  on: [523, 659, 784], tap: [520], tick: [392], start: [392, 523, 784],
  move: [330, 440], capture: [330, 220, 165], check: [587, 880],
  offer: [659, 587], finish: [523, 659, 784, 1047], loss: [392, 330, 262],
};
let audio: AudioContext | undefined;
function play(name: keyof typeof tunes) {
  if (!audio || audio.state !== "running" || document.hidden) return;
  const ctx = audio;
  const step = name==="tap" ? .04 : name==="move" ? .05 : .095;
  tunes[name].forEach((pitch, i) => {
    const osc = ctx.createOscillator();
    const envelope = ctx.createGain();
    const t = ctx.currentTime + i * step;
    osc.type = "square";
    osc.frequency.value = pitch;
    envelope.gain.setValueAtTime(0,t);
    envelope.gain.linearRampToValueAtTime(.026,t+.005);
    envelope.gain.exponentialRampToValueAtTime(.0001,t+step*1.15);
    osc.connect(envelope).connect(ctx.destination);
    osc.start(t);
    osc.stop(t+step*1.2);
  });
}

async function unlock() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") await audio.resume();
}

export function useArcade(game: Game | undefined, now: number) {
  const [sound, setSound] = useState(() => {
    try { return localStorage.getItem("tempo.audio")==="on"; } catch { return false; }
  });
  const previous = useRef<Game | undefined>(undefined);
  const lastCount = useRef(0);
  const count = game?.phase==="countdown" ? Math.ceil((game.since ?? now)-now) : 0;
  useEffect(() => {
    if (!sound) return;
    const cue = (event: MouseEvent) => {
      const button = (event.target as Element)?.closest("button");
      if (button?.matches(".square")) void unlock().catch(() => {});
      if (button && !button.matches(".sound,.square")) {
        void unlock().then(() => play("tap")).catch(() => {});
      }
    };
    document.addEventListener("click", cue);
    return () => document.removeEventListener("click", cue);
  }, [sound]);

  useEffect(() => {
    const prev = previous.current;
    previous.current=game;
    const nextTick = count !== lastCount.current;
    lastCount.current=count;
    if (!sound || !prev || !game || prev.id!==game.id) return;
    if (game.phase==="ended" && prev.phase!=="ended") {
      const lost = game.result === (game.side ? "1-0" : "0-1");
      play(lost ? "loss" : "finish");
    } else if (nextTick && count>0 && count<=3) play("tick");
    else if (game.phase==="active" && prev.phase==="countdown") play("start");
    else if (game.moves.length>prev.moves.length) {
      play(game.check ? "check" : game.notation.at(-1)?.includes("x") ? "capture" : "move");
    } else if (game.offer!==null && prev.offer===null) play("offer");
  }, [game, count, sound]);
  function toggle() {
    if (!sound) void unlock().then(() => play("on")).catch(() => {});
    setSound(!sound);
    try { localStorage.setItem("tempo.audio",sound ? "off" : "on"); } catch { /* optional preference */ }
  }
  return {sound, toggle};
}
