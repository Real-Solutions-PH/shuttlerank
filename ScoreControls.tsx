import { Board, Stats, type Rally } from "./Rallies";
import { useEffect, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  CalendarDays,
  Timer,
  Check,
} from "lucide-react";
function local(time: number) {
  const d = new Date(time);
  return new Date(time - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
function elapsed(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}
export function matchTime(data: FormData) {
  const now = Date.now();
  const past = data.has("playedFrom");
  const start = past
    ? Date.parse(String(data.get("playedFrom")))
    : Number(data.get("started"));
  const end = past ? Date.parse(String(data.get("playedUntil"))) : now;
  if (
    past &&
    (!Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start >= end ||
      end > now)
  )
    return null;
  const running = Number(data.get("running"));
  const duration = past
    ? end - start
    : Number(data.get("elapsed")) + (running ? now - running : 0);
  const format = (t: number) =>
    new Date(t).toLocaleString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  return (
    format(start || now) +
    (past ? " – " + format(end) : "") +
    (duration ? " · " + elapsed(duration) : "")
  );
}
export function ScoreControls({
  teams,
  clear,
  action,
  error,
}: {
  action: string;
  error: string;
  teams: string[];
  clear: () => void;
}) {
  const [log, change] = useState<Rally[]>([]);
  const report = { players: teams.map((t) => t.split(" & ")), log };
  const [past, setPast] = useState(false);
  const [start, setStart] = useState(0);
  const [running, run] = useState(0);
  const [total, setTotal] = useState(0);
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => tick(Date.now()), 250);
    return () => clearInterval(t);
  }, [running]);
  function toggle() {
    const t = Date.now();
    tick(t);
    if (running) {
      setTotal(total + t - running);
      run(0);
    } else {
      if (!start) setStart(t);
      run(t);
    }
  }
  return (
    <>
      <Board
        report={report}
        change={(entries) => {
          clear();
          change(entries);
        }}
      />
      <div className="timingBar">
        <button
          type="button"
          className="changeTime"
          onClick={() => {
            if (!past && running) toggle();
            setPast(!past);
            clear();
          }}
        >
          {past ? <Timer /> : <CalendarDays />}
          {past ? "Live timer" : "Past match"}
        </button>
        {past ? (
          <div className="pastTime" onChange={clear}>
            <label>
              Started
              <input
                className="eventTime"
                type="datetime-local"
                name="playedFrom"
                required
                defaultValue={local(Date.now() - 1200000)}
              />
            </label>
            <label>
              Finished
              <input
                className="eventTime"
                type="datetime-local"
                name="playedUntil"
                required
                defaultValue={local(Date.now())}
              />
            </label>
          </div>
        ) : (
          <div className="gameTimer">
            <input type="hidden" name="started" value={start} />
            <input type="hidden" name="running" value={running} />
            <input type="hidden" name="elapsed" value={total} />
            <strong role="timer">
              {elapsed(total + (running ? now - running : 0))}
            </strong>
            <button type="button" onClick={toggle}>
              {running ? <Pause /> : <Play />}
              {running ? "Pause" : start ? "Resume" : "Start"}
            </button>
            <button
              type="button"
              aria-label="Reset timer"
              disabled={!start}
              onClick={() => {
                setStart(0);
                run(0);
                setTotal(0);
              }}
            >
              <RotateCcw />
            </button>
          </div>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="cta saveResult">
        <Check />
        {action}
      </button>
      <Stats report={report} />
    </>
  );
}
