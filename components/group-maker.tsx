"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Stage, toggleFullscreen } from "@/components/stage";
import {
  loadClasses,
  newClass,
  saveClasses,
  type ClassList,
} from "@/lib/classes";
import {
  groupSizes,
  groupsForSize,
  makeGroups,
  parseNames,
  type GroupResult,
  type Pair,
} from "@/lib/groups";

export const GROUP_COLORS = [
  "#3D6FD6",
  "#D94141",
  "#2E8B57",
  "#E0A526",
  "#7B61FF",
  "#EE8234",
  "#1FA6A0",
  "#E2589A",
  "#5C6B8A",
  "#8E6C3A",
];
const SETTINGS = "klassenwand-gruppen";
type Settings = { mode: "count" | "size"; value: number; colorful: boolean };

export function GroupMaker() {
  const [classes, setClasses] = useState<ClassList[]>([]),
    [active, setActive] = useState(""),
    [settings, setSettings] = useState<Settings>({
      mode: "count",
      value: 3,
      colorful: true,
    }),
    [pickA, setPickA] = useState(""),
    [pickB, setPickB] = useState(""),
    [showing, setShowing] = useState(false),
    [notice, setNotice] = useState("");
  useEffect(() => {
    const { list, active } = loadClasses();
    setClasses(list);
    setActive(active);
    try {
      setSettings((s) => ({
        ...s,
        ...JSON.parse(localStorage.getItem(SETTINGS) || "{}"),
      }));
    } catch {}
  }, []);
  const cls = classes.find((c) => c.id === active) ?? classes[0];
  const names = useMemo(() => parseNames(cls?.text ?? ""), [cls?.text]);
  const k = Math.min(
    names.length,
    settings.mode === "count"
      ? settings.value
      : groupsForSize(names.length, settings.value),
  );
  const sizes = groupSizes(names.length, k);

  function store(list: ClassList[], id = active) {
    setClasses(list);
    setActive(id);
    saveClasses(list, id);
  }
  const update = (patch: Partial<ClassList>) =>
    store(classes.map((c) => (c.id === cls.id ? { ...c, ...patch } : c)));
  function setOpt(patch: Partial<Settings>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    localStorage.setItem(SETTINGS, JSON.stringify(next));
  }
  function addRule(kind: "apart" | "together") {
    if (!pickA || !pickB || pickA === pickB) return;
    const same = (p: Pair) =>
      (p[0] === pickA && p[1] === pickB) || (p[0] === pickB && p[1] === pickA);
    update({
      apart: [
        ...cls.apart.filter((p) => !same(p)),
        ...(kind === "apart" ? [[pickA, pickB] as Pair] : []),
      ],
      together: [
        ...cls.together.filter((p) => !same(p)),
        ...(kind === "together" ? [[pickA, pickB] as Pair] : []),
      ],
    });
    setPickB("");
  }
  const compute = useCallback(() => makeGroups(names, k, cls), [names, k, cls]);
  const report = useCallback(
    (broken: number) =>
      setNotice(
        broken
          ? `Letzte Einteilung: ${broken} Regel${broken > 1 ? "n" : ""} ließ${broken > 1 ? "en" : ""} sich nicht erfüllen (z. B. zu große Zusammen-Gruppe oder zu viele Trennungen).`
          : "",
      ),
    [],
  );

  if (!cls) return null;
  const known = new Set(names);
  const rulesShown = (list: Pair[]) =>
    list.filter(([a, b]) => known.has(a) && known.has(b));
  const ratedCount = names.filter((n) => cls.strength[n]).length;
  return (
    <main className="tool-page groups-setup">
      <section className="intro tool-intro">
        <p className="eyebrow">
          <span /> GRUPPEN EINTEILEN
        </p>
        <h1>
          Wer arbeitet <span>mit wem?</span>
        </h1>
        <p className="lead">
          Namen eintragen, Gruppenanzahl wählen – und die Klasse sieht zu, wie
          die Namen in ihre Gruppen fliegen.
        </p>
      </section>

      <div className="setup-grid">
        <section className="setup-card">
          <div className="class-bar">
            <label>
              Klasse
              <select
                value={cls.id}
                onChange={(e) => store(classes, e.target.value)}
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                const name = prompt("Name der neuen Klasse", "7b");
                if (name?.trim()) {
                  const c = newClass(name.trim());
                  store([...classes, c], c.id);
                }
              }}
            >
              + Neu
            </button>
            <button
              type="button"
              onClick={() => {
                const name = prompt("Klasse umbenennen", cls.name);
                if (name?.trim()) update({ name: name.trim() });
              }}
            >
              Umbenennen
            </button>
            <button
              type="button"
              className="subtle"
              disabled={classes.length < 2}
              onClick={() => {
                if (
                  confirm(
                    `„${cls.name}“ mit allen Namen, Regeln und Stärken löschen?`,
                  )
                ) {
                  const rest = classes.filter((c) => c.id !== cls.id);
                  store(rest, rest[0].id);
                }
              }}
            >
              Löschen
            </button>
          </div>
          <label>
            Namen · einer pro Zeile{" "}
            <span className="count">{names.length}</span>
            <textarea
              className="names-input"
              value={cls.text}
              spellCheck={false}
              placeholder={"Anna\nBen\nCem\n…"}
              onChange={(e) => update({ text: e.target.value })}
            />
          </label>
          <p className="hint">
            Namen, Regeln und Stärken bleiben nur in diesem Browser – es wird
            nichts hochgeladen.
          </p>
        </section>

        <div className="setup-side">
          <section className="setup-card">
            <h2>Einteilung</h2>
            <div className="quiz-type" role="group" aria-label="Einteilen nach">
              <button
                type="button"
                aria-pressed={settings.mode === "count"}
                onClick={() => setOpt({ mode: "count", value: 3 })}
              >
                Anzahl Gruppen
              </button>
              <button
                type="button"
                aria-pressed={settings.mode === "size"}
                onClick={() => setOpt({ mode: "size", value: 4 })}
              >
                Personen pro Gruppe
              </button>
            </div>
            <div className="stepper">
              <button
                type="button"
                aria-label="weniger"
                onClick={() =>
                  setOpt({
                    value: Math.max(
                      settings.mode === "count" ? 2 : 2,
                      settings.value - 1,
                    ),
                  })
                }
              >
                −
              </button>
              <strong>{settings.value}</strong>
              <button
                type="button"
                aria-label="mehr"
                onClick={() =>
                  setOpt({
                    value: Math.min(
                      settings.mode === "count" ? 10 : 15,
                      settings.value + 1,
                    ),
                  })
                }
              >
                +
              </button>
              <span>
                {names.length < 2
                  ? "Mindestens zwei Namen eintragen"
                  : `→ ${k} Gruppen mit ${Math.min(...sizes) === Math.max(...sizes) ? sizes[0] : `${Math.min(...sizes)}–${Math.max(...sizes)}`} Personen`}
              </span>
            </div>
            <label className="checkbox-inline">
              <input
                type="checkbox"
                checked={settings.colorful}
                onChange={(e) => setOpt({ colorful: e.target.checked })}
              />
              Bunte Namenskärtchen
            </label>
            <button
              className="primary"
              disabled={names.length < 2 || k < 2}
              onClick={() => setShowing(true)}
            >
              Tafelansicht öffnen →
            </button>
            {notice && <p className="error">{notice}</p>}
          </section>

          <details className="setup-card secret">
            <summary>
              <span>Feinabstimmung</span>
              <small>nur für dich · vor dem Projizieren einstellen</small>
            </summary>
            <h3>Regeln</h3>
            <div className="rule-add">
              <select
                value={pickA}
                onChange={(e) => setPickA(e.target.value)}
                aria-label="Erste Person"
              >
                <option value="">Person …</option>
                {names.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <select
                value={pickB}
                onChange={(e) => setPickB(e.target.value)}
                aria-label="Zweite Person"
              >
                <option value="">… und Person</option>
                {names
                  .filter((n) => n !== pickA)
                  .map((n) => (
                    <option key={n}>{n}</option>
                  ))}
              </select>
              <button
                type="button"
                className="rule-apart"
                onClick={() => addRule("apart")}
              >
                ≠ Getrennt
              </button>
              <button
                type="button"
                className="rule-together"
                onClick={() => addRule("together")}
              >
                + Zusammen
              </button>
            </div>
            {(["apart", "together"] as const).map((kind) => {
              const list = rulesShown(cls[kind]);
              return list.length ? (
                <div key={kind} className="rule-list">
                  <small>{kind === "apart" ? "GETRENNT" : "ZUSAMMEN"}</small>
                  {list.map((p) => (
                    <span key={p.join("|")} className={`rule-chip ${kind}`}>
                      {p[0]} <i>{kind === "apart" ? "≠" : "+"}</i> {p[1]}
                      <button
                        type="button"
                        aria-label="Regel entfernen"
                        onClick={() =>
                          update({ [kind]: cls[kind].filter((q) => q !== p) })
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              ) : null;
            })}
            <h3>
              Stärken im Thema{" "}
              <small>
                1 bis 5 · {ratedCount} von {names.length} bewertet
              </small>
              {ratedCount > 0 && (
                <button
                  type="button"
                  className="subtle"
                  onClick={() =>
                    confirm("Alle Stärken zurücksetzen?") &&
                    update({ strength: {} })
                  }
                >
                  zurücksetzen
                </button>
              )}
            </h3>
            <div className="strength-grid">
              {names.map((n) => {
                const v = cls.strength[n] || 0;
                return (
                  <div key={n} className="strength-row">
                    <span>{n}</span>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button
                        key={i}
                        type="button"
                        aria-pressed={v === i}
                        aria-label={`${n}: Stärke ${i}`}
                        className={`lvl${i <= v ? ` on l${i}` : ""}`}
                        onClick={() =>
                          update({
                            strength: { ...cls.strength, [n]: v === i ? 0 : i },
                          })
                        }
                      >
                        {i}
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
            <p className="hint">
              Getrennt/Zusammen werden immer eingehalten, wenn es möglich ist.
              Stärken verteilt die Einteilung möglichst gleichmäßig. Für die
              Klasse sieht alles nach Zufall aus.
            </p>
          </details>
        </div>
      </div>
      {showing && (
        <GroupShow
          compute={compute}
          onResult={report}
          colorful={settings.colorful}
          onColorful={() => setOpt({ colorful: !settings.colorful })}
          onClose={() => setShowing(false)}
        />
      )}
    </main>
  );
}

/* ---------- Tafelansicht ---------- */
const W = 1920,
  H = 1080,
  TOP = 118,
  SIDE = 40,
  BOTTOM = 40,
  GAP = 28;
function layout(sizes: number[]) {
  const k = sizes.length,
    rows = k <= 5 ? 1 : 2,
    cols = Math.ceil(k / rows);
  const cw = (W - 2 * SIDE - GAP * (cols - 1)) / cols,
    ch = (H - TOP - BOTTOM - GAP * (rows - 1)) / rows,
    head = rows === 1 ? 112 : 92;
  const areaW = cw - 48,
    areaH = ch - head - 24,
    max = Math.max(...sizes, 1);
  let chipCols = 1;
  while (
    chipCols < 3 &&
    Math.ceil(max / chipCols) * 66 > areaH &&
    areaW / (chipCols + 1) >= 150
  )
    chipCols++;
  const rowH = Math.min(100, areaH / Math.ceil(max / chipCols)),
    chipW = (areaW - 14 * (chipCols - 1)) / chipCols;
  const cards = sizes.map((_, g) => ({
    x: SIDE + (g % cols) * (cw + GAP),
    y: TOP + Math.floor(g / cols) * (ch + GAP),
    w: cw,
    h: ch,
  }));
  const slot = (g: number, j: number) => ({
    x: cards[g].x + 24 + (j % chipCols) * (chipW + 14),
    y: cards[g].y + head + Math.floor(j / chipCols) * rowH,
  });
  return {
    cards,
    slot,
    chipW,
    chipH: Math.min(80, rowH - 14),
    font: Math.min(38, (rowH - 14) * 0.48),
    headFont: rows === 1 ? 48 : 40,
  };
}

function GroupShow({
  compute,
  onResult,
  colorful,
  onColorful,
  onClose,
}: {
  compute: () => GroupResult;
  onResult: (broken: number) => void;
  colorful: boolean;
  onColorful: () => void;
  onClose: () => void;
}) {
  const [result, setResult] = useState<GroupResult>(() => compute()),
    [round, setRound] = useState(0),
    [dealt, setDealt] = useState(0),
    [settled, setSettled] = useState(false),
    [started, setStarted] = useState(false);
  useEffect(() => onResult(result.broken), [result, onResult]);
  const { groups } = result,
    n = groups.flat().length;
  const L = useMemo(() => layout(groups.map((g) => g.length)), [groups]);
  // Austeilen reihum wie beim Kartengeben: G1, G2, G3, G1, …
  const chips = useMemo(() => {
    const out: { name: string; g: number; j: number; order: number }[] = [];
    const max = Math.max(...groups.map((g) => g.length));
    for (let j = 0; j < max; j++)
      groups.forEach(
        (list, g) =>
          list[j] !== undefined &&
          out.push({ name: list[j], g, j, order: out.length }),
      );
    return out;
  }, [groups]);
  const pile = useMemo(
    () =>
      chips.map(() => ({
        dx: (Math.random() - 0.5) * 220,
        dy: (Math.random() - 0.5) * 120,
        r: (Math.random() - 0.5) * 50,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chips, round],
  );
  const step = Math.max(150, Math.min(420, 4800 / Math.max(n, 1))),
    lag = Math.ceil(900 / step);

  useEffect(() => {
    setDealt(0);
    setSettled(false);
    if (!started) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDealt(n);
      setSettled(true);
      return;
    }
    let d = 0,
      timer: ReturnType<typeof setTimeout>;
    const next = () => {
      setDealt(++d);
      timer =
        d < n
          ? setTimeout(next, step)
          : setTimeout(() => setSettled(true), 950);
    };
    timer = setTimeout(next, round ? 1300 : 350);
    return () => clearTimeout(timer);
  }, [round, n, step, started]);

  const reshuffle = useCallback(() => {
    setResult(compute());
    setRound((r) => r + 1);
  }, [compute]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if ((e.key === " " || e.key === "Enter") && !started) {
        e.preventDefault();
        setStarted(true);
      } else if ((e.key === " " || e.key === "Enter") && settled) {
        e.preventDefault();
        reshuffle();
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [onClose, reshuffle, settled, started]);

  const done = dealt >= n && settled;
  return (
    <Stage
      className={`group-show${colorful ? " colorful" : ""}${done ? " done" : ""}`}
    >
      <div className="show-bar">
        <span className="show-info">
          {n} Personen · {groups.length} Gruppen
        </span>
        <button
          type="button"
          className={colorful ? "on" : ""}
          onClick={onColorful}
        >
          ● Bunt
        </button>
        <button type="button" disabled={!done} onClick={reshuffle}>
          ↻ Neu mischen
        </button>
        <button type="button" onClick={toggleFullscreen}>
          ⛶ Vollbild
        </button>
        <button type="button" aria-label="Schließen" onClick={onClose}>
          ×
        </button>
      </div>
      {!started && (
        <button
          type="button"
          className="deal-btn"
          autoFocus
          onClick={() => setStarted(true)}
        >
          Gruppen zuweisen <span>→</span>
        </button>
      )}
      {L.cards.map((c, g) => {
        const color = GROUP_COLORS[g % GROUP_COLORS.length];
        const filled = chips.filter((x) => x.g === g && x.order < dealt).length;
        return (
          <div
            key={g}
            className={`group-card${filled === groups[g].length ? " full" : ""}`}
            style={{
              left: c.x,
              top: c.y,
              width: c.w,
              height: c.h,
              ["--c" as string]: color,
            }}
          >
            <h2 style={{ fontSize: L.headFont }}>
              <i /> Gruppe {g + 1}
            </h2>
          </div>
        );
      })}
      {chips.map((chip) => {
        const placed = chip.order < dealt,
          flying = !settled && placed && chip.order >= dealt - lag;
        const p = pile[chip.order] ?? { dx: 0, dy: 0, r: 0 };
        const pos = placed
          ? `translate(${L.slot(chip.g, chip.j).x}px,${L.slot(chip.g, chip.j).y}px)`
          : `translate(${W / 2 - L.chipW / 2 + p.dx}px,${H / 2 + 30 + p.dy}px) rotate(${p.r}deg)`;
        const style = {
          transform: pos,
          maxWidth: L.chipW,
          height: L.chipH,
          fontSize: L.font,
          zIndex: flying ? 400 + chip.order : placed ? 5 : 100 + n - chip.order,
          ["--c" as string]: GROUP_COLORS[chip.g % GROUP_COLORS.length],
          ["--pop" as string]: `${chip.order * 22}ms`,
        };
        return [
          ...[1, 2, 3].map((t) => (
            <div
              key={`${chip.name}~${t}`}
              aria-hidden="true"
              className={`name-chip ghost t${t}${flying ? " flying" : ""}${placed ? " placed" : ""}`}
              style={{ ...style, zIndex: style.zIndex - t }}
            >
              {chip.name}
            </div>
          )),
          <div
            key={chip.name}
            className={`name-chip${placed ? " placed" : ""}${flying ? " flying" : ""}`}
            style={style}
          >
            {chip.name}
          </div>,
        ];
      })}
    </Stage>
  );
}
