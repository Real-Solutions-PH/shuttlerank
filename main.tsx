import { App as NativeApp } from "@capacitor/app";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "@fontsource-variable/dm-sans";
import {
  MapPinned,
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
const people = [
  "Ana Reyes",
  "Ben Santos",
  "Carlo Lim",
  "Bea Cruz",
  "Nico Tan",
  "Jo Garcia",
];
const groups = [
  "Makati Rally Club",
  "BGC Shuttlers",
  "Weekend Smashers",
  "Pasig Open Play",
];
const initial = [
  "After-work doubles",
  "Beginner social",
  "Friday night rally",
  "Sunday doubles",
].map((name, id) => ({
  name,
  id,
  time: ["Today · 6 PM", "Tomorrow · 5 PM", "Friday · 7 PM", "Sunday · 9 AM"][
    id
  ],
  host: false,
  ranked: id === 0 || id === 2,
  fee: [300, 250, 350, 280][id],
  solo: id !== 3,
  capacity: [8, 12, 8, 12][id],
  attending: [6, 8, 7, 6][id],
  friend: "",
  level: ["All levels", "Beginner", "Intermediate", "All levels"][id],
}));
const tabs = ["Courts", "Events & groups", "Players"];
const home: L.LatLngTuple = [14.569, 121.041];
function App() {
  const [level, setLevel] = useState(localStorage.skill || "Any level");
  const [mode, setMode] = useState("Any format");
  const [result, record] = useState("");
  const [solo, soloOnly] = useState(true);

  const [friend, setFriend] = useState("");
  const [tab, T] = useState(0),
    [q, Q] = useState(""),
    [filter, F] = useState(false),
    [cheap, C] = useState(false),
    [page, P] = useState(""),
    [id, I] = useState(0),
    [event, E] = useState(0),
    [index, N] = useState(0),
    [bounds, B] = useState<L.LatLngBounds>(),
    [failed, H] = useState(false);
  const [events, A] = useState<typeof initial>(
    () => JSON.parse(localStorage.events || "null") || initial,
  );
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
      if (page) P("");
      else if (tab) T(0);
      else NativeApp.minimizeApp();
    });
    return () => {
      void handle.then((h) => h.remove());
    };
  }, [page, tab]);
  const [loading, setLoading] = useState(true);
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
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '© <a href="https://osm.org/copyright">OpenStreetMap</a>',
    })
      .on("tileerror", () => H(true))
      .on("tileload", () => {
        H(false);
        setLoading(false);
      })
      .addTo(m);
    const update = () => B(m.getBounds());
    m.on("moveend resize", update);
    update();
    return () => {
      m.remove();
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
      dialog.current?.scrollTo(0, 0);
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
  const joined = has(e.name + e.time);
  function item(name: string, sub: string, click: () => void, art: any) {
    return (
      <button className="row" key={name + sub} onClick={click}>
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
      g.time +
        " · " +
        courts[g.id].name +
        " · " +
        g.level +
        " · " +
        (g.ranked ? "Ranked" : "Casual") +
        (g.solo ? " · Solo welcome" : ""),
      () => {
        E(i);
        I(g.id);
        P("Event");
      },
      <em>{has(g.name + g.time) || g.host ? <Check /> : <CalendarDays />}</em>,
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
          <svg width="36" height="36" viewBox="0 0 40 40" fill="currentColor">
            <path d="M4 20 12 3 18 4 14 21zm13 2L22 3l7 3-9 18zm6 3L33 8l5 6-12 14zM3 23l19 7C15 44-3 35 3 23" />
          </svg>
          ShuttleRank
        </div>
        <nav>
          {[MapPinned, CalendarDays, Users].map((Icon, i) => (
            <button
              key={i}
              className={tab === i ? "active" : ""}
              onClick={() => {
                T(i);
                Q("");
              }}
            >
              <Icon />
              {tabs[i]}
            </button>
          ))}
        </nav>
        <button
          className="cta"
          onClick={() => {
            I(near[0] ?? 0);
            setFriend("");
            P("Create event");
          }}
        >
          <Plus />
          Create event
        </button>
        <button
          aria-label="My profile"
          className="avatar"
          onClick={() => P("My profile")}
        >
          JR
        </button>
      </header>
      <main>
        <section>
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
                        {a.area} · ₱{a.price}/hr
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
                {events.map(
                  (g, i) =>
                    near.includes(g.id) &&
                    match(g.name + " " + courts[g.id].area) &&
                    game(g, i),
                )}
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
                    courts[i].area + " · " + (1540 - i * 14) + " doubles",
                    () => {
                      N(i);
                      P("Player");
                    },
                    <em>{p[0]}</em>,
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
        </section>
        <article>
          <div id="map" />
          {tab === 0 && (
            <button className="finder" onClick={() => P("Game finder")}>
              <Search />
              Find my game
            </button>
          )}
          <button
            aria-label="Center Metro Manila"
            className="locate"
            onClick={reset}
          >
            <LocateFixed />
          </button>
          {loading && !failed && <aside role="status">Loading map…</aside>}
          {failed && <aside>Map unavailable · Use the court list</aside>}
        </article>
      </main>
      <dialog aria-label={page} ref={dialog} onCancel={() => P("")}>
        <div className="top">
          {page}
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
          <>
            <div className="poster">
              <b>{c.name}</b>
              <span>{c.area}</span>
            </div>
            <p>
              {c.area} · ₱{c.price} per hour
            </p>
            <b>{c.free ? c.free + " available now" : "Fully booked now"}</b>
            <h3>Upcoming events</h3>
            {events.some((g) => g.id === id) ? (
              events.map((g, i) => g.id === id && game(g, i))
            ) : (
              <p>No events scheduled yet.</p>
            )}
            <button className="cta" onClick={() => P("Create event")}>
              <Plus />
              Create event
            </button>
            <button
              onClick={() => {
                map.current?.setView(c.pos, 15);
                P("");
              }}
            >
              <MapPin />
              Show on map
            </button>
          </>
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
                  time: String(f.get("time")).replace("T", " · "),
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
            <p>
              {c.name}, {c.area}
            </p>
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
            {!e.host && (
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
            {!e.host && action(e.name + e.time, "Join event")}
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
            {(e.host || has(e.name + e.time)) && (
              <button onClick={() => P("Court queue")}>
                <Users />
                Check in & view queue
              </button>
            )}
          </>
        )}
        {page === "Court queue" && (
          <>
            <h1>Court 1</h1>
            <p>Up next · You & Ana vs Ben & Carlo</p>
            <p>Simulated doubles lineup</p>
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
              const a = Number(data.get("You & Ana")),
                b = Number(data.get("Ben & Carlo"));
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
              P("Game recap");
            }}
          >
            {["You & Ana", "Ben & Carlo"].map((t) => (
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
            <h3>Play together again</h3>
            {people.slice(0, 3).map((p, i) =>
              item(
                p,
                has(p) ? "Connected" : "View player",
                () => {
                  N(i);
                  P("Player");
                },
                <em>{p[0]}</em>,
              ),
            )}
            <button
              className="cta"
              onClick={() => {
                setFriend(people[0]);
                P("Create event");
              }}
            >
              <CalendarDays />
              Plan another game with Ana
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
            <h1>{people[index]}</h1>
            <p>{courts[index].area} · Doubles</p>
            <h2>{1540 - index * 14} rating</h2>
            <p>{18 + index} confirmed matches</p>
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
            <h1>Jamie Reyes</h1>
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
            {people.some(has) && <h3>My partners</h3>}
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
                  <em>{p[0]}</em>,
                ),
            )}
            <h3>My events</h3>
            {events.map(
              (g, i) => (g.host || has(g.name + g.time)) && game(g, i),
            )}
          </>
        )}
        <small>Local prototype · Sample data</small>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
