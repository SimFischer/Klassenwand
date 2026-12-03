import type { ActivityData, RatingState, RatingView } from "../types";
import type { Action } from "../validation";
import { demand } from "../errors";

/** Bewertung 1–10: Die Lehrkraft blendet Einträge nacheinander ein, Schüler bewerten den aktuellen. */
export function ratingAction(
  d: ActivityData,
  a: Action,
  host: boolean,
  participant: string,
) {
  const r = d.rating!;
  if (a.action === "rate") {
    demand(!host, 403, "Die Lehrkraft bewertet nicht mit.");
    demand(!d.paused, 409, "Die Bewertung ist gerade geschlossen.");
    const item = r.items[r.current];
    r.scores[participant] = { ...r.scores[participant], [item.id]: a.score };
    return;
  }
  demand(host, 403, "Nur die Lehrkraft darf die Bewertung steuern.");
  if (a.action === "rate-go") {
    demand(a.index < r.items.length, 400, "Diesen Eintrag gibt es nicht.");
    r.current = a.index;
    return;
  }
  if (a.action === "reset") {
    r.scores = {};
    r.current = 0;
    return;
  }
  demand(false, 400, "Aktion passt nicht zur Bewertung.");
}

export function ratingView(
  r: RatingState,
  host: boolean,
  showResults: boolean,
  participant: string,
  activityId: string,
): RatingView {
  const all = Object.values(r.scores);
  return {
    current: r.current,
    // Spätere Einträge bleiben verborgen, bis die Lehrkraft sie einblendet.
    items: r.items
      .slice(0, host ? r.items.length : r.current + 1)
      .map((item, i) => {
        const values = all
          .map((s) => s[item.id])
          .filter((v): v is number => v !== undefined);
        const dist = Array.from(
          { length: 10 },
          (_, k) => values.filter((v) => v === k + 1).length,
        );
        return {
          text: item.text,
          image: item.image ? `/api/u/${activityId}/image/${i}` : undefined,
          result: showResults
            ? {
                n: values.length,
                avg: values.length
                  ? values.reduce((x, y) => x + y, 0) / values.length
                  : 0,
                dist,
              }
            : undefined,
        };
      }),
    own: r.items.map((item) => r.scores[participant]?.[item.id] ?? null),
  };
}
