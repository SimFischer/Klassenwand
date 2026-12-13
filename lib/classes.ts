"use client";
import type { GroupRules } from "@/lib/groups";

/** Klassenlisten für Gruppeneinteilung und Glücksrad – nur im localStorage dieses Browsers. */
export type ClassList = GroupRules & { id: string; name: string; text: string };
const KEY = "klassenwand-klassen";

export function newClass(name = "Meine Klasse"): ClassList {
  return {
    id: Math.random().toString(36).slice(2, 10),
    name,
    text: "",
    apart: [],
    together: [],
    strength: {},
  };
}

export function loadClasses(): { list: ClassList[]; active: string } {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || "null");
    if (data && Array.isArray(data.list) && data.list.length)
      return {
        list: data.list.map((c: Partial<ClassList>) => ({
          ...newClass(),
          ...c,
        })),
        active: String(data.active || data.list[0].id),
      };
  } catch {}
  const first = newClass();
  return { list: [first], active: first.id };
}

export function saveClasses(list: ClassList[], active: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ list, active }));
  } catch {}
}
