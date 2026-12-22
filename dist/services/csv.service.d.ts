export declare const ANNOUNCEMENT_CSV_COLUMNS: readonly ["id", "title_fr", "title_ar", "slug", "type", "organization", "organization_ar", "organization_slug", "cityRegion", "cityRegion_slug", "sector", "sector_slug", "diplomaLevel", "contractType", "numberOfPositions", "publicationDate", "deadlineDate", "examDate", "description_fr", "description_ar", "requirements_fr", "requirements_ar", "howToApply_fr", "howToApply_ar", "officialLink", "source", "status", "featured", "tags"];
export type AnnouncementCsvColumn = (typeof ANNOUNCEMENT_CSV_COLUMNS)[number];
export type AnnouncementCsvRow = Record<AnnouncementCsvColumn, string>;
export declare function toCsv(rows: Record<string, unknown>[], columns: readonly string[]): string;
export declare function parseCsv(content: string): Record<string, string>[];
export declare function announcementToCsvRow(doc: any): AnnouncementCsvRow;
