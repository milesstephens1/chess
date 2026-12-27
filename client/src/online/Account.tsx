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

  const title = isRecover ? "Recover account" : isSetup ? "Set up Tempo" : isRegister ? "Create account" : "Welcome back";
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
    <>
      <div className="row justify-content-center">
        <div className="col-12">
          <div className="card bg-dark text-light border-secondary shadow-lg">
            <div className="card-body p-4 p-md-5">
              <p className="text-uppercase text-info fw-semibold small letter-spacing mb-2">Tempo</p>
              <h2 className="h3 mb-1">{heading}</h2>
              <p className="text-secondary mb-4">{title} — your time, kept in rhythm.</p>

              {error ? (
                <div className="alert alert-danger" role="alert">{error}</div>
              ) : null}

              <form onSubmit={onSubmit} noValidate>
                {!isRecover && (
                  <div className="mb-3">
                    <label className="form-label" htmlFor="account-username">Username</label>
                    <input
                      id="account-username"
                      className="form-control bg-dark text-light border-secondary"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      autoComplete={action === "login" ? "username" : "username"}
                      required
                      disabled={busy}
                    />
                  </div>
                )}

                <div className="mb-4">
                  <label className="form-label" htmlFor="account-password">Password</label>
                  <input
                    id="account-password"
                    className="form-control bg-dark text-light border-secondary"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={isSetup || isRegister ? "new-password" : "current-password"}
                    required
                    disabled={busy}
                  />
                </div>

                {hasToken && action !== "login" && (
                  <p className="text-secondary small mb-4">
                    {isSetup ? "A setup token was provided." : isRecover ? "A recovery token was provided." : "An invitation token was provided."}
                  </p>
                )}

                <button className="btn btn-info w-100" type="submit" disabled={busy}>
                  {busy ? "Working…" : submitLabel}
                </button>
              </form>
            </div>
          </div>
          <p className="text-center text-secondary small mt-3">Tempo</p>
        </div>
      </div>
    </>
  );
}
