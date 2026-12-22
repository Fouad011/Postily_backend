---
name: offer-to-seed-csv
description: Converts raw offer announcements (stage, PFE, emploi, concours) from pasted text, TSV, or .xlsx into the exact CSV format consumed by src/scripts/import-csv.ts and seeds MongoDB for the Postily server; Use ONLY when the user supplies offer data and asks for CSV, seed data, or MongoDB import for Postily.
---

# Offer to Seed CSV

## Goal
Turn one or more raw offer announcements into the exact 29-column CSV consumed by `src/scripts/import-csv.ts`, then (when asked) back up DB, import, and verify.

## Inputs
- Pasted text/table/TSV: parse columns directly.
- `.xlsx`: read with Python (`openpyxl`). Example: load workbook, read header row, iterate rows into JSON, then map to CSV rows.

## Output
- Write CSV to `seed-csv/<descriptive-name>.csv` (one file can contain multiple rows). Create `seed-csv/` if missing.
- Encode UTF-8 with BOM (`\uFEFF`), CRLF line endings, RFC 4180 quoting. Escape quotes by doubling (`"` -> `""`).
- Report file path, row count, and extracted key fields (org/city/deadline/link) per row.

## Hard Rules
- Never invent facts, dates, or URLs. Missing value -> empty string (or `Non précisé dans l'annonce` / `غير محدد في الإعلان` inside description/requirements text only when needed for clarity).
- `officialLink`: only an explicit URL from source. Email-only contact goes in `howToApply_*`; leave `officialLink` empty.
- Strip parentheses from `organization`, `organization_ar` (if any label noise), and `cityRegion`. `Casablanca (Casablanca-Settat)` -> `Casablanca`. `Walit Services (client non précisé)` -> `Walit Services`.
- No source numbering (`1.1`, `6.2`) in `title_fr/title_ar/slug` or description headings.
- Internship titles: use `Stage PFE de ...` / `تدريب PFE في مجال ...` only when source states PFE; otherwise `Stage de ...` / `تدريب في مجال ...`.
- Faithful Arabic translation when source is French; preserve names, dates, numbers, locations, tech terms.
- `organization_ar` is required when source is French; reuse Arabic name already in source when present, else provide a faithful Arabic name.
- Do not run DB-changing commands unless user asked to seed/import. When seeding: backup first, then import, then verify.

## CSV format (exact)
Header/order (29):
```csv
id,title_fr,title_ar,slug,type,organization,organization_ar,organization_slug,cityRegion,cityRegion_slug,sector,sector_slug,diplomaLevel,contractType,numberOfPositions,publicationDate,deadlineDate,examDate,description_fr,description_ar,requirements_fr,requirements_ar,howToApply_fr,howToApply_ar,officialLink,source,status,featured,tags
```

## Field mapping
- `id`: empty for new row; 24-hex Mongo id only for intentional update.
- `title_fr` / `title_ar`: clean short titles (no numbering). Internship: `Stage PFE de ...` / `تدريب PFE في مجال ...` only when PFE stated; else `Stage de ...` / `تدريب في مجال ...`.
- `slug`: lowercase hyphenated, no numbering; importer dedupes by `id`/`officialLink`/`slug` and updates existing slug when provided.
- `type`: `job|concours|internship|result|guide`. `stage`/`PFE` -> `internship`. Default `concours`.
- `organization` / `organization_ar`: clean names (no parentheses). Keep `organization_slug` empty unless certain; importer resolves/creates org and updates `name.ar` via `organization_ar`.
- `cityRegion`: city only, no parentheses. Keep `cityRegion_slug` empty unless certain.
- `sector` / `sector_slug`: closest existing category (prefer slug when known). Do not invent category. Common: `IT / Cybersécurité` (`it-cybersecurite`), `Finance, Banque & Audit` (`finance-banque`), `Cybersécurité / Sécurité réseau` (`cybersecurite-securite-reseau`), `Agriculture` (use existing slug).
- `diplomaLevel`: `none|bac|bac2|bac3|bac5|doctorat`. `ingénieur/Master/Bac+5` -> `bac5`, `Licence/Bac+3` -> `bac3`, `BTS/DUT/Bac+2` -> `bac2`.
- `contractType`: `cdi|cdd|anapec|stage|freelance|fonction_publique|other`. `stage/PFE` -> `stage`.
- `numberOfPositions`: digits only (`20 sujets` -> `20`). Default `1`.
- `publicationDate` / `deadlineDate` / `examDate`: ISO UTC. Morocco local UTC+1: `23 Dec 2026 23:59 local` -> `2026-12-23T22:59:00.000Z`. Leave empty if unknown.
- `description_fr` / `description_ar`: HTML, exactly 6 `<h3>` sections numbered 1-6, 200-300 words per language, no `<h2>`, no duplicate `Conditions d'accès & Profil` / `Modalités de candidature`.
  1. `Description de l'annonce ...` / `وصف الإعلان ...`
  2. `Présentation de l’opportunité` / `تقديم الفرصة`
  3. `Missions principales` / `المهام الرئيسية`
  4. `Profil recherché` / `الملف المطلوب`
  5. `Informations pratiques` / `معلومات عملية`
  6. `Conseils aux candidats` / `نصائح للمترشحين`
- `requirements_*`: diploma/profile/duration/skills/conditions from source.
- `howToApply_*`: real application instruction (portal link text or email). No fabricated link.
- `officialLink`: explicit URL only; else empty.
- `source`: `csv-import` unless specified.
- `status`: `published|draft|expired` (default `published`; `expired` if deadline past).
- `featured`: `true` only when explicitly featured/à la une, else `false`.
- `tags`: `|`-separated keywords (e.g. `PFE|Stage|Casablanca|SUEZ|Cybersecurite|Maroc`).

## Workflow
1. Extract every fact (source may be text/TSV/.xlsx). For `.xlsx` use `openpyxl` and normalize messy text/encodings.
2. Normalize labels: strip parentheses from org/city, clean contact fields, keep email in `howToApply_*` (not `officialLink`) unless source gives a URL.
3. Resolve enums/slugs/sector refs against existing project values when possible; set `organization_ar`.
4. Build FR/AR HTML descriptions (6 required `<h3>` sections, 200-300 words each). No invented facts.
5. Validate before write: 29 headers in order, row count, FR/AR word counts 200-300, valid enums, parseable ISO dates, no parentheses in org/city, `organization_ar` present, no invented URL, slug/title rules.
6. Write `seed-csv/<name>.csv` (BOM + CRLF). Report path + row count + per-row key fields.
7. If user asked to seed/import:
   - Backup: `npx tsx src/scripts/backup-db.ts`
   - Import: `npx tsx src/scripts/import-csv.ts seed-csv/<name>.csv`
   - Verify with a small mongoose/tsx query by slug (title/type/status/deadline/link/org fr/ar). Fix via re-import (CSV) or targeted script only when needed.

## Project-specific notes
- `src/scripts/import-csv.ts`: dedup/update by `id`, then `officialLink`, then `slug`; updates `organization_ar`; creates missing org; resolves city/category by slug/name with fallbacks.
- `src/services/csv.service.ts` and API expect the 29-column schema including `organization_ar`.
- API normalizes parentheses in select labels, but source data should still be stored clean.
- `SITE_URL=https://postily.ma`; offer URLs `/annonce/<slug>`.

## Example
PFE SUEZ Casablanca (from .xlsx, 3 rows seeded 2026-12-22): `type=internship`, `cityRegion=Casablanca` (slug `casablanca`), `sector=IT / Cybersécurité` (`it-cybersecurite`), `diplomaLevel=bac5`, `contractType=stage`, `officialLink` = explicit LinkedIn URL, `deadlineDate` empty when absent. BCP spontaneous PFE: `cityRegion=Maroc` (`maroc`), sector `Finance, Banque & Audit`. SQORUS (not PFE-stated): titles `Stage de ...` / `تدريب في مجال ...`, `officialLink` empty, email in `howToApply_*`.
