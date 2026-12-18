import { useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
export function Drawer({
  action,
  children,
  title,
  closed,
  setClosed,
}: {
  action: ReactNode;
  children: ReactNode;
  title: string;
  closed: boolean;
  setClosed: (v: boolean) => void;
}) {
  const drag = useRef<{ start: number; height: number; max: number } | null>(
    null,
  );
  const moved = useRef(false);
  const [height, resize] = useState<number>();
  return (
    <section
      className={closed && height === undefined ? "collapsed" : ""}
      style={{
        height: height === undefined ? undefined : height + "px",
        transition: height === undefined ? undefined : "none",
      }}
    >
      <button
        className="grip"
        aria-controls="results"
        aria-expanded={!closed}
        aria-label={(closed ? "Expand " : "Minimize ") + title}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          const el = e.currentTarget.parentElement!;
          e.currentTarget.setPointerCapture(e.pointerId);
          moved.current = false;
          drag.current = {
            start: e.clientY,
            height: el.offsetHeight,
            max: el.parentElement!.clientHeight * 0.51,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !e.isPrimary) return;
          const delta = e.clientY - d.start;
          if (Math.abs(delta) > 6) moved.current = true;
          if (moved.current)
            resize(Math.max(48, Math.min(d.max, d.height - delta)));
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!d || !e.isPrimary) return;
          if (moved.current && Math.abs(e.clientY - d.start) > 28)
            setClosed(e.clientY > d.start);
          drag.current = null;
          resize(undefined);
        }}
        onLostPointerCapture={() => {
          drag.current = null;
          resize(undefined);
        }}
        onClick={(e) => {
          if (!moved.current || e.detail === 0) setClosed(!closed);
          moved.current = false;
        }}
      >
        {!action && closed && <strong>{title}</strong>}
        <span />
        {closed ? <ChevronUp /> : <ChevronDown />}
      </button>
      {action}
      <div id="results">{children}</div>
    </section>
  );
}
