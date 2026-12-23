import { Stats, type Report } from "./Rallies";
import { Avatar } from "./Profile";
import { useState, useRef, useLayoutEffect } from "react";
import { records } from "./records";
import {
  Plus,
  Pencil,
  Trash2,
  Shuffle,
  GripVertical,
  ClipboardPenLine,
} from "lucide-react";
export type Match = {
  result?: string;
  report?: Report;
  timing?: string;
  court: number;
  slot: number;
  minutes: number;
  players: number[];
};
export type Plan = { admins: number[]; timed: boolean; matches: Match[] };
export const emptyPlan: Plan = { admins: [], timed: false, matches: [] };

const time = (start: string, offset: number) =>
  new Date(Date.parse(start) + offset * 60000);
const clock = (start: string, offset: number) =>
  time(start, offset).toLocaleTimeString("en-PH", {
    hour: "numeric",
    minute: "2-digit",
  });
export function when(m: Match, timed: boolean, start: string) {
  return timed
    ? clock(start, m.slot) + " – " + clock(start, m.slot + m.minutes)
    : "Round " + m.slot;
}
function overlaps(a: Match, b: Match, timed: boolean) {
  return timed
    ? a.slot < b.slot + b.minutes && b.slot < a.slot + a.minutes
    : a.slot === b.slot;
}
// Preserve queue priority and start a new round on a court or player conflict.
export function rounds(list: Match[]) {
  let slot = 1;
  const courts = new Set<number>(),
    players = new Set<number>();
  return list.map((m) => {
    if (courts.has(m.court) || m.players.some((id) => players.has(id))) {
      slot++;
      courts.clear();
      players.clear();
    }
    courts.add(m.court);
    m.players.forEach((id) => players.add(id));
    return { ...m, slot };
  });
}
export function Matchmaking({
  playerName,
  event,
  roster,
  plan,
  save,
  simulate,
  score,
  mine,
}: {
  playerName: string;
  event: {
    name: string;
    host: boolean;
    courtCount: number;
    duration: number;
    start: string;
    capacity: number;
  };
  roster: number[];
  plan: Plan;
  save: (plan: Plan, count: number) => void;
  simulate: () => void;
  score: (m: Match) => void;
  mine: number;
}) {
  const name = (id: number) => (id === -1 ? playerName : records[id].name);
  const { admins, timed, matches } = plan;
  const [actor, view] = useState(-1);
  const creator = event.host ? -1 : roster[0];
  const owner = actor === creator;
  const canEdit = owner || admins.includes(actor);
  const count = event.courtCount || 1;
  const duration = (event.duration || 2) * 60;
  const [draft, edit] = useState<Match | null>(null);
  const [index, setIndex] = useState(-1);
  const rest = matches.filter((_, i) => i !== index);
  const busy =
    draft && timed ? rest.filter((m) => overlaps(m, draft, timed)) : [];
  const available = roster.filter(
    (id) => !busy.some((m) => m.players.includes(id)),
  );
  const clash = draft && busy.some((m) => m.court === draft.court);
  const error = !draft
    ? ""
    : clash
      ? "This court is already in use."
      : draft.slot < (timed ? 0 : 1) ||
          !Number.isInteger(draft.slot) ||
          draft.minutes < 1 ||
          !Number.isInteger(draft.minutes) ||
          (timed && draft.slot + draft.minutes > duration)
        ? "Choose a slot within the event."
        : draft.players.includes(-2)
          ? "Choose every player."
          : new Set(draft.players).size !== draft.players.length ||
              draft.players.some((id) => !available.includes(id))
            ? "A player is already assigned in this slot."
            : "";
  const rating = (id: number) => (id === -1 ? mine : records[id].rating);
  function suggest() {
    if (!draft) return;
    const played = (id: number) =>
      rest.filter((m) => m.players.includes(id)).length;
    const concurrent = timed
      ? []
      : rounds([...matches.slice(0, position), { ...draft, players: [] }]);
    const next = concurrent.pop();
    const free = available.filter(
      (id) =>
        !concurrent.some(
          (m) => m.slot === next?.slot && m.players.includes(id),
        ),
    );
    const pool = [
      ...(free.length >= draft.players.length ? free : available),
    ].sort((a, b) => played(a) - played(b) || rating(b) - rating(a));
    const picks = pool
      .slice(0, draft.players.length)
      .sort((a, b) => rating(b) - rating(a));
    if (picks.length === 4) [picks[1], picks[3]] = [picks[3], picks[1]];
    edit({ ...draft, players: picks });
  }
  const slots = Array.from({ length: count }, (_, i) => i + 1);
  function add() {
    let size = 2;
    const minutes = 20;
    let slot = timed ? 0 : (matches.at(-1)?.slot ?? 1);
    let court = 1;
    while (true) {
      const taken = matches.filter((m) =>
        overlaps(m, { court, slot, minutes, players: [] }, timed),
      );
      const free = slots.find((n) => !taken.some((m) => m.court === n));
      const remaining =
        roster.length - new Set(taken.flatMap((m) => m.players)).size;
      if (free && remaining >= 2) {
        size = remaining >= 4 ? 4 : 2;
        court = free;
        break;
      }
      if (timed && slot + minutes >= duration) break;
      slot += timed ? 5 : 1;
    }
    setIndex(-1);
    edit({ court, slot, minutes, players: Array(size).fill(-2) });
  }
  const role = (id: number) =>
    id === creator ? "Creator" : admins.includes(id) ? "Admin" : "Player";
  const update = (changes: Partial<Plan>) =>
    save({ ...plan, ...changes }, count);
  const root = useRef<HTMLDivElement>(null);
  const position = index < 0 ? matches.length : index;
  const pending = [...rest];
  if (draft) pending.splice(position, 0, draft);
  if (
    draft &&
    index >= 0 &&
    draft.players.some(
      (n, j) =>
        n !== matches[index].players[j] ||
        draft.players.length !== matches[index].players.length,
    )
  )
    pending[position] = {
      ...draft,
      result: undefined,
      timing: undefined,
      report: undefined,
    };
  const queue = timed
    ? pending.sort((a, b) => a.slot - b.slot || a.court - b.court)
    : rounds(pending);
  useLayoutEffect(() => {
    if (draft)
      root.current?.querySelector("form")?.scrollIntoView({ block: "nearest" });
  }, [!!draft, index]);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  function move(from: number, to: number) {
    if (
      from === to ||
      to < 0 ||
      to >= matches.length ||
      !canEdit ||
      timed ||
      draft
    )
      return;
    const next = [...matches];
    next.splice(to, 0, ...next.splice(from, 1));
    update({ matches: rounds(next) });
  }
  const picked = draft?.players.filter((n) => n !== -2).length ?? 0;
  const complete = draft && picked === draft.players.length;
  const average = (ids: number[]) =>
    ids.reduce((sum, n) => sum + rating(n), 0) / ids.length;
  return (
    <div className="planner" ref={root}>
      <div className="planIntro">
        <h2>{event.name}</h2>
        <p>
          {clock(event.start, 0)} – {clock(event.start, duration)} ·{" "}
          {roster.length} joined · {role(actor)}
        </p>
      </div>
      {canEdit && (
        <div className="pair">
          <label>
            Courts in use
            <select
              disabled={!!draft}
              value={count}
              onChange={(e) => save(plan, +e.target.value)}
            >
              {Array.from({ length: 20 }, (_, i) => (
                <option key={i} disabled={matches.some((m) => m.court > i + 1)}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
          <label>
            Schedule
            <select
              disabled={!!draft || !!matches.length}
              value={Number(timed)}
              onChange={(e) => update({ timed: e.target.value === "1" })}
            >
              <option value="0">Queue</option>
              <option value="1">By time</option>
            </select>
          </label>
        </div>
      )}
      <p>
        {timed
          ? "Matches use the event’s local time."
          : "Rounds are automatic. Matches in the same round run together."}{" "}
        {canEdit && matches.length > 0
          ? "Remove all matches to change schedule type."
          : ""}
      </p>
      {draft && canEdit && (
        <form
          className="inlineMatch"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (error) return;
            update({
              matches: queue,
            });
            edit(null);
          }}
        >
          <h3>
            {index < 0 ? "New match" : "Edit match"}
            {!timed && <small>Round {queue[position].slot}</small>}
          </h3>
          <div className="formatSwitch" role="group" aria-label="Format">
            {[2, 4].map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={draft.players.length === size}
                onClick={() => {
                  if (size !== draft.players.length) {
                    const [a, b, c, d] = draft.players;
                    edit({
                      ...draft,
                      players: size === 2 ? [a, c] : [a, -2, b, -2],
                    });
                  }
                }}
              >
                {size === 2 ? "Singles" : "Doubles"}
              </button>
            ))}
          </div>
          <div className="pair">
            <label>
              Court
              <select
                aria-label="Court"
                value={draft.court}
                onChange={(e) => edit({ ...draft, court: +e.target.value })}
              >
                {slots.map((n) => (
                  <option key={n} value={n}>
                    Court {n}
                  </option>
                ))}
              </select>
            </label>
            {timed && (
              <>
                <label>
                  Start
                  <select
                    value={draft.slot}
                    onChange={(e) => edit({ ...draft, slot: +e.target.value })}
                  >
                    {Array.from({ length: duration / 5 }, (_, i) => (
                      <option key={i} value={i * 5}>
                        {clock(event.start, i * 5)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Minutes
                  <input
                    type="number"
                    required
                    min="1"
                    max={duration}
                    value={draft.minutes || ""}
                    onChange={(e) =>
                      edit({ ...draft, minutes: +e.target.value })
                    }
                  />
                </label>
              </>
            )}
          </div>
          <div className="pickTeams">
            <strong>Teams</strong>
            <button
              className="suggest"
              type="button"
              disabled={available.length < draft.players.length || !!clash}
              onClick={suggest}
            >
              <Shuffle />
              Suggest teams
            </button>
          </div>
          <div className="courtSides">
            {["A", "B"].map((team, i) => (
              <div className="teamHalf" key={team}>
                <strong>Side {team}</strong>
                {draft.players.map(
                  (id, j) =>
                    Math.floor((j * 2) / draft.players.length) === i && (
                      <div
                        className="playerSlot"
                        key={j}
                        data-empty={id === -2}
                      >
                        {id === -2 ? (
                          <>
                            <Plus />
                            <span>Add player</span>
                          </>
                        ) : (
                          <>
                            <Avatar name={name(id)} />
                            <span>{name(id)}</span>
                            <b>{rating(id).toLocaleString("en-US")}</b>
                          </>
                        )}
                        <select
                          key={j}
                          aria-label={"Player " + (j + 1)}
                          value={id}
                          onChange={(e) =>
                            edit({
                              ...draft,
                              players: draft.players.map((v, k) =>
                                k === j ? +e.target.value : v,
                              ),
                            })
                          }
                        >
                          <option value={-2}>Choose player</option>
                          {roster.map((n) => (
                            <option
                              key={n}
                              value={n}
                              disabled={
                                !available.includes(n) ||
                                (n !== id && draft.players.includes(n))
                              }
                            >
                              {name(n)} · {rating(n)}
                              {!available.includes(n) ? " · Busy" : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                    ),
                )}
              </div>
            ))}
          </div>
          <p className="selectionNote" aria-live="polite">
            {complete && !error
              ? "Average rating gap · " +
                Math.abs(
                  average(draft.players.slice(0, picked / 2)) -
                    average(draft.players.slice(picked / 2)),
                ) +
                " points"
              : picked +
                " of " +
                draft.players.length +
                " selected · " +
                available.length +
                " available"}
          </p>
          {error && error !== "Choose every player." && (
            <p role="status">{error}</p>
          )}
          <div className="saveBar">
            <button type="button" onClick={() => edit(null)}>
              Cancel
            </button>
            <button className="cta" disabled={!!error}>
              Save match
            </button>
          </div>
        </form>
      )}
      {!draft && canEdit && (
        <button className="cta" disabled={roster.length < 2} onClick={add}>
          <Plus />
          Add match
        </button>
      )}
      {!draft && !matches.length && (
        <p>
          {roster.length < 2
            ? "One more player must join for singles."
            : "No matches scheduled yet."}
        </p>
      )}
      {matches.map((m, i) => (
        <div
          className="fixture"
          data-drop={
            drag?.to === i ? (drag.from > i ? "before" : "after") : undefined
          }
          key={i}
        >
          <div className="fixtureHead">
            {canEdit && !timed && !draft && matches.length > 1 && (
              <button
                className="dragGrip"
                aria-label={"Reorder match " + (i + 1)}
                title="Drag or use arrow keys to reorder"
                onKeyDown={(e) => {
                  if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                    e.preventDefault();
                    move(i, i + (e.key === "ArrowUp" ? -1 : 1));
                  }
                }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDrag({ from: i, to: i });
                }}
                onPointerMove={(e) => {
                  if (!drag || drag.from !== i) return;
                  const y = e.clientY;
                  const dialog = root.current?.closest("dialog");
                  if (dialog)
                    dialog.scrollTop +=
                      y < 110 ? -14 : y > innerHeight - 80 ? 14 : 0;
                  const rows = Array.from(
                    root.current!.querySelectorAll(".fixture"),
                  );
                  const target = rows.findIndex(
                    (row) => row.getBoundingClientRect().bottom > y,
                  );
                  setDrag({
                    from: i,
                    to: target < 0 ? rows.length - 1 : target,
                  });
                }}
                onPointerUp={() => {
                  if (drag) move(i, drag.to);
                  setDrag(null);
                }}
                onLostPointerCapture={() => setDrag(null)}
              >
                <GripVertical />
              </button>
            )}
            <strong>{when(m, timed, event.start)}</strong>
            <span>
              Court {m.court} · {m.players.length === 2 ? "Singles" : "Doubles"}
            </span>
          </div>
          <div className="fixtureTeams">
            {[0, 1].map((side) => (
              <div key={side}>
                {m.players
                  .slice(
                    (side * m.players.length) / 2,
                    ((side + 1) * m.players.length) / 2,
                  )
                  .map((id) => (
                    <div key={id}>
                      <Avatar name={name(id)} />
                      {name(id)}
                    </div>
                  ))}
              </div>
            ))}
          </div>
          {m.timing && <small>{m.timing}</small>}
          {m.report && (
            <details>
              <summary>Game details</summary>
              <Stats report={m.report} />
            </details>
          )}
          <div className="matchActions">
            {m.result && <strong>{m.result}</strong>}
            {!draft && canEdit && (
              <>
                <button
                  disabled={!!m.result}
                  aria-label="Edit"
                  title="Edit"
                  onClick={() => {
                    setIndex(i);
                    edit(m);
                  }}
                >
                  <Pencil />
                </button>
                <button
                  aria-label="Remove"
                  title="Remove"
                  onClick={() => {
                    if (confirm("Remove this match?")) {
                      const next = matches.filter((_, j) => i !== j);
                      update({ matches: timed ? next : rounds(next) });
                    }
                  }}
                >
                  <Trash2 />
                </button>
              </>
            )}
            {!draft && !m.result && (canEdit || m.players.includes(actor)) && (
              <button
                aria-label="Record game"
                title="Record game"
                onClick={() => score(m)}
              >
                <ClipboardPenLine />
              </button>
            )}
          </div>
        </div>
      ))}
      <h3>Event roles</h3>
      {roster.map((id) => (
        <div className="roleLine" key={id}>
          <Avatar name={name(id)} />
          <b>{name(id)}</b>
          {owner && id !== creator ? (
            <select
              aria-label={"Role for " + name(id)}
              value={role(id)}
              onChange={(e) =>
                update({
                  admins:
                    e.target.value === "Admin"
                      ? [...admins, id]
                      : admins.filter((n) => n !== id),
                })
              }
            >
              <option>Player</option>
              <option>Admin</option>
            </select>
          ) : (
            role(id)
          )}
        </div>
      ))}
      {event.host && (
        <div className="simulate">
          <b>Prototype controls</b>
          {owner &&
            roster.length < Math.min(event.capacity, records.length + 1) && (
              <button className="suggest" onClick={simulate}>
                Simulate player joins
              </button>
            )}
          {roster.length > 1 && (
            <label>
              Preview as
              <select
                disabled={!!draft}
                value={actor}
                onChange={(e) => view(+e.target.value)}
              >
                {roster.map((n) => (
                  <option key={n} value={n}>
                    {name(n)} · {role(n)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
    </div>
  );
}
