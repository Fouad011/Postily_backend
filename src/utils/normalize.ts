type AnyRecord = Record<string, any>;
type Localized = { fr?: string; ar?: string };

export function stripParentheses(value: string | undefined | null): string {
  return String(value || "")
    .replace(/\s*\([^)]*\)/g, "")
    .trim();
}

export function normalizeLocalized(value: Localized | undefined | null): Localized | undefined | null {
  if (!value) return value;
  return {
    ...value,
    fr: stripParentheses(value.fr),
    ar: stripParentheses(value.ar),
  };
}

export function normalizeSelectItem<T extends AnyRecord>(item: T): T {
  const out: AnyRecord = { ...item };
  for (const key of ["name", "cityName", "regionName"] as const) {
    const value = out[key];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      out[key] = normalizeLocalized(value as Localized);
    }
  }
  return out as T;
}

export function normalizeAnnouncementRefs<T extends AnyRecord>(doc: T): T {
  const out: AnyRecord = { ...doc };
  for (const key of ["organization", "cityRegion", "sector", "category"] as const) {
    const value = out[key];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      out[key] = normalizeSelectItem(value as AnyRecord);
    }
  }
  return out as T;
}

export const DIPLOMA_LEVELS = [
  { value: "none", label: { fr: "Non précisé", ar: "غير محدد" } },
  { value: "bac", label: { fr: "Baccalauréat", ar: "البكالوريا" } },
  { value: "bac2", label: { fr: "Bac+2", ar: "البكالوريا + سنتين" } },
  { value: "bac3", label: { fr: "Bac+3", ar: "البكالوريا + 3 سنوات" } },
  { value: "bac5", label: { fr: "Bac+5", ar: "البكالوريا + 5 سنوات" } },
  { value: "doctorat", label: { fr: "Doctorat", ar: "الدكتوراه" } },
] as const;
