import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Ad } from '../models/Ad.js';
const dayMs = 24 * 60 * 60 * 1000;
const campaigns = [
    {
        key: 'nativebanner-1',
        title: 'Adsterra — NativeBanner',
        slotId: 'in-feed',
        priority: 10,
        code: `<script async fetchpriority="high" data-cfasync="false" src="https://bauval.org/21/1c1988877e5a865cb94fb683ebfbfa0c"></script>
<div id="container-1c1988877e5a865cb94fb683ebfbfa0c"></div>`,
    },
    {
        key: '160x300_1',
        title: 'Adsterra — 160x300',
        slotId: 'article-p2',
        priority: 10,
        code: `<script>
  atOptions = {
    'key' : 'fdb474d1de4e0949f0b7371abc01221f',
    'format' : 'iframe',
    'height' : 300,
    'width' : 160,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/fdb474d1de4e0949f0b7371abc01221f"></script>`,
    },
    {
        key: '160x600_1',
        title: 'Adsterra — 160x600',
        slotId: 'sidebar-sticky',
        priority: 10,
        code: `<script>
  atOptions = {
    'key' : 'be5fc006897f7a424fd900727456e9bf',
    'format' : 'iframe',
    'height' : 600,
    'width' : 160,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/be5fc006897f7a424fd900727456e9bf"></script>`,
    },
    {
        key: '300x250_1',
        title: 'Adsterra — 300x250',
        slotId: 'sidebar-top',
        priority: 10,
        code: `<script>
  atOptions = {
    'key' : '160ccec2d02be564cf2b766470316e77',
    'format' : 'iframe',
    'height' : 250,
    'width' : 300,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/160ccec2d02be564cf2b766470316e77"></script>`,
    },
    {
        key: '320x50_1',
        title: 'Adsterra — 320x50',
        slotId: 'article-p5',
        priority: 10,
        code: `<script>
  atOptions = {
    'key' : '3d326e74fd88ce1a5b72a9c2ef8c0676',
    'format' : 'iframe',
    'height' : 50,
    'width' : 320,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/3d326e74fd88ce1a5b72a9c2ef8c0676"></script>`,
    },
    {
        key: '468x60_1',
        title: 'Adsterra — 468x60',
        slotId: 'header',
        priority: 10,
        code: `<script>
  atOptions = {
    'key' : '90b90f56b70bf980b5fd89c2b4adc640',
    'format' : 'iframe',
    'height' : 60,
    'width' : 468,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/90b90f56b70bf980b5fd89c2b4adc640"></script>`,
    },
    {
        key: '728x90_1',
        title: 'Adsterra — 728x90',
        slotId: 'top-leaderboard',
        priority: 10,
        code: `<script>
  atOptions = {
    'key' : '601f395135cc5b3166d9dd9249a7e962',
    'format' : 'iframe',
    'height' : 90,
    'width' : 728,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/601f395135cc5b3166d9dd9249a7e962"></script>`,
    },
    {
        key: 'popunder-1',
        title: 'Adsterra — Popunder',
        slotId: 'bottom-banner',
        priority: 10,
        code: `<script data-cfasync="false" src="https://abscloud.org/1/a954052e1ff3690a2e72683990c3c393"></script>`,
    },
    {
        key: 'socialbar-1',
        title: 'Adsterra — SocialBar',
        slotId: 'footer-banner',
        priority: 10,
        code: `<script data-cfasync="false" src="https://bauval.org/14/e5e966857e16dc8848c0c14c5646bf13"></script>`,
    },
];
async function importAdsterra() {
    await mongoose.connect(env.MONGODB_URI);
    console.log('[Import Adsterra] Connected to MongoDB.');
    const activate = process.argv.includes('--activate');
    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + 365 * dayMs);
    const status = activate ? 'active' : 'paused';
    let created = 0;
    let updated = 0;
    for (const campaign of campaigns) {
        const result = await Ad.updateOne({ type: 'adsterra', slotId: campaign.slotId, title: campaign.title }, {
            $set: {
                type: 'adsterra',
                slotId: campaign.slotId,
                title: campaign.title,
                adsterraCode: campaign.code.trim(),
                advertiserName: `Adsterra (${campaign.key})`,
                startDate,
                endDate,
                priority: campaign.priority,
                status,
                imageUrl: '',
                htmlCode: '',
                targetUrl: '',
                adsensePublisherId: '',
                adsenseAdUnitId: '',
                adsenseSlotId: '',
            },
        }, { upsert: true, runValidators: true });
        if (result.upsertedCount > 0)
            created += 1;
        else
            updated += 1;
    }
    console.log(`[Import Adsterra] ${created} campaign(s) created, ${updated} updated.`);
    console.log(activate
        ? '[Import Adsterra] Campaigns are ACTIVE and served after visitor consent.'
        : '[Import Adsterra] Campaigns are PAUSED — activate them in "Gestion Publicitaire & Régie Directe".');
    await mongoose.disconnect();
}
importAdsterra().catch((err) => {
    console.error('[Import Adsterra] Failed:', err);
    process.exit(1);
});
