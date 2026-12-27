import { useState, type FormEvent } from "react";

type AccountProps = {
  token: string;
  mode: string;
  send: (action: string, data?: Record<string, unknown>) => Promise<void>;
  error: string;
};

export default function Account({ token, mode, send, error }: AccountProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const isRecover = mode === "recover";
  const isSetup = mode === "setup";
  const isRegister = mode === "invite" || mode === "join";
  const hasToken = token.length > 0;

  const heading = isRecover ? "Recover access" : isSetup ? "Initialize Tempo" : isRegister ? "Join Tempo" : "Sign in";
  const action = isRecover ? "recover" : isSetup ? "setup" : isRegister ? "register" : "login";
  const submitLabel = isRecover ? "Recover" : isSetup ? "Set up" : isRegister ? "Create account" : "Sign in";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      if (action === "login") {
        await send("login", { username, password });
      } else if (action === "recover") {
        await send("recover", { password, token });
      } else {
        await send(action, { username, password, token });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="player" onSubmit={onSubmit}>
      <div className="panel-label"><i aria-hidden="true" />Player access<span aria-hidden="true" className="bars" /></div>
      <h2>{heading}</h2>
      {error && <p role="alert" className="alert alert-danger">{error}</p>}
      {!isRecover && <label htmlFor="account-username">
        Username
        <span className="field">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 1h6v2h1v5h-2v2H8V8H6V3h1zM4 12h12v2h2v4H2v-4h2z"/></svg>
          <input id="account-username" placeholder="Player name" value={username}
            onChange={e=>setUsername(e.target.value)} autoComplete="username" autoCapitalize="none"
            required maxLength={24} disabled={busy}/>
        </span>
      </label>}
      <label htmlFor="account-password">
        Password
        <span className="field">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path fillRule="evenodd" d="M5 8V4h2V2h6v2h2v4h2v10H3V8zm2 0h6V4H7zm2 3v4h2v-4z"/></svg>
          <input type="password" id="account-password" placeholder={action==="login" ? "Enter password" : "12–128 characters"}
            value={password} onChange={e=>setPassword(e.target.value)} required disabled={busy}
            autoComplete={action==="login" ? "current-password" : "new-password"}/>
        </span>
      </label>
      <button className="btn btn-primary launch" type="submit" disabled={busy}>
        <span aria-hidden="true" className="triangle" /> {busy ? "Working…" : submitLabel}
      </button>
      <p className="entry-note">{hasToken && action!== "login" ? "Private link detected" : "New player? Use an invite link to join."}</p>
    </form>
  );
}
