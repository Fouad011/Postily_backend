import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Announcement, Category, CityRegion, Organization } from '../models/index.js';
dotenv.config();
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/postily_ma';
async function upsertOrganization() {
    const slug = 'circet-morocco';
    const existing = await Organization.findOne({ slug });
    if (existing)
        return existing;
    return Organization.create({
        name: {
            fr: 'Circet Morocco',
            ar: 'سيرسيت المغرب (Circet Morocco)',
        },
        slug,
        type: 'private_company',
        city: 'Casablanca',
        website: 'https://www.circet.com/',
        description: {
            fr: "Circet Morocco, filiale du groupe européen Circet, spécialisée dans les infrastructures télécoms et réseaux.",
            ar: 'سيرسيت المغرب، فرع المجموعة الأوروبية Circet المتخصصة في البنيات التحتية للاتصالات والشبكات.',
        },
        featured: false,
    });
}
async function upsertCategory(slug, nameFr, nameAr, icon, order) {
    const existing = await Category.findOne({ slug });
    if (existing)
        return existing;
    return Category.create({ name: { fr: nameFr, ar: nameAr }, slug, icon, order });
}
async function ensureCasablanca() {
    const existing = await CityRegion.findOne({ slug: 'casablanca' });
    if (existing)
        return existing;
    return CityRegion.create({
        name: { fr: 'Casablanca-Settat', ar: 'الدار البيضاء - سطات' },
        slug: 'casablanca',
        kind: 'region',
    });
}
const PUBLICATION_DATE = new Date('2026-05-09T08:00:00+01:00');
const APPLY_EMAIL = 'contact_circet_maroc@circet.com';
const COMMON_REQUIREMENTS_FR = `<ul>
  <li>Bac+2 à Bac+5 en Télécommunications ou Informatique (selon le poste).</li>
  <li>Expérience dans le secteur des télécommunications.</li>
  <li>Très bon niveau de français.</li>
  <li>Maîtrise d'Excel.</li>
</ul>`;
const COMMON_REQUIREMENTS_AR = `<ul dir="rtl">
  <li>تكوين دراسي من Bac+2 إلى Bac+5 في الاتصالات أو المعلوميات (حسب المنصب).</li>
  <li>تجربة مهنية في قطاع الاتصالات.</li>
  <li>مستوى جيد جداً في اللغة الفرنسية.</li>
  <li>إتقان برنامج Excel.</li>
</ul>`;
function applyFr(subject) {
    return `<p>Envoyer votre candidature par e-mail à : <a href="mailto:${APPLY_EMAIL}">${APPLY_EMAIL}</a></p>
<p><strong>Objet recommandé :</strong> <code>${subject}</code></p>
<p><strong>Documents :</strong> CV (les autres documents éventuels sont à confirmer auprès du recruteur).</p>`;
}
function applyAr(subject) {
    return `<p dir="rtl">إرسال طلب الترشيح عبر البريد الإلكتروني إلى: <a href="mailto:${APPLY_EMAIL}">${APPLY_EMAIL}</a></p>
<p dir="rtl"><strong>موضوع البريد المقترح:</strong> <code>${subject}</code></p>
<p dir="rtl"><strong>الوثائق:</strong> السيرة الذاتية (باقي الوثائق إن وجدت يتم التأكد منها لدى المُشغّل).</p>`;
}
const POSTS = [
    {
        titleFr: 'Agent Télécom FTTH – FTTO – GP – SAV (Circet Morocco)',
        titleAr: 'وكيل اتصالات FTTH – FTTO – GP – SAV (Circet Morocco)',
        slug: 'emploi-circet-morocco-agent-telecom-ftth-ftto-gp-sav-casablanca-2026',
        profileFr: 'Agent Télécom FTTH – FTTO – GP – SAV',
        profileAr: 'وكيل اتصالات FTTH – FTTO – GP – SAV',
        categorySlug: 'telecoms-reseaux',
        categoryNameFr: 'Télécoms & Réseaux',
        categoryNameAr: 'الاتصالات والشبكات',
        categoryIcon: 'radio-tower',
        categoryOrder: 25,
        emailSubject: 'Candidature – Agent Télécom FTTH – FTTO – GP – SAV',
        descriptionFr: `<p>Circet Morocco recrute un <strong>Agent Télécom spécialisé FTTH, FTTO, GP et SAV</strong> afin de renforcer ses équipes opérationnelles à <strong>Casablanca</strong> (CDI).</p>
<p>Le poste s'inscrit dans le domaine des infrastructures de télécommunications, notamment le suivi de la production, la gestion des indicateurs de performance (KPI) et le traitement des incidents liés aux activités de fibre optique (FTTH/FTTO/FTTx).</p>
<p><strong>Missions principales (selon l'annonce) :</strong></p>
<ul>
  <li>Suivi des opérations de production télécom et visibilité sur l'avancement des opérations.</li>
  <li>Suivi des indicateurs de performance (KPI) et contribution à la bonne circulation des informations entre les intervenants.</li>
  <li>Gestion/suivi des incidents : suivi des anomalies signalées, coordination des informations nécessaires à leur traitement et contribution à leur résolution dans le cadre des procédures de l'entreprise.</li>
</ul>
<p><em>Les missions détaillées, les années d'expérience exigées et les outils professionnels utilisés sont à confirmer auprès du recruteur.</em></p>`,
        descriptionAr: `<p dir="rtl">تعلن شركة <strong>Circet Morocco</strong> عن توظيف <strong>وكيل اتصالات متخصص في أنشطة FTTH وFTTO وGP وSAV</strong> لتعزيز فرقها التشغيلية بمدينة <strong>الدار البيضاء</strong> (عقد CDI).</p>
<p dir="rtl">يرتبط المنصب بمجال البنيات التحتية للاتصالات، خاصة تتبع الإنتاج، ومراقبة مؤشرات الأداء (KPI)، وتدبير الحوادث التقنية المرتبطة بأنشطة الألياف البصرية (FTTH/FTTO/FTTx).</p>
<p dir="rtl"><strong>المهام الرئيسية (حسب الإعلان):</strong></p>
<ul dir="rtl">
  <li>متابعة سير عمليات الإنتاج في مجال الاتصالات وضمان تتبع تقدم العمليات.</li>
  <li>تتبع مؤشرات الأداء KPI والمساهمة في حسن تداول المعلومات بين المتدخلين.</li>
  <li>تدبير/تتبع الحوادث التقنية: تتبع الأعطاب المسجلة، تجميع المعلومات اللازمة لمعالجتها، والمساهمة في حلها وفق إجراءات الشركة.</li>
</ul>
<p dir="rtl"><em>تفاصيل المهام اليومية وسنوات الخبرة والأدوات التقنية المعتمدة يتم التأكد منها لدى المُشغّل.</em></p>`,
        tags: ['emploi', 'circet', 'telecom', 'ftth', 'ftto', 'sav', 'casablanca', 'cdi'],
    },
    {
        titleFr: 'Ingénieur Support Réseau N2 (Circet Morocco)',
        titleAr: 'مهندس دعم الشبكات من المستوى الثاني N2 (Circet Morocco)',
        slug: 'emploi-circet-morocco-ingenieur-support-reseau-n2-casablanca-2026',
        profileFr: 'Ingénieur Support Réseau N2',
        profileAr: 'مهندس دعم الشبكات من المستوى الثاني N2',
        categorySlug: 'telecoms-reseaux',
        categoryNameFr: 'Télécoms & Réseaux',
        categoryNameAr: 'الاتصالات والشبكات',
        categoryIcon: 'radio-tower',
        categoryOrder: 25,
        emailSubject: 'Candidature – Ingénieur Support Réseau N2',
        descriptionFr: `<p>Circet Morocco recrute un <strong>Ingénieur Support Réseau N2</strong> pour renforcer ses activités de support technique à <strong>Casablanca</strong> (CDI).</p>
<p>Le poste concerne principalement le support de niveau 2 et l'assistance technique destinée notamment aux clients professionnels (B2B) dans un environnement de télécommunications et de réseaux.</p>
<p><strong>Missions principales (selon l'annonce) :</strong></p>
<ul>
  <li>Support réseau N2 et assistance technique B2B.</li>
  <li>Diagnostic des incidents : analyse des dysfonctionnements signalés, identification de leur origine et suivi des incidents affectant les services réseau.</li>
  <li>Contribution à l'identification de solutions techniques adaptées dans le cadre des procédures de l'entreprise.</li>
</ul>
<p><em>Les technologies réseau précises, outils de supervision, certifications et années d'expérience requis sont à confirmer auprès de Circet Morocco.</em></p>`,
        descriptionAr: `<p dir="rtl">تعلن شركة <strong>Circet Morocco</strong> عن توظيف <strong>مهندس دعم الشبكات من المستوى الثاني N2</strong> بمدينة <strong>الدار البيضاء</strong> (عقد CDI)، ضمن أنشطة الدعم التقني المرتبطة بشبكات الاتصالات.</p>
<p dir="rtl">يرتكز المنصب على الدعم التقني من المستوى الثاني ومساعدة الزبناء المهنيين (B2B) في بيئة الاتصالات والشبكات.</p>
<p dir="rtl"><strong>المهام الرئيسية (حسب الإعلان):</strong></p>
<ul dir="rtl">
  <li>دعم شبكات N2 وتقديم المساعدة التقنية لزبناء الشركات (B2B).</li>
  <li>تشخيص الحوادث: تحليل الأعطاب المبلغ عنها، تحديد أسبابها المحتملة، وتتبع الحوادث التي تؤثر على خدمات الشبكة.</li>
  <li>المساهمة في اقتراح الحلول التقنية المناسبة وفق الإجراءات المعتمدة داخل الشركة.</li>
</ul>
<p dir="rtl"><em>تقنيات الشبكات المستعملة، أدوات المراقبة، الشهادات المهنية وعدد سنوات الخبرة يتم التأكد منها لدى الشركة.</em></p>`,
        tags: ['emploi', 'circet', 'reseau', 'support-n2', 'b2b', 'telecom', 'casablanca', 'cdi'],
    },
    {
        titleFr: 'Technicien Helpdesk IT N1 – N2 (Circet Morocco)',
        titleAr: 'تقني دعم معلوماتي Helpdesk IT N1 – N2 (Circet Morocco)',
        slug: 'emploi-circet-morocco-technicien-helpdesk-it-n1-n2-casablanca-2026',
        profileFr: 'Technicien Helpdesk IT N1 – N2',
        profileAr: 'تقني دعم معلوماتي Helpdesk IT N1 – N2',
        categorySlug: 'informatique-it',
        categoryNameFr: 'Informatique & IT',
        categoryNameAr: 'المعلوميات وتقنية المعلومات',
        categoryIcon: 'monitor',
        categoryOrder: 10,
        emailSubject: 'Candidature – Technicien Helpdesk IT N1 – N2',
        descriptionFr: `<p>Circet Morocco recrute un <strong>Technicien Helpdesk IT N1 – N2</strong> pour renforcer ses activités de support informatique à <strong>Casablanca</strong> (CDI).</p>
<p>Le poste est destiné à un profil technique intervenant dans l'assistance aux utilisateurs et le support des environnements informatiques, notamment autour de <strong>Microsoft 365</strong>.</p>
<p><strong>Missions principales (selon l'annonce) :</strong></p>
<ul>
  <li>Support utilisateurs (Helpdesk) : prise en charge des demandes d'assistance, identification des problèmes et contribution au rétablissement du fonctionnement normal des services informatiques.</li>
  <li>N1 : réception des incidents, collecte des informations nécessaires, diagnostic initial et résolution des problèmes courants.</li>
  <li>N2 : traitement des incidents nécessitant une analyse technique plus approfondie ou une intervention dépassant le premier niveau.</li>
  <li>Assistance liée aux outils et services Microsoft 365.</li>
</ul>
<p><em>Les outils de ticketing, systèmes d'exploitation, logiciels complémentaires et certifications éventuellement demandées ne sont pas précisés dans l'offre.</em></p>`,
        descriptionAr: `<p dir="rtl">تعلن شركة <strong>Circet Morocco</strong> عن توظيف <strong>تقني دعم معلوماتي Helpdesk IT N1 – N2</strong> بمدينة <strong>الدار البيضاء</strong> (عقد CDI) ضمن فرق الدعم التقني ومساعدة المستخدمين.</p>
<p dir="rtl">يرتبط المنصب بمساعدة المستخدمين ودعم البيئات المعلوماتية، خاصة حول <strong>Microsoft 365</strong>.</p>
<p dir="rtl"><strong>المهام الرئيسية (حسب الإعلان):</strong></p>
<ul dir="rtl">
  <li>دعم المستخدمين (Helpdesk): استقبال طلبات المساعدة، تشخيص المشاكل، والمساهمة في استعادة التشغيل العادي للخدمات المعلوماتية.</li>
  <li>المستوى N1: استقبال الحوادث، جمع المعلومات اللازمة، التشخيص الأولي ومعالجة المشاكل الشائعة.</li>
  <li>المستوى N2: معالجة الحوادث التي تتطلب تحليلاً تقنياً أعمق أو تدخلاً يتجاوز المستوى الأول.</li>
  <li>المساعدة المرتبطة بأدوات وخدمات Microsoft 365.</li>
</ul>
<p dir="rtl"><em>أدوات تدبير التذاكر، أنظمة التشغيل، البرامج الإضافية والشهادات المهنية المطلوبة غير محددة في الإعلان.</em></p>`,
        tags: ['emploi', 'circet', 'helpdesk', 'it-support', 'microsoft-365', 'casablanca', 'cdi'],
    },
    {
        titleFr: 'Assistant Technique FTTH (Circet Morocco)',
        titleAr: 'مساعد تقني FTTH (Circet Morocco)',
        slug: 'emploi-circet-morocco-assistant-technique-ftth-casablanca-2026',
        profileFr: 'Assistant Technique FTTH',
        profileAr: 'مساعد تقني FTTH',
        categorySlug: 'telecoms-reseaux',
        categoryNameFr: 'Télécoms & Réseaux',
        categoryNameAr: 'الاتصالات والشبكات',
        categoryIcon: 'radio-tower',
        categoryOrder: 25,
        emailSubject: 'Candidature – Assistant Technique FTTH',
        descriptionFr: `<p>Circet Morocco recrute un <strong>Assistant Technique FTTH</strong> pour renforcer ses activités liées aux infrastructures de fibre optique à <strong>Casablanca</strong> (CDI).</p>
<p>La technologie FTTH (Fiber To The Home) permet d'acheminer la fibre optique jusqu'au domicile de l'utilisateur. Le poste s'inscrit dans un environnement technique où la coordination des opérations et le support aux activités FTTH jouent un rôle important.</p>
<p><strong>Missions principales (selon l'annonce) :</strong></p>
<ul>
  <li>Coordination des opérations liées aux activités FTTH.</li>
  <li>Support technique fibre : suivi des informations relatives aux opérations, communication entre les équipes concernées et contribution au traitement des difficultés techniques rencontrées.</li>
</ul>
<p><em>Les tâches quotidiennes précises, logiciels/outils de suivi, années d'expérience requises et connaissances FTTH détaillées ne sont pas précisés dans l'annonce.</em></p>`,
        descriptionAr: `<p dir="rtl">تعلن شركة <strong>Circet Morocco</strong> عن توظيف <strong>مساعد تقني متخصص في FTTH</strong> لتعزيز أنشطتها المرتبطة بالبنيات التحتية للألياف البصرية بمدينة <strong>الدار البيضاء</strong> (عقد CDI).</p>
<p dir="rtl">تعتمد تقنية FTTH على إيصال الألياف البصرية مباشرة إلى منازل المستخدمين، ويتطلب تنفيذ عملياتها تنسيقاً بين مختلف الفرق والمتدخلين.</p>
<p dir="rtl"><strong>المهام الرئيسية (حسب الإعلان):</strong></p>
<ul dir="rtl">
  <li>تنسيق العمليات المرتبطة بأنشطة FTTH.</li>
  <li>الدعم التقني للألياف البصرية: تتبع المعلومات المتعلقة بالعمليات، التواصل بين الفرق المعنية، والمساهمة في معالجة الصعوبات التقنية.</li>
</ul>
<p dir="rtl"><em>المهام اليومية التفصيلية، الأدوات والبرامج التقنية، عدد سنوات الخبرة والمعارف التفصيلية المطلوبة في FTTH غير محددة في الإعلان.</em></p>`,
        tags: ['emploi', 'circet', 'ftth', 'assistant-technique', 'fibre-optique', 'casablanca', 'cdi'],
    },
    {
        titleFr: "Chef d'Équipe Conduite d'Activité FTTH (Circet Morocco)",
        titleAr: "رئيس فريق قيادة وتتبع أنشطة FTTH (Circet Morocco)",
        slug: 'emploi-circet-morocco-chef-equipe-conduite-activite-ftth-casablanca-2026',
        profileFr: "Chef d'Équipe Conduite d'Activité FTTH",
        profileAr: "رئيس فريق قيادة وتتبع أنشطة FTTH",
        categorySlug: 'telecoms-reseaux',
        categoryNameFr: 'Télécoms & Réseaux',
        categoryNameAr: 'الاتصالات والشبكات',
        categoryIcon: 'radio-tower',
        categoryOrder: 25,
        emailSubject: "Candidature – Chef d'Équipe Conduite d'Activité FTTH",
        descriptionFr: `<p>Circet Morocco recrute un <strong>Chef d'Équipe Conduite d'Activité FTTH</strong> pour renforcer ses équipes opérationnelles à <strong>Casablanca</strong> (CDI).</p>
<p>Le poste concerne l'organisation et le suivi des activités liées aux infrastructures de fibre optique FTTH, dans un environnement opérationnel nécessitant coordination et pilotage des interventions.</p>
<p><strong>Missions principales (selon l'annonce) :</strong></p>
<ul>
  <li>Encadrement et suivi des activités FTTH, contribution à leur bonne organisation.</li>
  <li>Coordination des équipes et suivi de l'avancement des opérations.</li>
  <li>Remontée des informations nécessaires au pilotage opérationnel et communication entre les intervenants.</li>
</ul>
<p><em>L'annonce ne précise pas le nombre de personnes à encadrer, les années d'expérience exigées, les objectifs de production ni les outils de pilotage. Ces éléments sont à confirmer auprès du recruteur.</em></p>`,
        descriptionAr: `<p dir="rtl">تعلن شركة <strong>Circet Morocco</strong> عن توظيف <strong>رئيس فريق مكلف بقيادة وتتبع أنشطة FTTH</strong> بمدينة <strong>الدار البيضاء</strong> (عقد CDI) ضمن الفرق التشغيلية المختصة بالبنيات التحتية للألياف البصرية.</p>
<p dir="rtl">يرتبط المنصب بتنظيم وتتبع الأنشطة المرتبطة بشبكات FTTH في بيئة تشغيلية تتطلب التنسيق وقيادة التدخلات.</p>
<p dir="rtl"><strong>المهام الرئيسية (حسب الإعلان):</strong></p>
<ul dir="rtl">
  <li>الإشراف على أنشطة FTTH وتتبعها والمساهمة في تنظيمها.</li>
  <li>تنسيق الفرق وتتبع تقدم العمليات.</li>
  <li>رفع المعلومات الضرورية للقيادة التشغيلية وضمان التواصل بين المتدخلين.</li>
</ul>
<p dir="rtl"><em>لم يحدد الإعلان عدد الأشخاص الخاضعين للإشراف، ولا سنوات الخبرة المطلوبة، ولا أهداف الإنتاج، ولا أدوات القيادة. ينبغي التأكد من هذه التفاصيل لدى الشركة.</em></p>`,
        tags: ['emploi', 'circet', 'ftth', 'chef-equipe', 'conduite-activite', 'telecom', 'casablanca', 'cdi'],
    },
];
async function main() {
    await mongoose.connect(MONGODB_URI);
    console.log('[AddJobs] Connected to MongoDB');
    const org = await upsertOrganization();
    console.log(`[AddJobs] Organization: ${org.slug} (${org._id})`);
    const casablanca = await ensureCasablanca();
    console.log(`[AddJobs] CityRegion: ${casablanca.slug} (${casablanca._id})`);
    let created = 0;
    let updated = 0;
    for (const post of POSTS) {
        const category = await upsertCategory(post.categorySlug, post.categoryNameFr, post.categoryNameAr, post.categoryIcon, post.categoryOrder);
        const payload = {
            title: { fr: post.titleFr, ar: post.titleAr },
            slug: post.slug,
            type: 'job',
            organization: org._id,
            cityRegion: casablanca._id,
            sector: category._id,
            // "Bac+2 à Bac+5" requested; stored as minimum allowed enum.
            diplomaLevel: 'bac2',
            contractType: 'cdi',
            profile: { fr: post.profileFr, ar: post.profileAr },
            numberOfPositions: 1,
            publicationDate: PUBLICATION_DATE,
            description: { fr: post.descriptionFr, ar: post.descriptionAr },
            requirements: { fr: COMMON_REQUIREMENTS_FR, ar: COMMON_REQUIREMENTS_AR },
            howToApply: { fr: applyFr(post.emailSubject), ar: applyAr(post.emailSubject) },
            officialLink: '',
            source: 'Circet Morocco (email)',
            status: 'published',
            featured: false,
            tags: post.tags,
        };
        const res = await Announcement.updateOne({ slug: post.slug }, { $set: payload, $setOnInsert: { views: 0 } }, { upsert: true });
        if (res.upsertedCount && res.upsertedCount > 0) {
            created++;
            console.log(`  + created: ${post.slug}`);
        }
        else {
            updated++;
            console.log(`  ~ updated: ${post.slug}`);
        }
    }
    console.log(`[AddJobs] Done. created=${created} updated=${updated}`);
    await mongoose.disconnect();
}
main().catch((err) => {
    console.error('[AddJobs] Failed:', err);
    process.exit(1);
});
