import { useState } from 'react'
import { useMatch } from './useMatch'
import Account from './Account'
import Lobby from './Lobby'
import Match from './Match'
import Members from './Members'

export default function App() {
  const { snapshot, game, select, send, act, busy, connected, now, entry, link, error } = useMatch()
  const [mode, setMode] = useState(entry.mode)

  if (!snapshot) {
    return (
      <main className="container py-5" data-bs-theme="dark">
        <div className="row justify-content-center">
          <div className="col-12 col-md-8 col-lg-6">
            <div className="text-center mb-4">
              <h1 className="display-5 fw-bold">Tempo</h1>
              <p className="text-body-secondary mb-0">Play together, in real time.</p>
            </div>
            <Account mode={mode} token={entry.token} send={send} error={error} />
            <div className="text-center mt-3">
              {mode !== 'login' ? (
                <button type="button" className="btn btn-link" onClick={() => setMode('login')}>
                  Use login instead
                </button>
              ) : entry.mode === 'join' ? (
                <button type="button" className="btn btn-link" onClick={() => setMode('join')}>
                  Back to join invitation
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </main>
    )
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link)
    } catch {
      // Clipboard may be unavailable; the read-only value remains copyable manually.
    }
  }

  return (
    <main className="container py-4 py-md-5" data-bs-theme="dark">
      <header className="d-flex flex-wrap align-items-center gap-2 gap-md-3 mb-4 pb-3 border-bottom">
        <h1 className="h3 fw-bold mb-0 me-auto">Tempo</h1>
        <span className={`badge ${connected ? 'text-bg-success' : 'text-bg-secondary'}`}>
          {connected ? 'Connected' : 'Reconnecting…'}
        </span>
        <span className="text-body-secondary">@{snapshot.me.username}</span>
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => select('')}>
          Lobby
        </button>
      </header>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {link && (
        <div className="input-group mb-4">
          <label className="visually-hidden" htmlFor="private-link">
            Private invite link
          </label>
          <input
            id="private-link"
            className="form-control"
            type="text"
            value={link}
            readOnly
            aria-label="Private invite link"
          />
          <button type="button" className="btn btn-primary" onClick={copyLink}>
            Copy private link
          </button>
        </div>
      )}

      {entry.mode === 'join' && !game && (
        <div className="alert alert-info d-flex flex-wrap align-items-center gap-3" role="region" aria-label="Join invitation">
          <span className="flex-grow-1">You have a private invitation to join.</span>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => send('join', { token: entry.token })}>
            Join invitation
          </button>
        </div>
      )}

      {game ? (
        <Match game={game} act={act} now={now} busy={busy} connected={connected} uid={snapshot.me.id} />
      ) : (
        <>
          <Lobby games={snapshot.matches} send={send} select={select} />
          {snapshot.me.admin ? (
            <Members members={snapshot.members} tickets={snapshot.tickets} send={send} />
          ) : (
            <div className="d-flex flex-wrap gap-2 mt-4">
              <button type="button" className="btn btn-outline-primary" disabled={busy} onClick={() => send('invite')}>
                Invite
              </button>
              <button type="button" className="btn btn-outline-secondary" disabled={busy} onClick={() => send('logout')}>
                Log out
              </button>
            </div>
          )}
        </>
      )}
    </main>
  )
}
