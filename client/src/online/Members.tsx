import { useState } from "react";

type Member = { username: string; disabled: boolean };

type MembersProps = {
  members: Member[];
tickets: {id:string;issuer:string;kind:string}[];
  send: (action: string, data?: Record<string, unknown>) => Promise<void>;
};

export default function Members({ members, tickets, send }: MembersProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);

  const run = async (key: string, action: string, data?: Record<string, unknown>) => {
    if (pending) return;
    setPending(key);
    try {
      await send(action, data);
    } finally {
      setPending(null);
    }
  };

  return (
    <section className="bg-dark text-light p-3 rounded border border-secondary" data-bs-theme="dark" aria-label="Members">
      <div className="d-flex flex-wrap gap-2 align-items-center justify-content-between">
        <h2 className="h5 mb-0">Members</h2>
        <button
          type="button"
          className="btn btn-outline-light btn-sm"
          aria-expanded={open}
          aria-controls="members-list"
          disabled={pending !== null}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Hide members" : "Show members"}
        </button>
      </div>

      {open && tickets.map((ticket) => (<div key={ticket.id} className="d-flex align-items-center justify-content-between border-bottom py-2"><span>{ticket.issuer} · {ticket.kind}</span><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => void run(ticket.id, "revoke", { token: ticket.id })} disabled={pending !== null}>Revoke</button></div>))}{open && (
        <ul id="members-list" className="list-group list-group-flush mt-3">
          {members.length === 0 ? (
            <li className="list-group-item bg-transparent text-light border-secondary">No members yet.</li>
          ) : (
            members.map((member) => {
              const key = `member:${member.username}`;
              const busy = pending === key;
              return (
                <li key={member.username} className="list-group-item bg-transparent text-light border-secondary d-flex flex-wrap gap-2 align-items-center justify-content-between">
                  <span>
                    <span className="fw-semibold">{member.username}</span>
                    {member.disabled && <span className="badge bg-secondary ms-2">Disabled</span>}
                  </span>
                  <span className="d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-warning btn-sm"
                      aria-label={`Reset ${member.username}`}
                      disabled={busy || pending !== null}
                      onClick={() => void run(key, "reset", { username: member.username })}
                    >
                      {busy ? "Resetting…" : "Reset"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-info btn-sm"
                      aria-label={`${member.disabled ? "Enable" : "Disable"} ${member.username}`}
                      disabled={busy || pending !== null}
                      onClick={() => void run(key, member.disabled ? "enable" : "disable", { username: member.username })}
                    >
                      {busy ? "Working…" : member.disabled ? "Enable" : "Disable"}
                    </button>
                  </span>
                </li>
              );
            })
          )}
        </ul>
      )}

      <div className="d-flex flex-wrap gap-2 mt-3">
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={pending !== null}
          onClick={() => void run("invite", "invite")}
        >
          {pending === "invite" ? "Creating invitation…" : "Create invitation"}
        </button>
        <button
          type="button"
          className="btn btn-outline-danger btn-sm"
          disabled={pending !== null}
          onClick={() => void run("logout", "logout")}
        >
          {pending === "logout" ? "Logging out…" : "Logout"}
        </button>
      </div>
    </section>
  );
}
