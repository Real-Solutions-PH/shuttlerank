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
type Post = { who: string; text: string; image?: string; reactions: string[] };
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
}: {
  session: number;
  host: string;
}) {
  const key = "discussion:" + session;
  const [posts, set] = useState<Post[]>(
    () =>
      JSON.parse(localStorage.getItem(key) || "null") ||
      (host === "You"
        ? []
        : [
            {
              who: host,
              text: "Meet by the front desk 10 minutes before we start. Who’s bringing shuttles?",
              reactions: [],
            },
          ]),
  );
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
    <>
      <p>Event comments · Saved only on this device</p>
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          if (
            (photo || text.trim()) &&
            save([
              { text: text.trim(), image: photo, who: "You", reactions: [] },
              ...posts,
            ])
          ) {
            attach("");
            type("");
          }
        }}
      >
        <textarea
          aria-label="Comment"
          placeholder="Ask a question or share a photo"
          value={text}
          maxLength={700}
          onChange={(ev) => type(ev.target.value)}
        />
        {photo && (
          <button type="button" onClick={() => attach("")}>
            <img width="50" src={photo} alt="Attachment" />
            Remove photo
          </button>
        )}
        <div className="compose">
          <label>
            <Camera />
            Photo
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
          <button className="cta" disabled={!photo && !text.trim()}>
            <Send />
            Post
          </button>
        </div>
      </form>
      {message && <p role="alert">{message}</p>}
      {posts.map((post, i) => (
        <div className="note" key={i}>
          {post.who === "You" && (
            <details className="postMenu">
              <summary aria-label="Comment options">•••</summary>
              <button
                aria-label="Delete comment"
                onClick={() => save(posts.filter((_, j) => i !== j))}
              >
                <Trash2 />
                Delete comment
              </button>
            </details>
          )}
          <strong>{post.who}</strong>
          <p>{post.text}</p>
          {post.image && (
            <img className="posted" src={post.image} alt="Event attachment" />
          )}
          <div className="reactions">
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
                {post.reactions.includes(r) ? " 1" : ""}
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
