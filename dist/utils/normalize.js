export function stripParentheses(value) {
    return String(value || "")
        .replace(/\s*\([^)]*\)/g, "")
        .trim();
}
export function normalizeLocalized(value) {
    if (!value)
        return value;
    return {
        ...value,
        fr: stripParentheses(value.fr),
        ar: stripParentheses(value.ar),
    };
}
export function normalizeSelectItem(item) {
    const out = { ...item };
    for (const key of ["name", "cityName", "regionName"]) {
        const value = out[key];
        if (value && typeof value === "object" && !Array.isArray(value)) {
            out[key] = normalizeLocalized(value);
        }
    }
    return out;
}
export function normalizeAnnouncementRefs(doc) {
    const out = { ...doc };
    for (const key of ["organization", "cityRegion", "sector", "category"]) {
        const value = out[key];
        if (value && typeof value === "object" && !Array.isArray(value)) {
            out[key] = normalizeSelectItem(value);
        }
    }
    return out;
}
export const DIPLOMA_LEVELS = [
    { value: "none", label: { fr: "Non précisé", ar: "غير محدد" } },
    { value: "bac", label: { fr: "Baccalauréat", ar: "البكالوريا" } },
    { value: "bac2", label: { fr: "Bac+2", ar: "البكالوريا + سنتين" } },
    { value: "bac3", label: { fr: "Bac+3", ar: "البكالوريا + 3 سنوات" } },
    { value: "bac5", label: { fr: "Bac+5", ar: "البكالوريا + 5 سنوات" } },
    { value: "doctorat", label: { fr: "Doctorat", ar: "الدكتوراه" } },
];
