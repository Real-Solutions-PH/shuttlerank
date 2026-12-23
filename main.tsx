import { validScore, Stats, type Report } from "./Rallies";
import { Account } from "./Account";
import { ScoreControls, matchTime } from "./ScoreControls";
import { Matchmaking, emptyPlan, type Plan, type Match } from "./Matchmaking";
import { useMemo } from "react";
import { demand, DemandPreview, DemandChart } from "./Demand";
import { VenueImage } from "./VenueImage";
import { Achievements } from "./Profile";
import { Avatar, ProfileHeader } from "./Profile";
import { Leaderboard } from "./Standings";
import { CourtMap, arrangeLabels } from "./basemap";
import { Drawer } from "./Drawer";
import { App as NativeApp } from "@capacitor/app";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "@fontsource-variable/archivo";
import {
  UserRound,
  Swords,
  Map as MapIcon,
  ArrowRight,
  ArrowUpRight,
  Clock3,
  CalendarCheck,
  History,
  ArrowLeft,
  Shuffle,
  Crown,
  ShieldCheck,
  Star,
  ChevronDown,
  UserMinus,
  CalendarDays,
  Users,
  Plus,
  Search,
  ChevronRight,
  LocateFixed,
  MapPinned,
  RotateCcw,
  X,
  Trophy,
  Check,
  MapPin,
  Copy,
  Flag,
  SlidersHorizontal,
} from "lucide-react";
import "./style.css";
import "./pace.css";
import { Duel } from "./Duel";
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
  photo: undefined as string | undefined,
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
    duration: 2,
    courtCount: 2,
    plan: undefined as Plan | undefined,
    extras: "Court, entrance and shuttles included.",
    cancel: "Cancel at least 12 hours before play to release your spot.",
    estimate: "Host estimate · 4–6 games per player",
    fee: [300, 250, 350, 280][id % 4],
    solo: i !== 3,
    capacity: 12,
    attending: 6 + (i % 3),
    friend: "",
    level:
      ["All levels", "Beginner", "Intermediate", "All levels"][i] ||
      ["All levels", "Beginner", id % 3 === 0 ? "Advanced" : "Intermediate"][
        round
      ],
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
const tabs = ["Courts", "Events", "Players"];
const mapCenter: L.LatLngTuple = [14.569, 121.041];
type Game = (typeof initial)[number];
function eventRole(game: Game, joined: boolean) {
  if (game.host) return "Creator";
  if (!joined) return null;
  return game.plan?.admins.includes(-1) ? "Admin" : "Joined";
}
function RoleLabel({ role }: { role: ReturnType<typeof eventRole> }) {
  if (!role) return null;
  const Icon =
    role === "Creator" ? Crown : role === "Admin" ? ShieldCheck : Check;
  return (
    <span className="eventRole" data-role={role}>
      <Icon aria-hidden="true" strokeWidth={2.4} />
      {role}
    </span>
  );
}
function availability(game: Game, joined: boolean) {
  const left = game.capacity - game.attending - Number(joined && !game.host);
  return left <= 0 ? "Full" : left === 1 ? "1 spot left" : left + " spots left";
}
function Connection({ remove }: { remove: () => void }) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function dismiss(ev: PointerEvent) {
      if (!container.current?.contains(ev.target as Node)) setOpen(false);
    }
    function escape(ev: KeyboardEvent) {
      if (ev.key === "Escape") {
        ev.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape, true);
    };
  }, [open]);
  return (
    <div
      ref={container}
      className="connection"
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
          setOpen(false);
      }}
    >
      <button ref={trigger} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Check aria-hidden />
        Connected
        <ChevronDown aria-hidden />
      </button>
      {open && (
        <button className="disconnect" onClick={remove}>
          <UserMinus aria-hidden />
          Remove connection
        </button>
      )}
    </div>
  );
}
function App() {
  const [home, setHome] = useState("Profile");
  const [opponent, setOpponent] = useState("");
  const [venue, setVenue] = useState("");
  const [reports, setReports] = useState<{ label: string; report: Report }[]>(
    () => JSON.parse(localStorage.rallyHistory || "[]"),
  );
  function remember(label: string, report: Report) {
    const next = [{ label, report }, ...reports];
    localStorage.rallyHistory = JSON.stringify(next);
    setReports(next);
  }
  const [closed, setClosed] = useState(false);
  const [directory, showGroups] = useState(false);
  const [level, setLevel] = useState(localStorage.skill || "Any level");
  const [mode, setMode] = useState("Any format");
  const [assigned, setAssigned] = useState<Match | null>(null);
  const [scoreError, setScoreError] = useState("");
  const [budget, setBudget] = useState("");
  const [date, setDate] = useState("");
  const [result, record] = useState("");
  const [solo, soloOnly] = useState(true);

  const [balance, rateBalance] = useState(-1);
  const [friend, setFriend] = useState("");
  const [tab, T] = useState(0),
    [q, Q] = useState(""),
    [filter, F] = useState(false),
    [cheap, C] = useState(false),
    [page, setPage] = useState(() =>
      localStorage.guest === "yes" ? "" : "Welcome",
    ),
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
  const [demoName, setDemoName] = useState("");
  const playerName = demoName || "Jamie Reyes";
  const auth = page === "Sign in" || page === "Sign up";
  function P(next: string) {
    if (!next) stack.current = [];
    else if (
      (page === "Welcome" && (next === "Sign in" || next === "Sign up")) ||
      [
        "Player",
        "Court details",
        "Event",
        "Group",
        "My profile",
        "Game finder",
        "Matchmaking",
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
    restore.current = ["Court details", "Matchmaking"].includes(prev.page)
      ? prev.scroll
      : 0;
    setPage(prev.page);
    dialog.current?.scrollTo(0, 0);
  }
  const [events, A] = useState<typeof initial>(() => {
    const stored: typeof initial = JSON.parse(localStorage.events || "[]");
    return [
      ...initial.map((g, i) => {
        const saved = stored[i];
        return saved?.plan && !saved.host
          ? { ...g, plan: saved.plan, courtCount: saved.courtCount }
          : g;
      }),
      ...stored
        .filter((g: (typeof initial)[number]) => g.host)
        .map((g: (typeof initial)[number]) => {
          const start = g.start || g.time.replace(" · ", "T");
          return { ...g, start, time: displayTime(start) };
        }),
    ];
  });
  const traffic = useMemo(
    () => courts.map((_, i) => demand(events, i)),
    [events],
  );
  const [saved, S] = useState<string[]>(() =>
    JSON.parse(localStorage.actions || "[]"),
  );
  const has = (s: string) => saved.includes(s);
  // Each demo group owns its corresponding next session, regardless of entry point.
  const needsGroup = (i: number) => Boolean(groups[i]) && !has(groups[i]);
  const attendingEvent = (i: number) => !needsGroup(i) && has("joined:" + i);
  function toggle(s: string) {
    if (s.startsWith("joined:") && needsGroup(Number(s.slice(7)))) return;

    S(has(s) ? saved.filter((t) => t !== s) : [...saved, s]);
  }
  useEffect(() => {
    localStorage.events = JSON.stringify(events);
    localStorage.actions = JSON.stringify(saved);
  }, [events, saved]);
  useEffect(() => {
    const handle = NativeApp.addListener("backButton", () => {
      if (page === "Welcome") NativeApp.minimizeApp();
      else if (page) back();
      else if (home !== "Profile") setHome("Profile");
      else NativeApp.minimizeApp();
    });
    return () => {
      void handle.then((h) => h.remove());
    };
  }, [home, page, tab, panel, index, id, event]);
  const [loading, setLoading] = useState(true);
  const pinching = useRef(false);
  const map = useRef<L.Map | null>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const locationWatch = useRef<number | null>(null);
  const locationLayers = useRef<L.LayerGroup | null>(null);
  function stopLocation() {
    if (locationWatch.current !== null)
      navigator.geolocation.clearWatch(locationWatch.current);
    locationWatch.current = null;
    locationLayers.current?.remove();
    locationLayers.current = null;
    setLocating(false);
  }
  function locate() {
    const m = map.current;
    if (!m) return;
    stopLocation();
    if (!navigator.geolocation) {
      setLocationError("Location is unavailable on this device.");
      return;
    }
    setLocationError("");
    setLocating(true);
    let center = true;
    const layers = L.layerGroup().addTo(m);
    locationLayers.current = layers;
    locationWatch.current = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (locationLayers.current !== layers) return;
        setLocationError("");
        const point: L.LatLngTuple = [coords.latitude, coords.longitude];
        layers.clearLayers();
        L.circle(point, {
          radius: coords.accuracy,
          interactive: false,
          color: "#2375ee",
          weight: 1,
          opacity: 0.4,
          fillOpacity: 0.13,
        }).addTo(layers);
        L.marker(point, {
          interactive: false,
          keyboard: false,
          zIndexOffset: 2000,
          icon: L.divIcon({
            className: "positionDot",
            iconSize: [20, 20],
            html: '<span role="img" aria-label="Your location"></span>',
          }),
        }).addTo(layers);
        if (center) {
          m.setView(point, Math.max(m.getZoom(), 15), { animate: false });
          center = false;
          setLocating(false);
        }
      },
      (err) => {
        if (locationLayers.current !== layers) return;
        if (err.code === 1) stopLocation();
        else {
          layers.clearLayers();
          setLocating(false);
        }
        setLocationError(
          err.code === 1
            ? "Allow location access in Settings, then try again."
            : "Location unavailable. Use the crosshair to retry.",
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 },
    );
  }
  useEffect(() => {
    function pause() {
      if (document.hidden) stopLocation();
    }
    document.addEventListener("visibilitychange", pause);
    return () => {
      document.removeEventListener("visibilitychange", pause);
      stopLocation();
    };
  }, []);
  function reset() {
    setLocationError("");
    stopLocation();
    map.current?.setView(mapCenter, 13);
  }
  useEffect(() => {
    const m = (map.current = L.map("map", {
      zoomControl: false,
      attributionControl: true,
    }).setView(mapCenter, 13));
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
      const session =
        tab === 1 && !directory
          ? events
              .map((g, n) => ({ g, n }))
              .filter(
                ({ g }) =>
                  g.id === i &&
                  new Date(g.start).getTime() > Date.now() &&
                  match(g.name + " " + c.area),
              )
              .sort((a, b) => a.g.start.localeCompare(b.g.start))[0]
          : undefined;
      if (
        tab === 1 &&
        (directory ? !groups[i] || !match(groups[i] + " " + c.area) : !session)
      )
        return null;
      const group = tab === 1 && directory;
      const full = session
        ? availability(session.g, attendingEvent(session.n)) === "Full"
        : !c.free;
      const label = group
        ? "Group"
        : session
          ? (session.g.fee ? "₱" + Number(session.g.fee) : "Free") +
            "<sub>/pp</sub>"
          : "₱" + c.price;
      const width = session ? 92 : 76;
      return L.marker(c.pos, {
        title:
          tab === 1 && directory
            ? groups[i]
            : session
              ? session.g.name + " · " + c.name
              : c.name,
        icon: L.divIcon({
          className: "pin",
          iconSize: [width, 36],
          iconAnchor: [width / 2, 42],
          html:
            '<b class="' +
            (!group && full ? "full" : "") +
            '">' +
            (group ? "" : "<i></i>") +
            "<span>" +
            label +
            "</span></b>",
        }),
      })
        .addTo(m)
        .on("click", () => {
          if (tab === 1 && directory) {
            N(i);
            P("Group");
          } else if (session) {
            E(session.n);
            I(i);
            P("Event");
          } else court(i);
        });
    });
    return () => {
      pins.forEach((p) => p?.remove());
    };
  }, [visible.join(","), events, saved, tab, q, directory]);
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
  const mySites = [
    { court: 0, count: 5, visits: 3 },
    { court: 1, count: confirmed ? 3 : 2, visits: 1 },
  ];
  const hotspots = (sites: typeof mySites) => (
    <>
      <div className="courtUsage">
        <h3>Most played courts</h3>
        <p>Last 60 days</p>
      </div>
      {sites.map((site) => (
        <button
          className="row usage"
          key={site.court}
          onClick={() => court(site.court)}
        >
          <VenueImage {...courts[site.court]} />
          <div>
            <strong>{courts[site.court].name}</strong>
            <span>
              {courts[site.court].area} · {site.visits}{" "}
              {site.visits === 1 ? "visit" : "visits"}
            </span>
            <div className="track">
              <div
                style={{
                  width: (100 * site.count) / sites[0].count + "%",
                }}
              />
            </div>
          </div>
          <b>{site.count} games</b>
          <ChevronRight />
        </button>
      ))}
    </>
  );
  const matches = events.flatMap((g, i) =>
    (home === "Profile" || near.includes(g.id)) &&
    !g.host &&
    (!budget || g.fee <= Number(budget)) &&
    (!date || g.start.startsWith(date)) &&
    (!solo || g.solo) &&
    (level === "Any level" || g.level === level) &&
    (mode === "Any format" || g.ranked === (mode === "Ranked"))
      ? [i]
      : [],
  );
  matches.sort((a, b) => events[a].start.localeCompare(events[b].start));
  const joined = attendingEvent(event);
  const restricted = !e.host && needsGroup(event);
  const profile = records[index],
    review = ratings(id);
  const openPlayer = (i: number) => {
    N(i);
    P("Player");
  };
  const attendees = Array.from(
    { length: e.host ? e.attending - 1 : e.attending },
    (_, i) => (e.id + i) % people.length,
  );
  const roster = e.host
    ? [-1, ...attendees]
    : [...attendees, ...(joined ? [-1] : [])];
  const plan = e.plan || emptyPlan;
  const updateEvent = (changes: Partial<typeof e>) =>
    A(events.map((g, i) => (i === event ? { ...g, ...changes } : g)));
  const lineup = assigned
    ? assigned.players.filter((n) => n !== -1)
    : attendees.slice(0, 3);
  const first = (i: number) => people[i].split(" ")[0];
  const mine = confirmed ? 1527 : 1512;
  const pool = attendees.slice(0, 3);
  const plans = (pool.length === 3 ? pool : [])
    .map((partner) => {
      const opponents = pool.filter((n) => n !== partner);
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
  const {
    partner: defaultPartner,
    opponents,
    gap,
  } = plans[0] ?? { partner: 0, opponents: [], gap: 0 };
  const side = assigned?.players || [];
  const half = side.length / 2;
  const halves = [side.slice(0, half), side.slice(half)];
  if (halves[1].includes(-1)) halves.reverse();
  const partner = assigned
    ? (halves[0].find((n) => n !== -1) ?? lineup[0])
    : defaultPartner;
  const teams = assigned
    ? halves.map((ids) =>
        ids.map((i) => (i === -1 ? "You" : people[i])).join(" & "),
      )
    : ["You & " + first(partner), opponents.map(first).join(" & ")];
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
    const start = new Date(g.start);
    const going = attendingEvent(i);
    return (
      <button
        type="button"
        key={i}
        className="row sessionRow"
        onClick={() => {
          E(i);
          I(g.id);
          P("Event");
        }}
      >
        <em className="dateBlock">
          <span>{start.toLocaleDateString("en-PH", { month: "short" })}</span>
          <b>{start.getDate()}</b>
        </em>
        <span className="sessionCopy">
          <span className="gameTitle">
            <strong>{g.name}</strong>
            <b>{g.fee ? "₱" + g.fee + " each" : "Free"}</b>
          </span>
          <time dateTime={g.start}>
            {start.toLocaleTimeString("en-PH", {
              hour: "numeric",
              minute: "2-digit",
              weekday: "short",
            })}
            {page !== "Court details" && " · " + courts[g.id].name}
          </time>
          <span className="rules">
            {g.level} · {g.ranked ? "Ranked" : "Casual"} ·{" "}
            {g.solo ? "Solo welcome" : "Pairs only"}
          </span>
          <span className="availabilityText">
            <RoleLabel role={eventRole(g, going)} />
            {groups[i] && !going && (
              <span className="membersOnly">Group members only</span>
            )}
            {availability(g, going)}
          </span>
        </span>
      </button>
    );
  }
  function action(key: string, label: string) {
    return (
      <button className="cta" onClick={() => toggle(key)}>
        {has(key) ? (
          <>
            <Check />
            Joined · Leave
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
  function clearFinderFilters() {
    setLevel("Any level");
    setBudget("");
    setDate("");
    localStorage.removeItem("skill");
    setMode("Any format");
    soloOnly(false);
  }
  function navigate(label: string) {
    setHome(label);
    T(label === "Clubs" || label === "Events" ? 1 : 0);
    showGroups(label === "Clubs");
    setClosed(false);
    Q("");
  }
  const myEvents = events
    .flatMap((event, i) => (event.host || attendingEvent(i) ? [i] : []))
    .sort((a, b) => events[a].start.localeCompare(events[b].start));
  return (
    <>
      <header>
        <div className="brand">
          <img width="34" src="/mark.svg" alt="" />
          ShuttleRank
        </div>
        <nav aria-label="Explore">
          {[UserRound, Swords, MapIcon, Users, CalendarDays].map((Icon, i) => {
            const label = ["Profile", "Duel", "Maps", "Clubs", "Events"][i];
            const active = home === label;
            return (
              <button
                key={label}
                className={active ? "active" : ""}
                aria-current={active ? "page" : undefined}
                onClick={() => navigate(label)}
              >
                <Icon strokeWidth={active ? 2.6 : 1.7} />
                {label}
              </button>
            );
          })}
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
          <Avatar name={playerName} />
        </button>
      </header>
      <main className={home === "Profile" || home === "Duel" ? "covered" : ""}>
        {home === "Profile" && (
          <div className="tabBody profileHome" key="profile">
            <div className="homeLayout">
              <div>
                <ProfileHeader
                  name={playerName}
                  area="Makati"
                  left={false}
                  rating={confirmed ? 1527 : 1512}
                  wins={confirmed ? 5 : 4}
                  confirmed={confirmed ? 8 : 7}
                  open={() => P("My profile")}
                />
                <div className="homeActions">
                  <button className="cta" onClick={() => navigate("Duel")}>
                    <Swords />
                    Play a duel
                  </button>
                  <button onClick={() => P("Game finder")}>
                    <Search />
                    Find a game
                  </button>
                </div>
                <Achievements
                  sites={mySites}
                  areas={courts.map((c) => c.area)}
                />
              </div>
              <div>
                <h2>
                  <CalendarCheck />
                  My events
                </h2>
                {myEvents.map((i) => game(events[i], i))}
                <button
                  className={myEvents.length ? "browseTab" : "discoverGames"}
                  onClick={() => navigate("Events")}
                >
                  {!myEvents.length && (
                    <>
                      <img src="/illustrations/partners.svg" alt="" />
                      <strong>Ready to play?</strong>
                    </>
                  )}
                  <span>
                    Browse events <ArrowRight />
                  </span>
                </button>
                <h2>
                  <History />
                  Recent games
                </h2>
                {reports.map(({ label, report }, i) => (
                  <details key={i}>
                    <summary>
                      {label} · {report.log.at(-1)?.score.join("–")}
                    </summary>
                    <Stats report={report} />
                  </details>
                ))}
                <button
                  className="row lastGame"
                  onClick={() => P("My profile")}
                >
                  <div>
                    <b>You & Ana vs Ben & Carlo</b>
                    <small>
                      {confirmed
                        ? "Confirmed"
                        : disputed
                          ? "Disputed"
                          : "Awaiting confirmation"}
                    </small>
                  </div>
                  <strong>21–18</strong>
                  <ChevronRight />
                </button>
              </div>
            </div>
          </div>
        )}
        {home === "Duel" && (
          <Duel
            name={playerName}
            courts={courts}
            opponent={opponent}
            select={setOpponent}
            venue={venue}
            locate={setVenue}
            start={() => {
              setScoreError("");
              P("Score duel");
            }}
          />
        )}
        <Drawer
          title={directory ? "Clubs" : tabs[tab]}
          closed={closed}
          setClosed={setClosed}
          action={
            tab !== 2 ? (
              <button className="findAction" onClick={() => P("Game finder")}>
                <Search />
                Find my game
              </button>
            ) : null
          }
        >
          <div className="searchRow">
            <label className="search">
              <Search />
              <input
                aria-label="Search"
                placeholder={
                  [
                    "Search courts or cities",
                    directory
                      ? "Search clubs or cities"
                      : "Search events or cities",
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
            </label>{" "}
            <button
              aria-label="Center Metro Manila"
              title="Center Metro Manila"
              className="centerMap"
              onClick={() => {
                setClosed(true);
                reset();
              }}
            >
              <MapPinned aria-hidden />
            </button>
          </div>
          {home === "Maps" && (
            <div className="chips mapModes">
              {["Courts", "Players"].map((name, n) => (
                <button
                  key={name}
                  aria-pressed={tab === n * 2}
                  onClick={() => {
                    T(n * 2);
                    Q("");
                  }}
                >
                  {n ? <Users /> : <MapIcon />} {name}
                </button>
              ))}
            </div>
          )}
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
          <div className="list" key={tab + q + String(directory)}>
            <h2>
              {
                [
                  "Nearby courts",
                  directory ? "Local clubs" : "Local events",
                  "Nearby players",
                ][tab]
              }{" "}
              <small>Demo data</small>
            </h2>
            {!tab &&
              near.map((i) => {
                const a = courts[i];
                return (
                  <button
                    className="row courtRow"
                    key={i}
                    onClick={() => court(i)}
                  >
                    <VenueImage {...a} />
                    <span>
                      <strong>{a.name}</strong>
                      <small>
                        {a.area} <Star fill="currentColor" aria-label="Rated" />{" "}
                        {ratings(i).mean} ({ratings(i).reviews.length})
                      </small>
                      <DemandPreview data={traffic[i]} />
                    </span>
                    <div>
                      <b>
                        ₱{a.price}
                        <span> / hr</span>
                      </b>
                      <small className={a.free ? "green" : ""}>
                        {a.free ? a.free + " available" : "Fully booked"}
                      </small>
                    </div>
                  </button>
                );
              })}
            {tab === 1 && (
              <>
                {!directory &&
                  events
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
                {directory &&
                  groups.map(
                    (g, i) =>
                      near.includes(i) &&
                      match(g + " " + courts[i].area) && (
                        <div key={g} className="clubEntry">
                          {item(
                            g,
                            courts[i].area +
                              " · " +
                              (28 + i * 9 + Number(has(g))) +
                              " members",
                            () => {
                              N(i);
                              P("Group");
                            },
                            <em className="clubBadge">
                              <Users />
                            </em>,
                          )}
                          {events[i] && game(events[i], i)}
                        </div>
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
                    courts[i].area +
                      " · " +
                      records[i].rating.toLocaleString("en-US") +
                      " doubles · " +
                      records[i].history.length +
                      " games",
                    () => {
                      N(i);
                      P("Player");
                    },
                    <Avatar name={people[i]} />,
                  ),
              )}
            <div className="hint">
              {tab === 0 && (
                <img
                  className="empty finderArt"
                  src="/illustrations/court-finder.svg"
                  alt=""
                />
              )}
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
                <RotateCcw aria-hidden />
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
          <button
            className="locateUser"
            aria-label="Center on my location"
            title="Center on my location"
            aria-busy={locating}
            disabled={locating}
            onClick={locate}
          >
            <LocateFixed aria-hidden />
          </button>
          {locationError && (
            <button
              className="locationNotice"
              onClick={() => setLocationError("")}
            >
              <span role="status">{locationError}</span>
              <X aria-label="Dismiss" />
            </button>
          )}
          {loading && !failed && <aside role="status">Loading map…</aside>}
          {failed && <aside>Map unavailable · Use the court list</aside>}
        </article>
      </main>
      <dialog
        className={
          page === "Court details"
            ? "venue"
            : [
                  "Event",
                  "Welcome",
                  "Sign in",
                  "Sign up",
                  "Create event",
                  "Matchmaking",
                  "Court queue",
                  "Record game",
                  "Score duel",
                ].includes(page)
              ? "eventScreen"
              : ""
        }
        aria-label={page}
        ref={dialog}
        onCancel={(ev) => {
          ev.preventDefault();
          if (auth && stack.current[0]?.page === "Welcome") back();
          else if (page !== "Welcome") P("");
        }}
      >
        {page === "Welcome" ? (
          <section className="welcome">
            <div className="brand">
              <img src="/mark.svg" alt="" />
              ShuttleRank
            </div>
            <h1>
              Find your
              <br />
              <span>next rally.</span>
            </h1>
            <div className="welcomeArt">
              <img src="/illustrations/return.svg" alt="" />
            </div>
            <button className="cta" onClick={() => P("Sign in")}>
              Sign in <ArrowRight aria-hidden />
            </button>
            <button className="join" onClick={() => P("Sign up")}>
              Sign up
            </button>
            <button
              onClick={() => {
                localStorage.guest = "yes";
                P("");
              }}
            >
              Continue as guest <ArrowUpRight aria-hidden />
            </button>
          </section>
        ) : (
          <div className="top">
            {stack.current.length > 0 && (
              <button onClick={back} aria-label="Back">
                <ArrowLeft />
              </button>
            )}
            <b>{page === "Court details" ? c.name : page}</b>
            {page === "Event" &&
              (e.host || (joined && plan.admins.includes(-1))) && (
                <button
                  className="cta manageMatches"
                  onClick={() => {
                    setAssigned(null);
                    P("Matchmaking");
                  }}
                >
                  <Shuffle aria-hidden />
                  Matchmaking
                </button>
              )}
            {(page === "My profile" || page === "Player") && (
              <button className="helpLink" onClick={() => P("Help")}>
                Help
              </button>
            )}
            {stack.current[0]?.page !== "Welcome" && (
              <button aria-label="Close" onClick={() => P("")}>
                <X />
              </button>
            )}
          </div>
        )}
        {auth && (
          <Account
            key={page}
            signup={page === "Sign up"}
            switchMode={() => P(page === "Sign up" ? "Sign in" : "Sign up")}
            complete={(name) => {
              localStorage.removeItem("guest");
              setDemoName(name);
              if (stack.current[0]?.page === "Welcome") P("");
              else back();
            }}
          />
        )}
        {page === "Help" && (
          <div className="helpPage">
            <h2>Doubles ratings</h2>
            <p>
              Players start at 1,500. The demo estimates ratings from win rate
              and games played. Confirmed ranked results count. Casual games and
              disputed scores don’t change your rating.
            </p>
            <h3>Win rate</h3>
            <p>
              Wins divided by confirmed games, shown as a percentage. Pending
              scores don’t count.
            </p>
            <h3>When will I get a rank?</h3>
            <p>
              Your rating is provisional until you have 10 confirmed matches.
              For example, 7 / 10 means you need three more.
            </p>
            <h3>Local and court rankings</h3>
            <p>
              Players with the same doubles rating share a local rank. Court
              leaderboards include players active there in the last 60 days.
              More games at that venue break ties, followed by more wins.
              Players still tied share a rank.
            </p>
            <h3>Choosing a game</h3>
            <p>
              The host sets the session level. Your rating doesn’t restrict
              which events you can join. Achievements track participation
              without changing your rating.
            </p>
            <h3>Hourly demand</h3>
            <p>
              Nearby courts show the highest hourly average across all dates
              with events at that court. Each event counts once in every hour it
              overlaps. A 6–8 PM game counts at 6 PM and 7 PM.
            </p>
            <p>
              Tap or slide across the chart to check an hour. Zero events means
              none are listed. Walk-ins and outside bookings may still use the
              venue.
            </p>
          </div>
        )}
        {page === "Game finder" && (
          <>
            <fieldset className="pick">
              <legend>Session level</legend>
              {["Any level", "Beginner", "Intermediate", "Advanced"].map(
                (v) => (
                  <button
                    key={v}
                    aria-pressed={level === v}
                    onClick={() => {
                      setLevel(v);
                      localStorage.skill = v;
                    }}
                  >
                    {v}
                  </button>
                ),
              )}
            </fieldset>
            <fieldset className="pick">
              <legend>Play style</legend>
              {["Any format", "Casual", "Ranked"].map((v) => (
                <button
                  key={v}
                  aria-pressed={mode === v}
                  onClick={() => setMode(v)}
                >
                  {v}
                </button>
              ))}
            </fieldset>
            <div className="preferences narrower">
              <label>
                When
                <select
                  value={date}
                  onChange={(ev) => setDate(ev.target.value)}
                >
                  <option value="">Any day</option>
                  {Array.from(
                    new Set(
                      events
                        .filter((g) => !g.host)
                        .map((g) => g.start.slice(0, 10)),
                    ),
                  )
                    .sort()
                    .map((v) => (
                      <option value={v} key={v}>
                        {new Date(v + "T12:00").toLocaleDateString("en-PH", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Max fee per player
                <select
                  value={budget}
                  onChange={(ev) => setBudget(ev.target.value)}
                >
                  <option value="">Any price</option>
                  {[250, 300, 350, 400].map((n) => (
                    <option value={n} key={n}>
                      ₱{n}
                    </option>
                  ))}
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
            <div className="finderSummary">
              <h3 aria-live="polite">
                {matches.length} {matches.length === 1 ? "game" : "games"}{" "}
                {home === "Profile" ? "in Metro Manila" : "in this area"}
              </h3>
              {(level !== "Any level" ||
                mode !== "Any format" ||
                date ||
                budget ||
                solo) && (
                <button type="button" onClick={clearFinderFilters}>
                  Reset filters
                </button>
              )}
            </div>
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
                    clearFinderFilters();
                  }}
                >
                  <RotateCcw aria-hidden />
                  Show all local games
                </button>
              </>
            )}
          </>
        )}
        {page === "Court details" && (
          <div className="venueBody">
            <VenueImage {...c} wide />
            <div className="venueIntro">
              <div>
                <button
                  className="place"
                  aria-label={"Show " + c.area + " on map"}
                  onClick={() => {
                    navigate("Maps");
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
                  <Star fill="currentColor" /> {review.mean}{" "}
                  <u>{review.reviews.length} reviews</u>
                </button>
              </div>
            </div>
            <div className="availability">
              <b>₱{c.price} / hour</b>
              <span className={c.free ? "green" : ""}>
                {c.free ? c.free + " available now" : "Fully booked"}
              </span>
            </div>
            <details className="facilities">
              <summary>
                Hours & facilities
                <ChevronDown />
              </summary>
              <p>
                6 AM – 11 PM daily ·{" "}
                {id % 2 ? "Wood flooring" : "Rubber flooring"}
              </p>
              <p>
                {id % 2
                  ? "Ceiling fans · Limited street parking"
                  : "Air-conditioned · On-site parking"}{" "}
                · LED lighting
              </p>
            </details>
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
            <DemandChart key={id} data={traffic[id]} />
            <h2>Upcoming events</h2>
            {upcoming.map((i) => game(events[i], i))}
            {!upcoming.length && <p>No events scheduled yet.</p>}
            <Leaderboard
              playerName={playerName}
              onMe={() => P("My profile")}
              rating={confirmed ? 1527 : 1512}
              court={id}
              onPlayer={openPlayer}
            />
            <h2 id="venue-reviews">
              Reviews <span>{review.mean} / 5</span>
            </h2>
            <Reviews key={id} id={id} refresh={() => refresh((n) => n + 1)} />
          </div>
        )}
        {page === "Create event" && (
          <form
            onSubmit={(ev) => {
              ev.preventDefault();
              const f = new FormData(ev.currentTarget);
              if (new Date(String(f.get("time"))).getTime() <= Date.now()) {
                const input =
                  ev.currentTarget.querySelector<HTMLInputElement>(
                    ".eventTime",
                  )!;
                input.min = new Date(
                  Date.now() - new Date().getTimezoneOffset() * 60000 + 60000,
                )
                  .toISOString()
                  .slice(0, 16);
                input.reportValidity();
                return;
              }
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
                  duration: Number(f.get("duration")),
                  plan: emptyPlan,
                  courtCount: Number(f.get("courts")),
                  extras: String(f.get("extras")),
                  cancel: String(f.get("cancel")),
                  estimate: "",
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
            <QuickEvent id={id} selectCourt={I} initialPlayer={friend} />
          </form>
        )}
        {page === "Event" && (
          <>
            <div className="sessionHead">
              <div className="sessionBanner">
                <div className="eventHeading">
                  <h1>{e.name}</h1>
                  <RoleLabel role={eventRole(e, joined)} />
                </div>
                <p>
                  <Clock3 aria-hidden /> {e.time} · {e.duration || 2} hours
                </p>
              </div>
              <button className="row" onClick={() => court(e.id)}>
                <VenueImage {...c} />
                {c.name}, {c.area}
                <ChevronRight />
              </button>
            </div>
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
                    playerName,
                    "You · " + eventRole(e, joined),
                    () => P("My profile"),
                    <Avatar name={playerName} />,
                  )}
                {attendees.map((n, i) =>
                  item(
                    people[n],
                    (!e.host && i === 0
                      ? "Creator · "
                      : plan.admins.includes(n)
                        ? "Admin · "
                        : "") +
                      records[n].rating +
                      " doubles",
                    () => openPlayer(n),
                    <Avatar name={people[n]} />,
                  ),
                )}
              </>
            )}
            {panel === 2 && (
              <Discussion
                key={event}
                session={event}
                guest={people[attendees[1]]}
                host={e.host ? "You" : people[attendees[0]]}
              />
            )}
            {panel === 0 && (
              <>
                <div className="eventFacts">
                  <div className="money">
                    <strong>
                      {e.fee ? "₱" + e.fee : "Free"}
                      <small>{e.fee ? " per player" : ""}</small>
                    </strong>
                    <b data-full={availability(e, joined) === "Full"}>
                      {availability(e, joined)}
                    </b>
                  </div>
                  <p>
                    {e.extras ||
                      "Ask the host about entrance and shuttle fees."}
                  </p>
                  <h3>
                    {e.level} · {e.ranked ? "Ranked" : "Casual"} doubles
                  </h3>
                  <p>
                    {e.level === "Beginner"
                      ? "For players learning to serve and sustain a rally."
                      : e.level === "Intermediate"
                        ? "For players comfortable with rallies and doubles rotation."
                        : e.level === "Advanced"
                          ? "For experienced players comfortable with fast attacking play."
                          : "Mixed levels. Expect a range of abilities."}
                  </p>
                  <p>
                    {e.solo
                      ? "Join solo. Partners rotate after each game."
                      : "Bring a partner. Pairs play together."}{" "}
                    {e.ranked
                      ? "Confirmed games affect your rating."
                      : "Your rating stays the same."}
                  </p>
                  <p>
                    {e.attending + Number(joined)} of {e.capacity} playing ·{" "}
                    {e.courtCount || 1}{" "}
                    {e.courtCount === 1 ? "court" : "courts"}
                    {e.estimate && (
                      <>
                        <br />
                        {e.estimate}
                      </>
                    )}
                  </p>
                  <details>
                    <summary>
                      Cancellation policy
                      <ChevronDown />
                    </summary>
                    <p>{e.cancel || "Ask the host before joining."}</p>
                  </details>
                </div>
                {(e.host || joined) && (
                  <button
                    className={
                      e.host || plan.admins.includes(-1)
                        ? "cta"
                        : "scheduleLink"
                    }
                    onClick={() => {
                      setAssigned(null);
                      P("Matchmaking");
                    }}
                  >
                    <Shuffle aria-hidden /> Matchmaking
                  </button>
                )}
                {restricted ? (
                  <div className="groupRequirement">
                    <p>
                      {has("joined:" + event)
                        ? "Join " +
                          groups[event] +
                          " to restore your previous RSVP."
                        : "Join " +
                          groups[event] +
                          " before signing up for this event."}
                    </p>
                    {action(groups[event], "Join group")}
                  </div>
                ) : (
                  !e.host && !joined && action("joined:" + event, "Join event")
                )}
                {joined && (
                  <>
                    <button
                      className="cta"
                      onClick={() => {
                        setAssigned(null);
                        P(plan.matches.length ? "Matchmaking" : "Court queue");
                      }}
                    >
                      <Check />
                      Check in & view queue
                    </button>
                    <button
                      onClick={() => {
                        if (
                          plan.matches.some((m) => m.players.includes(-1)) &&
                          !confirm("Leave and remove your scheduled matches?")
                        )
                          return;
                        updateEvent({
                          plan: {
                            ...plan,
                            admins: plan.admins.filter((n) => n !== -1),
                            matches: plan.matches.filter(
                              (m) => !m.players.includes(-1),
                            ),
                          },
                        });
                        toggle("joined:" + event);
                      }}
                    >
                      Leave event
                    </button>
                  </>
                )}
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

                <button
                  onClick={async (ev) => {
                    const b = ev.currentTarget;
                    const invitation = [
                      e.name,
                      e.time,
                      c.name,
                      c.area,
                      e.level,
                      (e.duration || 2) + " hours",
                      e.extras || "Confirm extras with the host",
                      e.cancel || "Ask host about cancellations",
                      e.ranked ? "Ranked" : "Casual",
                      e.solo ? "Solo welcome" : "Bring a partner",
                      e.fee ? "₱" + e.fee + " per player" : "Free",
                      ...(groups[event]
                        ? ["Members of " + groups[event] + " only"]
                        : []),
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
              </>
            )}
          </>
        )}
        {page === "Matchmaking" && (
          <Matchmaking
            playerName={playerName}
            key={event}
            event={e}
            roster={roster}
            plan={plan}
            mine={mine}
            save={(plan, courtCount) => updateEvent({ plan, courtCount })}
            simulate={() =>
              updateEvent({
                attending: Math.min(
                  e.capacity,
                  people.length + 1,
                  e.attending + 7,
                ),
              })
            }
            score={(match) => {
              setAssigned(match);
              setScoreError("");
              P("Record game");
            }}
          />
        )}
        {page === "Court queue" && (
          <>
            <div className="lineup">
              <span>UP NEXT · COURT 1</span>
              <h2>{teams[0]}</h2>
              <span>VS</span>
              <h2>{teams[1]}</h2>
            </div>
            <details className="facilities">
              <summary>Why these teams? · {gap} rating point gap</summary>
              <p>
                Closest average rating of the three possible pairings. This demo
                uses your provisional rating.
              </p>
              {lineup.map((i) => (
                <p key={i}>
                  {first(i)} · {records[i].rating} from{" "}
                  {records[i].history.length} games
                </p>
              ))}
            </details>
            <button
              className="cta"
              onClick={() => {
                setScoreError("");
                P("Record game");
              }}
            >
              <Plus />
              Record game
            </button>
          </>
        )}
        {page === "Score duel" && (
          <form
            className="scoringForm"
            onSubmit={(ev) => {
              ev.preventDefault();
              const data = new FormData(ev.currentTarget);
              const report: Report = JSON.parse(String(data.get("report")));
              const [a, b] = report.log.at(-1)?.score ?? [0, 0];
              if (!validScore(a, b))
                return setScoreError(
                  "Play to 21 and win by two. At 29–29, the next point wins.",
                );
              const timing = matchTime(data);
              if (!timing)
                return setScoreError(
                  "Choose a finish after the start and no later than now.",
                );
              remember(
                "Duel vs " +
                  opponent +
                  " · " +
                  (venue ? venue + " · " : "") +
                  timing,
                report,
              );
              P("");
              setHome("Profile");
            }}
          >
            {venue && (
              <h2>
                <MapPin aria-hidden />
                {venue}
              </h2>
            )}
            <ScoreControls
              teams={["You", opponent]}
              clear={() => setScoreError("")}
              error={scoreError}
              action="Save duel"
            />
          </form>
        )}
        {page === "Record game" && (
          <form
            className="scoringForm"
            onSubmit={(ev) => {
              ev.preventDefault();
              const data = new FormData(ev.currentTarget);
              const report: Report = JSON.parse(String(data.get("report")));
              const [a, b] = report.log.at(-1)?.score ?? [0, 0];
              if (!validScore(a, b))
                return setScoreError(
                  "Play to 21 and win by two. At 29–29, the next point wins.",
                );
              const timing = matchTime(data);
              if (!timing)
                return setScoreError(
                  "Choose a finish after the start and no later than now.",
                );
              const line =
                (e.ranked ? "Pending" : "Casual") +
                " · " +
                a +
                "–" +
                b +
                " · " +
                e.name +
                (assigned
                  ? " · Court " + assigned.court + " · " + teams.join(" vs ")
                  : "") +
                " · " +
                timing;
              if (assigned) {
                const reversed = assigned.players
                  .slice(assigned.players.length / 2)
                  .includes(-1);
                const score = reversed ? [b, a] : [a, b];
                updateEvent({
                  plan: {
                    ...plan,
                    matches: plan.matches.map((m) =>
                      m === assigned
                        ? {
                            ...m,
                            timing,
                            report: reversed
                              ? {
                                  players: report.players.slice().reverse(),
                                  log: report.log.map((r) => ({
                                    ...r,
                                    score: r.score.slice().reverse(),
                                  })),
                                }
                              : report,
                            result:
                              score.join("–") + (e.ranked ? " · Pending" : ""),
                          }
                        : m,
                    ),
                  },
                });
                if (!assigned.players.includes(-1)) {
                  back();
                  return;
                }
              }
              remember(
                e.name + " · " + teams.join(" vs ") + " · " + timing,
                report,
              );
              S([...saved, line]);
              record(line);
              rateBalance(-1);
              P("Game recap");
            }}
          >
            <h2>Court {assigned?.court ?? 1}</h2>
            <p>
              {e.name} · {e.ranked ? "Ranked" : "Casual"}{" "}
              {assigned?.players.length === 2 ? "singles" : "doubles"}
            </p>
            <ScoreControls
              teams={teams}
              clear={() => setScoreError("")}
              error={scoreError}
              action={e.ranked ? "Submit for confirmation" : "Save casual game"}
            />
          </form>
        )}
        {page === "Game recap" && (
          <>
            <div className="lineup">
              <span>{e.name}</span>
              <h2>{result.split(" · ")[1]}</h2>
              <span>{teams.join(" vs ")}</span>
              <span>
                {result
                  .split(" · ")
                  .slice(assigned ? 5 : 3)
                  .join(" · ")}
              </span>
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
                <Avatar name={people[i]} />,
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
            {reports[0] && <Stats report={reports[0].report} />}
          </>
        )}
        {page === "Group" && (
          <>
            <div className="clubHero">
              <Users />
              <h1>{groups[index]}</h1>
              <p>
                {courts[index].area} ·{" "}
                {28 + index * 9 + Number(has(groups[index]))} members
              </p>
            </div>
            <p>
              {events[index].level} ·{" "}
              {events[index].solo ? "Solo players welcome" : "Bring a partner"}
            </p>
            {attendingEvent(index) ? (
              <p>
                Member · Leave {events[index].name} before leaving this group.
              </p>
            ) : (
              action(groups[index], "Join group")
            )}
            <h3>Next session</h3>
            {game(events[index], index)}
          </>
        )}
        {page === "Player" && (
          <>
            <ProfileHeader
              name={profile.name}
              area={courts[index].area}
              left={index % 3 === 0}
              rating={profile.rating}
              rank={
                "#" + (ladder.findIndex((r) => r.rating === profile.rating) + 1)
              }
              wins={profile.wins}
              confirmed={profile.history.length}
            />

            <div className="partnerActions">
              {has(people[index]) ? (
                <Connection key={index} remove={() => toggle(people[index])} />
              ) : (
                action(people[index], "Connect")
              )}
              <button
                onClick={() => {
                  I(index % courts.length);
                  setFriend(people[index]);
                  P("Create event");
                }}
              >
                <CalendarDays />
                Plan a game
              </button>
            </div>
            <Achievements
              key={index}
              sites={profile.sites}
              areas={courts.map((c) => c.area)}
            />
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
                      <b className={g.mine > g.theirs ? "green" : ""}>
                        {g.mine > g.theirs ? "Win" : "Loss"}
                      </b>
                      <strong>
                        {g.mine}–{g.theirs}
                      </strong>
                      <span>{day(-g.days)}</span>
                      <ChevronDown />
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
            {panel === 1 && <>{hotspots(profile.sites)}</>}
            {panel === 2 && (
              <>
                {[1, 11, 6].map((offset) => {
                  const i = (index + offset) % 12;
                  return item(
                    people[i],
                    records[i].rating + " doubles",
                    () => openPlayer(i),
                    <Avatar name={people[i]} />,
                  );
                })}
                {has(profile.name) &&
                  item(
                    playerName,
                    "You",
                    () => P("My profile"),
                    <Avatar name={playerName} />,
                  )}
              </>
            )}
          </>
        )}
        {page === "My profile" && (
          <>
            <div className="accountLinks">
              {demoName ? (
                <>
                  <span>Demo session</span>
                  <button
                    onClick={() => {
                      setDemoName("");
                      P("");
                      setPage("Welcome");
                    }}
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <button className="cta" onClick={() => P("Sign in")}>
                    Sign in
                  </button>
                  <button onClick={() => P("Sign up")}>Sign up</button>
                </>
              )}
            </div>
            <ProfileHeader
              name={playerName}
              area="Makati"
              left={false}
              rating={confirmed ? 1527 : 1512}
              wins={confirmed ? 5 : 4}
              confirmed={confirmed ? 8 : 7}
            />

            <Achievements
              key={"self"}
              sites={mySites}
              areas={courts.map((c) => c.area)}
            />
            <Tabs
              options={["Matches", "Hotspots", "Friends"]}
              current={panel}
              change={switchPanel}
            />
            {panel === 0 && (
              <>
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
                    (s) =>
                      s.startsWith("Pending ·") || s.startsWith("Casual ·"),
                  )
                  .map((s, i) => (
                    <p key={i}>{s}</p>
                  ))}
                <h3>My events</h3>
                {events.map(
                  (g, i) => (g.host || attendingEvent(i)) && game(g, i),
                )}
                {!events.some((g, i) => g.host || attendingEvent(i)) && (
                  <button onClick={() => P("Game finder")}>
                    <Search />
                    Browse games
                  </button>
                )}
              </>
            )}
            {panel === 1 && <>{hotspots(mySites)}</>}
            {panel === 2 && (
              <>
                <h3>My friends</h3>
                {!people.some(has) && (
                  <div className="friendEmpty">
                    <img src="/illustrations/partners.svg" alt="" />
                    <p>Connect with a player to see them here.</p>
                    <button
                      className="cta"
                      onClick={() => {
                        P("");
                        setHome("Maps");
                        showGroups(false);
                        T(2);
                        Q("");
                        setClosed(false);
                      }}
                    >
                      Find players
                    </button>
                  </div>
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
                      <Avatar name={people[i]} />,
                    ),
                )}
              </>
            )}
          </>
        )}
        {!auth && page !== "Welcome" && (
          <small>Demo · Changes stay on this device</small>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

function QuickEvent({
  id,
  selectCourt,
  initialPlayer,
}: {
  id: number;
  selectCourt: (n: number) => void;
  initialPlayer: string;
}) {
  const [player, setPlayer] = useState(initialPlayer);
  const [slots] = useState(() => {
    const day =
      new Date(schedule(0, 18)).getTime() > Date.now() + 1800000 ? 0 : 1;
    return [day, day + 1, day + 2].map((n) => ({
      value: schedule(n, 18),
      label:
        n === 0
          ? "Today"
          : n === 1
            ? "Tomorrow"
            : new Date(schedule(n, 18)).toLocaleDateString("en", {
                weekday: "short",
              }),
    }));
  });
  const [time, setTime] = useState(slots[0].value);
  const [title, setTitle] = useState<string>();
  const [summary, setSummary] = useState("Casual · Free · 8 players · 2 hr");
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  const min = new Date(now - new Date(now).getTimezoneOffset() * 60000 + 59999)
    .toISOString()
    .slice(0, 16);
  return (
    <div className="quickEvent">
      <label className="invitePick">
        {player ? <Avatar name={player} /> : <Users />}
        <span>
          Invitation for<strong>{player || "Anyone"}</strong>
        </span>
        <ChevronDown />
        <select
          aria-label="Invitation for"
          name="friend"
          value={player}
          onChange={(ev) => setPlayer(ev.target.value)}
        >
          <option value="">Anyone</option>
          {people.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>
      <label>
        Court
        <select value={id} onChange={(ev) => selectCourt(+ev.target.value)}>
          {courts.map((a, i) => (
            <option key={i} value={i}>
              {a.name} · {a.area}
            </option>
          ))}
        </select>
      </label>
      <div className="slotList">
        {slots.map((slot) => (
          <button
            key={slot.value}
            type="button"
            disabled={slot.value < min}
            aria-pressed={time === slot.value}
            onClick={() => setTime(slot.value)}
          >
            {slot.label}
            <strong>6 PM</strong>
          </button>
        ))}
      </div>
      <label>
        Start time
        <input
          type="datetime-local"
          name="time"
          className="eventTime"
          required
          min={min}
          value={time}
          onChange={(ev) => setTime(ev.target.value)}
        />
      </label>
      <label>
        Event name
        <input
          name="name"
          required
          pattern=".*\S.*"
          maxLength={45}
          value={title ?? courts[id].name + " doubles"}
          onChange={(ev) => setTitle(ev.target.value)}
          onFocus={(ev) => ev.target.select()}
        />
      </label>
      <details
        onInvalidCapture={(ev) => (ev.currentTarget.open = true)}
        onChange={(ev) => {
          const f = new FormData(ev.currentTarget.closest("form")!);
          setSummary(
            [
              f.has("ranked") ? "Rated" : "Casual",
              Number(f.get("fee")) ? "₱" + f.get("fee") + " each" : "Free",
              f.get("capacity") + " players",
              f.get("duration") + " hr",
            ].join(" · "),
          );
        }}
      >
        <summary>
          <span>
            Game settings<strong>{summary}</strong>
          </span>
          <ChevronDown />
        </summary>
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
            <input name="fee" type="number" required min="0" defaultValue="0" />
          </label>
          <label>
            Player limit
            <input
              name="capacity"
              type="number"
              required
              min="2"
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
        <div className="preferences">
          <label>
            Duration (hours)
            <input
              type="number"
              min="1"
              max="12"
              required
              name="duration"
              defaultValue="2"
            />
          </label>
          <label>
            Courts in use
            <input
              type="number"
              min="1"
              max="20"
              required
              name="courts"
              defaultValue="1"
            />
          </label>
        </div>
        <label>
          Included fees and extras
          <input
            name="extras"
            maxLength={160}
            placeholder="e.g. Entrance included, ₱50 per shuttle"
          />
        </label>
        <label>
          Cancellation policy
          <input
            name="cancel"
            maxLength={160}
            placeholder="e.g. Free until 6 PM the day before"
          />
        </label>
      </details>
      <div className="createBar">
        <button className="cta">
          <Plus />
          Create event
        </button>
        <p>
          {player ? "Copy the invite after creating. " : ""}No court booking.
        </p>
      </div>
    </div>
  );
}
