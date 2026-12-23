import { useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  MapPin,
  Plus,
  Search,
  Swords,
  X,
} from "lucide-react";
import { Avatar } from "./Profile";
import { players, records } from "./records";

export function Duel({
  name,
  courts,
  opponent,
  select,
  venue,
  locate,
  start,
}: {
  name: string;
  courts: { name: string; area: string }[];
  opponent: string;
  select: (s: string) => void;
  venue: string;
  locate: (s: string) => void;
  start: () => void;
}) {
  const [query, search] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const results = players
    .map((player, i) => ({
      player,
      area: courts[i].area,
      rating: records[i].rating,
    }))
    .filter(({ player, area }) =>
      (player + " " + area).toLowerCase().includes(query.trim().toLowerCase()),
    );
  return (
    <div className="tabBody duelTab" ref={panel}>
      <div className="duelLayout">
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            start();
          }}
        >
          <h1>Singles duel</h1>
          <p>Casual · First to 21, win by two · Unrated</p>
          <div className="versus">
            <div>
              <Avatar name={name} />
              <strong>You</strong>
            </div>
            <b>VS</b>
            <label>
              {opponent ? (
                <Avatar name={opponent} />
              ) : (
                <em>
                  <Plus />
                </em>
              )}
              <strong>
                {opponent || "Choose player"} <ChevronDown />
              </strong>
              <select
                aria-label="Opponent"
                required
                value={opponent}
                onChange={(ev) => select(ev.target.value)}
              >
                <option value="">Choose a player</option>
                {players.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="duelVenue">
            <MapPin />
            <span>
              Location (optional)<strong>{venue || "No location"}</strong>
            </span>
            <ChevronDown />
            <select
              aria-label="Location (optional)"
              value={venue}
              onChange={(ev) => locate(ev.target.value)}
            >
              <option value="">No location</option>
              {courts.map((c) => (
                <option key={c.name}>
                  {c.name} · {c.area}
                </option>
              ))}
            </select>
          </label>
          <button className="cta" disabled={!opponent}>
            <Swords />
            Start duel
          </button>
        </form>
        <div className="opponentList">
          <h2>Choose an opponent</h2>
          <div className="search">
            <Search />
            <input
              type="search"
              aria-label="Find an opponent"
              value={query}
              onChange={(ev) => search(ev.target.value)}
              placeholder="Search by name or city"
            />
            {query && (
              <button aria-label="Clear search" onClick={() => search("")}>
                <X />
              </button>
            )}
          </div>
          {!results.length && (
            <p>No players found. Try another name or city.</p>
          )}
          {results.map(({ player, area, rating }) => (
            <button
              key={player}
              className="row"
              aria-pressed={opponent === player}
              onClick={() => {
                select(player);
                panel.current?.scrollTo(0, 0);
              }}
            >
              <Avatar name={player} />
              <span>
                <strong>{player}</strong>
                <small>
                  {area} · {rating.toLocaleString("en-US")} doubles
                </small>
              </span>
              {opponent === player ? <Check /> : <Plus />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
