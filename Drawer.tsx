import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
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
  const results = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (results.current) results.current.scrollTop = 0;
  }, [title]);
  const moved = useRef(false);
  const [full, expand] = useState(false);
  const [height, resize] = useState<number>();
  return (
    <section
      className={
        height !== undefined
          ? height > (drag.current?.max ?? 0) * 0.51
            ? "dragging"
            : "sliding"
          : closed
            ? "collapsed"
            : full
              ? "fullscreen"
              : ""
      }
      style={{
        height: height === undefined ? undefined : height + "px",
        transition: height === undefined ? undefined : "none",
      }}
    >
      <button
        className="grip"
        aria-controls="results"
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            const up = e.key === "ArrowUp";
            expand(up && !closed);
            setClosed(!up && !full);
          }
        }}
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
            max: el.parentElement!.clientHeight,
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
          if (moved.current && Math.abs(e.clientY - d.start) > 28) {
            const delta = d.start - e.clientY;
            const target = d.height + delta;
            expand(delta > 0 && (!closed || target > d.max * 0.75));
            setClosed(delta < 0 && (!full || target < d.max * 0.25));
          }
          drag.current = null;
          resize(undefined);
        }}
        onLostPointerCapture={() => {
          drag.current = null;
          resize(undefined);
        }}
        onClick={(e) => {
          if (!moved.current || e.detail === 0) {
            if (!full || closed) setClosed(!closed);
            expand(false);
          }
          moved.current = false;
        }}
      >
        {!action && closed && <strong>{title}</strong>}
        <span />
        {closed ? <ChevronUp /> : <ChevronDown />}
      </button>
      {action}
      <div id="results" ref={results}>
        {children}
      </div>
    </section>
  );
}
