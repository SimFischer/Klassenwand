import { describe, expect, it } from "vitest";
import { applyAction, snapshot } from "../lib/activity";
import { fixture } from "./fixtures";

function rating() {
  const a = fixture("u");
  a.data.showCloud = false;
  a.data.rating = {
    items: [
      { id: "i1", text: "Ist das Kunst?", image: true },
      { id: "i2", text: "Hausaufgaben sind sinnvoll." },
    ],
    current: 0,
    scores: {},
  };
  return a;
}

describe("Umfrage: Bewertung 1–10", () => {
  it("bewertet nacheinander und zeigt Durchschnitt und Verteilung", () => {
    const a = rating();
    applyAction(a, { action: "rate", score: 8 }, false, "p1");
    applyAction(a, { action: "rate", score: 3 }, false, "p2");
    applyAction(a, { action: "rate", score: 10 }, false, "p2"); // ändern erlaubt
    let student = snapshot(a, false, "p1").data.rating!;
    expect(student.items).toHaveLength(1); // spätere Einträge verborgen
    expect(student.items[0].result).toBeUndefined();
    expect(student.items[0].image).toBe("/api/u/test/image/0");
    expect(student.own).toEqual([8, null]);
    const host = snapshot(a, true, "host").data;
    expect(host.total).toBe(2);
    expect(host.rating!.items[0].result).toMatchObject({ n: 2, avg: 9 });
    expect(host.rating!.items[0].result!.dist[7]).toBe(1);
    applyAction(a, { action: "rate-go", index: 1 }, true, "host");
    applyAction(a, { action: "rate", score: 2 }, false, "p1");
    applyAction(a, { action: "settings", showCloud: true }, true, "host");
    student = snapshot(a, false, "p1").data.rating!;
    expect(student.items).toHaveLength(2);
    expect(student.items[1].result).toMatchObject({ n: 1, avg: 2 });
    expect(JSON.stringify(snapshot(a, true, "host"))).not.toMatch(/"p1"|"p2"/);
  });
  it("prüft Rechte, Pause und Zurücksetzen", () => {
    const a = rating();
    expect(() =>
      applyAction(a, { action: "rate-go", index: 1 }, false, "p1"),
    ).toThrow();
    expect(() =>
      applyAction(a, { action: "rate", score: 5 }, true, "host"),
    ).toThrow();
    expect(() =>
      applyAction(a, { action: "rate-go", index: 5 }, true, "host"),
    ).toThrow();
    applyAction(a, { action: "rate", score: 5 }, false, "p1");
    applyAction(a, { action: "settings", paused: true }, true, "host");
    expect(() =>
      applyAction(a, { action: "rate", score: 6 }, false, "p1"),
    ).toThrow("geschlossen");
    applyAction(a, { action: "reset" }, true, "host");
    expect(snapshot(a, true, "host").data.total).toBe(0);
  });
});
