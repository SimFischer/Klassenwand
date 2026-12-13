import { describe, expect, it } from "vitest";
import {
  groupSizes,
  groupsForSize,
  makeGroups,
  parseNames,
} from "@/lib/groups";

const names =
  "Anna Ben Cem Dilara Emil Frida Hamza Ida Jonas Lea Mila Paula Tom Yara Zoe".split(
    " ",
  );
const noRules = { apart: [], together: [], strength: {} };
const groupOf = (groups: string[][], name: string) =>
  groups.findIndex((g) => g.includes(name));

describe("Gruppeneinteilung", () => {
  it("liest Namen ohne Leerzeilen und Dubletten", () => {
    expect(parseNames(" Anna \n\nBen\nanna\n  Cem  Ö ")).toEqual([
      "Anna",
      "Ben",
      "Cem Ö",
    ]);
  });

  it("verteilt Größen ausgeglichen", () => {
    expect(groupSizes(15, 4)).toEqual([4, 4, 4, 3]);
    expect(groupSizes(3, 5)).toEqual([1, 1, 1]);
    expect(groupsForSize(26, 4)).toBe(7);
  });

  it("teilt alle genau einmal ein", () => {
    const { groups } = makeGroups(names, 3, noRules);
    expect(groups.flat().sort()).toEqual([...names].sort());
    expect(groups.map((g) => g.length)).toEqual([5, 5, 5]);
  });

  it("hält Trennungs- und Zusammen-Regeln ein", () => {
    const rules = {
      apart: [
        ["Ben", "Tom"],
        ["Cem", "Emil"],
        ["Anna", "Ben"],
      ] as [string, string][],
      together: [
        ["Frida", "Zoe"],
        ["Ida", "Paula"],
      ] as [string, string][],
      strength: {},
    };
    for (let run = 0; run < 30; run++) {
      const { groups, broken } = makeGroups(names, 3, rules);
      expect(broken).toBe(0);
      expect(groupOf(groups, "Ben")).not.toBe(groupOf(groups, "Tom"));
      expect(groupOf(groups, "Cem")).not.toBe(groupOf(groups, "Emil"));
      expect(groupOf(groups, "Frida")).toBe(groupOf(groups, "Zoe"));
      expect(groupOf(groups, "Ida")).toBe(groupOf(groups, "Paula"));
    }
  });

  it("gleicht Stärken aus", () => {
    const strength: Record<string, number> = {};
    names.forEach((n, i) => (strength[n] = i < 3 ? 5 : i < 6 ? 1 : 3));
    for (let run = 0; run < 20; run++) {
      const { groups } = makeGroups(names, 3, {
        apart: [],
        together: [],
        strength,
      });
      for (const g of groups) {
        expect(g.filter((n) => strength[n] === 5)).toHaveLength(1);
        expect(g.filter((n) => strength[n] === 1)).toHaveLength(1);
      }
    }
  });

  it("meldet unerfüllbare Regeln statt abzustürzen", () => {
    const together = names
      .slice(0, 7)
      .map((n, i) => [n, names[i + 1]] as [string, string]);
    const { groups, broken } = makeGroups(names, 3, {
      apart: [],
      together,
      strength: {},
    });
    expect(groups.flat()).toHaveLength(15);
    expect(broken).toBeGreaterThan(0);
  });

  it("bleibt zufällig", () => {
    const seen = new Set<string>();
    for (let run = 0; run < 20; run++)
      seen.add(
        JSON.stringify(
          makeGroups(names, 3, noRules).groups.map((g) => [...g].sort()),
        ),
      );
    expect(seen.size).toBeGreaterThan(15);
  });
});
