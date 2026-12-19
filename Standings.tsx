import { Avatar } from "./Profile";
import { ChevronRight } from "lucide-react";
import { ladder } from "./records";

export function Leaderboard({
  playerName,
  court,
  onPlayer,
  onMe,
  rating,
}: {
  playerName: string;
  court: number;
  onMe: () => void;
  rating: number;
  onPlayer: (id: number) => void;
}) {
  const compare = (a: Entry, b: Entry) =>
    b.rating - a.rating || b.count - a.count || b.won - a.won;
  const entries = ladder.flatMap((player) => {
    const site = player.sites.find((s) => s.court === court);
    if (!site) return [];
    const won = player.history.filter(
      (g) => g.court === court && g.mine > g.theirs,
    ).length;
    return [{ ...player, ...site, won }];
  });
  type Entry = (typeof entries)[number];
  entries.sort(compare);
  const ranks = entries.map(
    (r) => entries.findIndex((other) => compare(r, other) === 0) + 1,
  );
  const rows = entries.map((r, i) => {
    const rank = ranks[i];
    return (
      <button
        className="standing"
        key={r.id}
        data-rank={rank}
        onClick={() => onPlayer(r.id)}
        aria-label={`Rank ${rank}, ${r.name}, rating ${r.rating}, ${r.count} games, ${r.visits} visits`}
      >
        <strong>{rank}</strong>
        <Avatar name={r.name} />
        <span>{r.name}</span>
        <b>{r.rating.toLocaleString("en-US")}</b>
        <div>
          {r.count} games · {r.visits} {r.visits === 1 ? "visit" : "visits"}
        </div>
        <ChevronRight />
      </button>
    );
  });
  const podium =
    rows.length >= 3 &&
    ranks.slice(0, 3).every((rank, i) => rank === i + 1) &&
    ranks[3] !== 3;
  return (
    <section className="board">
      <h2>Court leaderboard</h2>
      <p>Doubles rating · Played here in the last 60 days</p>
      <button className="myStanding" onClick={onMe}>
        <Avatar name={playerName} />
        <span>
          {playerName} · You<small>Provisional · Unranked</small>
        </span>
        <b>{rating.toLocaleString("en-US")}</b>
        <ChevronRight />
      </button>
      {podium && <div className="podium">{rows.slice(0, 3)}</div>}
      {rows.slice(podium ? 3 : 0)}
    </section>
  );
}
