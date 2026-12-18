import { useState } from "react";
import { ChartNoAxesColumn } from "lucide-react";

type EventSlot = { id: number; start: string; duration: number };
const hourLabel = (h: number) => (h % 12 || 12) + (h < 12 ? " AM" : " PM");
const label = (n: number) => n + " event" + (n === 1 ? "" : "s");

export function demand(events: EventSlot[], court: number, now: Date) {
  const slots = events
    .filter((e) => e.id === court)
    .map((e) => {
      const start = new Date(e.start).getTime();
      return { start, end: start + (e.duration || 2) * 3600000 };
    });
  const days = Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(now);
    date.setDate(date.getDate() + offset);
    const hours = Array.from({ length: 24 }, (_, hour) => {
      const start = date.setHours(hour, 0, 0, 0);
      const end = start + 3600000;
      return slots.filter((s) => s.start < end && s.end > start).length;
    });
    return {
      hours,
      name:
        offset === 0
          ? "Today"
          : offset === 1
            ? "Tomorrow"
            : date.toLocaleDateString("en-PH", {
                weekday: "short",
                day: "numeric",
                month: "short",
              }),
    };
  });
  const first = now.getHours();
  const counts = days.flatMap((d) => d.hours).slice(first);
  const peak = Math.max(...counts);
  const next = first + counts.indexOf(peak);
  return { days, day: Math.floor(next / 24), hour: next % 24, peak };
}
type Traffic = ReturnType<typeof demand>;
export function DemandPreview({ data }: { data: Traffic }) {
  return (
    <small className="peak">
      <ChartNoAxesColumn aria-hidden />
      {data.peak
        ? "Peak " +
          label(data.peak) +
          " · " +
          (data.day === 0
            ? "Today"
            : data.day === 1
              ? "Tmrw"
              : data.days[data.day].name.split(",")[0]) +
          " " +
          hourLabel(data.hour)
        : "No events in 7 days"}
    </small>
  );
}
export function DemandChart({ data }: { data: Traffic }) {
  const [day, choose] = useState(data.day);
  const [hour, select] = useState(data.hour);
  const { hours } = data.days[day];
  const max = Math.max(...hours, 1);
  const first = Math.min(
    6,
    hours.findIndex(Boolean) < 0 ? 6 : hours.findIndex(Boolean),
    hour,
  );
  const end = Math.max(
    23,
    hours.reduce((last, n, i) => (n ? i + 1 : last), 0),
    hour + 1,
  );
  const description = hourLabel(hour) + " – " + hourLabel((hour + 1) % 24);
  return (
    <div className="traffic">
      <div className="trafficHead">
        <h3>Hourly demand</h3>
        <select
          aria-label="Demand date"
          value={day}
          onChange={(ev) => {
            const i = Number(ev.target.value);
            choose(i);
            const counts = data.days[i].hours;
            select(
              counts.some(Boolean)
                ? counts.indexOf(Math.max(...counts))
                : data.hour,
            );
          }}
        >
          {data.days.map((d, i) => (
            <option value={i} key={i}>
              {d.name}
            </option>
          ))}
        </select>
      </div>
      <div className="hourReadout" aria-live="polite">
        <b>{label(hours[hour])}</b>
        {description}
      </div>
      <div className="hourPlot">
        {hours.slice(first, end).map((n, i) => (
          <div
            key={i}
            data-empty={!n}
            data-active={i + first === hour}
            style={{ height: n ? (100 * n) / max + "%" : 4 }}
          />
        ))}
        <input
          aria-label="Hour"
          type="range"
          min={first}
          max={end - 1}
          value={hour}
          aria-valuetext={description + ", " + label(hours[hour])}
          onChange={(ev) => select(Number(ev.target.value))}
        />
      </div>
      <div className="hourAxis">
        {[first, 12, 18, end].map((h) => (
          <span
            key={h}
            style={{ left: (100 * (h - first)) / (end - first) + "%" }}
          >
            {hourLabel(h % 24)}
          </span>
        ))}
      </div>
      <p>Scheduled events per hour · No live headcount</p>
    </div>
  );
}
