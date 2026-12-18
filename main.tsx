import { CourtMap, arrangeLabels } from "./basemap";
import { Drawer } from "./Drawer";
import { App as NativeApp } from "@capacitor/app";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "@fontsource-variable/archivo";
import {
  CalendarDays,
  Users,
  Plus,
  Search,
  ChevronRight,
  LocateFixed,
  X,
  Trophy,
  Check,
  MapPin,
  Copy,
  Flag,
  SlidersHorizontal,
} from "lucide-react";
import "./style.css";

const courts = [
  "Rally Point",
  "The Alley Courts",
  "Smash District",
  "Court Central",
  "Baseline Club",
  "Shuttle House",
  "Drop Shot Arena",
  "Net Play",
  "Flight Club",
  "Sideout Courts",
  "Skyline Sports",
  "Greenline",
].map((name, i) => ({
  name,
  area: [
    "Makati",
    "Taguig",
    "Mandaluyong",
    "Pasig",
    "Makati",
    "Mandaluyong",
    "Pasig",
    "San Juan",
    "Taguig",
    "Makati",
    "Pasig",
    "Mandaluyong",
  ][i],
  pos: [
    [14.556, 121.022],
    [14.55, 121.052],
    [14.58, 121.041],
    [14.577, 121.077],
    [14.564, 121.008],
    [14.591, 121.026],
    [14.56, 121.071],
    [14.605, 121.049],
    [14.531, 121.043],
    [14.542, 121.011],
    [14.589, 121.063],
    [14.57, 121.047],
  ][i] as L.LatLngTuple,
  price: [350, 450, 300, 400, 250, 320, 380, 300, 350, 280, 420, 360][i],
  free: [3, 2, 4, 0, 1, 3, 2, 4, 0, 2, 1, 2][i],
}));
import { players as people, records, ladder } from "./records";
import { day, Discussion, Reviews, ratings, Tabs } from "./community";
const groups = [
  "Makati Rally Club",
  "BGC Shuttlers",
  "Weekend Smashers",
  "Pasig Open Play",
];
function schedule(days: number, hour: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
const initial = Array.from({ length: 36 }, (_, i) => {
  const id = i % 12,
    round = Math.floor(i / 12);
  const start = schedule(1 + round * 2 + (id % 2), [18, 10, 16][round]);
  return {
    id,
    name:
      [
        "After-work doubles",
        "Beginner social",
        "Evening rally",
        "Social doubles",
      ][i] ||
      courts[id].name + [" doubles", " morning rally", " social"][round],
    start,
    time: displayTime(start),
    host: false,
    ranked: i === 0 || i === 2 || round === 2,
    fee: [300, 250, 350, 280][id % 4],
    solo: i !== 3,
    capacity: 12,
    attending: 6 + (i % 3),
    friend: "",
    level:
      ["All levels", "Beginner", "Intermediate", "All levels"][i] ||
      ["All levels", "Beginner", "Intermediate"][round],
  };
});
function displayTime(value: string) {
  return new Date(value).toLocaleString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
const tabs = ["Courts", "Events & groups", "Players"];
const home: L.LatLngTuple = [14.569, 121.041];
function App() {
  const [closed, setClosed] = useState(false);
  const [level, setLevel] = useState(localStorage.skill || "Any level");
  const [mode, setMode] = useState("Any format");
  const [result, record] = useState("");
  const [solo, soloOnly] = useState(true);

  const [balance, rateBalance] = useState(-1);
  const [friend, setFriend] = useState("");
  const [tab, T] = useState(0),
    [q, Q] = useState(""),
    [filter, F] = useState(false),
    [cheap, C] = useState(false),
    [page, setPage] = useState(""),
    [id, I] = useState(0),
    [event, E] = useState(0),
    [index, N] = useState(0),
    [bounds, B] = useState<L.LatLngBounds>(),
    [failed, H] = useState(false);
  const [panel, switchPanel] = useState(0);
  const [, refresh] = useState(0);
  const restore = useRef(0);
  const stack = useRef<
    {
      scroll: number;
      page: string;
      panel: number;
      id: number;
      index: number;
      event: number;
    }[]
  >([]);
  function P(next: string) {
    if (!next) stack.current = [];
    else if (
      page &&
      [
        "Player",
        "Court details",
        "Event",
        "Group",
        "My profile",
        "Game finder",
      ].includes(page)
    )
      stack.current.push({
        scroll: dialog.current?.scrollTop || 0,
        page,
        panel,
        id,
        index,
        event,
      });
    switchPanel(0);
    setPage(next);
    dialog.current?.scrollTo(0, 0);
  }
  function back() {
    const prev = stack.current.pop();
    if (!prev) return P("");
    I(prev.id);
    N(prev.index);
    E(prev.event);
    switchPanel(prev.panel);
    restore.current = prev.page === "Court details" ? prev.scroll : 0;
    setPage(prev.page);
    dialog.current?.scrollTo(0, 0);
  }
  const [events, A] = useState<typeof initial>(() => [
    ...initial,
    ...JSON.parse(localStorage.events || "[]")
      .filter((g: (typeof initial)[number]) => g.host)
      .map((g: (typeof initial)[number]) => {
        const start = g.start || g.time.replace(" · ", "T");
        return { ...g, start, time: displayTime(start) };
      }),
  ]);
  const [saved, S] = useState<string[]>(() =>
    JSON.parse(localStorage.actions || "[]"),
  );
  const has = (s: string) => saved.includes(s);
  function toggle(s: string) {
    S(has(s) ? saved.filter((t) => t !== s) : [...saved, s]);
  }
  useEffect(() => {
    localStorage.events = JSON.stringify(events);
    localStorage.actions = JSON.stringify(saved);
  }, [events, saved]);
  useEffect(() => {
    const handle = NativeApp.addListener("backButton", () => {
      if (page) back();
      else if (tab) T(0);
      else NativeApp.minimizeApp();
    });
    return () => {
      void handle.then((h) => h.remove());
    };
  }, [page, tab, panel, index, id, event]);
  const [loading, setLoading] = useState(true);
  const pinching = useRef(false);
  const map = useRef<L.Map | null>(null),
    dialog = useRef<HTMLDialogElement>(null);
  function reset() {
    map.current?.setView(home, 13);
  }
  useEffect(() => {
    const m = (map.current = L.map("map", {
      zoomControl: false,
      attributionControl: true,
    }).setView(home, 13));
    L.control.zoom({ position: "bottomright" }).addTo(m);
    m.attributionControl.setPrefix(false);
    let frame = 0;
    const arrange = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => arrangeLabels(m));
    };
    m.on("moveend layeradd layerremove", arrange);
    new CourtMap()
      .on("tileload", arrange)
      .on("tileerror", () => H(true))
      .on("tileload", () => {
        H(false);
        setLoading(false);
      })
      .addTo(m);
    const update = () => B(m.getBounds());
    m.on("moveend resize", update);
    m.on("dragend boxzoomend", () => setClosed(true));
    update();
    const observer = new ResizeObserver(() =>
      m.invalidateSize({ animate: false, debounceMoveend: true }),
    );
    observer.observe(m.getContainer());
    return () => {
      observer.disconnect();
      m.off("moveend layeradd layerremove", arrange);
      m.remove();
      cancelAnimationFrame(frame);
    };
  }, []);
  const match = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase());
  const visible = courts
    .map((_, i) => i)
    .filter((i) => {
      const c = courts[i];
      return tab === 0
        ? match(c.name + " " + c.area) &&
            (!filter || c.free) &&
            (!cheap || c.price <= 350)
        : true;
    });
  useEffect(() => {
    if (!q.trim()) return;
    const ids =
      tab === 0
        ? visible
        : tab === 2
          ? people.flatMap((p, i) =>
              match(p + " " + courts[i].area) ? [i] : [],
            )
          : [
              ...events
                .filter((g) => match(g.name + " " + courts[g.id].area))
                .map((g) => g.id),
              ...groups.flatMap((g, i) =>
                match(g + " " + courts[i].area) ? [i] : [],
              ),
            ];
    if (ids.length)
      map.current?.fitBounds(
        ids.map((i) => courts[i].pos),
        { padding: [45, 45], maxZoom: 15, animate: false },
      );
  }, [q, tab]);
  const near = visible.filter((i) => bounds?.contains(courts[i].pos));
  function court(i: number) {
    I(i);
    P("Court details");
  }
  useEffect(() => {
    const m = map.current!;
    const pins = visible.map((i) => {
      const c = courts[i];
      return L.marker(c.pos, {
        title: c.name,
        icon: L.divIcon({
          className: "pin",
          iconSize: [76, 36],
          iconAnchor: [38, 42],
          html:
            '<b class="' +
            (!c.free ? "full" : "") +
            '"><i></i>₱' +
            c.price +
            "</b>",
        }),
      })
        .addTo(m)
        .on("click", () => court(i));
    });
    return () => {
      pins.forEach((p) => p.remove());
    };
  }, [visible.join(",")]);
  useEffect(() => {
    if (page) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, restore.current);
      restore.current = 0;
    } else dialog.current?.close();
  }, [page]);
  const c = courts[id],
    e = events[event],
    confirmed = has("confirmed"),
    disputed = has("disputed");
  const matches = events.flatMap((g, i) =>
    near.includes(g.id) &&
    !g.host &&
    (!solo || g.solo) &&
    (level === "Any level" || g.level === "All levels" || g.level === level) &&
    (mode === "Any format" || g.ranked === (mode === "Ranked"))
      ? [i]
      : [],
  );
  const joined = has("joined:" + event);
  const profile = records[index],
    review = ratings(id);
  const openPlayer = (i: number) => {
    N(i);
    P("Player");
  };
  const attendees = Array.from(
    { length: e.host ? 0 : e.attending },
    (_, i) => (e.id + i) % people.length,
  );
  const lineup = attendees.length ? attendees.slice(0, 3) : [0, 1, 2];
  const first = (i: number) => people[i].split(" ")[0];
  const mine = confirmed ? 1527 : 1512;
  const plans = lineup
    .map((partner) => {
      const opponents = lineup.filter((n) => n !== partner);
      const gap =
        Math.abs(
          mine +
            records[partner].rating -
            records[opponents[0]].rating -
            records[opponents[1]].rating,
        ) / 2;
      return { partner, opponents, gap };
    })
    .sort((a, b) => a.gap - b.gap);
  const { partner, opponents, gap } = plans[0];
  const teams = ["You & " + first(partner), opponents.map(first).join(" & ")];
  const upcoming = events
    .flatMap((g, i) =>
      g.id === id && new Date(g.start).getTime() > Date.now() ? [i] : [],
    )
    .sort((a, b) => events[a].start.localeCompare(events[b].start));

  function item(
    name: string,
    sub: React.ReactNode,
    click: () => void,
    art: React.ReactNode,
    key?: number,
  ) {
    return (
      <button className="row" key={key ?? name} onClick={click}>
        {art}
        <span>
          <strong>{name}</strong>
          <small>{sub}</small>
        </span>
        <ChevronRight />
      </button>
    );
  }
  function game(g: typeof e, i: number) {
    return item(
      g.name,
      <span className="eventMeta">
        <time dateTime={g.start}>
          {new Date(g.start).toLocaleTimeString("en-PH", {
            hour: "numeric",
            minute: "2-digit",
            ...(page === "Court details" ? { weekday: "short" as const } : {}),
          })}{" "}
          ·{" "}
          {page === "Court details"
            ? g.fee
              ? "₱" + g.fee + " / player"
              : "Free"
            : courts[g.id].name}
        </time>
        <span>
          {g.level} · {g.ranked ? "Ranked" : "Casual"}
          {g.solo ? " · Solo welcome" : ""}
        </span>
      </span>,
      () => {
        E(i);
        I(g.id);
        P("Event");
      },
      <em className="dateBlock">
        <span>
          {new Date(g.start).toLocaleDateString("en-PH", { month: "short" })}
        </span>
        <b>{new Date(g.start).getDate()}</b>
        {(has("joined:" + i) || g.host) && <Check aria-label="Going" />}
      </em>,
      i,
    );
  }
  function action(key: string, label: string) {
    return (
      <button className="cta" onClick={() => toggle(key)}>
        {has(key) ? (
          <>
            <Check />
            {label === "Connect" ? "Connected · Remove" : "Joined · Leave"}
          </>
        ) : (
          <>
            <Plus />
            {label}
          </>
        )}
      </button>
    );
  }
  return (
    <>
      <header>
        <div className="brand">
          <img width="34" src="/mark.svg" alt="" />
          ShuttleRank
        </div>
        <nav aria-label="Explore">
          {[MapPin, CalendarDays, Users].map((Icon, i) => (
            <button
              key={i}
              aria-current={tab === i ? "page" : undefined}
              className={tab === i ? "active" : ""}
              onClick={() => {
                T(i);
                setClosed(false);
                Q("");
              }}
            >
              {i === 0 ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="23"
                  height="23"
                >
                  <rect
                    x="2"
                    y="4"
                    width="20"
                    height="16"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    fill={tab === 0 ? "currentColor" : "none"}
                  />
                  <path
                    d="M12 4v16M6 4v16M18 4v16M6 12h12"
                    fill="none"
                    stroke={tab === 0 ? "white" : "currentColor"}
                    strokeWidth="1.4"
                  />
                </svg>
              ) : (
                <Icon strokeWidth={i === tab ? 2.6 : 1.7} />
              )}
              {tabs[i]}
            </button>
          ))}
        </nav>
        <button
          className="newGame"
          aria-label="Create event"
          onClick={() => {
            I(near[0] ?? 0);
            setFriend("");
            P("Create event");
          }}
        >
          <Plus />
          Create
        </button>
        <button
          aria-label="My profile"
          className="avatar"
          onClick={() => P("My profile")}
        >
          <span>JR</span>
        </button>
      </header>
      <main>
        <Drawer title={tabs[tab]} closed={closed} setClosed={setClosed}>
          <label className="search">
            <Search />
            <input
              aria-label="Search"
              placeholder={
                [
                  "Search courts or cities",
                  "Search events or groups",
                  "Search players or cities",
                ][tab]
              }
              value={q}
              onChange={(ev) => Q(ev.target.value)}
            />
            {q && (
              <button onClick={() => Q("")} aria-label="Clear">
                <X />
              </button>
            )}
          </label>
          {!tab && (
            <div className="chips">
              <button aria-pressed={filter} onClick={() => F(!filter)}>
                <i />
                Available now
              </button>
              <button aria-pressed={cheap} onClick={() => C(!cheap)}>
                <SlidersHorizontal />
                ₱350 or less
              </button>
            </div>
          )}
          <div className="list" key={tab + q}>
            <h2>
              {["Nearby courts", "Local events", "Nearby players"][tab]}{" "}
              <small>Demo data</small>
            </h2>
            {!tab &&
              near.map((i) => {
                const a = courts[i];
                return (
                  <button className="row" key={i} onClick={() => court(i)}>
                    <div className={"art a" + (i % 4)}>
                      <div />
                    </div>
                    <span>
                      <strong>{a.name}</strong>
                      <small>
                        ★ {ratings(i).mean} · {a.area} · ₱{a.price}/hr
                      </small>
                      <small className={a.free ? "green" : ""}>
                        {a.free
                          ? a.free +
                            " court" +
                            (a.free > 1 ? "s" : "") +
                            " available"
                          : "Fully booked"}
                      </small>
                    </span>
                    <ChevronRight />
                  </button>
                );
              })}
            {tab === 1 && (
              <>
                {events
                  .flatMap((g, i) =>
                    near.includes(g.id) &&
                    match(g.name + " " + courts[g.id].area) &&
                    new Date(g.start).getTime() > Date.now()
                      ? [i]
                      : [],
                  )
                  .sort((a, b) =>
                    events[a].start.localeCompare(events[b].start),
                  )
                  .map((i) => game(events[i], i))}
                <h2>Groups</h2>
                {groups.map(
                  (g, i) =>
                    near.includes(i) &&
                    match(g + " " + courts[i].area) &&
                    item(
                      g,
                      courts[i].area + " · " + (28 + i * 9) + " members",
                      () => {
                        N(i);
                        P("Group");
                      },
                      <em>
                        <Users />
                      </em>,
                    ),
                )}
              </>
            )}
            {tab === 2 &&
              people.map(
                (p, i) =>
                  near.includes(i) &&
                  match(p + " " + courts[i].area) &&
                  item(
                    p,
                    courts[i].area + " · " + records[i].rating + " doubles",
                    () => {
                      N(i);
                      P("Player");
                    },
                    <em>{people[i][0]}</em>,
                  ),
              )}
            <div className="hint">
              <span className="empty">No matches here. </span>Move the map to
              explore another area.
              <button
                onClick={() => {
                  reset();
                  Q("");
                  F(false);
                  C(false);
                }}
              >
                <LocateFixed />
                Reset search
              </button>
            </div>
          </div>
        </Drawer>
        <article>
          <div
            id="map"
            onClickCapture={() => setClosed(true)}
            onWheel={() => setClosed(true)}
            onTouchStartCapture={(ev) => {
              if (ev.touches.length > 1) pinching.current = true;
            }}
            onTouchCancel={() => {
              pinching.current = false;
            }}
            onTouchEndCapture={(ev) => {
              if (pinching.current && !ev.touches.length) {
                pinching.current = false;
                setClosed(true);
              }
            }}
            onKeyDownCapture={(ev) => {
              if (
                [
                  "ArrowUp",
                  "ArrowDown",
                  "ArrowLeft",
                  "ArrowRight",
                  "+",
                  "-",
                  "Enter",
                ].includes(ev.key)
              )
                setClosed(true);
            }}
          />
          {tab === 0 && (
            <button className="finder" onClick={() => P("Game finder")}>
              <Search />
              Find my game
            </button>
          )}
          <button
            aria-label="Center Metro Manila"
            className="locate"
            onClick={() => {
              setClosed(true);
              reset();
            }}
          >
            <LocateFixed />
          </button>
          {loading && !failed && <aside role="status">Loading map…</aside>}
          {failed && <aside>Map unavailable · Use the court list</aside>}
        </article>
      </main>
      <dialog
        className={page === "Court details" ? "venue" : ""}
        aria-label={page}
        ref={dialog}
        onCancel={() => P("")}
      >
        <div className="top">
          {stack.current.length > 0 && (
            <button onClick={back} aria-label="Back">
              ←
            </button>
          )}
          <b>{page === "Court details" ? c.name : page}</b>
          <button aria-label="Close" onClick={() => P("")}>
            <X />
          </button>
        </div>
        {page === "Game finder" && (
          <>
            <div className="poster">
              <b>Find your game.</b>
              <span>Meet your next doubles partner.</span>
            </div>
            <div className="preferences">
              <label>
                My level
                <select
                  value={level}
                  onChange={(ev) => {
                    setLevel(ev.target.value);
                    localStorage.skill = ev.target.value;
                  }}
                >
                  {["Any level", "Beginner", "Intermediate", "Advanced"].map(
                    (v) => (
                      <option key={v}>{v}</option>
                    ),
                  )}
                </select>
              </label>
              <label>
                Play style
                <select
                  value={mode}
                  onChange={(ev) => setMode(ev.target.value)}
                >
                  <option>Any format</option>
                  <option>Casual</option>
                  <option>Ranked</option>
                </select>
              </label>
            </div>
            <label className="solo">
              <input
                type="checkbox"
                checked={solo}
                onChange={(ev) => soloOnly(ev.target.checked)}
              />
              I'm coming alone
            </label>
            <h3>Games in this map area</h3>
            {matches.map((i) => game(events[i], i))}
            {!matches.length && (
              <>
                <p>No games fit these choices here.</p>
                <button
                  onClick={() => {
                    Q("");
                    F(false);
                    C(false);
                    reset();
                    setLevel("Any level");
                    localStorage.removeItem("skill");
                    setMode("Any format");
                    soloOnly(false);
                  }}
                >
                  <LocateFixed />
                  Show all local games
                </button>
              </>
            )}
          </>
        )}
        {page === "Court details" && (
          <div className="venueBody">
            <div className="venueIntro">
              <div className={"art a" + (id % 4)} />
              <div>
                <button
                  className="place"
                  aria-label={"Show " + c.area + " on map"}
                  onClick={() => {
                    Q("");
                    T(0);
                    C(false);
                    F(false);
                    setClosed(true);
                    map.current?.setView(c.pos, 15);
                    P("");
                  }}
                >
                  <MapPin />
                  {c.area}
                </button>
                <button
                  className="scoreLink"
                  onClick={() =>
                    document
                      .getElementById("venue-reviews")
                      ?.scrollIntoView({ block: "start" })
                  }
                >
                  ★ {review.mean} <u>{review.reviews.length} reviews</u>
                </button>
              </div>
            </div>
            <div className="availability">
              <b>₱{c.price} / hour</b>
              <span className={c.free ? "green" : ""}>
                {c.free ? c.free + " available now" : "Fully booked"}
              </span>
            </div>
            <button
              className="cta"
              onClick={() => {
                setFriend("");
                P("Create event");
              }}
            >
              <Plus />
              Schedule an event
            </button>
            <h2>Upcoming events</h2>
            {upcoming.map((i) => game(events[i], i))}
            {!upcoming.length && <p>No events scheduled yet.</p>}
            <h2>Top players</h2>
            <p>Doubles rating · Activity here in the last 60 days</p>
            <div className="standing headings">
              <span>#</span>
              <span>Player</span>
              <span>Visits</span>
              <span>Games</span>
              <span>Rating</span>
            </div>
            {ladder
              .filter((r) => r.sites.some((s) => s.court === id))
              .sort(
                (a, b) =>
                  b.rating - a.rating ||
                  b.sites.find((s) => s.court === id)!.count -
                    a.sites.find((s) => s.court === id)!.count,
              )
              .map((r, i) => {
                const site = r.sites.find((s) => s.court === id)!;
                return (
                  <button
                    className="standing"
                    key={r.id}
                    onClick={() => openPlayer(r.id)}
                  >
                    <span>{i + 1}</span>
                    <b>{r.name}</b>
                    <span>{site.visits}</span>
                    <span>{site.count}</span>
                    <b>{r.rating.toLocaleString("en-US")}</b>
                  </button>
                );
              })}
            <h2 id="venue-reviews">
              Reviews <span>★ {review.mean} / 5</span>
            </h2>
            <Reviews key={id} id={id} refresh={() => refresh((n) => n + 1)} />
          </div>
        )}
        {page === "Create event" && (
          <form
            onSubmit={(ev) => {
              ev.preventDefault();
              const f = new FormData(ev.currentTarget);
              A([
                ...events,
                {
                  name: String(f.get("name")),
                  start: String(f.get("time")),
                  time: displayTime(String(f.get("time"))),
                  id,
                  host: true,
                  ranked: f.has("ranked"),
                  solo: f.has("solo"),
                  fee: Number(f.get("fee")),
                  capacity: Number(f.get("capacity")),
                  attending: 1,
                  friend: String(f.get("friend")),
                  level: String(f.get("level")),
                },
              ]);
              E(events.length);
              P("Event");
            }}
          >
            <label>
              Event name
              <input
                name="name"
                required
                pattern=".*\S.*"
                maxLength={45}
                placeholder="Saturday doubles"
              />
            </label>
            <label>
              Court
              <select value={id} onChange={(ev) => I(+ev.target.value)}>
                {courts.map((a, i) => (
                  <option key={i} value={i}>
                    {a.name} · {a.area}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Invitation for
              <select name="friend" defaultValue={friend}>
                <option value="">Anyone</option>
                {people.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Start time
              <input
                type="datetime-local"
                required
                name="time"
                min={new Date(
                  Date.now() - new Date().getTimezoneOffset() * 60000,
                )
                  .toISOString()
                  .slice(0, 16)}
              />
            </label>
            <label>
              Level
              <select name="level">
                <option>All levels</option>
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </label>
            <div className="preferences">
              <label>
                Fee per player (₱)
                <input
                  name="fee"
                  type="number"
                  required
                  min="0"
                  defaultValue="0"
                />
              </label>
              <label>
                Player limit
                <input
                  name="capacity"
                  type="number"
                  required
                  min="4"
                  max="100"
                  defaultValue="8"
                />
              </label>
            </div>
            <label className="solo">
              <input name="solo" type="checkbox" defaultChecked />
              Welcome solo players
            </label>
            <label className="solo">
              <input name="ranked" type="checkbox" />
              Rated matches
            </label>
            <p>Demo only. Creating an event does not reserve a court.</p>
            <button className="cta">
              <Plus />
              Create event
            </button>
          </form>
        )}
        {page === "Event" && (
          <>
            <div className="poster">
              <b>{e.name}</b>
              <span>
                {e.ranked ? "Ranked doubles" : "Casual doubles"} ·{" "}
                {e.fee ? "₱" + e.fee + " per player" : "Free"}
              </span>
            </div>
            <p>
              {e.time} · {e.level}
            </p>
            <button className="row" onClick={() => court(e.id)}>
              <MapPin />
              {c.name}, {c.area}
              <ChevronRight />
            </button>
            <Tabs
              options={[
                "Details",
                "People (" + (e.attending + Number(joined)) + ")",
                "Chat",
              ]}
              current={panel}
              change={switchPanel}
            />
            {panel === 1 && (
              <>
                {(e.host || joined) &&
                  item(
                    "Jamie Reyes",
                    e.host ? "You · Host" : "You",
                    () => P("My profile"),
                    <em>JR</em>,
                  )}
                {attendees.map((n, i) =>
                  item(
                    people[n],
                    (i === 0 ? "Host · " : "") + records[n].rating + " doubles",
                    () => openPlayer(n),
                    <em>{people[n][0]}</em>,
                  ),
                )}
              </>
            )}
            {panel === 2 && (
              <Discussion
                key={event}
                session={event}
                host={e.host ? "You" : people[attendees[0]]}
              />
            )}
            {panel === 0 && (
              <>
                <div className="fit">
                  <strong>
                    {joined
                      ? "You're in!"
                      : e.host
                        ? "You're hosting"
                        : e.solo
                          ? "Come on your own"
                          : "Bring a partner"}
                  </strong>
                  <p>
                    {e.solo
                      ? "Partners rotate after each game."
                      : "Pairs play together."}{" "}
                    {e.ranked
                      ? "Only confirmed scores count toward your rating."
                      : "Your rating stays the same."}
                  </p>
                  {e.capacity && (
                    <b>
                      {e.capacity - e.attending - Number(joined)} spots left ·{" "}
                      {e.attending + Number(joined)} of {e.capacity} playing
                    </b>
                  )}
                </div>
                {event < groups.length && (
                  <button
                    className="row"
                    onClick={() => {
                      N(event);
                      P("Group");
                    }}
                  >
                    <Users />
                    {groups[event]}
                    <ChevronRight />
                  </button>
                )}
                {e.friend && (
                  <p>Invitation ready for {e.friend}. Copy it to share.</p>
                )}
                {!e.host && action("joined:" + event, "Join event")}
                <button
                  onClick={async (ev) => {
                    const b = ev.currentTarget;
                    const invitation = [
                      e.name,
                      e.time,
                      c.name,
                      c.area,
                      e.level,
                      e.ranked ? "Ranked" : "Casual",
                      e.solo ? "Solo welcome" : "Bring a partner",
                      e.fee ? "₱" + e.fee + " per player" : "Free",
                      "ShuttleRank demo",
                    ].join(" • ");
                    const message =
                      (e.friend ? "Hi " + e.friend + "! " : "") + invitation;
                    try {
                      await navigator.clipboard.writeText(message);
                      b.innerText = "Invitation copied";
                    } catch {
                      window.prompt("Copy this invitation", message);
                    }
                  }}
                >
                  <Copy />
                  Copy invitation
                </button>
                {e.host && (
                  <p>
                    Waiting for three more players to suggest doubles teams.
                  </p>
                )}
                {joined && (
                  <button onClick={() => P("Court queue")}>
                    <Users />
                    Check in & view queue
                  </button>
                )}
              </>
            )}
          </>
        )}
        {page === "Court queue" && (
          <>
            <h1>Court 1</h1>
            <p>{teams.join(" vs ")}</p>
            <div className="fit">
              <strong>Suggested teams · {gap} point gap</strong>
              <p>
                Closest average rating of three pairings. Experimental, using
                demo results and your provisional rating.
              </p>
              {lineup.map((i) => (
                <p key={i}>
                  {first(i)} · {records[i].rating} from{" "}
                  {records[i].history.length} games
                </p>
              ))}
            </div>
            <button className="cta" onClick={() => P("Record game")}>
              <Plus />
              Record game
            </button>
          </>
        )}
        {page === "Record game" && (
          <form
            onSubmit={(ev) => {
              ev.preventDefault();
              const data = new FormData(ev.currentTarget);
              const a = Number(data.get(teams[0])),
                b = Number(data.get(teams[1]));
              if (
                Math.max(a, b) !==
                Math.min(30, Math.max(21, Math.min(a, b) + 2))
              )
                return alert("Play to 21, win by two, capped at 30.");
              const line =
                (e.ranked ? "Pending" : "Casual") +
                " · " +
                a +
                "–" +
                b +
                " · " +
                e.name;
              S([...saved, line]);
              record(line);
              rateBalance(-1);
              P("Game recap");
            }}
          >
            {teams.map((t) => (
              <label key={t}>
                {t}
                <input name={t} type="number" min="0" max="30" required />
              </label>
            ))}
            <button className="cta">
              <Check />
              {e.ranked ? "Submit for confirmation" : "Save casual game"}
            </button>
          </form>
        )}
        {page === "Game recap" && (
          <>
            <div className="poster">
              <b>Good game!</b>
              <span>{result}</span>
            </div>
            <p>
              {e.ranked
                ? "Waiting for your opponents to confirm. Your rating hasn’t changed."
                : "Saved to your history. Casual games don't affect your rating."}
            </p>
            <h3>How did the game feel?</h3>
            <Tabs
              options={["Too easy", "Balanced", "Too hard"]}
              current={balance}
              change={(n) => {
                rateBalance(n);
                localStorage.setItem(
                  "balance:" + event + ":" + saved.length,
                  JSON.stringify({
                    result,
                    teams,
                    gap,
                    feedback: ["easy", "balanced", "hard"][n],
                  }),
                );
              }}
            />
            {balance >= 0 && (
              <p role="status">
                Feedback saved on this device. Your rating stays the same.
              </p>
            )}
            <h3>Play together again</h3>
            {lineup.map((i) =>
              item(
                people[i],
                has(people[i]) ? "Connected" : "View player",
                () => {
                  N(i);
                  P("Player");
                },
                <em>{people[i][0]}</em>,
              ),
            )}
            <button
              className="cta"
              onClick={() => {
                setFriend(people[partner]);
                P("Create event");
              }}
            >
              <CalendarDays />
              Plan another game with {first(partner)}
            </button>
            <button onClick={() => P("My profile")}>
              <Trophy />
              My progress
            </button>
          </>
        )}
        {page === "Group" && (
          <>
            <h1>{groups[index]}</h1>
            <p>{courts[index].area} · All levels</p>
            {action(groups[index], "Join group")}
            {game(events[index], index)}
          </>
        )}
        {page === "Player" && (
          <>
            <div className="poster">
              <b>{profile.name}</b>
              <span>
                {courts[index].area} · {index % 3 ? "Right" : "Left"}-handed ·
                Doubles
              </span>
            </div>
            <div className="duo">
              <b>
                #{ladder.indexOf(profile) + 1} of {people.length} local
              </b>
              <strong>{profile.rating} rating</strong>
            </div>
            <p>
              {profile.wins} wins · {profile.history.length - profile.wins}{" "}
              losses · {profile.history.length} confirmed games
            </p>
            <Tabs
              options={["Matches", "Hotspots", "Friends"]}
              current={panel}
              change={switchPanel}
            />
            {panel === 0 && (
              <div className="history">
                {profile.history.map((g, i) => (
                  <details key={i}>
                    <summary>
                      <b>
                        {g.mine > g.theirs ? "Win" : "Loss"} · {g.mine}–
                        {g.theirs}
                      </b>{" "}
                      {day(-g.days)}
                    </summary>
                    <p>
                      With {people[g.partner]} vs{" "}
                      {g.opponents.map((n) => people[n]).join(" & ")}
                    </p>
                    <button onClick={() => court(g.court)}>
                      <MapPin />
                      {courts[g.court].name}
                    </button>
                  </details>
                ))}
              </div>
            )}
            {panel === 1 && (
              <>
                <p>Most played courts · Past 60 days</p>
                {profile.sites.map((s) =>
                  item(
                    courts[s.court].name,
                    s.visits +
                      (s.visits === 1 ? " visit · " : " visits · ") +
                      s.count +
                      " games",
                    () => court(s.court),
                    <MapPin />,
                  ),
                )}
              </>
            )}
            {panel === 2 && (
              <>
                {[1, 11, 6].map((offset) => {
                  const i = (index + offset) % 12;
                  return item(
                    people[i],
                    records[i].rating + " doubles",
                    () => openPlayer(i),
                    <em>{people[i][0]}</em>,
                  );
                })}
                {has(profile.name) &&
                  item(
                    "Jamie Reyes",
                    "You",
                    () => P("My profile"),
                    <em>JR</em>,
                  )}
              </>
            )}
            {action(people[index], "Connect")}
            <button
              onClick={() => {
                I(index);
                setFriend(people[index]);
                P("Create event");
              }}
            >
              <Plus />
              Plan a game
            </button>
          </>
        )}
        {page === "My profile" && (
          <>
            <div className="poster">
              <b>Jamie Reyes</b>
              <span>Makati · Right-handed · Doubles</span>
            </div>
            <h2>
              <Trophy />
              {confirmed ? "1,527" : "1,512"} doubles
            </h2>
            <p>Provisional · {confirmed ? 8 : 7} of 10 confirmed matches</p>
            <progress max="10" value={confirmed ? 8 : 7} />
            <h3>
              {confirmed
                ? "Confirmed · +15 (demo)"
                : disputed
                  ? "Disputed · Rating unchanged"
                  : "Confirm opponent’s score"}
            </h3>
            <p>You & Ana 21–18 Ben & Carlo</p>
            {!confirmed && !disputed && (
              <>
                <button className="cta" onClick={() => toggle("confirmed")}>
                  <Check />
                  Confirm score
                </button>
                <button onClick={() => toggle("disputed")}>
                  <Flag />
                  Dispute
                </button>
              </>
            )}
            {saved
              .filter(
                (s) => s.startsWith("Pending ·") || s.startsWith("Casual ·"),
              )
              .map((s, i) => (
                <p key={i}>{s}</p>
              ))}
            <h3>My hotspots</h3>
            {item(
              courts[0].name,
              "3 visits · 5 games",
              () => court(0),
              <MapPin />,
            )}
            {item(
              courts[1].name,
              "1 visit · " + (confirmed ? 3 : 2) + " games",
              () => court(1),
              <MapPin />,
            )}
            <h3>My friends</h3>
            {!people.some(has) && (
              <p>Connect with a player to see them here.</p>
            )}
            {people.map(
              (p, i) =>
                has(p) &&
                item(
                  p,
                  "Play again",
                  () => {
                    N(i);
                    P("Player");
                  },
                  <em>{people[i][0]}</em>,
                ),
            )}
            <h3>My events</h3>
            {events.map((g, i) => (g.host || has("joined:" + i)) && game(g, i))}
          </>
        )}
        <small>Local prototype · Sample data</small>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
