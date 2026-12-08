import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { AdminUser, Organization, Category, CityRegion, Announcement, Article, Ad, } from '../models/index.js';
const dayMs = 24 * 60 * 60 * 1000;
const daysFromNow = (d) => new Date(Date.now() + d * dayMs);
async function seed() {
    await mongoose.connect(env.MONGODB_URI);
    console.log('[Seed] Connected to MongoDB:', env.MONGODB_URI);
    await Promise.all([
        AdminUser.deleteMany({}),
        Organization.deleteMany({}),
        Category.deleteMany({}),
        CityRegion.deleteMany({}),
        Announcement.deleteMany({}),
        Article.deleteMany({}),
        Ad.deleteMany({}),
    ]);
    // 1. Admin & Editor users
    const [adminHash, editorHash] = await Promise.all([
        bcrypt.hash('Admin@2026!', 12),
        bcrypt.hash('Editor@2026!', 12),
    ]);
    const [adminUser] = await AdminUser.create([
        {
            name: 'Youssef El Amrani',
            email: 'admin@postily.ma',
            passwordHash: adminHash,
            role: 'admin',
            active: true,
        },
        {
            name: 'Salma Bennani',
            email: 'editor@postily.ma',
            passwordHash: editorHash,
            role: 'editor',
            active: true,
        },
    ]);
    // 2. All 12 Moroccan Regions
    const regionsData = [
        {
            regionCode: 'MA-06',
            regionName: { fr: 'Casablanca-Settat', ar: 'الدار البيضاء - سطات' },
            cityName: { fr: 'Casablanca', ar: 'الدار البيضاء' },
            slug: 'casablanca',
            order: 1,
        },
        {
            regionCode: 'MA-04',
            regionName: { fr: 'Rabat-Salé-Kénitra', ar: 'الرباط - سلا - القنيطرة' },
            cityName: { fr: 'Rabat', ar: 'الرباط' },
            slug: 'rabat',
            order: 2,
        },
        {
            regionCode: 'MA-01',
            regionName: { fr: 'Tanger-Tétouan-Al Hoceïma', ar: 'طنجة - تطوان - الحسيمة' },
            cityName: { fr: 'Tanger', ar: 'طنجة' },
            slug: 'tanger',
            order: 3,
        },
        {
            regionCode: 'MA-07',
            regionName: { fr: 'Marrakech-Safi', ar: 'مراكش - آسفي' },
            cityName: { fr: 'Marrakech', ar: 'مراكش' },
            slug: 'marrakech',
            order: 4,
        },
        {
            regionCode: 'MA-03',
            regionName: { fr: 'Fès-Meknès', ar: 'فاس - مكناس' },
            cityName: { fr: 'Fès', ar: 'فاس' },
            slug: 'fes',
            order: 5,
        },
        {
            regionCode: 'MA-09',
            regionName: { fr: 'Souss-Massa', ar: 'سوس - ماسة' },
            cityName: { fr: 'Agadir', ar: 'أكادير' },
            slug: 'agadir',
            order: 6,
        },
        {
            regionCode: 'MA-02',
            regionName: { fr: 'Oriental', ar: 'الجهة الشرقية' },
            cityName: { fr: 'Oujda', ar: 'وجدة' },
            slug: 'oujda',
            order: 7,
        },
        {
            regionCode: 'MA-05',
            regionName: { fr: 'Béni Mellal-Khénifra', ar: 'بني ملال - خنيفرة' },
            cityName: { fr: 'Béni Mellal', ar: 'بني ملال' },
            slug: 'beni-mellal',
            order: 8,
        },
        {
            regionCode: 'MA-08',
            regionName: { fr: 'Drâa-Tafilalet', ar: 'درعة - تافيلالت' },
            cityName: { fr: 'Errachidia', ar: 'الرشيدية' },
            slug: 'errachidia',
            order: 9,
        },
        {
            regionCode: 'MA-10',
            regionName: { fr: 'Guelmim-Oued Noun', ar: 'كلميم - واد نون' },
            cityName: { fr: 'Guelmim', ar: 'كلميم' },
            slug: 'guelmim',
            order: 10,
        },
        {
            regionCode: 'MA-11',
            regionName: { fr: 'Laâyoune-Sakia El Hamra', ar: 'العيون - الساقية الحمراء' },
            cityName: { fr: 'Laâyoune', ar: 'العيون' },
            slug: 'laayoune',
            order: 11,
        },
        {
            regionCode: 'MA-12',
            regionName: { fr: 'Dakhla-Oued Ed-Dahab', ar: 'الداخلة - وادي الذهب' },
            cityName: { fr: 'Dakhla', ar: 'الداخلة' },
            slug: 'dakhla',
            order: 12,
        },
    ];
    const regions = await CityRegion.insertMany(regionsData);
    const regBySlug = Object.fromEntries(regions.map((r) => [r.slug, r]));
    // 3. Categories / Sectors
    const categoriesData = [
        {
            name: { fr: 'Administration Publique', ar: 'الإدارة العمومية' },
            slug: 'administration-publique',
            icon: 'landmark',
            order: 1,
        },
        {
            name: { fr: 'Ingénierie & IT', ar: 'الهندسة والمعلوميات' },
            slug: 'ingenieur',
            icon: 'cpu',
            order: 2,
        },
        {
            name: { fr: 'Santé & Médecine', ar: 'الصحة والطب' },
            slug: 'sante',
            icon: 'heart-pulse',
            order: 3,
        },
        {
            name: { fr: 'Éducation & Enseignement', ar: 'التربية والتعليم' },
            slug: 'education',
            icon: 'graduation-cap',
            order: 4,
        },
        {
            name: { fr: 'Finance, Banque & Audit', ar: 'المالية والبنوك والتدقيق' },
            slug: 'finance-banque',
            icon: 'coins',
            order: 5,
        },
        {
            name: { fr: 'Industrie, Énergie & Mines', ar: 'الصناعة والطاقة والمعادن' },
            slug: 'industrie-energie',
            icon: 'factory',
            order: 6,
        },
        {
            name: { fr: 'Transport & Logistique', ar: 'النقل واللوجستيك' },
            slug: 'transport-logistique',
            icon: 'train',
            order: 7,
        },
    ];
    const categories = await Category.insertMany(categoriesData);
    const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));
    // 4. Organizations (Ministries, Public Offices, Private Companies)
    const orgsData = [
        {
            name: { fr: "Ministère de l'Intérieur", ar: 'وزارة الداخلية' },
            slug: 'ministere-de-linterieur',
            type: 'ministry',
            city: 'Rabat',
            website: 'https://concours.interieur.gov.ma',
            description: {
                fr: 'Recrutement des administrateurs, ingénieurs, techniciens et agents d’autorité au Maroc.',
                ar: 'توظيف المتصرفين والمهندسين والتقنيين وأعوان السلطة بالمملكة المغربية.',
            },
            featured: true,
        },
        {
            name: { fr: "Ministère de la Santé et de la Protection Sociale", ar: 'وزارة الصحة والحماية الاجتماعية' },
            slug: 'ministere-de-la-sante',
            type: 'ministry',
            city: 'Rabat',
            website: 'https://www.sante.gov.ma',
            description: {
                fr: 'Concours de recrutement des médecins, infirmiers, techniciens de santé et administrateurs.',
                ar: 'مباريات توظيف الأطباء والممرضين وتقنيي الصحة والمتصرفين.',
            },
            featured: true,
        },
        {
            name: { fr: "Ministère de l'Éducation Nationale", ar: 'وزارة التربية الوطنية والتعليم الأولي والرياضة' },
            slug: 'ministere-education-nationale',
            type: 'ministry',
            city: 'Rabat',
            website: 'https://tawdif.men.gov.ma',
            description: {
                fr: 'Concours des cadres des Académies Régionales (AREF) et professeurs.',
                ar: 'مباريات توظيف أطر الأكاديميات الجهوية للتربية والتكوين.',
            },
            featured: true,
        },
        {
            name: { fr: "Ministère de l'Économie et des Finances", ar: 'وزارة الاقتصاد والمالية' },
            slug: 'ministere-economie-finances',
            type: 'ministry',
            city: 'Rabat',
            website: 'https://www.finances.gov.ma',
            featured: true,
        },
        {
            name: { fr: 'OCP Group', ar: 'المجمع الشريف للفوسفاط' },
            slug: 'ocp-group',
            type: 'public_office',
            city: 'Casablanca',
            website: 'https://www.ocpgroup.ma',
            featured: true,
        },
        {
            name: { fr: 'ONCF - Office National des Chemins de Fer', ar: 'المكتب الوطني للسكك الحديدية' },
            slug: 'oncf',
            type: 'public_office',
            city: 'Rabat',
            website: 'https://www.oncf.ma',
            featured: true,
        },
        {
            name: { fr: 'Bank Al-Maghrib', ar: 'بنك المغرب' },
            slug: 'bank-al-maghrib',
            type: 'institution',
            city: 'Rabat',
            website: 'https://www.bkam.ma',
            featured: true,
        },
        {
            name: { fr: 'Attijariwafa bank', ar: 'التجاري وفا بنك' },
            slug: 'attijariwafa-bank',
            type: 'private_company',
            city: 'Casablanca',
            website: 'https://recrutement.attijariwafabank.com',
            featured: true,
        },
        {
            name: { fr: 'Capgemini Engineering Maroc', ar: 'كابجيميني إنجنيرينغ المغرب' },
            slug: 'capgemini-maroc',
            type: 'private_company',
            city: 'Casablanca',
            website: 'https://www.capgemini.com/ma-fr',
            featured: true,
        },
    ];
    const orgs = await Organization.insertMany(orgsData);
    const orgBySlug = Object.fromEntries(orgs.map((o) => [o.slug, o]));
    // 5. Announcements (Concours, Private Jobs, Internships, Results, Guides)
    const announcementsData = [
        {
            title: {
                fr: "Concours Ministère de l'Intérieur 2026 : Recrutement de 240 Administrateurs et Ingénieurs",
                ar: 'مباراة وزارة الداخلية 2026: توظيف 240 متصرفاً ومهندساً من الدرجة الأولى',
            },
            slug: 'concours-ministere-interieur-240-administrateurs-ingenieurs-2026',
            type: 'concours',
            organization: orgBySlug['ministere-de-linterieur']._id,
            cityRegion: regBySlug['rabat']._id,
            sector: catBySlug['administration-publique']._id,
            diplomaLevel: 'bac5',
            contractType: 'fonction_publique',
            profile: {
                fr: 'Administrateurs 2ème grade & Ingénieurs d’État 1er grade',
                ar: 'متصرفون من الدرجة الثانية ومهندسو الدولة من الدرجة الأولى',
            },
            numberOfPositions: 240,
            publicationDate: daysFromNow(-1),
            deadlineDate: daysFromNow(14),
            examDate: daysFromNow(32),
            description: {
                fr: '<p>Le Ministère de l’Intérieur organise un concours national pour le recrutement de <strong>240 postes</strong> répartis entre les administrations centrales et les collectivités territoriales.</p><p>Les candidats retenus seront affectés aux directions régionales, préfectures et provinces du Royaume.</p><ul><li>140 Administrateurs 2ème grade (Droit public, Économie, Gestion, Urbanisme)</li><li>100 Ingénieurs d’État 1er grade (Génie Civil, Systèmes d’Information, Aménagement)</li></ul>',
                ar: '<p>تنظم وزارة الداخلية مباراة وطنية لتوظيف <strong>240 منصباً</strong> موزعة بين المصالح المركزية والجماعات الترابية بمختلف جهات المملكة.</p><ul><li>140 متصرفاً من الدرجة الثانية (القانون العام، الاقتصاد، التدبير)</li><li>100 مهندس دولة من الدرجة الأولى (الهندسة المدنية، نظم المعلومات، التهيئة)</li></ul>',
            },
            requirements: {
                fr: '<p>Être de nationalité marocaine, âgé de 18 à 45 ans au maximum, titulaire d’un Master, diplôme d’Ingénieur d’État ou équivalent reconnu.</p>',
                ar: '<p>أن يكون المترشح من جنسية مغربية، بالغاً من العمر 18 سنة على الأقل و45 سنة على الأكثر، وحاصلاً على دبلوم الماستر أو مهندس دولة أو ما يعادلهما.</p>',
            },
            howToApply: {
                fr: '<p>L’inscription s’effectue exclusivement en ligne sur le portail officiel des concours du Ministère de l’Intérieur avant la date limite.</p>',
                ar: '<p>يتم الترشيح حصرياً عبر البوابة الإلكترونية لمباريات التوظيف الخاصة بوزارة الداخلية قبل انتهاء الأجل المحدد.</p>',
            },
            officialLink: 'https://concours.interieur.gov.ma',
            source: 'emploi-public.ma',
            status: 'published',
            views: 4820,
            featured: true,
            tags: ['concours', 'ministere-interieur', 'administrateur', 'ingenieur', 'rabat'],
            createdBy: adminUser._id,
        },
        {
            title: {
                fr: 'Concours Ministère de la Santé : 550 Infirmiers et Techniciens de Santé',
                ar: 'مباراة وزارة الصحة: توظيف 550 ممرضاً وتقنياً في الصحة بمختلف الجهات',
            },
            slug: 'concours-ministere-sante-550-infirmiers-techniciens',
            type: 'concours',
            organization: orgBySlug['ministere-de-la-sante']._id,
            cityRegion: regBySlug['casablanca']._id,
            sector: catBySlug['sante']._id,
            diplomaLevel: 'bac3',
            contractType: 'fonction_publique',
            numberOfPositions: 550,
            publicationDate: daysFromNow(-0.5),
            deadlineDate: daysFromNow(4),
            examDate: daysFromNow(21),
            description: {
                fr: '<p>Le Ministère de la Santé et de la Protection Sociale lance un vaste concours de recrutement de <strong>550 Infirmiers et Techniciens de Santé (1er grade)</strong> pour renforcer les CHU et centres hospitaliers régionaux.</p>',
                ar: '<p>تعلن وزارة الصحة والحماية الاجتماعية عن تنظيم مباراة توظيف <strong>550 ممرضاً وتقنياً في الصحة من الدرجة الأولى</strong> لتعزيز المراكز الاستشفائية الجامعية والجهوية.</p>',
            },
            requirements: {
                fr: '<p>Diplôme des ISPITS (Licence professionnelle en soins infirmiers ou techniques de santé).</p>',
                ar: '<p>دبلوم المعاهد العليا للمهن التمريضية وتقنيات الصحة (الإجازة المهنية).</p>',
            },
            howToApply: {
                fr: '<p>Dépôt du dossier numérique via la plateforme e-concours du Ministère de la Santé.</p>',
                ar: '<p>إيداع ملف الترشيح عبر المنصة الإلكترونية لمباريات وزارة الصحة.</p>',
            },
            officialLink: 'https://application.sante.gov.ma/concours',
            source: 'sante.gov.ma',
            status: 'published',
            views: 6310,
            featured: true,
            tags: ['sante', 'infirmiers', 'ispits', 'concours'],
            createdBy: adminUser._id,
        },
        {
            title: {
                fr: 'Capgemini Maroc recrute 35 Ingénieurs Fullstack React / Node.js à Casablanca',
                ar: 'كابجيميني المغرب توظف 35 مهندساً في تطوير الويب React / Node.js بالدار البيضاء',
            },
            slug: 'capgemini-maroc-ingenieurs-fullstack-react-nodejs-casablanca',
            type: 'job',
            organization: orgBySlug['capgemini-maroc']._id,
            cityRegion: regBySlug['casablanca']._id,
            sector: catBySlug['ingenieur']._id,
            diplomaLevel: 'bac5',
            contractType: 'cdi',
            profile: {
                fr: 'Ingénieur Fullstack TypeScript / React / Node.js (2 à 5 ans)',
                ar: 'مهندس برمجيات متكامل React / Node.js',
            },
            numberOfPositions: 35,
            publicationDate: daysFromNow(-1),
            deadlineDate: daysFromNow(25),
            description: {
                fr: '<p>Dans le cadre du développement de notre centre d’excellence à Casanearshore, nous recrutons des <strong>Ingénieurs Fullstack JavaScript/TypeScript</strong> passionnés par les architectures cloud et scalables.</p><p>Avantages : CDI, mutuelle familiale 90%, télétravail hybride (2 jours/semaine), primes trimestrielles.</p>',
                ar: '<p>في إطار توسعة مركز التميز التكنولوجي بالدار البيضاء (كازانيرشور)، تعلن شركة كابجيميني المغرب عن توظيف <strong>35 مهندساً في تطوير البرمجيات</strong> بخبرة في React وNode.js وTypeScript.</p>',
            },
            requirements: {
                fr: '<p>Bac+5 (École d’ingénieurs ou Master), maîtrise de TypeScript, React 18, Node.js, MongoDB/PostgreSQL et Docker.</p>',
                ar: '<p>دبلوم مهندس دولة أو ماستر في المعلوميات، إتقان TypeScript وReact وNode.js وقواعد البيانات.</p>',
            },
            howToApply: {
                fr: '<p>Postulez directement via le portail carrières Capgemini avec votre CV à jour.</p>',
                ar: '<p>التقديم يتم عبر البوابة الرسمية للتوظيف مع إرفاق السيرة الذاتية.</p>',
            },
            officialLink: 'https://www.capgemini.com/ma-fr/carrieres',
            source: 'Capgemini Maroc',
            status: 'published',
            views: 3190,
            featured: true,
            tags: ['ingenieur', 'casablanca', 'react', 'nodejs', 'cdi'],
            createdBy: adminUser._id,
        },
        {
            title: {
                fr: 'OCP Group : Recrutement d’Ingénieurs Génie des Procédés et Maintenance Industrielle',
                ar: 'المجمع الشريف للفوسفاط OCP: توظيف مهندسين في هندسة الطرائق والصيانة الصناعية',
            },
            slug: 'ocp-group-recrutement-ingenieurs-procedes-maintenance',
            type: 'job',
            organization: orgBySlug['ocp-group']._id,
            cityRegion: regBySlug['marrakech']._id,
            sector: catBySlug['industrie-energie']._id,
            diplomaLevel: 'bac5',
            contractType: 'cdi',
            numberOfPositions: 18,
            publicationDate: daysFromNow(-2),
            deadlineDate: daysFromNow(5),
            description: {
                fr: '<p>OCP Group recherche des Ingénieurs d’État pour ses sites industriels de Benguerir et Safi dans les domaines du génie chimique, génie mécanique et automatisation.</p>',
                ar: '<p>يبحث المجمع الشريف للفوسفاط عن مهندسي دولة للعمل بمواقع الإنتاج في ابن جرير وآسفي في تخصصات الهندسة الكيميائية والميكانيكية والأتمتة.</p>',
            },
            requirements: {
                fr: '<p>Diplôme d’Ingénieur d’État (EMI, EHTP, ENIM, ENSAM ou équivalent), 1 à 4 ans d’expérience industrielle.</p>',
                ar: '<p>دبلوم مهندس دولة من المدارس الكبرى مع خبرة مهنية من سنة إلى 4 سنوات في المجال الصناعي.</p>',
            },
            howToApply: {
                fr: '<p>Soumettez votre candidature sur le portail recrutement OCP Careers.</p>',
                ar: '<p>تقديم الطلبات عبر منصة التوظيف الرسمية لمجموعة OCP.</p>',
            },
            officialLink: 'https://www.ocpgroup.ma/careers',
            source: 'OCP Group',
            status: 'published',
            views: 4120,
            featured: true,
            tags: ['ocp', 'ingenieur', 'industrie', 'marrakech'],
            createdBy: adminUser._id,
        },
        {
            title: {
                fr: 'ONCF : Concours de Recrutement de 60 Techniciens Spécialisés en Signalisation et Électrotechnique',
                ar: 'المكتب الوطني للسكك الحديدية ONCF: مباراة توظيف 60 تقنياً متخصصاً في الإشارات والكهرباء',
            },
            slug: 'oncf-concours-60-techniciens-specialises-signalisation',
            type: 'concours',
            organization: orgBySlug['oncf']._id,
            cityRegion: regBySlug['rabat']._id,
            sector: catBySlug['transport-logistique']._id,
            diplomaLevel: 'bac2',
            contractType: 'fonction_publique',
            numberOfPositions: 60,
            publicationDate: daysFromNow(-3),
            deadlineDate: daysFromNow(10),
            examDate: daysFromNow(24),
            description: {
                fr: '<p>L’Office National des Chemins de Fer lance un concours pour le recrutement de <strong>60 Techniciens Spécialisés (Bac+2 OFPPT)</strong> en électrotechnique, automatismes et maintenance ferroviaire.</p>',
                ar: '<p>يعلن المكتب الوطني للسكك الحديدية عن مباراة لتوظيف <strong>60 تقنياً متخصصاً (باك+2)</strong> في الإلكتروميكانيك والكهرباء الصناعية.</p>',
            },
            requirements: {
                fr: '<p>Diplôme de Technicien Spécialisé (ISTA/OFPPT) ou DUT/BTS en Électrotechnique, ESA ou Maintenance Industrielle.</p>',
                ar: '<p>دبلوم تقني متخصص من معاهد التكوين المهني أو ما يعادله في الكهرباء أو الصيانة الصناعية.</p>',
            },
            howToApply: {
                fr: '<p>Inscription via concours-recrutement.oncf.ma.</p>',
                ar: '<p>التسجيل الإلكتروني عبر بوابة مباريات المكتب الوطني للسكك الحديدية.</p>',
            },
            officialLink: 'https://www.oncf.ma/fr/recrutement',
            source: 'ONCF',
            status: 'published',
            views: 5400,
            featured: false,
            tags: ['oncf', 'ofppt', 'technicien', 'rabat', 'concours'],
            createdBy: adminUser._id,
        },
        {
            title: {
                fr: 'Stages PFE 2026 à Rabat : Bank Al-Maghrib ouvre ses candidatures (Finance, Data, Cyber)',
                ar: 'تدريب نهاية الدراسة PFE 2026 بالرباط: بنك المغرب يفتح باب الترشح في المالية والبيانات',
            },
            slug: 'stages-pfe-2026-rabat-bank-al-maghrib',
            type: 'internship',
            organization: orgBySlug['bank-al-maghrib']._id,
            cityRegion: regBySlug['rabat']._id,
            sector: catBySlug['finance-banque']._id,
            diplomaLevel: 'bac5',
            contractType: 'stage',
            numberOfPositions: 25,
            publicationDate: daysFromNow(-1),
            deadlineDate: daysFromNow(18),
            description: {
                fr: '<p>Bank Al-Maghrib accueille des stagiaires de fin d’études (PFE) de 4 à 6 mois à Rabat dans les départements Analyse Financière, Data Science, Cybersécurité et Audit Interne. Stage rémunéré.</p>',
                ar: '<p>يفتح بنك المغرب باب الترشح لتداريب نهاية الدراسة (PFE) لمدة 4 إلى 6 أشهر بالرباط في مجالات التحليل المالي وعلم البيانات والأمن السيبراني.</p>',
            },
            requirements: {
                fr: '<p>Étudiant en dernière année de Master ou École d’Ingénieurs/Commerce (Bac+5).</p>',
                ar: '<p>طالب في السنة النهائية لسلك الماستر أو مدارس المهندسين والتجارة.</p>',
            },
            howToApply: {
                fr: '<p>Envoyer CV + lettre de motivation + convention de stage via le portail RH de Bank Al-Maghrib.</p>',
                ar: '<p>إرسال السيرة الذاتية ورسالة التحفيز عبر بوابة الموارد البشرية لبنك المغرب.</p>',
            },
            officialLink: 'https://www.bkam.ma/carrieres',
            source: 'Bank Al-Maghrib',
            status: 'published',
            views: 2150,
            featured: false,
            tags: ['stage', 'pfe', 'rabat', 'banque', 'finance'],
            createdBy: adminUser._id,
        },
        {
            title: {
                fr: 'Résultats définitifs : Liste des admis au concours Ministère de l’Économie et des Finances (Inspecteurs)',
                ar: 'النتائج النهائية: لائحة الناجحين في مباراة وزارة الاقتصاد والمالية (مفتشو المالية)',
            },
            slug: 'resultats-definitifs-concours-ministere-economie-finances-inspecteurs',
            type: 'result',
            organization: orgBySlug['ministere-economie-finances']._id,
            cityRegion: regBySlug['rabat']._id,
            sector: catBySlug['finance-banque']._id,
            diplomaLevel: 'bac5',
            contractType: 'fonction_publique',
            numberOfPositions: 120,
            publicationDate: daysFromNow(-0.3),
            deadlineDate: daysFromNow(30),
            description: {
                fr: '<p>Le Ministère de l’Économie et des Finances publie la liste définitive des candidats admis (liste principale et liste d’attente) au concours de recrutement des Inspecteurs des Finances.</p>',
                ar: '<p>تعلن وزارة الاقتصاد والمالية عن النتائج النهائية (اللائحة الرئيسية ولائحة الانتظار) لمباراة توظيف مفتشي المالية.</p>',
            },
            officialLink: 'https://www.finances.gov.ma/fr/Pages/concours.aspx',
            source: 'finances.gov.ma',
            status: 'published',
            views: 7850,
            featured: true,
            tags: ['resultats', 'admis', 'finances', 'concours'],
            createdBy: adminUser._id,
        },
        {
            title: {
                fr: 'Attijariwafa bank : Chargés de Clientèle Entreprises — Tanger & Agadir',
                ar: 'التجاري وفا بنك: توظيف مكلفين بزبناء المقاولات بمدينتي طنجة وأكادير',
            },
            slug: 'attijariwafa-bank-charges-clientele-tanger-agadir',
            type: 'job',
            organization: orgBySlug['attijariwafa-bank']._id,
            cityRegion: regBySlug['tanger']._id,
            sector: catBySlug['finance-banque']._id,
            diplomaLevel: 'bac5',
            contractType: 'cdi',
            numberOfPositions: 12,
            publicationDate: daysFromNow(-4),
            deadlineDate: daysFromNow(3),
            description: {
                fr: '<p>Attijariwafa bank recrute des Chargés de Clientèle PME/PMI pour ses agences de Tanger Med et Souss-Massa.</p>',
                ar: '<p>يوظف التجاري وفا بنك مكلفين بزبناء المقاولات الصغرى والمتوسطة بوكالات طنجة وأكادير.</p>',
            },
            officialLink: 'https://recrutement.attijariwafabank.com',
            source: 'Attijariwafa bank',
            status: 'published',
            views: 1640,
            featured: false,
            tags: ['banque', 'tanger', 'agadir', 'cdi'],
            createdBy: adminUser._id,
        },
        {
            title: {
                fr: 'Concours AREF : Recrutement de 15 000 Enseignants Cadres des Académies (Session clôturée)',
                ar: 'مباراة أطر الأكاديميات الجهوية للتربية والتكوين: توظيف 15000 أستاذ (انتهى الأجل)',
            },
            slug: 'concours-aref-enseignants-session-anterieure',
            type: 'concours',
            organization: orgBySlug['ministere-education-nationale']._id,
            cityRegion: regBySlug['fes']._id,
            sector: catBySlug['education']._id,
            diplomaLevel: 'bac3',
            contractType: 'fonction_publique',
            numberOfPositions: 15000,
            publicationDate: daysFromNow(-45),
            deadlineDate: daysFromNow(-10),
            description: {
                fr: '<p>Annonce archivée : concours annuel de recrutement des professeurs cadres des Académies Régionales de l’Éducation et de la Formation (AREF).</p>',
                ar: '<p>إعلان منتهي الصلاحية: المباراة السنوية لتوظيف أطر التدريس بالأكاديميات الجهوية للتربية والتكوين.</p>',
            },
            officialLink: 'https://tawdif.men.gov.ma',
            source: 'tawdif.men.gov.ma',
            status: 'expired',
            views: 18900,
            featured: false,
            tags: ['education', 'aref', 'enseignants', 'fes'],
            createdBy: adminUser._id,
        },
    ];
    await Announcement.insertMany(announcementsData);
    // 6. Articles / Career Guides
    await Article.insertMany([
        {
            title: {
                fr: 'Comment réussir les concours de la fonction publique au Maroc (QCM & Entretien oral)',
                ar: 'كيف تنجح في مباريات الوظيفة العمومية بالمغرب: نصائح للاختبار الكتابي والشفوي',
            },
            slug: 'reussir-concours-fonction-publique-maroc',
            excerpt: {
                fr: 'Méthode complète pour préparer les épreuves écrites, maîtriser l’actualité institutionnelle marocaine et convaincre le jury à l’oral.',
                ar: 'دليل شامل للتحضير الجيد للاختبارات الكتابية والإلمام بالمستجدات المؤسساتية بالمغرب والتفوق في المقابلة الشفوية.',
            },
            content: {
                fr: '<p>Préparer un concours de la fonction publique au Maroc demande une organisation rigoureuse dès la publication de l’avis officiel.</p><p><strong>1. Analyser l’arrêté d’ouverture du concours :</strong> Repérez les coefficients, les épreuves (dissertation, note de synthèse, QCM) et la bibliographie institutionnelle recommandée.</p><p><strong>2. Maîtriser l’environnement administratif :</strong> Révisez la Constitution de 2011, la régionalisation avancée, le Nouveau Modèle de Développement et les attributions du ministère concerné.</p><p><strong>3. S’entraîner aux anciens sujets :</strong> Refaites les annales des 3 dernières années en conditions réelles avec un chronomètre.</p><p><strong>4. Préparer l’épreuve orale :</strong> Présentez votre parcours en 2 minutes de façon structurée, montrez votre sens du service public et votre connaissance des enjeux territoriaux.</p><p><strong>5. Gérer le dossier administratif :</strong> Vérifiez toujours les pièces légalisées et le format PDF demandé sur les plateformes officielles.</p>',
                ar: '<p>يتطلب التحضير الجيد لمباريات الوظيفة العمومية بالمغرب منهجية واضحة وتخطيطاً مبكراً منذ صدور الإعلان الرسمي.</p><p><strong>1. تحليل قرار فتح المباراة:</strong> حدد طبيعة الاختبارات الكتابية والمعاملات والمواضيع الأساسية المرتبطة بالقطاع المعني.</p><p><strong>2. الإلمام بالمنظومة الإدارية:</strong> راجع مضامين دستور 2011 والجهوية المتقدمة والنموذج التنموي الجديد واختصاصات الوزارة.</p><p><strong>3. التدرب على نماذج المباريات السابقة:</strong> اشتغل على امتحانات السنوات الثلاث الأخيرة مع احترام الوقت المحدد.</p><p><strong>4. الاستعداد للاختبار الشفوي:</strong> هيئ تقديماً موجزاً لمسارك الأكاديمي والمهني في دقيقتين مع إبراز دافعك لخدمة الصالح العام.</p><p><strong>5. التحقق من ملف الترشيح:</strong> تأكد من مطابقة الوثائق الرقمية للشروط المطلوبة قبل إغلاق البوابة.</p>',
            },
            category: catBySlug['administration-publique']._id,
            tags: ['concours', 'conseils', 'oral', 'maroc'],
            authorName: 'Rédaction Postily',
            status: 'published',
            views: 3420,
            featured: true,
            publishedAt: daysFromNow(-2),
        },
        {
            title: {
                fr: 'Modèle de CV marocain efficace pour les recruteurs en 2026 (Secteur privé & multinationale)',
                ar: 'نموذج سيرة ذاتية احترافية لسوق الشغل المغربي في 2026 (القطاع الخاص والشركات الكبرى)',
            },
            slug: 'modele-cv-maroc-efficace-2026',
            excerpt: {
                fr: 'Les erreurs à éviter, la structure attendue par les cabinets RH à Casablanca et Rabat, et les mots-clés ATS.',
                ar: 'الأخطاء الشائعة التي يجب تجنبها، والهيكلة المطلوبة لدى مسؤولي الموارد البشرية بالدار البيضاء والرباط.',
            },
            content: {
                fr: '<p>Un recruteur marocain passe en moyenne 15 secondes sur la première lecture d’un CV.</p><p>Privilégiez un format clair d’une page (deux pages maximum si vous avez plus de 5 ans d’expérience), sans graphiques complexes qui bloquent les logiciels ATS.</p><p>Indiquez clairement votre mobilité géographique (Casablanca, Rabat, Tanger...), votre niveau de langues (Arabe, Français, Anglais) et vos réalisations chiffrées.</p><p>Adaptez le titre de votre CV à chaque offre d’emploi et joignez une version PDF légère inférieure à 1 Mo.</p><p>N’oubliez pas de mentionner vos certifications techniques, stages PFE et projets associatifs pertinents.</p>',
                ar: '<p>يقضي مسؤول التوظيف في المغرب حوالي 15 ثانية في القراءة الأولى للسيرة الذاتية.</p><p>اعتمد تصميماً بسيطاً وواضحاً في صفحة واحدة مع إبراز المهارات التقنية واللغات (العربية، الفرنسية، الإنجليزية) والإنجازات المرقمة.</p><p>احرص على حفظ الملف بصيغة PDF بحجم خفيف وتخصيص عنوان السيرة الذاتية حسب كل عرض عمل.</p>',
            },
            category: catBySlug['ingenieur']._id,
            tags: ['cv', 'emploi', 'recrutement', 'casablanca'],
            authorName: 'Salma Bennani',
            status: 'published',
            views: 2890,
            featured: true,
            publishedAt: daysFromNow(-5),
        },
    ]);
    // 7. Direct Advertising Campaigns across all key slots
    const adsData = [
        {
            slotId: 'top-leaderboard',
            title: 'Prépa Concours Maroc 2026 — Formation Intensive en Ligne',
            targetUrl: '/articles/reussir-concours-fonction-publique-maroc',
            htmlCode: '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;height:100%;padding:0 20px;background:linear-gradient(90deg,#0f3d3e,#14532d);color:#fff;border-radius:10px;font-family:inherit;"><div><span style="font-size:11px;opacity:.8;text-transform:uppercase;letter-spacing:.08em;">Partenaire Éducation</span><div style="font-weight:700;font-size:15px;">Préparez les Concours Publics 2026 : Annales corrigées & Coaching oral</div></div><span style="background:#f59e0b;color:#111827;padding:6px 14px;border-radius:8px;font-weight:700;font-size:13px;">Découvrir</span></div>',
            startDate: daysFromNow(-10),
            endDate: daysFromNow(90),
            priority: 20,
            status: 'active',
            impressions: 12450,
            clicks: 384,
            advertiserName: 'Académie Concours Maroc',
        },
        {
            slotId: 'sidebar-sticky',
            title: 'MBA & Masters Exécutifs Casablanca — Inscriptions 2026',
            targetUrl: '/articles',
            htmlCode: '<div style="display:flex;flex-direction:column;justify-content:space-between;width:100%;height:100%;padding:20px;background:linear-gradient(160deg,#1e293b,#0f172a);color:#fff;border-radius:12px;"><div><span style="display:inline-block;background:#10b981;color:#fff;font-size:11px;padding:3px 8px;border-radius:999px;font-weight:600;">Formation Continue</span><h4 style="margin:12px 0 8px;font-size:18px;font-weight:700;line-height:1.3;">Boostez votre carrière : Masters Spécialisés & Certificats</h4><p style="font-size:13px;color:#cbd5e1;line-height:1.5;">Cours du soir et week-end à Casablanca & Rabat. Bourses jusqu’à 30%.</p></div><div style="background:#f59e0b;color:#111827;text-align:center;padding:10px;border-radius:8px;font-weight:700;font-size:14px;">Demander la brochure</div></div>',
            startDate: daysFromNow(-10),
            endDate: daysFromNow(90),
            priority: 15,
            status: 'active',
            impressions: 8420,
            clicks: 215,
            advertiserName: 'Casablanca Executive School',
        },
        {
            slotId: 'in-feed',
            title: 'Recruteurs Maroc : Publiez vos offres sur Postily.ma',
            targetUrl: '/contact',
            htmlCode: '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;height:100%;padding:14px 20px;background:linear-gradient(90deg,#fef3c7,#fde68a);color:#78350f;border:1px solid #f59e0b;border-radius:12px;"><div><div style="font-weight:700;font-size:15px;">Entreprises & Cabinets RH au Maroc</div><div style="font-size:13px;">Touchez +150 000 candidats qualifiés par mois sur Postily.ma</div></div><span style="background:#92400e;color:#fff;padding:8px 14px;border-radius:8px;font-weight:600;font-size:13px;white-space:nowrap;">Publier une offre</span></div>',
            startDate: daysFromNow(-10),
            endDate: daysFromNow(90),
            priority: 10,
            status: 'active',
            impressions: 9100,
            clicks: 175,
            advertiserName: 'Postily Régie',
        },
        {
            slotId: 'below-infobox',
            title: 'Alerte Concours WhatsApp & Telegram',
            targetUrl: '/articles',
            htmlCode: '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;height:100%;padding:12px 18px;background:#ecfdf5;border:1px solid #10b981;color:#065f46;border-radius:10px;"><div><strong>Pack Préparation QCM & Psychotechnique</strong><div style="font-size:12px;">+1 200 questions corrigées pour concours publics & banques</div></div><span style="background:#059669;color:#fff;padding:6px 12px;border-radius:6px;font-size:12px;font-weight:700;">Accéder</span></div>',
            startDate: daysFromNow(-10),
            endDate: daysFromNow(90),
            priority: 10,
            status: 'active',
            impressions: 4200,
            clicks: 132,
            advertiserName: 'Editions Al-Wadifa',
        },
        {
            slotId: 'before-apply',
            title: 'CV Professionnel bilingue FR/AR',
            targetUrl: '/articles/modele-cv-maroc-efficace-2026',
            htmlCode: '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;height:100%;padding:12px 18px;background:#eff6ff;border:1px solid #3b82f6;color:#1e3a8a;border-radius:10px;"><div><strong>Optimisez votre CV avant de postuler !</strong><div style="font-size:12px;">Téléchargez nos modèles ATS compatibles avec les portails RH marocains.</div></div><span style="background:#2563eb;color:#fff;padding:6px 12px;border-radius:6px;font-size:12px;font-weight:700;">Voir les modèles</span></div>',
            startDate: daysFromNow(-10),
            endDate: daysFromNow(90),
            priority: 10,
            status: 'active',
            impressions: 3800,
            clicks: 148,
            advertiserName: 'Postily Career',
        },
        {
            slotId: 'mobile-sticky',
            title: 'Application Alertes Emploi Maroc',
            targetUrl: '/concours',
            htmlCode: '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;height:100%;padding:0 14px;background:#0f766e;color:#fff;font-size:13px;"><span><strong>Concours 2026 :</strong> Recevez les alertes gratuites</span><span style="background:#fbbf24;color:#111827;padding:4px 10px;border-radius:6px;font-weight:700;font-size:12px;">Activer</span></div>',
            startDate: daysFromNow(-10),
            endDate: daysFromNow(90),
            priority: 10,
            status: 'active',
            impressions: 5100,
            clicks: 94,
            advertiserName: 'Postily Mobile',
        },
    ];
    await Ad.insertMany(adsData);
    console.log('[Seed] Done! Seeded:');
    console.log(' - 2 Admin users (admin@postily.ma / Admin@2026!, editor@postily.ma / Editor@2026!)');
    console.log(` - ${regions.length} Moroccan regions`);
    console.log(` - ${categories.length} categories`);
    console.log(` - ${orgs.length} organizations`);
    console.log(` - ${announcementsData.length} announcements`);
    console.log(' - 2 career articles');
    console.log(` - ${adsData.length} active ad campaigns`);
    await mongoose.disconnect();
}
seed().catch((err) => {
    console.error('[Seed] Failed:', err);
    process.exit(1);
});
