import { Plus, X, Undo2 } from "lucide-react";
export type Rally = {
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
              <span>
                {r.kind} · {r.player}
              </span>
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
  const scores = log.at(-1)?.score ?? [0, 0];
  const finished =
    Math.max(...scores) >= 21 &&
    (Math.abs(scores[0] - scores[1]) >= 2 || Math.max(...scores) >= 30);
  function add(kind: Rally["kind"], player: string, i: number, value: number) {
    change([
      ...log,
      { kind, player, score: scores.map((v, n) => (i === n ? value : v)) },
    ]);
  }
  return (
    <>
      <input type="hidden" name="report" value={JSON.stringify(report)} />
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
                  <strong>{p}</strong>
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
          onClick={() => change(log.slice(0, -1))}
        >
          <Undo2 />
          Undo
        </button>
      </div>
    </>
  );
}
