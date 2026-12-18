import { Avatar } from "./Profile";
import { useState, useRef, useLayoutEffect } from "react";
import { records } from "./records";
import { Plus, Pencil, Trash2, Shuffle, Minus } from "lucide-react";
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
  const root = useRef<HTMLDivElement>(null);
  const editing = !!draft;
  useLayoutEffect(() => {
    root.current?.closest("dialog")?.scrollTo(0, 0);
  }, [editing]);
  const picked = draft?.players.filter((n) => n !== -2).length ?? 0;
  const complete = draft && picked === draft.players.length;
  const average = (ids: number[]) =>
    ids.reduce((sum, n) => sum + rating(n), 0) / ids.length;
  return (
    <div className="planner" ref={root}>
      <h2>{draft ? (index < 0 ? "New match" : "Edit match") : event.name}</h2>
      <p>
        {draft ? event.name + " · " : ""}
        {clock(event.start, 0)} – {clock(event.start, duration)}
        {!draft && " · " + roster.length + " joined · " + role(actor)}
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
            {!timed && (
              <div className="roundField">
                Queue round
                <div>
                  <button
                    type="button"
                    disabled={draft.slot <= 1}
                    aria-label="Previous round"
                    onClick={() => edit({ ...draft, slot: draft.slot - 1 })}
                  >
                    <Minus />
                  </button>
                  <input
                    aria-label="Queue round"
                    type="number"
                    min="1"
                    required
                    value={draft.slot || ""}
                    onChange={(e) => edit({ ...draft, slot: +e.target.value })}
                  />
                  <button
                    type="button"
                    aria-label="Next round"
                    onClick={() => edit({ ...draft, slot: draft.slot + 1 })}
                  >
                    <Plus />
                  </button>
                </div>
              </div>
            )}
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
              <div className="fixtureHead">
                <strong>{when(m, timed, event.start)}</strong>
                <span>
                  Court {m.court} ·{" "}
                  {m.players.length === 2 ? "Singles" : "Doubles"}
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
