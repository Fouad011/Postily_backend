import { Router } from 'express';
import { generateSitemapXml, generateNewsSitemapXml, generateRssXml, generateRobotsTxt, generateAdsTxt, } from '../services/seo.service.js';
const router = Router();
router.get('/sitemap.xml', async (_req, res, next) => {
    try {
        const xml = await generateSitemapXml();
        res.header('Content-Type', 'application/xml; charset=utf-8').send(xml);
    }
    catch (err) {
        next(err);
    }
});
router.get('/news-sitemap.xml', async (_req, res, next) => {
    try {
        const xml = await generateNewsSitemapXml();
        res.header('Content-Type', 'application/xml; charset=utf-8').send(xml);
    }
    catch (err) {
        next(err);
    }
});
router.get('/rss.xml', async (_req, res, next) => {
    try {
        const xml = await generateRssXml();
        res.header('Content-Type', 'application/rss+xml; charset=utf-8').send(xml);
    }
    catch (err) {
        next(err);
    }
});
router.get('/robots.txt', (_req, res) => {
    res.header('Content-Type', 'text/plain; charset=utf-8').send(generateRobotsTxt());
});
router.get('/ads.txt', (_req, res) => {
    res.header('Content-Type', 'text/plain; charset=utf-8').send(generateAdsTxt());
});
export default router;
