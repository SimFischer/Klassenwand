/**
 * Gruppeneinteilung mit „geheimen“ Regeln der Lehrkraft.
 * Sichtbar ist nur eine zufällige Verteilung; im Hintergrund werden
 * Trennungs- und Zusammen-Regeln sowie Leistungsstärken (1–5) ausgeglichen.
 * Alles läuft im Browser, nichts wird an den Server geschickt.
 */
export type Pair = [string, string];
export type GroupRules = {
  apart: Pair[];
  together: Pair[];
  /** Stärke 1–5 je Name; fehlend oder 0 = nicht bewertet. */
  strength: Record<string, number>;
};
export type GroupResult = {
  groups: string[][];
  /** Anzahl Regeln, die sich nicht erfüllen ließen. */
  broken: number;
};
export type Random = () => number;

/** Gleichverteilte Zufallszahl in [0, 1) aus crypto.getRandomValues. */
export const cryptoRandom: Random = () => {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 0x100000000;
};

export function parseNames(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split("\n")) {
    const name = raw.trim().replace(/\s+/g, " ").slice(0, 40);
    if (name && !seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      out.push(name);
    }
  }
  return out;
}

/** Ausgeglichene Gruppengrößen (Unterschied höchstens 1). */
export function groupSizes(n: number, k: number): number[] {
  k = Math.max(1, Math.min(k, n || 1));
  return Array.from(
    { length: k },
    (_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0),
  );
}

/** Gruppenanzahl aus gewünschter Gruppengröße (Reste werden verteilt). */
export function groupsForSize(n: number, size: number): number {
  return Math.max(1, Math.round(n / Math.max(1, size)));
}

function shuffle<T>(items: T[], rnd: Random): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function makeGroups(
  names: string[],
  k: number,
  rules: GroupRules,
  rnd: Random = cryptoRandom,
): GroupResult {
  const n = names.length;
  if (!n) return { groups: [], broken: 0 };
  const sizes = groupSizes(n, k);
  k = sizes.length;
  const index = new Map(names.map((name, i) => [name, i]));
  const pairs = (list: Pair[]) =>
    list
      .map(([a, b]) => [index.get(a), index.get(b)])
      .filter(
        (p): p is [number, number] =>
          p[0] !== undefined && p[1] !== undefined && p[0] !== p[1],
      );
  const apart = pairs(rules.apart),
    together = pairs(rules.together);
  const s = names.map((name) => {
    const v = Number(rules.strength[name]);
    return v >= 1 && v <= 5 ? v : 0;
  });
  const rated = s.filter(Boolean);
  const mean = rated.length
    ? rated.reduce((a, b) => a + b, 0) / rated.length
    : 0;
  const strongShare = rated.filter((v) => v >= 4).length / n,
    weakShare = rated.filter((v) => v <= 2).length / n;

  const HARD = 1000;
  const violations = (g: number[]) =>
    apart.filter(([a, b]) => g[a] === g[b]).length +
    together.filter(([a, b]) => g[a] !== g[b]).length;
  const cost = (g: number[]) => {
    let c = HARD * violations(g);
    if (rated.length) {
      const dev = new Array(k).fill(0),
        strong = new Array(k).fill(0),
        weak = new Array(k).fill(0);
      for (let i = 0; i < n; i++) {
        if (!s[i]) continue;
        dev[g[i]] += s[i] - mean;
        if (s[i] >= 4) strong[g[i]]++;
        if (s[i] <= 2) weak[g[i]]++;
      }
      for (let j = 0; j < k; j++) {
        c += dev[j] * dev[j];
        c += 2 * (strong[j] - strongShare * sizes[j]) ** 2;
        c += 2 * (weak[j] - weakShare * sizes[j]) ** 2;
      }
    }
    return c;
  };

  let best: number[] = [],
    bestCost = Infinity;
  const restarts = apart.length || together.length || rated.length ? 24 : 1;
  for (let r = 0; r < restarts && bestCost > 0; r++) {
    // Zufällige Startverteilung; welche Gruppe größer ist, entscheidet der Zufall.
    const order = shuffle(
        names.map((_, i) => i),
        rnd,
      ),
      slots = shuffle(
        sizes.flatMap((size, j) => new Array(size).fill(j)),
        rnd,
      );
    const g = new Array<number>(n);
    order.forEach((person, i) => (g[person] = slots[i]));
    let c = cost(g);
    if (restarts > 1)
      for (let it = 0; it < 2500 && c > 0; it++) {
        const a = Math.floor(rnd() * n),
          b = Math.floor(rnd() * n);
        if (g[a] === g[b]) continue;
        [g[a], g[b]] = [g[b], g[a]];
        const next = cost(g);
        if (next <= c) c = next;
        else [g[a], g[b]] = [g[b], g[a]];
      }
    if (c < bestCost) {
      bestCost = c;
      best = g.slice();
    }
  }
  const groups: string[][] = Array.from({ length: k }, () => []);
  // Reihenfolge innerhalb der Gruppen zufällig – sie verrät nichts über die Regeln.
  for (const i of shuffle(
    names.map((_, i) => i),
    rnd,
  ))
    groups[best[i]].push(names[i]);
  return { groups, broken: violations(best) };
}
