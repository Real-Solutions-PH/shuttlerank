import { Avatar } from "./Profile";
import { useRef, useLayoutEffect } from "react";
import { SmilePlus } from "lucide-react";
import { useState } from "react";
import { Camera, Send, Star, Trash2 } from "lucide-react";

export function day(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    weekday: "short",
  });
}
export function Tabs({
  options,
  current,
  change,
}: {
  options: string[];
  current: number;
  change: (n: number) => void;
}) {
  return (
    <div className="segments">
      {options.map((v, i) => (
        <button
          type="button"
          key={v}
          aria-pressed={current === i}
          onClick={() => change(i)}
        >
          {v}
        </button>
      ))}
    </div>
  );
}
type Review = { stars: number; body: string; author: string };
export function ratings(id: number) {
  const mine = JSON.parse(
    localStorage.getItem("review:" + id) || "null",
  ) as Review | null;
  const reviews = [
    ...(mine ? [mine] : []),
    {
      stars: 5,
      body: [
        "Grippy floors and plenty of room behind the baseline.",
        "Friendly staff helped me find my first group.",
        "Good lighting for evening games.",
      ][id % 3],
      author: "Ana Reyes",
    },
    {
      stars: 3 + (id % 3),
      body: [
        "Gets warm after 7 PM. Bring water.",
        "Easy to find. Limited parking.",
        "Clear lines and clean changing rooms.",
      ][id % 3],
      author: "Ben Santos",
    },
  ];
  return {
    reviews,
    mine,
    mean: (
      reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length
    ).toFixed(1),
  };
}
export function Reviews({ id, refresh }: { id: number; refresh: () => void }) {
  const { reviews, mine } = ratings(id);
  const [stars, set] = useState(mine?.stars || 5);
  const [edit, show] = useState(false);
  return (
    <>
      {reviews.map((r) => (
        <div className="note" key={r.author}>
          <b>{r.author}</b>
          <span className="reviewStars" aria-label={r.stars + " out of 5"}>
            {"★".repeat(r.stars)}
            {"☆".repeat(5 - r.stars)}
          </span>
          <p>{r.body}</p>
        </div>
      ))}
      {edit ? (
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            const body = String(
              new FormData(ev.currentTarget).get("review"),
            ).trim();
            if (!body) return;
            localStorage.setItem(
              "review:" + id,
              JSON.stringify({ stars, body, author: "You" }),
            );
            show(false);
            refresh();
          }}
        >
          <div className="stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                aria-label={n + " stars"}
                aria-pressed={n === stars}
                onClick={() => set(n)}
              >
                <Star fill={n <= stars ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
          <textarea
            aria-label="Court review"
            name="review"
            defaultValue={mine?.body}
            maxLength={500}
            required
            placeholder="How was the court?"
          />
          <button className="cta">Save review</button>
        </form>
      ) : (
        <button className="cta" onClick={() => show(true)}>
          <Star />
          {mine ? "Edit review" : "Write a review"}
        </button>
      )}
    </>
  );
}
type Post = {
  sent?: number;
  who: string;
  text: string;
  image?: string;
  reactions: string[];
};
async function thumbnail(file: File) {
  const img = new Image(),
    url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 900 / Math.max(img.width, img.height)),
      canvas = document.createElement("canvas");
    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.79);
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function Discussion({
  session,
  host,
  guest,
}: {
  session: number;
  host: string;
  guest?: string;
}) {
  const key = "discussion:" + session;
  const [posts, set] = useState<Post[]>(() => {
    const existing = localStorage.getItem(key);
    if (existing) return JSON.parse(existing);
    if (host === "You") return [];
    const now = Date.now();
    const seed: Post[] = [
      {
        who: host,
        text: "Let’s meet at the front desk 10 minutes early. Who can bring shuttles?",
        sent: now - 900000,
        reactions: [],
      },
    ];
    if (guest)
      seed.unshift({
        who: guest,
        text: "I’ll bring a tube. Are we warming up first?",
        sent: now - 600000,
        reactions: [],
      });
    if (guest)
      seed.unshift({
        who: host,
        text: "Yes, we’ll warm up in pairs before the first game.",
        sent: now - 300000,
        reactions: [],
      });
    return seed;
  });
  const thread = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState({ left: 0, top: 0 });
  const [reacting, pick] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (reacting === null) return;
    const close = () => pick(null);
    function outside(e: Event) {
      if (
        e.target instanceof Element &&
        !e.target.closest('.reactions,[aria-label="React"]')
      )
        close();
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape, true);
    document.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape, true);
      document.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [reacting]);
  useLayoutEffect(() => {
    const el = thread.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [posts.length]);
  const [text, type] = useState(""),
    [photo, attach] = useState(""),
    [message, notify] = useState("");
  function save(next: Post[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      set(next);
      notify("");
      return true;
    } catch {
      notify("Device storage is full. Remove an earlier photo and try again.");
      return false;
    }
  }
  return (
    <div className="chat">
      <div
        className="thread"
        ref={thread}
        role="log"
        aria-label="Event messages"
      >
        {!posts.length && <p>Start the conversation with your group.</p>}
        {posts.map((_, position) => {
          const i = posts.length - 1 - position,
            post = posts[i],
            mine = post.who === "You";
          return (
            <article key={post.sent ?? i} className={mine ? "mine" : ""}>
              {!mine && <Avatar name={post.who} />}
              <div className="bubble">
                <div className="byline">
                  <b>{post.who}</b>
                  {post.sent && (
                    <time>
                      {new Date(post.sent).toLocaleString("en-PH", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </time>
                  )}
                </div>
                {post.image && (
                  <img
                    className="posted"
                    src={post.image}
                    alt="Event attachment"
                    onLoad={() => {
                      if (!i && thread.current)
                        thread.current.scrollTop = thread.current.scrollHeight;
                    }}
                  />
                )}
                {post.text && <p>{post.text}</p>}
                <div className="tools">
                  <button
                    aria-label="React"
                    aria-expanded={reacting === i}
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const bubble =
                        e.currentTarget
                          .closest(".bubble")
                          ?.getBoundingClientRect() ?? rect;
                      const bounds = thread.current?.getBoundingClientRect();
                      const above = bubble.top - 62;
                      const below = bubble.bottom + 6;
                      setAnchor({
                        left: Math.max(
                          10,
                          Math.min(innerWidth - 210, rect.left - 14),
                        ),
                        top:
                          above >= (bounds?.top ?? 0)
                            ? above
                            : below + 56 <= (bounds?.bottom ?? innerHeight)
                              ? below
                              : Math.max(6, rect.top - 62),
                      });
                      pick(reacting === i ? null : i);
                    }}
                  >
                    <SmilePlus />
                    {post.reactions.join(" ")}
                  </button>
                  {mine && (
                    <button
                      aria-label="Delete message"
                      onClick={() => {
                        if (window.confirm("Delete this message?")) {
                          pick(null);
                          save(posts.filter((_, j) => i !== j));
                        }
                      }}
                    >
                      <Trash2 />
                    </button>
                  )}
                </div>
                {reacting === i && (
                  <div
                    className="reactions"
                    style={anchor}
                    role="group"
                    aria-label="Reactions"
                    onClick={() => pick(null)}
                  >
                    {["👍", "❤️", "🏸", "🔥"].map((r) => (
                      <button
                        aria-pressed={post.reactions.includes(r)}
                        key={r}
                        onClick={() =>
                          save(
                            posts.map((p, j) =>
                              i !== j
                                ? p
                                : {
                                    ...p,
                                    reactions: p.reactions.includes(r)
                                      ? p.reactions.filter((v) => v !== r)
                                      : [...p.reactions, r],
                                  },
                            ),
                          )
                        }
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          if (
            (photo || text.trim()) &&
            save([
              {
                text: text.trim(),
                image: photo,
                who: "You",
                sent: Date.now(),
                reactions: [],
              },
              ...posts,
            ])
          ) {
            attach("");
            type("");
            pick(null);
          }
        }}
      >
        {photo && (
          <button type="button" onClick={() => attach("")}>
            <img width="50" src={photo} alt="Attachment" />
            Remove photo
          </button>
        )}
        <div className="compose">
          <label>
            <Camera />

            <input
              aria-label="Photo"
              type="file"
              accept="image/*"
              onChange={async (ev) => {
                const file = ev.target.files?.[0];
                ev.target.value = "";
                if (file)
                  try {
                    attach(await thumbnail(file));
                    notify("");
                  } catch {
                    notify("Couldn’t read this photo. Try JPEG or PNG.");
                  }
              }}
            />
          </label>
          <textarea
            aria-label="Message"
            rows={1}
            placeholder="Message"
            value={text}
            maxLength={700}
            onChange={(ev) => type(ev.target.value)}
          />

          <button
            aria-label="Send message"
            className="cta"
            disabled={!photo && !text.trim()}
          >
            <Send />
          </button>
        </div>
      </form>
      {message && <p role="alert">{message}</p>}
    </div>
  );
}
