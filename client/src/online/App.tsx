import { Logo, Marquee, Skyline } from './Arcade'
import { useArcade } from './useArcade'
import { useState } from 'react'
import { useMatch } from './useMatch'
import Account from './Account'
import Lobby from './Lobby'
import Match from './Match'
import Members from './Members'

export default function App() {
  const { snapshot, game, select, send, act, busy, connected, now, entry, link, error } = useMatch()
  const [mode, setMode] = useState(entry.mode)

  const {sound, toggle} = useArcade(game, now)
  const audioButton = <button className="sound" type="button" aria-pressed={sound} onClick={toggle}>
    <svg width="21" height="18" viewBox="0 0 21 18" fill="currentColor" aria-hidden="true">
      <path d="M1 6h4l6-5v16l-6-5H1z"/>
      <path d={sound ? "M14 5q4 4 0 8M17 2q6 7 0 14" : "M14 6l6 6m0-6-6 6"} stroke="currentColor" strokeWidth="2" fill="none"/>
    </svg>
    Sound {sound ? 'on' : 'off'}
  </button>

  if (!snapshot) {
    return (
      <main className="entry" data-bs-theme="dark">
        <Skyline />
        {audioButton}
        <div className="arcade">
          <Marquee />
          <div className="console-panel">
            <Account mode={mode} token={entry.token} send={send} error={error} />
            {mode !== 'login' ? (
              <button type="button" className="btn btn-link" onClick={() => setMode('login')}>Use login instead</button>
            ) : entry.mode === 'join' ? (
              <button type="button" className="btn btn-link" onClick={() => setMode('join')}>Back to join invitation</button>
            ) : null}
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
    <main className="club container" data-bs-theme="dark">
      <Skyline />
      <header className="topbar">
        <Logo />
        {audioButton}
        <span className={`badge ${connected ? 'text-bg-success' : 'text-bg-secondary'}`}>
          {connected ? 'Connected' : 'Reconnecting…'}
        </span>
        <span className="text-body-secondary">@{snapshot.me.username}</span>
        {game && <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => select('')}>
          Lobby
        </button>}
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
        <Match key={game.id} game={game} act={act} now={now} busy={busy} connected={connected} uid={snapshot.me.id} />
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
