import { useState } from "react";
import {
  ChevronDown,
  Plus,
  X,
  Undo2,
  Pencil,
  Trophy,
  Minus,
  ChartNoAxesColumn,
  ListOrdered,
} from "lucide-react";
export function validScore(a: number, b: number) {
  return (
    a !== b && Math.max(a, b) === Math.min(30, Math.max(21, Math.min(a, b) + 2))
  );
}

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
      <h3>
        <ChartNoAxesColumn aria-hidden />
        Player stats
      </h3>
      <table>
        <thead>
          <tr>
            <th>Player</th>
            <th>Points</th>
            <th>Faults</th>
          </tr>
        </thead>
        <tbody>
          {players.flat().map((name, i) => (
            <tr
              key={name}
              className={i < players[0].length ? "firstPair" : "secondPair"}
            >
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
      <h3>
        <ListOrdered aria-hidden />
        Game log
      </h3>
      {!log.length && <p>Tap Point or Fault to log the first rally.</p>}
      <ol>
        {log
          .slice()
          .reverse()
          .map((r, i) => (
            <li key={log.length - i}>
              <span className={"logMark " + r.kind} aria-hidden>
                {r.kind === "Point" ? (
                  <Plus />
                ) : r.kind === "Fault" ? (
                  <X />
                ) : (
                  <Pencil />
                )}
              </span>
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
  const singles = players[0].length === 1;
  const last = log.at(-1);
  const [a, b] = scores;
  const complete = validScore(a, b);
  const lead = a > b ? 0 : 1;
  const status = complete
    ? "Final"
    : finished
      ? "Check score"
      : a === 29 && b === 29
        ? "Decider"
        : a === b && a >= 20
          ? "Deuce"
          : Math.max(a, b) >= 20
            ? "Game point"
            : "";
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
      <div className="scoreDock" data-finished={complete}>
        <div className="scoreEntry liveBoard" aria-label="Score">
          {players.map((side, i) => (
            <div key={i}>
              <div className="teamLabel">
                {complete && lead === i && <Trophy aria-label="Winner" />}
                {singles && !finished && i === servingSide ? (
                  <span className="servingPlayer">
                    <Shuttle />
                    {service.server}
                  </span>
                ) : (
                  side.join(" & ")
                )}
              </div>
              <div className="scoreNumber">
                <select
                  aria-label={"Score for " + side.join(" & ")}
                  value={scores[i]}
                  onChange={(e) =>
                    add("Correction", side.join(" & "), i, +e.target.value)
                  }
                >
                  {Array.from({ length: 31 }, (_, n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
                <Pencil aria-hidden />
              </div>
            </div>
          ))}
          <span className="net" aria-hidden>
            <Minus />
          </span>
        </div>
        {!finished && (
          <div className="service">
            <button
              type="button"
              aria-expanded={editing}
              onClick={() => setEditing(!editing)}
            >
              <span aria-live="polite" aria-atomic="true">
                <Shuttle /> Serving <b>{service.server}</b>
                <span>{scores[servingSide] % 2 ? "Left" : "Right"} court</span>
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
      </div>
      {!finished && (
        <div className={singles ? "playerControls singles" : "playerControls"}>
          {players.map((side, i) => (
            <div key={i}>
              {side.map((p) => (
                <div key={p}>
                  {!singles && (
                    <strong
                      className={
                        p === service.server ? "servingPlayer" : undefined
                      }
                    >
                      {p === service.server && <Shuttle />}
                      {p}
                    </strong>
                  )}
                  <div className="rallyActions">
                    <button
                      type="button"
                      aria-label={"Point for " + p}
                      onClick={() => add("Point", p, i, scores[i] + 1)}
                    >
                      <Plus />
                      Point
                    </button>
                    <button
                      type="button"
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
          ))}
        </div>
      )}
      <div className="undoRally">
        <span role="status">
          {status && <strong>{status}</strong>}
          {last
            ? last.kind === "Correction"
              ? "Score adjusted"
              : last.player + " · " + last.kind
            : "Play to 21 · Win by two"}
        </span>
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
