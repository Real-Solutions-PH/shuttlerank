import { useState } from "react";
import { ChartNoAxesColumn } from "lucide-react";

type EventSlot = { id: number; start: string; duration: number };
const hourLabel = (h: number) => (h % 12 || 12) + (h < 12 ? " AM" : " PM");
const label = (n: number) =>
  Number(n.toFixed(2)) + " event" + (n === 1 ? "" : "s");

export function demand(events: EventSlot[], court: number) {
  const dates = new Set<string>();
  const counts = Array<number>(24).fill(0);
  for (const event of events) {
    if (event.id !== court) continue;
    const cursor = new Date(event.start);
    const end = cursor.getTime() + (event.duration || 2) * 3600000;
    cursor.setMinutes(0, 0, 0);
    while (cursor.getTime() < end) {
      dates.add(cursor.toDateString());
      counts[cursor.getHours()]++;
      cursor.setHours(cursor.getHours() + 1);
    }
  }
  const hours = counts.map((n) => n / (dates.size || 1));
  const peak = Math.max(...hours);
  return {
    hours,
    peak,
    hour: peak ? hours.indexOf(peak) : 6,
    days: dates.size,
  };
}
type Traffic = ReturnType<typeof demand>;
export function DemandPreview({ data }: { data: Traffic }) {
  return (
    <small className="peak">
      <ChartNoAxesColumn aria-hidden />
      {data.peak
        ? "Peak avg " + label(data.peak) + " · " + hourLabel(data.hour)
        : "No events recorded"}
    </small>
  );
}
export function DemandChart({ data }: { data: Traffic }) {
  const [hour, select] = useState(data.hour);
  const { hours } = data;
  const max = data.peak || 1;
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
      <p>
        Average per hour across {data.days} event{" "}
        {data.days === 1 ? "day" : "days"}
      </p>
    </div>
  );
}
