"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Stage, toggleFullscreen } from "@/components/stage";
import { loadClasses, type ClassList } from "@/lib/classes";

/* Glücksrad (aus TafelArena übernommen). Faire Zufallsauswahl über crypto.getRandomValues, tonlos.
   Namen bleiben lokal im Browser. */
const KEY = "klassenwand-rad";
const COLORS = [
  "#4F7FE0",
  "#F2617F",
  "#2FB5A6",
  "#F4BF3F",
  "#7B61FF",
  "#F5913A",
  "#4DB05A",
];
const DARK_TEXT = new Set(["#F4BF3F"]);
type State = {
  text: string;
  removed: string[];
  remove: boolean;
  num: number;
  hist: string[];
  focus: boolean;
};

function randInt(n: number) {
  const a = new Uint32Array(1),
    lim = Math.floor(0x100000000 / n) * n;
  do crypto.getRandomValues(a);
  while (a[0] >= lim);
  return a[0] % n;
}
const rand01 = () => randInt(1e6) / 1e6;
function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * f))})`;
}

export function Wheel() {
  const [st, setSt] = useState<State>({
      text: "",
      removed: [],
      remove: false,
      num: 30,
      hist: [],
      focus: false,
    }),
    [loaded, setLoaded] = useState(false),
    [classes, setClasses] = useState<ClassList[]>([]),
    [spinning, setSpinning] = useState(false),
    [win, setWin] = useState<string | null>(null),
    [confetti, setConfetti] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null),
    pointer = useRef<HTMLDivElement>(null),
    rot = useRef(0);

  useEffect(() => {
    try {
      setSt((s) => ({
        ...s,
        ...JSON.parse(localStorage.getItem(KEY) || "{}"),
      }));
    } catch {}
    setClasses(loadClasses().list.filter((c) => c.text.trim()));
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(st));
  }, [st, loaded]);
  const patch = (p: Partial<State>) => setSt((s) => ({ ...s, ...p }));

  const all = useMemo(
    () =>
      st.text
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [st.text],
  );
  const list = useMemo(() => {
    const rem = st.removed.slice();
    return all.filter((n) => {
      const i = rem.indexOf(n);
      if (i >= 0) {
        rem.splice(i, 1);
        return false;
      }
      return true;
    });
  }, [all, st.removed]);

  /* ---------- Zeichnen ---------- */
  useEffect(() => {
    const cv = canvas.current;
    if (!cv || spinning) return;
    const ctx = cv.getContext("2d")!,
      R = cv.width / 2,
      n = list.length,
      seg = (Math.PI * 2) / Math.max(n, 1);
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!n) {
      ctx.fillStyle = "#EEF1E6";
      ctx.beginPath();
      ctx.arc(R, R, R - 4, 0, 7);
      ctx.fill();
      return;
    }
    for (let i = 0; i < n; i++) {
      let col = COLORS[i % COLORS.length];
      if (i === n - 1 && n > 1 && col === COLORS[0]) col = COLORS[3]; // erstes und letztes Feld nie gleichfarbig
      const a0 = -Math.PI / 2 + i * seg,
        a1 = a0 + seg;
      ctx.beginPath();
      ctx.moveTo(R, R);
      ctx.arc(R, R, R - 4, a0, a1);
      ctx.closePath();
      const g = ctx.createRadialGradient(R, R, R * 0.15, R, R, R);
      g.addColorStop(0, shade(col, 0.28));
      g.addColorStop(1, col);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.9)";
      ctx.lineWidth = n > 40 ? 2 : 5;
      ctx.stroke();
      ctx.save();
      ctx.translate(R, R);
      ctx.rotate(a0 + seg / 2);
      const name = list[i],
        maxW = R * 0.68,
        arcH = Math.min(2 * R * 0.62 * Math.sin(seg / 2), 150);
      let fs = Math.min(84, arcH * 0.62);
      const font = () =>
        (ctx.font = `800 ${fs}px "Segoe UI", Arial, sans-serif`);
      font();
      while (ctx.measureText(name).width > maxW && fs > 18) {
        fs -= 2;
        font();
      }
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = DARK_TEXT.has(col) ? "#263e35" : "#ffffff";
      ctx.shadowColor = "rgba(30,40,30,.25)";
      ctx.shadowBlur = 6;
      ctx.fillText(name, R * 0.9, 0);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(R, R, R - 4, 0, 7);
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
  }, [list, spinning]);

  /* ---------- Drehen ---------- */
  const pick = useRef<string | null>(null);
  const spin = useCallback(() => {
    if (spinning || win || !list.length) return;
    setSpinning(true);
    const n = list.length,
      seg = 360 / n,
      idx = randInt(n); // zuerst fair ziehen …
    pick.current = list[idx];
    const center = (idx + 0.5) * seg + (rand01() - 0.5) * seg * 0.7; // … dann genau dorthin drehen
    const target = ((-center % 360) + 360) % 360;
    const from = rot.current,
      delta = ((target - (from % 360) + 360) % 360) + 360 * (5 + randInt(3)),
      dur = 5200 + randInt(1400),
      t0 = performance.now();
    let lastSeg = Math.floor(from / seg);
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur),
        e = 1 - Math.pow(1 - t, 4);
      rot.current = from + delta * e;
      if (canvas.current)
        canvas.current.style.transform = `rotate(${rot.current}deg)`;
      const s = Math.floor(rot.current / seg);
      if (s !== lastSeg && pointer.current) {
        lastSeg = s;
        pointer.current.classList.remove("tick");
        void pointer.current.offsetWidth;
        pointer.current.classList.add("tick");
      }
      if (t < 1) requestAnimationFrame(step);
      else
        setTimeout(() => {
          const name = pick.current!;
          setWin(name);
          setConfetti((c) => c + 1);
          setSt((s) => ({ ...s, hist: [name, ...s.hist].slice(0, 8) }));
        }, 250);
    };
    requestAnimationFrame(step);
  }, [spinning, win, list]);

  const closeWin = useCallback((removeIt: boolean) => {
    const name = pick.current;
    setSt((s) =>
      (s.remove || removeIt) && name
        ? { ...s, removed: [...s.removed, name] }
        : s,
    );
    setWin(null);
    setSpinning(false);
    pick.current = null;
  }, []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("textarea, select, input")) return;
      if (win) {
        if (["Enter", "Escape", " "].includes(e.key)) {
          e.preventDefault();
          closeWin(false);
        }
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        spin();
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [win, spin, closeWin]);

  const pieces = useMemo(
    () =>
      Array.from({ length: confetti ? 150 : 0 }, (_, i) => ({
        left: Math.random() * 1920,
        color: COLORS[i % COLORS.length],
        dx: Math.random() * 400 - 200,
        r: Math.random() * 1440 - 720,
        d: 2.2 + Math.random() * 2,
        delay: Math.random() * 0.5,
      })),
    [confetti],
  );
  const setText = (text: string) =>
    setSt((s) => {
      const names = text.split("\n").map((x) => x.trim());
      return {
        ...s,
        text,
        removed: s.removed.filter((r) => names.includes(r)),
      };
    });

  return (
    <Stage className={`wheel-app${spinning || st.focus ? " stage-focus" : ""}`}>
      <header className="wheel-top">
        <Link className="tool-btn" href="/">
          ← Klassenwand
        </Link>
        <h1>Glücksrad</h1>
        <Link className="tool-btn" href="/gruppen">
          Gruppen einteilen
        </Link>
        <button
          type="button"
          className={`tool-btn${st.focus ? " on" : ""}`}
          onClick={() => patch({ focus: !st.focus })}
        >
          ◎ Nur Rad
        </button>
        <button type="button" className="tool-btn" onClick={toggleFullscreen}>
          ⛶ Vollbild
        </button>
      </header>
      <main className="wheel-area">
        <div className="wheel-wrap">
          <canvas
            ref={canvas}
            width={1840}
            height={1840}
            style={{ transform: `rotate(${rot.current}deg)` }}
          />
          <div className="rim" />
          <button
            type="button"
            className="spin-btn"
            disabled={!list.length || spinning}
            onClick={spin}
          >
            Drehen
          </button>
          <div className="pointer" ref={pointer}>
            <svg viewBox="0 0 80 100">
              <path
                d="M40 96 6 14a34 34 0 0 1 68 0z"
                fill="#F4BF3F"
                stroke="#fff"
                strokeWidth="6"
                strokeLinejoin="round"
              />
              <circle cx="40" cy="30" r="10" fill="#263e35" />
            </svg>
          </div>
        </div>
        {!list.length && (
          <p className="wheel-empty">
            Rechts Namen eintragen – dann kann es losgehen.
          </p>
        )}
      </main>
      <aside className="wheel-panel">
        <h2>
          Namen{" "}
          <span>
            {all.length ? `${list.length} von ${all.length} auf dem Rad` : ""}
          </span>
        </h2>
        <textarea
          value={st.text}
          spellCheck={false}
          placeholder="Ein Name pro Zeile"
          onChange={(e) => setText(e.target.value)}
        />
        {classes.length > 0 && (
          <select
            value=""
            aria-label="Namen aus einer Klasse übernehmen"
            onChange={(e) => {
              const c = classes.find((x) => x.id === e.target.value);
              if (
                c &&
                (!st.text.trim() ||
                  confirm(`Namensliste durch „${c.name}“ ersetzen?`))
              )
                patch({ text: c.text.trim(), removed: [] });
            }}
          >
            <option value="">Klasse übernehmen …</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
        <div className="row">
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              if (
                st.text.trim() &&
                !/^[\d\s]+$/.test(st.text) &&
                !confirm("Die Namensliste durch Nummern ersetzen?")
              )
                return;
              patch({
                text: Array.from({ length: st.num }, (_, i) => i + 1).join(
                  "\n",
                ),
                removed: [],
              });
            }}
          >
            Nummern 1–<b>{st.num}</b>
          </button>
          <button
            type="button"
            className="btn ghost small"
            aria-label="weniger"
            onClick={() => patch({ num: Math.max(2, st.num - 1) })}
          >
            −
          </button>
          <button
            type="button"
            className="btn ghost small"
            aria-label="mehr"
            onClick={() => patch({ num: Math.min(99, st.num + 1) })}
          >
            +
          </button>
        </div>
        <label className="toggle">
          <input
            type="checkbox"
            checked={st.remove}
            onChange={(e) => patch({ remove: e.target.checked })}
          />
          <span />
          Gezogene vom Rad nehmen
        </label>
        <div className="row">
          <button
            type="button"
            className="btn ghost"
            onClick={() => patch({ removed: [] })}
          >
            Alle zurück aufs Rad
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              if (!st.text.trim() || confirm("Alle Namen löschen?"))
                patch({ text: "", removed: [], hist: [] });
            }}
          >
            Liste leeren
          </button>
        </div>
        <h3>Zuletzt gezogen</h3>
        <ol className="history">
          {st.hist.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ol>
        <p className="note">
          Die Namen bleiben nur in diesem Browser gespeichert.
        </p>
      </aside>
      {win && (
        <div className="win-overlay">
          <div className="rays" />
          <div className="win-card">
            <small>Ausgewählt</small>
            <div
              className="win-name"
              style={{
                fontSize: Math.max(
                  70,
                  Math.min(170, 1700 / Math.max(5, win.length)),
                ),
              }}
            >
              {win}
            </div>
            <div className="win-foot">
              {!st.remove && (
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => closeWin(true)}
                >
                  Vom Rad nehmen
                </button>
              )}
              <button
                type="button"
                className="btn gold"
                onClick={() => closeWin(false)}
              >
                Weiter
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="confetti" key={confetti}>
        {win &&
          pieces.map((p, i) => (
            <i
              key={i}
              style={{
                left: p.left,
                background: p.color,
                ["--dx" as string]: `${p.dx}px`,
                ["--r" as string]: `${p.r}deg`,
                ["--d" as string]: `${p.d}s`,
                animationDelay: `${p.delay}s`,
              }}
            />
          ))}
      </div>
    </Stage>
  );
}
