export const ANNOUNCEMENT_CSV_COLUMNS = [
    'id',
    'title_fr',
    'title_ar',
    'slug',
    'type',
    'organization',
    'organization_ar',
    'organization_slug',
    'cityRegion',
    'cityRegion_slug',
    'sector',
    'sector_slug',
    'diplomaLevel',
    'contractType',
    'numberOfPositions',
    'publicationDate',
    'deadlineDate',
    'examDate',
    'description_fr',
    'description_ar',
    'requirements_fr',
    'requirements_ar',
    'howToApply_fr',
    'howToApply_ar',
    'officialLink',
    'source',
    'status',
    'featured',
    'tags',
];
function escapeCsv(value) {
    if (value === null || value === undefined)
        return '';
    const str = String(value);
    if (/[",\n\r]/.test(str) || str.startsWith(' ') || str.endsWith(' ')) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}
export function toCsv(rows, columns) {
    const header = columns.map(escapeCsv).join(',');
    const lines = rows.map((row) => columns.map((col) => escapeCsv(row[col])).join(','));
    // UTF-8 BOM for Excel compatibility
    return '\uFEFF' + [header, ...lines].join('\r\n') + '\r\n';
}
export function parseCsv(content) {
    // Strip BOM
    const input = content.replace(/^\uFEFF/, '');
    const rows = [];
    let current = [];
    let field = '';
    let inQuotes = false;
    for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (inQuotes) {
            if (ch === '"') {
                if (input[i + 1] === '"') {
                    field += '"';
                    i++;
                }
                else {
                    inQuotes = false;
                }
            }
            else {
                field += ch;
            }
        }
        else {
            if (ch === '"') {
                inQuotes = true;
            }
            else if (ch === ',') {
                current.push(field);
                field = '';
            }
            else if (ch === '\n' || ch === '\r') {
                if (ch === '\r' && input[i + 1] === '\n')
                    i++;
                current.push(field);
                field = '';
                // Skip completely empty trailing line
                if (current.length > 1 || (current.length === 1 && current[0] !== '')) {
                    rows.push(current);
                }
                current = [];
            }
            else {
                field += ch;
            }
        }
    }
    // Last field
    if (field.length > 0 || current.length > 0) {
        current.push(field);
        if (current.length > 1 || (current.length === 1 && current[0] !== '')) {
            rows.push(current);
        }
    }
    if (rows.length === 0)
        return [];
    const headers = rows[0].map((h) => h.trim());
    return rows.slice(1).map((cols) => {
        const obj = {};
        headers.forEach((h, idx) => {
            obj[h] = (cols[idx] ?? '').trim();
        });
        return obj;
    });
}
function formatDate(value) {
    if (!value)
        return '';
    const d = value instanceof Date ? value : new Date(String(value));
    if (Number.isNaN(d.getTime()))
        return '';
    return d.toISOString();
}
function refName(ref) {
    const r = ref;
    if (!r || typeof r !== 'object')
        return '';
    if (r.name && typeof r.name === 'object')
        return String(r.name.fr || r.name.ar || '');
    if (r.cityName && typeof r.cityName === 'object')
        return String(r.cityName.fr || '');
    return '';
}
function refNameAr(ref) {
    const r = ref;
    if (!r || typeof r !== 'object')
        return '';
    if (r.name && typeof r.name === 'object')
        return String(r.name.ar || r.name.fr || '');
    if (r.cityName && typeof r.cityName === 'object')
        return String(r.cityName.fr || '');
    return '';
}
function refSlug(ref) {
    const r = ref;
    if (!r || typeof r !== 'object')
        return '';
    return String(r.slug || '');
}
export function announcementToCsvRow(doc) {
    return {
        id: String(doc._id || ''),
        title_fr: doc.title?.fr || '',
        title_ar: doc.title?.ar || '',
        slug: doc.slug || '',
        type: doc.type || '',
        organization: refName(doc.organization),
        organization_ar: refNameAr(doc.organization),
        organization_slug: refSlug(doc.organization),
        cityRegion: refName(doc.cityRegion),
        cityRegion_slug: refSlug(doc.cityRegion),
        sector: refName(doc.sector),
        sector_slug: refSlug(doc.sector),
        diplomaLevel: doc.diplomaLevel || '',
        contractType: doc.contractType || '',
        numberOfPositions: doc.numberOfPositions != null ? String(doc.numberOfPositions) : '',
        publicationDate: formatDate(doc.publicationDate),
        deadlineDate: formatDate(doc.deadlineDate),
        examDate: formatDate(doc.examDate),
        description_fr: doc.description?.fr || '',
        description_ar: doc.description?.ar || '',
        requirements_fr: doc.requirements?.fr || '',
        requirements_ar: doc.requirements?.ar || '',
        howToApply_fr: doc.howToApply?.fr || '',
        howToApply_ar: doc.howToApply?.ar || '',
        officialLink: doc.officialLink || '',
        source: doc.source || '',
        status: doc.status || '',
        featured: doc.featured ? 'true' : 'false',
        tags: Array.isArray(doc.tags) ? doc.tags.join('|') : '',
    };
}
