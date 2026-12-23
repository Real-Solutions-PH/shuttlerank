export function Avatar({ name }: { name: string }) {
  return (
    <em className="playerAvatar" aria-hidden="true">
      {name
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0])
        .join("")}
    </em>
  );
}
export function ProfileHeader({
  name,
  area,
  left,
  open,
  rating,
  rank,
  wins,
  confirmed,
}: {
  name: string;
  area: string;
  left: boolean;
  open?: () => void;
  rating: number;
  rank?: string;
  wins: number;
  confirmed: number;
}) {
  return (
    <div className="playerCard">
      <div className="identity">
        <Avatar name={name} />
        <div>
          <h1>{name}</h1>
          <p>
            {area} · {left ? "Left" : "Right"}-handed
          </p>
        </div>
        {open && (
          <button aria-label="View full profile" onClick={open}>
            <ArrowUpRight />
          </button>
        )}
      </div>
      <div className="stats">
        <div>
          <b>{rating.toLocaleString("en-US")}</b>Doubles rating
        </div>
        <div>
          <b>{rank ?? confirmed + "/10"}</b>
          {rank ? "Local rank" : "Provisional"}
        </div>
        <div>
          <b>
            {confirmed
              ? ((100 * wins) / confirmed).toLocaleString("en-US", {
                  maximumFractionDigits: 1,
                }) + "%"
              : "—"}
          </b>
          Win rate
        </div>
        <div className="resultsLine">
          <span>
            {wins} wins · {confirmed - wins} losses
          </span>
          <span>
            {rank
              ? confirmed + " confirmed"
              : Math.max(0, 10 - confirmed) + " games to rank"}
          </span>
        </div>
      </div>
      {!rank && (
        <div className="rankProgress" aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => (
            <i key={i} className={i < confirmed ? "filled" : ""} />
          ))}
        </div>
      )}
    </div>
  );
}
import {
  ArrowUpRight,
  Award,
  MapPinned,
  Medal,
  ChevronDown,
  Flag,
  Building2,
} from "lucide-react";
export function Achievements({
  sites,
  areas,
}: {
  sites: { court: number; count: number; visits: number }[];
  areas: string[];
}) {
  const games = sites.reduce((n, s) => n + s.count, 0);
  const milestones = [
    {
      title: "First rally",
      goal: 1,
      value: games,
      unit: "confirmed game",
      Icon: Flag,
    },
    {
      title: "Court regular",
      goal: 3,
      value: Math.max(0, ...sites.map((s) => s.visits)),
      unit: "visits to one venue",
      Icon: Award,
    },
    {
      title: "Explorer",
      goal: 2,
      value: sites.length,
      unit: "venues played",
      Icon: MapPinned,
    },
    {
      title: "Double digits",
      goal: 10,
      value: games,
      unit: "confirmed games",
      Icon: Medal,
    },
    {
      title: "City circuit",
      goal: 3,
      value: new Set(sites.map((s) => areas[s.court])).size,
      unit: "cities played",
      Icon: Building2,
    },
    {
      title: "Fifty games",
      goal: 50,
      value: games,
      unit: "confirmed games",
      Icon: Award,
    },
  ];
  const earned = milestones.filter((m) => m.value >= m.goal);
  return (
    <details className="awards">
      <summary>
        <b>Achievements</b>
        <span>
          {earned.length} of {milestones.length}
        </span>
        <ChevronDown />
        <div>
          {earned.slice(0, 3).map(({ Icon, title }) => (
            <span key={title}>
              <Icon />
              {title}
            </span>
          ))}
        </div>
      </summary>
      {milestones.map(({ title, goal, value, unit, Icon }) => (
        <div className="milestone" key={title}>
          <Icon />
          <div>
            <b>{title}</b>
            <small>
              {goal} {unit}
            </small>
          </div>
          <strong>{value >= goal ? "Earned" : value + " / " + goal}</strong>
        </div>
      ))}
    </details>
  );
}
