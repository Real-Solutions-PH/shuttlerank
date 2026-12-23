import { useState, useEffect } from "react";
import { ArrowRight } from "lucide-react";

export function Account({
  signup,
  switchMode,
  complete,
}: {
  signup: boolean;
  switchMode: () => void;
  complete: (name: string) => void;
}) {
  const [short, setShort] = useState(false);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const resize = () => {
      setShort(viewport.height < 555 || innerHeight - viewport.height > 110);
    };
    resize();
    viewport.addEventListener("resize", resize);
    return () => viewport.removeEventListener("resize", resize);
  }, []);
  const [email, setEmail] = useState("");
  const [player, setPlayer] = useState("");
  const [verify, setVerify] = useState(false);
  const [error, setError] = useState("");
  const action = signup ? "Sign up" : "Sign in";
  return (
    <div className={short ? "accountFlow short" : "accountFlow"}>
      <div className={"accountArt " + (signup ? "partners" : "return")}>
        <div className="brand">
          <img src="/mark.svg" alt="" />
          ShuttleRank
        </div>
        <img
          src={
            signup ? "/illustrations/partners.svg" : "/illustrations/return.svg"
          }
          alt=""
        />
      </div>
      <div
        className="authProgress"
        aria-label={verify ? "Step 2 of 2" : "Step 1 of 2"}
        role="img"
      >
        <span>1 · {signup ? "Your details" : "Your email"}</span>
        <span className={verify ? "current" : ""}>2 · Verification</span>
      </div>
      <h1>
        {verify
          ? "Enter your code"
          : signup
            ? "Join the game."
            : "Welcome back."}
      </h1>
      <p>
        {verify ? (
          <>
            Use demo code <b>246810</b> for {email}. No email will be sent.
          </>
        ) : signup ? (
          "Find a court and meet your next doubles partner."
        ) : (
          "Pick up where you left off."
        )}
      </p>
      <form
        key={String(verify)}
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          if (verify) {
            if (new FormData(e.currentTarget).get("code") !== "246810") {
              setError("Use the six-digit demo code shown above.");
              return;
            }
            complete(signup ? player.trim() : "Jamie Reyes");
          } else {
            if (signup && !player.trim()) {
              setError("Enter a display name.");
              return;
            }
            setVerify(true);
            setError("");
          }
        }}
      >
        {verify ? (
          <label>
            Verification code
            <input
              name="code"
              inputMode="numeric"
              maxLength={6}
              required
              placeholder="6 digits"
              onChange={() => setError("")}
            />
          </label>
        ) : (
          <>
            {signup && (
              <label>
                Display name
                <input
                  required
                  maxLength={32}
                  value={player}
                  onChange={(e) => setPlayer(e.target.value)}
                  placeholder="Jamie Reyes"
                />
              </label>
            )}
            <label>
              Email address
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="player@example.com"
              />
            </label>
          </>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button className="cta">
          {verify ? action : "Continue"} <ArrowRight />
        </button>
      </form>
      {verify ? (
        <button
          onClick={() => {
            setVerify(false);
            setError("");
          }}
        >
          Change email
        </button>
      ) : (
        <div className="changeAccount">
          {signup ? "Already a member?" : "New to ShuttleRank?"}
          <button onClick={switchMode}>{signup ? "Sign in" : "Sign up"}</button>
        </div>
      )}
      <small>Demo only · Use a sample email. No real account is created.</small>
    </div>
  );
}
