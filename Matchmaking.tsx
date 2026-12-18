import { useState } from "react";
import { records } from "./records";
import { Plus, Pencil, Trash2 } from "lucide-react";
export type Match = {
  court: number;
  slot: number;
  minutes: number;
  players: number[];
};
export type Plan = { admins: number[]; timed: boolean; matches: Match[] };
export const emptyPlan: Plan = { admins: [], timed: false, matches: [] };
const name = (id: number) => (id === -1 ? "Jamie Reyes" : records[id].name);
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
export function Matchmaking({
  event,
  roster,
  plan,
  save,
  simulate,
  score,
  mine,
}: {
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
  const busy = draft ? rest.filter((m) => overlaps(m, draft, timed)) : [];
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
    const pool = [...available].sort(
      (a, b) => played(a) - played(b) || rating(b) - rating(a),
    );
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
    let slot = timed ? 0 : 1;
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
  return (
    <div className="planner">
      <h2>{event.name}</h2>
      <p>
        {clock(event.start, 0)} – {clock(event.start, duration)} ·{" "}
        {roster.length} joined · {role(actor)} view
      </p>
      {draft && canEdit ? (
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            if (error) return;
            update({
              matches: [...rest, draft].sort(
                (a, b) => a.slot - b.slot || a.court - b.court,
              ),
            });
            edit(null);
          }}
        >
          <h3>{index < 0 ? "New match" : "Edit match"}</h3>
          <div className="pair">
            <label>
              Court
              <select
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
            <label>
              Format
              <select
                value={draft.players.length}
                onChange={(e) =>
                  edit({ ...draft, players: Array(+e.target.value).fill(-2) })
                }
              >
                <option value={2}>Singles</option>
                <option value={4}>Doubles</option>
              </select>
            </label>
          </div>
          {timed ? (
            <div className="pair">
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
                  onChange={(e) => edit({ ...draft, minutes: +e.target.value })}
                />
              </label>
            </div>
          ) : (
            <label>
              Queue round
              <input
                type="number"
                min="1"
                required
                value={draft.slot || ""}
                onChange={(e) => edit({ ...draft, slot: +e.target.value })}
              />
            </label>
          )}
          <button
            className="suggest"
            type="button"
            disabled={available.length < draft.players.length || !!clash}
            onClick={suggest}
          >
            Suggest teams
          </button>
          <p>{available.length} available · Fewer games first, then rating</p>
          {["A", "B"].map((team, i) => (
            <fieldset key={team}>
              <legend>Side {team}</legend>
              {draft.players.map(
                (id, j) =>
                  Math.floor((j * 2) / draft.players.length) === i && (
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
                  ),
              )}
            </fieldset>
          ))}
          {error && <p role="status">{error}</p>}
          <button className="cta" disabled={!!error}>
            Save match
          </button>
          <button type="button" onClick={() => edit(null)}>
            Cancel
          </button>
        </form>
      ) : (
        <>
          {canEdit && (
            <div className="pair">
              <label>
                Courts in use
                <select
                  value={count}
                  onChange={(e) => save(plan, +e.target.value)}
                >
                  {Array.from({ length: 20 }, (_, i) => (
                    <option
                      key={i}
                      disabled={matches.some((m) => m.court > i + 1)}
                    >
                      {i + 1}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Schedule
                <select
                  disabled={!!matches.length}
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
              : "Games in the same round run together."}{" "}
            {canEdit && matches.length > 0
              ? "Remove all matches to change schedule type."
              : ""}
          </p>
          {canEdit && (
            <button className="cta" disabled={roster.length < 2} onClick={add}>
              <Plus />
              Add match
            </button>
          )}
          {!matches.length && (
            <p>
              {roster.length < 2
                ? "One more player must join for singles."
                : "No matches scheduled yet."}
            </p>
          )}
          {matches.map((m, i) => (
            <div className="fixture" key={i}>
              <strong>{when(m, timed, event.start)}</strong>
              <p>
                Court {m.court} ·{" "}
                {m.players.length === 2 ? "Singles" : "Doubles"}
              </p>
              <b>
                {m.players
                  .slice(0, m.players.length / 2)
                  .map(name)
                  .join(" & ")}
              </b>
              <small>vs</small>
              <b>
                {m.players
                  .slice(m.players.length / 2)
                  .map(name)
                  .join(" & ")}
              </b>
              {canEdit && (
                <div className="pair">
                  <button
                    onClick={() => {
                      setIndex(i);
                      edit(m);
                    }}
                  >
                    <Pencil />
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Remove this match?"))
                        update({ matches: matches.filter((_, j) => j !== i) });
                    }}
                  >
                    <Trash2 />
                    Remove
                  </button>
                </div>
              )}
              {actor === -1 && m.players.includes(-1) && (
                <button className="cta" onClick={() => score(m)}>
                  Record game
                </button>
              )}
            </div>
          ))}
          <h3>Event roles</h3>
          {roster.map((id) => (
            <div className="roleLine" key={id}>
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
                roster.length <
                  Math.min(event.capacity, records.length + 1) && (
                  <button className="suggest" onClick={simulate}>
                    Simulate player joins
                  </button>
                )}
              {roster.length > 1 && (
                <label>
                  Preview as
                  <select value={actor} onChange={(e) => view(+e.target.value)}>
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
        </>
      )}
    </div>
  );
}
