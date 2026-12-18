import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Announcement, Category, CityRegion, Organization } from '../models/index.js';
dotenv.config();
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/postily_ma';
async function upsertOrganization() {
    const slug = 'ministere-amenagement-territoire-urbanisme-habitat-ville';
    const existing = await Organization.findOne({ slug });
    if (existing)
        return existing;
    return Organization.create({
        name: {
            fr: "Ministère de l'Aménagement du Territoire National, de l'Urbanisme, de l'Habitat et de la Politique de la Ville",
            ar: 'وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة',
        },
        slug,
        type: 'ministry',
        city: 'Rabat',
        website: 'https://www.mhpv.gov.ma/',
        description: {
            fr: "Concours et recrutements du Ministère de l'Aménagement du Territoire National, de l'Urbanisme, de l'Habitat et de la Politique de la Ville.",
            ar: 'مباريات وتوظيفات وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة.',
        },
        featured: true,
    });
}
async function upsertCategory(slug, nameFr, nameAr, icon, order) {
    const existing = await Category.findOne({ slug });
    if (existing)
        return existing;
    return Category.create({ name: { fr: nameFr, ar: nameAr }, slug, icon, order });
}
const OFFICIAL_LINK = 'https://www.emploi-public.ma/fr/concours/download/arrete/e1a586c9-a947-44b0-8c70-c5b21f8cfe95';
const DEADLINE = new Date('2026-12-18T16:30:00+01:00');
const EXAM_DATE = new Date('2027-01-03T09:00:00+01:00');
const PUBLICATION_DATE = new Date('2026-05-04T08:00:00+01:00');
const REQUIREMENTS_FR = `<ul>
  <li>Être de nationalité marocaine.</li>
  <li>Être âgé d'au moins 18 ans et de 40 ans au maximum au cours de l'année en cours. La limite d'âge peut être prolongée d'une période équivalente aux services valables ou susceptibles d'être régularisés pour la retraite, sans dépasser 45 ans.</li>
  <li>Être titulaire du certificat de qualification professionnelle délivré par les établissements habilités conformément au décret n° 2.86.325, ou d'un diplôme équivalent.</li>
  <li>Être titulaire d'un <strong>permis de conduire de catégorie B</strong> (copie à joindre au dossier).</li>
  <li>25 % des postes sont réservés aux candidats ayant la qualité de résistant, pupille de la Nation, ancien militaire ou ancien combattant.</li>
  <li>7 % des postes sont réservés aux personnes en situation de handicap.</li>
</ul>`;
const REQUIREMENTS_AR = `<ul dir="rtl">
  <li>التوفر على الجنسية المغربية.</li>
  <li>أن يتراوح عمر المترشح بين 18 و40 سنة على الأكثر خلال السنة الجارية. ويمكن تمديد السن لفترة تعادل مدة الخدمات الصحيحة أو الممكن تصحيحها لأجل التقاعد، على ألا يتجاوز السن 45 سنة.</li>
  <li>التوفر على شهادة التأهيل المهني المسلمة من طرف المؤسسات المؤهلة لتسليم هذه الشهادة طبقاً للمرسوم رقم 2.86.325، أو إحدى الشهادات المعادلة لها.</li>
  <li>التوفر على <strong>رخصة السياقة من الصنف B</strong> (يجب إرفاق نسخة منها بملف الترشيح).</li>
  <li>تخصيص نسبة 25% من المناصب لفائدة المترشحين المتوفرين على صفة مقاوم أو مكفول الأمة أو عسكري قديم أو محارب قديم.</li>
  <li>تخصيص نسبة 7% لفائدة الأشخاص في وضعية إعاقة.</li>
</ul>`;
const APPLY_FR = `<p>Les candidatures doivent être déposées exclusivement par voie électronique sur le portail de l'emploi public : <a href="https://depot.emploi-public.ma" target="_blank" rel="noopener noreferrer">https://depot.emploi-public.ma</a></p>
<p><strong>Date limite :</strong> vendredi 18 décembre 2026 à 16h30.</p>
<p><strong>Dossier de candidature :</strong></p>
<ol>
  <li>Une demande manuscrite de participation au concours indiquant les nom et prénom, le numéro de téléphone, l'adresse personnelle et électronique, le grade et la spécialité choisis, avec signature.</li>
  <li>Un curriculum vitae (CV) accompagné d'une photographie récente.</li>
  <li>Une copie de la carte nationale d'identité électronique en cours de validité.</li>
  <li>Une copie certifiée conforme à l'original du diplôme requis (certificat de qualification professionnelle) ou d'un diplôme équivalent. Pour les diplômes délivrés par des établissements étrangers ou privés, joindre également une copie de la décision d'équivalence publiée au Bulletin officiel.</li>
  <li>Une copie du permis de conduire de catégorie B.</li>
  <li>Une copie de l'attestation ou de la carte justifiant la qualité de résistant, pupille de la Nation, ancien militaire ou personne en situation de handicap, délivrée par les autorités compétentes, pour les candidats concernés.</li>
  <li>Une autorisation définitive du chef de l'administration pour les candidats fonctionnaires ou employés, sous peine d'élimination de la liste des admis.</li>
</ol>
<p><strong>Conditions techniques :</strong> numériser tous les documents à l'aide d'un scanner, les enregistrer au format PDF. Lorsqu'un document comporte plusieurs pages, celles-ci peuvent être regroupées dans un seul fichier PDF. La taille de chaque fichier ne doit pas dépasser 1 Mo.</p>
<p><strong>Épreuves :</strong></p>
<ul>
  <li>Épreuve écrite (3 heures, coefficient 4) : question générale ou questions à choix multiples (QCM) portant sur différents sujets liés au secteur concerné, aux missions, aux spécialités demandées ou aux fonctions associées au grade.</li>
  <li>Épreuve orale ou pratique, ou les deux (15 à 30 minutes, coefficient 3) : discussion avec le jury sur différents sujets ou réalisation d'une épreuve pratique dans la spécialité demandée, afin d'évaluer la capacité du candidat à exercer les fonctions liées au grade.</li>
</ul>
<p><strong>Condition d'accès à l'épreuve orale :</strong> seuls les candidats ayant obtenu une note d'au moins 10/20 à l'épreuve écrite seront autorisés à passer l'épreuve orale.</p>
<p><strong>Remarques importantes :</strong></p>
<ul>
  <li>Tout dossier incomplet, ne respectant pas les conditions ou comportant des documents illisibles ne sera pas pris en considération.</li>
  <li>Les attestations de réussite ne sont pas acceptées. Aucun diplôme ou certificat ne sera accepté s'il ne correspond pas au niveau et à la spécialité exigés.</li>
  <li>Les candidats ayant la qualité de résistant, pupille de la Nation, ancien militaire ou ancien combattant doivent également présenter leurs demandes par l'intermédiaire des administrations chargées de la gestion de leurs affaires, en plus de leur inscription électronique dans les délais impartis.</li>
  <li>Si, au cours des différentes étapes du concours, il est constaté qu'un candidat déclaré admis ne remplit pas une ou plusieurs conditions ou a fourni de fausses informations, il sera remplacé par un candidat de la liste d'attente, selon l'ordre de mérite.</li>
  <li>Les listes des candidats admis aux épreuves écrite et orale seront publiées sur les sites officiels du ministère et de l'emploi public. La publication des listes tient lieu de convocation.</li>
</ul>`;
const APPLY_AR = `<p dir="rtl">يتم الترشيح عن طريق رفع نسخ إلكترونية واضحة من جميع الوثائق المطلوبة عبر بوابة التشغيل العمومي: <a href="https://depot.emploi-public.ma" target="_blank" rel="noopener noreferrer">https://depot.emploi-public.ma</a></p>
<p dir="rtl"><strong>آخر أجل للترشيح:</strong> الجمعة 18 دجنبر 2026 على الساعة الرابعة والنصف زوالاً (16:30).</p>
<p dir="rtl"><strong>ملف الترشيح:</strong></p>
<ol dir="rtl">
  <li>طلب خطي للمشاركة في مباراة التوظيف يتضمن الاسم الشخصي والعائلي، رقم الهاتف، العنوان الشخصي والإلكتروني، الدرجة والتخصص المختار، مع التوقيع.</li>
  <li>السيرة الذاتية للمترشح (CV) مرفقة بصورة حديثة.</li>
  <li>نسخة من البطاقة الوطنية للتعريف الإلكترونية سارية الصلاحية.</li>
  <li>نسخة مشهود بمطابقتها للأصل من الدبلوم المطلوب (شهادة التأهيل المهني) أو إحدى الشهادات المعادلة. وبالنسبة للمترشحين الحاصلين على شهادات مسلمة من مؤسسات أجنبية أو خاصة، يجب إرفاق نسخة من قرار المعادلة المنشور بالجريدة الرسمية.</li>
  <li>نسخة من رخصة السياقة من الصنف B.</li>
  <li>نسخة من الشهادة أو البطاقة المثبتة لصفة مقاوم أو مكفول الأمة أو عسكري قديم أو شخص في وضعية إعاقة، مسلمة من طرف السلطات المختصة، بالنسبة للمترشحين المعنيين.</li>
  <li>ترخيص نهائي من رئيس الإدارة بالنسبة للمترشحين الموظفين أو المستخدمين، تحت طائلة الحذف من لائحة الناجحين.</li>
</ol>
<p dir="rtl"><strong>الشروط التقنية:</strong> نسخ جميع الوثائق باستخدام الماسح الضوئي (Scanner) وحفظها في ملفات PDF. إذا كانت الوثيقة مكونة من عدة صفحات يمكن حفظ جميع الصفحات في ملف PDF واحد. يجب ألا يتجاوز حجم كل ملف 1 ميغابايت.</p>
<p dir="rtl"><strong>اختبارات المباراة:</strong></p>
<ul dir="rtl">
  <li>الاختبار الكتابي (3 ساعات، معامل 4): سؤال عام أو أسئلة متعددة الاختيارات (QCM) حول مواضيع مختلفة ذات صلة بالقطاع المعني أو بالمهام أو بالتخصصات المطلوبة أو بالوظائف المرتبطة بالدرجة المتبارى بشأنها.</li>
  <li>الاختبار الشفوي أو التطبيقي أو هما معاً (من 15 إلى 30 دقيقة، معامل 3): تناقش لجنة المباراة مع المترشح مواضيع مختلفة أو تخضعه لاختبار تطبيقي أو هما معاً في التخصص المطلوب، بهدف تقييم مدى قدرته على القيام بالمهام والوظائف المرتبطة بالدرجة.</li>
</ul>
<p dir="rtl"><strong>شرط اجتياز الاختبار الشفوي:</strong> يتأهل لاجتياز الاختبار الشفوي المترشحون الحاصلون على نقطة لا تقل عن 10 من 20 في الاختبار الكتابي.</p>
<p dir="rtl"><strong>ملاحظات هامة:</strong></p>
<ul dir="rtl">
  <li>كل ملف ترشيح غير مستوفٍ للشروط والوثائق المطلوبة أو تم تحميله بشكل غير جيد وغير مقروء لن يؤخذ بعين الاعتبار.</li>
  <li>لن يعتد بشواهد النجاح، ولن يقبل أي دبلوم أو شهادة لا تتوافق مع المستوى والتخصص المطلوبين.</li>
  <li>يتعين على المترشحين الحاملين لصفة مقاوم أو مكفول الأمة أو عسكري قديم أو محارب قديم تقديم طلباتهم عن طريق الإدارات المكلفة بتسيير شؤونهم، بالإضافة إلى التسجيل عبر البوابة الإلكترونية داخل الآجال المحددة.</li>
  <li>إذا ثبت خلال مراحل المباراة أن مترشحاً سبق الإعلان عن نجاحه لا يتوفر على شرط أو أكثر من شروط المشاركة، أو أدلى بمعلومات غير صحيحة أثناء التسجيل، فسيتم تعويضه بمترشح آخر مرتب حسب الاستحقاق في لائحة الانتظار.</li>
  <li>سيتم الإعلان عن المترشحات والمترشحين المقبولين لاجتياز الاختبار الكتابي والاختبار الشفوي بالموقع الإلكتروني للوزارة وببوابة التشغيل العمومي. ويعتبر نشر لوائح المترشحين المقبولين بمثابة استدعاء للمعنيين بالأمر.</li>
</ul>`;
async function main() {
    await mongoose.connect(MONGODB_URI);
    console.log('[AddConcours] Connected to MongoDB');
    const org = await upsertOrganization();
    console.log(`[AddConcours] Organization: ${org.slug} (${org._id})`);
    const rabat = await CityRegion.findOne({ slug: 'rabat' });
    if (!rabat)
        throw new Error('CityRegion "rabat" not found. Run the seed first or create the region.');
    const category = await upsertCategory('mecanique-automobile', 'Mécanique automobile', 'ميكانيك السيارات', 'wrench', 40);
    const slug = 'concours-matnuhpv-8-assistants-techniques-2eme-grade-mecanique-auto-2026';
    const payload = {
        title: {
            fr: "Concours de recrutement de 8 Assistants techniques de 2ème grade – Mécanique automobile / Réparation des véhicules",
            ar: "مباراة توظيف 8 مساعدين تقنيين من الدرجة الثانية – ميكانيك السيارات أو إصلاح المركبات",
        },
        slug,
        type: 'concours',
        organization: org._id,
        cityRegion: rabat._id,
        sector: category._id,
        // "Certificat de qualification professionnelle" (décret 2.86.325) — mapped to closest allowed enum.
        diplomaLevel: 'bac',
        contractType: 'fonction_publique',
        profile: { fr: 'Assistant technique de 2ème grade', ar: 'مساعد تقني من الدرجة الثانية' },
        numberOfPositions: 8,
        publicationDate: PUBLICATION_DATE,
        deadlineDate: DEADLINE,
        examDate: EXAM_DATE,
        description: {
            fr: `<p>Le Ministère de l’Aménagement du Territoire national, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement de <strong>huit (8) Assistants techniques de 2ème grade</strong>, spécialisés en <strong>mécanique automobile ou en réparation des véhicules</strong> et titulaires d'un <strong>permis de conduire de catégorie B</strong>.</p>
<p>Ce recrutement vise à renforcer les ressources humaines techniques du ministère dans le domaine de l'entretien et de la maintenance des véhicules. La mécanique automobile est un domaine professionnel consacré au fonctionnement, au diagnostic, à l'entretien et à la réparation des différents systèmes qui composent un véhicule (moteurs, transmission, freinage, direction, suspensions, équipements électriques et électroniques embarqués).</p>
<p>La réparation des véhicules repose sur la capacité à identifier les dysfonctionnements, à effectuer des contrôles techniques et à intervenir sur les composants mécaniques concernés, avec utilisation d'outils de diagnostic et d'équipements d'atelier. La maintenance préventive constitue aussi un aspect important de cette spécialité.</p>
<p>Les huit candidats retenus seront affectés à l'administration centrale ou aux services déconcentrés du ministère, selon les besoins de l'administration. Le permis de conduire de catégorie B constitue une exigence complémentaire expressément mentionnée dans l'avis de concours.</p>
<p><em>Note éditoriale : cette description explique le domaine professionnel de la mécanique automobile et de la réparation des véhicules. Elle ne constitue pas une liste officielle de missions supplémentaires définies par le ministère.</em></p>`,
            ar: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>ثمانية (8) مساعدين تقنيين من الدرجة الثانية</strong>، تخصص <strong>ميكانيك السيارات أو إصلاح المركبات</strong>، مع اشتراط التوفر على <strong>رخصة السياقة من الصنف B</strong>.</p>
<p dir="rtl">ويأتي هذا التوظيف في إطار تعزيز الموارد البشرية التقنية للوزارة بالكفاءات المتخصصة في مجال صيانة المركبات وإصلاحها. يعتبر تخصص ميكانيك السيارات من المجالات التقنية والمهنية التي تهتم بدراسة كيفية اشتغال المركبات وتشخيص الأعطاب التي قد تصيب مختلف مكوناتها، بالإضافة إلى إجراء عمليات الصيانة والإصلاح الضرورية (المحرك، نظام نقل الحركة، نظام الفرامل، نظام التوجيه، نظام التعليق، التجهيزات الكهربائية والإلكترونية).</p>
<p dir="rtl">أما إصلاح المركبات فيرتبط بالقدرة على تحديد أسباب الأعطاب واستعمال أدوات الفحص والتشخيص المناسبة، ثم التدخل التقني لإصلاح الأجزاء المتضررة أو استبدالها عند الحاجة. وتشكل الصيانة الوقائية جانباً مهماً من هذا التخصص.</p>
<p dir="rtl">وسيتم تعيين المترشحين الناجحين بالإدارة المركزية أو بالمصالح اللاممركزة التابعة للوزارة، وفقاً لحاجيات الإدارة. وتشكل رخصة السياقة من الصنف B شرطاً إضافياً منصوصاً عليه صراحة في إعلان المباراة، ويتعين إرفاق نسخة منها بملف الترشيح.</p>
<p dir="rtl"><em>ملاحظة تحريرية: هذا الوصف توضيحي للمجال المهني لميكانيك السيارات وإصلاح المركبات، ولا يمثل قائمة رسمية لمهام إضافية غير واردة في إعلان المباراة.</em></p>`,
        },
        requirements: { fr: REQUIREMENTS_FR, ar: REQUIREMENTS_AR },
        howToApply: { fr: APPLY_FR, ar: APPLY_AR },
        officialLink: OFFICIAL_LINK,
        source: 'emploi-public.ma',
        status: 'published',
        featured: false,
        tags: ['concours', 'assistant-technique', 'mecanique-auto', 'reparation-vehicules', 'permis-b', 'rabat', 'matnuhpv'],
    };
    const res = await Announcement.updateOne({ slug }, { $set: payload, $setOnInsert: { views: 0 } }, { upsert: true });
    if (res.upsertedCount && res.upsertedCount > 0) {
        console.log(`  + created: ${slug}`);
    }
    else {
        console.log(`  ~ updated: ${slug}`);
    }
    console.log('[AddConcours] Done.');
    await mongoose.disconnect();
}
main().catch((err) => {
    console.error('[AddConcours] Failed:', err);
    process.exit(1);
});
