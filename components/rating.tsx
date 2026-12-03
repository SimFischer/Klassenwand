"use client";
import { useState } from "react";
import type { RatingResult, RatingView } from "@/lib/types";
import type { Action } from "@/lib/validation";
import { shrink } from "./quiz-editor";

export type DraftItem = { text: string; image?: string };
type Send = (action: Action) => Promise<boolean>;
const fmt = (n: number) =>
  n.toLocaleString("de-DE", { maximumFractionDigits: 1 });

/** Einträge für die Bewertung anlegen: Text, Bild oder beides. */
export function RatingEditor({
  items,
  onChange,
}: {
  items: DraftItem[];
  onChange: (items: DraftItem[]) => void;
}) {
  const [error, setError] = useState("");
  const set = (n: number, change: Partial<DraftItem>) =>
    onChange(items.map((it, i) => (i === n ? { ...it, ...change } : it)));
  return (
    <div className="rating-editor">
      {items.map((it, n) => (
        <div key={n} className="rating-editor-item">
          <b>{n + 1}</b>
          <input
            aria-label={`Eintrag ${n + 1}`}
            value={it.text}
            maxLength={200}
            placeholder={
              it.image ? "Bildunterschrift (optional)" : "Text oder Aussage"
            }
            onChange={(e) => set(n, { text: e.target.value })}
          />
          {it.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={it.image}
              alt=""
              onClick={() => set(n, { image: undefined })}
              title="Bild entfernen"
            />
          ) : (
            <label className="image-pick" title="Bild hinzufügen">
              🖼
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  setError("");
                  try {
                    set(n, { image: await shrink(file) });
                  } catch {
                    setError("Dieses Bild konnte nicht gelesen werden.");
                  }
                }}
              />
            </label>
          )}
          {items.length > 1 && (
            <button
              type="button"
              className="subtle"
              aria-label={`Eintrag ${n + 1} entfernen`}
              onClick={() => onChange(items.filter((_, i) => i !== n))}
            >
              ×
            </button>
          )}
        </div>
      ))}
      {error && <p className="error">{error}</p>}
      {items.length < 30 && (
        <button
          type="button"
          onClick={() => onChange([...items, { text: "" }])}
        >
          + Eintrag hinzufügen
        </button>
      )}
      <p className="hint">Bild entfernen: auf das Vorschaubild klicken.</p>
    </div>
  );
}

function Item({ item, n }: { item: RatingView["items"][number]; n: number }) {
  return (
    <div className="rating-item">
      {item.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="quiz-image"
          src={item.image}
          alt={item.text || `Bild ${n + 1}`}
        />
      )}
      {item.text && <h2 className="quiz-question">{item.text}</h2>}
    </div>
  );
}

function Result({ r }: { r: RatingResult }) {
  const max = Math.max(...r.dist, 1);
  return (
    <div className="rating-result">
      <p className="rating-avg">
        Ø <b>{r.n ? fmt(r.avg) : "–"}</b>{" "}
        <small>
          ({r.n} {r.n === 1 ? "Bewertung" : "Bewertungen"})
        </small>
      </p>
      <div className="rating-dist" aria-hidden="true">
        {r.dist.map((c, i) => (
          <div key={i}>
            <i style={{ height: `${(c / max) * 100}%` }} />
            <span>{i + 1}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RatingStage({
  view,
  busy,
  send,
}: {
  view: RatingView;
  busy: boolean;
  send: Send;
}) {
  const [overview, setOverview] = useState(false);
  const item = view.items[view.current];
  const count = view.items.length;
  const go = (index: number) => void send({ action: "rate-go", index });
  if (overview)
    return (
      <div className="quiz-stage">
        <p className="eyebrow">ÜBERSICHT · NACH DURCHSCHNITT</p>
        <ol className="quiz-leaderboard rating-overview">
          {view.items
            .map((it, i) => ({ ...it, i }))
            .filter((it) => it.result?.n)
            .sort((a, b) => b.result!.avg - a.result!.avg)
            .map((it) => (
              <li key={it.i}>
                {it.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.image} alt="" />
                )}
                <span className="name">{it.text || `Eintrag ${it.i + 1}`}</span>
                <b>Ø {fmt(it.result!.avg)}</b>
              </li>
            ))}
        </ol>
        <button className="no-print" onClick={() => setOverview(false)}>
          ← Zurück zum Eintrag
        </button>
      </div>
    );
  return (
    <div className="quiz-stage">
      <p className="eyebrow">
        EINTRAG {view.current + 1} / {count}
      </p>
      {item && <Item item={item} n={view.current} />}
      {item?.result && <Result r={item.result} />}
      <div className="quiz-controls no-print rating-nav">
        <button
          disabled={busy || view.current === 0}
          onClick={() => go(view.current - 1)}
        >
          ← Zurück
        </button>
        {view.current + 1 < count ? (
          <button
            className="primary"
            disabled={busy}
            onClick={() => go(view.current + 1)}
          >
            Nächster Eintrag →
          </button>
        ) : null}
        <button onClick={() => setOverview(true)}>Übersicht</button>
      </div>
    </div>
  );
}

export function RatingVote({
  view,
  paused,
  busy,
  send,
}: {
  view: RatingView;
  paused: boolean;
  busy: boolean;
  send: Send;
}) {
  const item = view.items[view.current];
  const own = view.own[view.current];
  if (!item) return null;
  return (
    <div className="rating-vote">
      <Item item={item} n={view.current} />
      <div
        className="rating-scale"
        role="group"
        aria-label="Bewertung von 1 bis 10"
      >
        {Array.from({ length: 10 }, (_, i) => i + 1).map((v) => (
          <button
            key={v}
            aria-pressed={own === v}
            disabled={busy || paused}
            onClick={() => void send({ action: "rate", score: v })}
          >
            {v}
          </button>
        ))}
      </div>
      <p className="hint rating-legend">
        <span>1 = gar nicht</span>
        <span>10 = voll und ganz</span>
      </p>
      <p className="hint">
        {paused
          ? "Die Bewertung ist gerade geschlossen."
          : own
            ? `Deine Bewertung: ${own}. Du kannst sie noch ändern.`
            : "Tippe eine Zahl an."}
      </p>
      {item.result && <Result r={item.result} />}
    </div>
  );
}
