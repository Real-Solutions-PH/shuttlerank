import { useState, useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";

const demoCode = "246810";
const codeLength = demoCode.length;
const digits = (text: string) => text.replace(/\D/g, "").slice(0, codeLength);

// Keep one native input for autofill, assistive technology and keyboard editing.
function VerificationCode({
  value,
  change,
  invalid,
}: {
  value: string;
  change: (next: string) => void;
  invalid: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [[start, end], select] = useState([0, 0]);
  useEffect(() => {
    if (invalid) {
      input.current?.focus();
      input.current?.select();
    }
  }, [invalid]);
  return (
    <label className="verification">
      Verification code
      <span className="codeBoxes">
        <input
          ref={input}
          autoFocus
          name="code"
          type="text"
          autoComplete="one-time-code"
          inputMode="numeric"
          enterKeyHint="done"
          maxLength={codeLength}
          required
          aria-label="Verification code, 6 digits"
          aria-invalid={invalid}
          aria-describedby={invalid ? "codeHint accountError" : "codeHint"}
          value={value}
          onChange={(e) => change(digits(e.currentTarget.value))}
          onSelect={({ currentTarget: el }) =>
            select([el.selectionStart ?? 0, el.selectionEnd ?? 0])
          }
          onClick={(e) => {
            if (!e.detail) return;
            const el = e.currentTarget;
            const box = el.getBoundingClientRect();
            const i = Math.min(
              value.length,
              Math.max(
                0,
                Math.floor(((e.clientX - box.left) * codeLength) / box.width),
              ),
            );
            el.setSelectionRange(i, i + 1);
          }}
          onPaste={(e) => {
            e.preventDefault();
            const pasted = digits(e.clipboardData.getData("text"));
            if (!pasted) return;
            const el = e.currentTarget;
            if (pasted.length === codeLength) el.select();
            el.setRangeText(
              pasted,
              el.selectionStart ?? 0,
              el.selectionEnd ?? 0,
              "end",
            );
            const next = digits(el.value);
            if (el.value !== next) el.value = next;
            change(next);
            select([el.selectionStart ?? 0, el.selectionEnd ?? 0]);
          }}
        />
        {Array.from({ length: codeLength }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            data-active={
              start === end
                ? i === Math.min(start, codeLength - 1)
                : i >= start && i < end
            }
            data-selected={i >= start && i < end}
          >
            {value[i]}
          </span>
        ))}
      </span>
    </label>
  );
}

export function Account({
  signup,
  switchMode,
  complete,
}: {
  signup: boolean;
  switchMode: () => void;
  complete: (name: string) => void;
}) {
  const flow = useRef<HTMLDivElement>(null);
  const [short, setShort] = useState(false);
  useEffect(() => {
    const viewport = window.visualViewport;
    const dialog = flow.current?.closest("dialog");
    if (!viewport || !dialog) return;
    const resize = () => {
      // The iOS keyboard can pan the entire web view, including fixed dialogs.
      const offset = viewport.scale === 1 ? Math.max(0, viewport.offsetTop) : 0;
      dialog.style.setProperty("--auth-offset", offset + "px");
      setShort(viewport.height < 555 || innerHeight - viewport.height > 110);
    };
    resize();
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", resize);
    return () => {
      dialog.style.removeProperty("--auth-offset");
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", resize);
    };
  }, []);
  const [email, setEmail] = useState("");
  const [player, setPlayer] = useState("");
  const [code, setCode] = useState("");
  const [verify, setVerify] = useState(false);
  const [error, setError] = useState("");
  const action = signup ? "Sign up" : "Sign in";
  return (
    <div ref={flow} className={short ? "accountFlow short" : "accountFlow"}>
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
      <p id="codeHint">
        {verify ? (
          <>
            Use demo code <b>{demoCode}</b> for {email}. No email will be sent.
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
            if (code !== demoCode) {
              setError("Incorrect code. Try the demo code shown above.");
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
          <VerificationCode
            value={code}
            change={(next) => {
              setCode(next);
              setError("");
            }}
            invalid={!!error}
          />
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
          <p id="accountError" role="alert" className="error">
            {error}
          </p>
        )}
        <button className="cta" disabled={verify && code.length !== codeLength}>
          {verify ? action : "Continue"} <ArrowRight />
        </button>
      </form>
      {verify ? (
        <button
          onClick={() => {
            setCode("");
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
