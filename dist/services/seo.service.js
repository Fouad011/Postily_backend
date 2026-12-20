import { Announcement, Article, Organization, Category, CityRegion } from '../models/index.js';
import { env } from '../config/env.js';
import { getAdsTxtPublisherId } from './adsense.service.js';
function escapeXml(value) {
    return String(value ?? '')
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}
export async function generateSitemapXml() {
    const base = env.SITE_URL.replace(/\/$/, '');
    const [announcements, articles, orgs, categories, regions] = await Promise.all([
        Announcement.find({ status: { $in: ['published', 'expired'] } })
            .select('slug type updatedAt')
            .sort({ updatedAt: -1 })
            .limit(5000)
            .lean(),
        Article.find({ status: 'published' }).select('slug updatedAt').sort({ updatedAt: -1 }).limit(1000).lean(),
        Organization.find().select('slug updatedAt').lean(),
        Category.find().select('slug updatedAt').lean(),
        CityRegion.find().select('slug updatedAt').lean(),
    ]);
    const staticPaths = [
        '/',
        '/annonces',
        '/concours',
        '/emploi',
        '/stages',
        '/resultats',
        '/organismes',
        '/articles',
        '/a-propos',
        '/contact',
        '/confidentialite',
        '/cookies',
    ];
    const urls = [];
    for (const p of staticPaths) {
        urls.push(`
  <url>
    <loc>${escapeXml(base + p)}</loc>
    <xhtml:link rel="alternate" hreflang="fr" href="${escapeXml(base + p)}?lang=fr" />
    <xhtml:link rel="alternate" hreflang="ar" href="${escapeXml(base + p)}?lang=ar" />
    <changefreq>daily</changefreq>
    <priority>${p === '/' ? '1.0' : '0.8'}</priority>
  </url>`);
    }
    for (const org of orgs) {
        urls.push(`
  <url>
    <loc>${escapeXml(`${base}/concours/${org.slug}`)}</loc>
    <lastmod>${new Date(org.updatedAt).toISOString()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`);
    }
    for (const reg of regions) {
        urls.push(`
  <url>
    <loc>${escapeXml(`${base}/emploi/${reg.slug}`)}</loc>
    <lastmod>${new Date(reg.updatedAt).toISOString()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`);
    }
    for (const cat of categories) {
        urls.push(`
  <url>
    <loc>${escapeXml(`${base}/emploi/${cat.slug}`)}</loc>
    <lastmod>${new Date(cat.updatedAt).toISOString()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.7</priority>
  </url>`);
    }
    for (const ann of announcements) {
        urls.push(`
  <url>
    <loc>${escapeXml(`${base}/annonce/${ann.slug}`)}</loc>
    <lastmod>${new Date(ann.updatedAt).toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`);
    }
    for (const art of articles) {
        urls.push(`
  <url>
    <loc>${escapeXml(`${base}/articles/${art.slug}`)}</loc>
    <lastmod>${new Date(art.updatedAt).toISOString()}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`);
    }
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}
</urlset>`;
}
export async function generateNewsSitemapXml() {
    const base = env.SITE_URL.replace(/\/$/, '');
    const since = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const recent = await Announcement.find({
        status: 'published',
        createdAt: { $gte: since },
    })
        .select('slug title publicationDate createdAt tags')
        .sort({ createdAt: -1 })
        .limit(500)
        .lean();
    const items = recent
        .map((item) => `
  <url>
    <loc>${escapeXml(`${base}/annonce/${item.slug}`)}</loc>
    <news:news>
      <news:publication>
        <news:name>Postily Maroc</news:name>
        <news:language>fr</news:language>
      </news:publication>
      <news:publication_date>${new Date(item.publicationDate || item.createdAt).toISOString()}</news:publication_date>
      <news:title>${escapeXml(item.title.fr)}</news:title>
    </news:news>
  </url>`)
        .join('');
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${items}
</urlset>`;
}
export async function generateRssXml() {
    const base = env.SITE_URL.replace(/\/$/, '');
    const latest = await Announcement.find({ status: 'published' })
        .select('slug title description publicationDate createdAt')
        .sort({ createdAt: -1 })
        .limit(30)
        .lean();
    const items = latest
        .map((item) => {
        const link = `${base}/annonce/${item.slug}`;
        const title = [item.title?.fr, item.title?.ar].filter(Boolean).join(' | ');
        const description = typeof item.description?.fr === 'string' ? item.description.fr : '';
        const plainDesc = description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
        const date = new Date(item.publicationDate || item.createdAt);
        const pubDate = Number.isNaN(date.getTime()) ? new Date() : date;
        return `
    <item>
      <title>${escapeXml(title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate.toUTCString()}</pubDate>
      <description>${escapeXml(plainDesc)}</description>
    </item>`;
    })
        .join('');
    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Postily.ma — Emploi et Concours au Maroc</title>
    <link>${escapeXml(base)}</link>
    <description>Offres d'emploi, concours de la fonction publique, stages et résultats au Maroc</description>
    <language>fr-MA</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(`${base}/rss.xml`)}" rel="self" type="application/rss+xml" />${items}
  </channel>
</rss>`;
}
export function generateRobotsTxt() {
    const base = env.SITE_URL.replace(/\/$/, '');
    return `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/admin/

Sitemap: ${base}/sitemap.xml
Sitemap: ${base}/news-sitemap.xml
`;
}
export function generateAdsTxt() {
    const pubId = getAdsTxtPublisherId();
    return `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`;
}
