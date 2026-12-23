import { useState } from "react";
import { ChevronDown, Plus, X, Undo2 } from "lucide-react";
type Service = { server: string; receiver: string };

function nextService(
  players: string[][],
  current: Service,
  servingSide: number,
  winner: number,
  scores: number[],
  newScore: number,
): Service {
  // Both players face each other in the same service court (even right, odd left).
  // When the service court changes, the other opponent faces the shuttle.
  const { server, receiver } = current;
  const switchCourt = scores[servingSide] % 2 !== newScore % 2;
  function opposite(side: number, player: string) {
    return switchCourt
      ? (players[side].find((name) => name !== player) ?? player)
      : player;
  }
  const facing = opposite(1 - servingSide, receiver);
  if (winner === servingSide) return { server, receiver: facing };
  // On a side-out neither pair moves. Use the players already in the new court.
  return { server: facing, receiver: opposite(servingSide, server) };
}

function Shuttle() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="currentColor"
    >
      <path d="M4 14a4.25 4.25 0 0 0 6 6zM5 12l5-10 4 1-6.8 11zM8.4 15.1 15.6 4l4.4 4.4-11.1 7.2zM10 16.8 21 10l1 4-10 5z" />
    </svg>
  );
}
export type Rally = {
  service?: Service;
  kind: "Point" | "Fault" | "Correction";
  player: string;
  score: number[];
};
export type Report = { players: string[][]; log: Rally[] };
export function Stats({ report: { players, log } }: { report: Report }) {
  return (
    <div className="rallyStats">
      <h3>Player stats</h3>
      <table>
        <thead>
          <tr>
            <th>Player</th>
            <th>Points</th>
            <th>Faults</th>
          </tr>
        </thead>
        <tbody>
          {players.flat().map((name) => (
            <tr key={name}>
              <td>{name}</td>
              {(["Point", "Fault"] as const).map((k) => (
                <td key={k}>
                  {log.filter((r) => r.player === name && r.kind === k).length}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {log.some((r) => r.kind === "Correction") && (
        <p>Score corrections don’t count toward player stats.</p>
      )}
      <h3>Game log</h3>
      {!log.length && <p>Tap Point or Fault to log the first rally.</p>}
      <ol>
        {log
          .slice()
          .reverse()
          .map((r, i) => (
            <li key={log.length - i}>
              <div>
                <span>
                  {r.kind} · {r.player}
                </span>
                {r.kind !== "Correction" && r.service && (
                  <div className="rallyServer">Server · {r.service.server}</div>
                )}
              </div>
              <b>{r.score.join("–")}</b>
            </li>
          ))}
      </ol>
    </div>
  );
}
export function Board({
  report,
  change,
}: {
  report: Report;
  change: (log: Rally[]) => void;
}) {
  const { players, log } = report;
  const [service, setService] = useState<Service>({
    server: players[0][0],
    receiver: players[1][0],
  });
  const [editing, setEditing] = useState(false);
  const servingSide = players[0].includes(service.server) ? 0 : 1;
  const scores = log.at(-1)?.score ?? [0, 0];
  const finished =
    Math.max(...scores) >= 21 &&
    (Math.abs(scores[0] - scores[1]) >= 2 || Math.max(...scores) >= 30);
  function add(kind: Rally["kind"], player: string, i: number, value: number) {
    setEditing(false);
    // A manual correction doesn't establish who won the last rally.
    if (kind !== "Correction" || i === servingSide) {
      setService(nextService(players, service, servingSide, i, scores, value));
    }
    change([
      ...log,
      {
        kind,
        player,
        service,
        score: scores.map((v, n) => (i === n ? value : v)),
      },
    ]);
  }
  return (
    <>
      <input type="hidden" name="report" value={JSON.stringify(report)} />
      {!finished && (
        <div className="service">
          <button
            type="button"
            aria-expanded={editing}
            onClick={() => setEditing(!editing)}
          >
            <span aria-live="polite" aria-atomic="true">
              <Shuttle /> Serving <b>{service.server}</b> ·{" "}
              {scores[servingSide] % 2 ? "Left" : "Right"}
            </span>
            <ChevronDown aria-hidden />
          </button>
          {editing && (
            <div className="serviceFields">
              <label>
                Server
                <select
                  value={service.server}
                  onChange={(e) => {
                    const server = e.target.value;
                    setService({
                      server,
                      receiver: players[servingSide].includes(server)
                        ? service.receiver
                        : service.server,
                    });
                  }}
                >
                  {players.flat().map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
              {players[0].length === 2 && (
                <label>
                  Receiver
                  <select
                    value={service.receiver}
                    onChange={(e) =>
                      setService({ ...service, receiver: e.target.value })
                    }
                  >
                    {players[1 - servingSide].map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
        </div>
      )}
      <div className="scoreEntry liveBoard">
        {players.map((side, i) => {
          const team = side.join(" & ");
          return (
            <div key={i}>
              <select
                aria-label={"Score for " + team}
                name={team}
                value={scores[i]}
                onChange={(e) => add("Correction", team, i, +e.target.value)}
              >
                {Array.from({ length: 31 }, (_, n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              {side.map((p) => (
                <div key={p}>
                  <strong
                    className={
                      !finished && p === service.server
                        ? "servingPlayer"
                        : undefined
                    }
                  >
                    {!finished && p === service.server && <Shuttle />}
                    {p}
                  </strong>
                  <div className="rallyActions">
                    <button
                      type="button"
                      disabled={finished}
                      aria-label={"Point for " + p}
                      onClick={() => add("Point", p, i, scores[i] + 1)}
                    >
                      <Plus />
                      Point
                    </button>
                    <button
                      type="button"
                      disabled={finished}
                      aria-label={"Fault by " + p}
                      onClick={() => add("Fault", p, 1 - i, scores[1 - i] + 1)}
                    >
                      <X />
                      Fault
                    </button>
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <div className="undoRally">
        <span>{finished ? "Game over" : "Tap a score to correct it"}</span>
        <button
          type="button"
          disabled={!log.length}
          onClick={() => {
            const previous = log.at(-1)?.service;
            if (previous) setService(previous);
            setEditing(false);
            change(log.slice(0, -1));
          }}
        >
          <Undo2 />
          Undo
        </button>
      </div>
    </>
  );
}
