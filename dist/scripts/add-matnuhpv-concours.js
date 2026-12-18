import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Announcement, Category, CityRegion, Organization } from '../models/index.js';
dotenv.config();
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/postily_ma';
const DAY = 24 * 60 * 60 * 1000;
function slugify(input) {
    return input
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 180);
}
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
const COMMON_REQUIREMENTS_FR = `<ul>
  <li>Être de nationalité marocaine.</li>
  <li>Être âgé(e) de 18 ans au moins et de 40 ans au plus. La limite d'âge supérieure peut être prolongée d'une durée équivalente aux services valables ou susceptibles d'être validés pour la retraite, sans dépasser 45 ans.</li>
  <li>Être titulaire du diplôme de <strong>Technicien spécialisé</strong>, délivré par un établissement de formation professionnelle créé conformément au décret n° 2.86.325, ou d'un diplôme reconnu équivalent conformément à la réglementation en vigueur.</li>
  <li>Le diplôme doit correspondre au niveau et à la spécialité exigés pour le poste concerné.</li>
  <li>25 % des postes sont réservés aux candidats ayant la qualité de résistant, pupille de la Nation, ancien militaire ou ancien combattant.</li>
  <li>7 % des postes sont réservés aux personnes en situation de handicap.</li>
</ul>`;
const COMMON_REQUIREMENTS_AR = `<ul dir="rtl">
  <li>أن يكون المترشح مغربي الجنسية.</li>
  <li>أن يتراوح عمره بين 18 و40 سنة على الأكثر، مع إمكانية تمديد الحد الأقصى للسن بمدة تعادل الخدمات الصحيحة أو القابلة للتصحيح لأجل التقاعد، دون تجاوز 45 سنة.</li>
  <li>التوفر على دبلوم <strong>تقني متخصص</strong> مسلم من طرف إحدى مؤسسات التكوين المهني المحدثة بموجب المرسوم رقم 2.86.325، أو شهادة معادلة لها وفقاً للنظام الجاري به العمل.</li>
  <li>يجب أن يتوافق الدبلوم مع المستوى والتخصص المطلوبين للمنصب.</li>
  <li>تخصيص 25% من المناصب للمترشحين المتوفرين على صفة مقاوم أو مكفول الأمة أو عسكري قديم أو محارب قديم.</li>
  <li>تخصيص 7% من المناصب للأشخاص في وضعية إعاقة.</li>
</ul>`;
const COMMON_APPLY_FR = `<p>Les candidatures doivent être déposées électroniquement sur le portail officiel : <a href="https://depot.emploi-public.ma/" target="_blank" rel="noopener noreferrer">https://depot.emploi-public.ma/</a></p>
<p><strong>Date limite :</strong> 18 décembre 2026 à 16h30.</p>
<p><strong>Dossier de candidature :</strong></p>
<ol>
  <li>Demande manuscrite signée indiquant le nom, prénom, numéro de téléphone, adresse personnelle et électronique, grade et spécialité choisie.</li>
  <li>CV avec photo récente.</li>
  <li>Copie de la CNIE en cours de validité.</li>
  <li>Copie certifiée conforme du diplôme requis.</li>
  <li>Copie du certificat ou de la carte justifiant le statut particulier, le cas échéant.</li>
  <li>Autorisation définitive du chef de l'administration pour les fonctionnaires ou salariés concernés.</li>
</ol>
<p><strong>Conditions techniques :</strong> les documents doivent être numérisés (scanner), enregistrés en format PDF, chaque fichier ne doit pas dépasser 1 Mo. Les documents comportant plusieurs pages peuvent être regroupés dans un seul fichier PDF.</p>
<p><strong>Épreuves :</strong> épreuve écrite (3h, coefficient 3) portant sur des questions générales ou QCM liés au secteur/spécialité/fonctions ; épreuve orale ou pratique, ou les deux (15 à 30 min, coefficient 2). Seuls les candidats ayant obtenu au moins 12/20 à l'écrit sont admis à l'épreuve orale.</p>`;
const COMMON_APPLY_AR = `<p dir="rtl">يجب إيداع الترشيحات إلكترونياً عبر البوابة الرسمية: <a href="https://depot.emploi-public.ma/" target="_blank" rel="noopener noreferrer">https://depot.emploi-public.ma/</a></p>
<p dir="rtl"><strong>آخر أجل:</strong> 18 دجنبر 2026 على الساعة 16:30.</p>
<p dir="rtl"><strong>ملف الترشيح:</strong></p>
<ol dir="rtl">
  <li>طلب خطي للمشاركة يتضمن الاسم الشخصي والعائلي ورقم الهاتف والعنوان الشخصي والبريد الإلكتروني والدرجة والتخصص المختار، مع التوقيع.</li>
  <li>سيرة ذاتية مرفقة بصورة حديثة.</li>
  <li>نسخة من بطاقة التعريف الوطنية الإلكترونية سارية الصلاحية.</li>
  <li>نسخة مشهود بمطابقتها للأصل من الدبلوم المطلوب.</li>
  <li>نسخة من الشهادة أو البطاقة المثبتة للصفة الخاصة عند الاقتضاء.</li>
  <li>ترخيص نهائي من رئيس الإدارة بالنسبة للموظفين والمستخدمين المعنيين.</li>
</ol>
<p dir="rtl"><strong>شروط تقنية:</strong> يجب أن تكون الوثائق ممسوحة ضوئياً بصيغة PDF وألا يتجاوز حجم كل ملف 1 ميغابايت. يمكن تجميع الوثائق متعددة الصفحات في ملف PDF واحد.</p>
<p dir="rtl"><strong>الاختبارات:</strong> اختبار كتابي (3 ساعات، معامل 3) يتضمن أسئلة عامة أو أسئلة متعددة الاختيارات مرتبطة بالقطاع/التخصص/المهام؛ واختبار شفوي أو تطبيقي أو هما معاً (15 إلى 30 دقيقة، معامل 2). يشترط الحصول على 12/20 على الأقل في الكتابي لاجتياز الشفوي.</p>`;
const OFFICIAL_LINK = 'https://www.emploi-public.ma/fr/concours/details/aaa4f0f2-70eb-4542-bbaa-2e7bd61b3358';
const DEADLINE = new Date('2026-12-18T16:30:00+01:00');
const EXAM_DATE = new Date('2027-01-03T09:00:00+01:00');
const PUBLICATION_DATE = new Date('2026-05-01T08:00:00+01:00');
const POSTS = [
    {
        titleFr: "Concours de recrutement de 13 Techniciens de 3ème grade – Urbanisme et BTP",
        titleAr: "مباراة توظيف 13 تقنياً من الدرجة الثالثة – التعمير والبناء",
        slug: "concours-matnuhpv-13-techniciens-3eme-grade-urbanisme-btp-2026",
        sectorSlug: "urbanisme-btp",
        sectorNameFr: "Urbanisme & BTP",
        sectorNameAr: "التعمير والبناء والأشغال العمومية",
        sectorIcon: "building-2",
        sectorOrder: 20,
        positions: 13,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire National, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement de <strong>treize (13) Techniciens de 3ème grade</strong> dans les domaines de l’urbanisme, de l’architecture et du bâtiment.</p>
<p>Ce recrutement s'inscrit dans le cadre du renforcement des compétences techniques du Ministère et de ses services administratifs, notamment dans les domaines liés à l'aménagement du territoire, à la planification urbaine et aux activités techniques de construction.</p>
<p>Les spécialités concernées par ce recrutement comprennent l'urbanisme, l'architecture, le génie civil, le bâtiment ainsi que le dessin de bâtiment. Les candidats doivent être titulaires d'un diplôme de Technicien spécialisé délivré par un établissement de formation professionnelle reconnu conformément aux dispositions réglementaires en vigueur, ou d'un diplôme équivalent.</p>
<p>Les candidats admis seront affectés à l'administration centrale ou aux services déconcentrés du Ministère, selon les besoins de l'administration.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>ثلاثة عشر (13) تقنياً من الدرجة الثالثة</strong> في مجالات التعمير والهندسة المعمارية والبناء.</p>
<p dir="rtl">تندرج هذه المباراة في إطار تعزيز الموارد البشرية التقنية للوزارة ومصالحها الإدارية، من خلال استقطاب كفاءات متخصصة في المجالات المرتبطة بإعداد التراب والتخطيط الحضري ومجالات البناء والأشغال التقنية.</p>
<p dir="rtl">تشمل التخصصات المطلوبة التعمير والهندسة المعمارية والهندسة المدنية والبناء ورسم البناء. ويشترط في المترشحين التوفر على دبلوم تقني متخصص مسلم من مؤسسة للتكوين المهني معترف بها وفق المقتضيات القانونية الجاري بها العمل، أو شهادة معادلة.</p>
<p dir="rtl">سيتم تعيين المترشحين الناجحين بالإدارة المركزية أو المصالح اللاممركزة التابعة للوزارة.</p>`,
        tags: ["concours", "urbanisme", "btp", "technicien", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement de 5 Techniciens de 3ème grade – Gestion et Comptabilité",
        titleAr: "مباراة توظيف 5 تقنيين من الدرجة الثالثة – التدبير والمحاسبة",
        slug: "concours-matnuhpv-5-techniciens-3eme-grade-gestion-comptabilite-2026",
        sectorSlug: "gestion-comptabilite",
        sectorNameFr: "Gestion & Comptabilité",
        sectorNameAr: "التدبير والمحاسبة",
        sectorIcon: "calculator",
        sectorOrder: 21,
        positions: 5,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire National, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement de <strong>cinq (5) Techniciens de 3ème grade</strong> dans le domaine de la gestion des entreprises et de l'administration.</p>
<p>Cette opportunité de recrutement concerne les candidats disposant d'une formation spécialisée dans les domaines de la gestion des entreprises, de la comptabilité et de la finance ou de la gestion de bureau. Elle vise à renforcer les compétences administratives et de gestion au sein des différentes structures du Ministère.</p>
<p>Les spécialités ouvertes dans le cadre de ce concours sont la gestion des entreprises, la comptabilité et la finance ainsi que la gestion de bureau. Les candidats doivent être titulaires d'un diplôme de Technicien spécialisé délivré par un établissement de formation professionnelle reconnu conformément aux dispositions réglementaires en vigueur, ou d'un diplôme équivalent.</p>
<p>Les candidats admis seront affectés à l'administration centrale ou aux services déconcentrés du Ministère. Le nombre total de postes ouverts dans cette catégorie est fixé à cinq (5).</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>خمسة (5) تقنيين من الدرجة الثالثة</strong> في مجال التدبير الإداري وتدبير المقاولات.</p>
<p dir="rtl">تستهدف هذه المباراة المترشحين الحاصلين على تكوين متخصص في تدبير المقاولات أو المحاسبة والمالية أو تسيير المكتب، وذلك في إطار تعزيز الكفاءات الإدارية والتدبيرية داخل مختلف المصالح التابعة للوزارة.</p>
<p dir="rtl">تشمل التخصصات المفتوحة تدبير المقاولات، والمحاسبة والمالية، وتسيير المكتب. ويشترط التوفر على دبلوم تقني متخصص مسلم من مؤسسة للتكوين المهني معترف بها وفق المقتضيات القانونية الجاري بها العمل، أو شهادة معادلة.</p>
<p dir="rtl">سيتم تعيين المترشحين الناجحين بالإدارة المركزية أو المصالح اللاممركزة التابعة للوزارة. ويبلغ عدد المناصب المخصصة لهذه التخصصات خمسة مناصب.</p>`,
        tags: ["concours", "gestion", "comptabilite", "technicien", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement de 4 Techniciens de 3ème grade – Réseaux Informatiques",
        titleAr: "مباراة توظيف 4 تقنيين من الدرجة الثالثة – الشبكات المعلوماتية",
        slug: "concours-matnuhpv-4-techniciens-3eme-grade-reseaux-informatiques-2026",
        sectorSlug: "ingenieur",
        sectorNameFr: "Ingénierie & IT",
        sectorNameAr: "الهندسة والمعلوميات",
        sectorIcon: "cpu",
        sectorOrder: 2,
        positions: 4,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire National, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement de <strong>quatre (4) Techniciens de 3ème grade</strong> dans la spécialité des réseaux informatiques.</p>
<p>Cette opportunité s'adresse aux candidats titulaires d'une formation professionnelle spécialisée en informatique, avec une spécialisation en réseaux informatiques. Elle concerne les profils techniques souhaitant intégrer l'administration publique et participer aux activités informatiques des structures centrales ou territoriales du Ministère.</p>
<p>La spécialité officiellement mentionnée dans l'avis de concours est « Réseaux informatiques », relevant de la branche informatique. Le diplôme requis est un diplôme de Technicien spécialisé délivré par un établissement de formation professionnelle créé conformément au décret n° 2.86.325, ou un diplôme équivalent conformément à la réglementation en vigueur.</p>
<p>Le nombre de postes réservés à cette spécialité est fixé à quatre (4). Les candidats admis seront affectés à l'administration centrale ou aux services déconcentrés du Ministère.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>أربعة (4) تقنيين من الدرجة الثالثة</strong> في تخصص الشبكات المعلوماتية.</p>
<p dir="rtl">تستهدف هذه المباراة المترشحين الحاصلين على تكوين مهني متخصص في مجال الإعلاميات، وتحديداً تخصص الشبكات المعلوماتية، والراغبين في الالتحاق بالإدارة العمومية والمساهمة في الأنشطة التقنية المعلوماتية بمختلف المصالح المركزية واللاممركزة التابعة للوزارة.</p>
<p dir="rtl">التخصص المحدد في الإعلان الرسمي هو الشبكات المعلوماتية، ضمن شعبة الإعلاميات. ويشترط في المترشحين الحصول على دبلوم تقني متخصص مسلم من مؤسسة للتكوين المهني المحدثة بموجب المرسوم رقم 2.86.325، أو شهادة معادلة وفقاً للنظام الجاري به العمل.</p>
<p dir="rtl">تم تحديد عدد المناصب المفتوحة في هذا التخصص في أربعة مناصب، وسيتم تعيين المترشحين الناجحين بالإدارة المركزية أو المصالح اللاممركزة التابعة للوزارة.</p>`,
        tags: ["concours", "informatique", "reseaux", "technicien", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement de 2 Techniciens de 3ème grade – Techniques de Secrétariat",
        titleAr: "مباراة توظيف تقنيين اثنين من الدرجة الثالثة – تقنيات كتابة الإدارة",
        slug: "concours-matnuhpv-2-techniciens-3eme-grade-secretariat-administration-2026",
        sectorSlug: "administration-publique",
        sectorNameFr: "Administration Publique",
        sectorNameAr: "الإدارة العمومية",
        sectorIcon: "landmark",
        sectorOrder: 1,
        positions: 2,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire National, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement de <strong>deux (2) Techniciens de 3ème grade</strong> dans la spécialité des techniques de secrétariat.</p>
<p>Cette opportunité de recrutement s'adresse aux candidats disposant d'une formation professionnelle spécialisée dans les techniques de secrétariat et les activités administratives. Elle vise à intégrer de nouveaux profils techniques au sein de l'administration centrale ou des services déconcentrés du Ministère.</p>
<p>La spécialité officiellement ouverte dans le cadre de ce concours est celle des techniques de secrétariat. Le nombre de postes disponibles est fixé à deux (2).</p>
<p>Les candidats doivent être titulaires d'un diplôme de Technicien spécialisé délivré par un établissement de formation professionnelle créé conformément au décret n° 2.86.325, ou d'un diplôme équivalent conformément aux dispositions réglementaires en vigueur.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>تقنيين اثنين (2) من الدرجة الثالثة</strong> في تخصص تقنيات كتابة الإدارة.</p>
<p dir="rtl">تستهدف هذه المباراة المترشحين الحاصلين على تكوين مهني متخصص في تقنيات كتابة الإدارة والأنشطة الإدارية، وذلك بهدف تعزيز الموارد البشرية التقنية داخل الإدارة المركزية أو المصالح اللاممركزة التابعة للوزارة.</p>
<p dir="rtl">التخصص المفتوح في هذه المباراة هو تقنيات كتابة الإدارة، وقد تم تحديد عدد المناصب المخصصة له في منصبين.</p>
<p dir="rtl">ويشترط في المترشحين الحصول على دبلوم تقني متخصص مسلم من مؤسسة للتكوين المهني المحدثة بموجب المرسوم رقم 2.86.325، أو شهادة معادلة وفقاً للمقتضيات التنظيمية الجاري بها العمل.</p>`,
        tags: ["concours", "secretariat", "administration", "technicien", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement de 2 Techniciens de 3ème grade – Programmation Informatique",
        titleAr: "مباراة توظيف تقنيين اثنين من الدرجة الثالثة – البرمجة المعلوماتية",
        slug: "concours-matnuhpv-2-techniciens-3eme-grade-programmation-informatique-2026",
        sectorSlug: "ingenieur",
        sectorNameFr: "Ingénierie & IT",
        sectorNameAr: "الهندسة والمعلوميات",
        sectorIcon: "cpu",
        sectorOrder: 2,
        positions: 2,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire National, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement de <strong>deux (2) Techniciens de 3ème grade</strong> dans la spécialité de la programmation informatique.</p>
<p>Ce recrutement concerne les candidats disposant d'une formation professionnelle spécialisée en informatique et plus précisément en programmation informatique. Il représente une opportunité d'intégrer l'administration publique dans le cadre d'un recrutement destiné à renforcer les compétences techniques des services du Ministère.</p>
<p>La spécialité officiellement mentionnée dans l'avis est la programmation informatique, relevant de la branche informatique. Le nombre de postes ouverts est fixé à deux (2).</p>
<p>Les candidats admis seront affectés à l'administration centrale ou aux services déconcentrés du Ministère, selon les besoins de l'administration.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>تقنيين اثنين (2) من الدرجة الثالثة</strong> في تخصص البرمجة المعلوماتية.</p>
<p dir="rtl">تستهدف هذه المباراة المترشحين الحاصلين على تكوين مهني متخصص في مجال الإعلاميات، وبالخصوص البرمجة المعلوماتية، وتشكل فرصة للالتحاق بالإدارة العمومية والمساهمة في تعزيز الكفاءات التقنية داخل مختلف مصالح الوزارة.</p>
<p dir="rtl">التخصص المحدد في الإعلان الرسمي هو البرمجة المعلوماتية، ضمن شعبة الإعلاميات، وقد تم تحديد عدد المناصب المفتوحة في منصبين.</p>
<p dir="rtl">سيتم تعيين المترشحين الناجحين بالإدارة المركزية أو المصالح اللاممركزة التابعة للوزارة وفقاً لحاجيات الإدارة.</p>`,
        tags: ["concours", "informatique", "programmation", "developpement", "technicien", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement d'un Technicien de 3ème grade – Audiovisuel, Spécialité Image",
        titleAr: "مباراة توظيف تقني من الدرجة الثالثة – السمعي البصري، تخصص الصورة",
        slug: "concours-matnuhpv-1-technicien-3eme-grade-audiovisuel-image-2026",
        sectorSlug: "audiovisuel",
        sectorNameFr: "Audiovisuel & Communication",
        sectorNameAr: "السمعي البصري والتواصل",
        sectorIcon: "camera",
        sectorOrder: 22,
        positions: 1,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire National, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement d'<strong>un (1) Technicien de 3ème grade</strong> dans le domaine de l'audiovisuel, spécialité image.</p>
<p>Cette opportunité s'adresse aux candidats disposant d'une formation professionnelle spécialisée dans le secteur audiovisuel et plus particulièrement dans le domaine de l'image. Elle s'inscrit dans le cadre du recrutement de compétences techniques destinées à intégrer les structures administratives du Ministère.</p>
<p>La spécialité officiellement indiquée dans l'avis de concours est « Image », relevant de la branche audiovisuelle. Un seul poste est ouvert dans cette spécialité.</p>
<p>Les candidats admis seront affectés à l'administration centrale ou aux services déconcentrés du Ministère.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>تقني واحد (1) من الدرجة الثالثة</strong> في مجال السمعي البصري، تخصص الصورة.</p>
<p dir="rtl">تستهدف هذه المباراة المترشحين الحاصلين على تكوين مهني متخصص في المجال السمعي البصري، وبالخصوص تخصص الصورة، وذلك في إطار استقطاب كفاءات تقنية للالتحاق بمختلف الهياكل الإدارية التابعة للوزارة.</p>
<p dir="rtl">التخصص المحدد في الإعلان الرسمي هو الصورة ضمن شعبة السمعي البصري، وقد تم تخصيص منصب واحد لهذا التخصص.</p>
<p dir="rtl">سيتم تعيين المترشح الناجح بالإدارة المركزية أو المصالح اللاممركزة التابعة للوزارة.</p>`,
        tags: ["concours", "audiovisuel", "image", "technicien", "rabat", "matnuhpv"],
    },
];
async function main() {
    await mongoose.connect(MONGODB_URI);
    console.log('[AddConcours] Connected to MongoDB');
    const org = await upsertOrganization();
    console.log(`[AddConcours] Organization: ${org.slug} (${org._id})`);
    const rabat = await CityRegion.findOne({ slug: 'rabat' });
    if (!rabat) {
        throw new Error('CityRegion "rabat" not found. Run the seed first or create the region.');
    }
    let created = 0;
    let updated = 0;
    for (const post of POSTS) {
        const category = await upsertCategory(post.sectorSlug, post.sectorNameFr, post.sectorNameAr, post.sectorIcon, post.sectorOrder);
        const payload = {
            title: { fr: post.titleFr, ar: post.titleAr },
            slug: post.slug,
            type: 'concours',
            organization: org._id,
            cityRegion: rabat._id,
            sector: category._id,
            diplomaLevel: 'bac2',
            contractType: 'fonction_publique',
            profile: { fr: 'Technicien de 3ème grade', ar: 'تقني من الدرجة الثالثة' },
            numberOfPositions: post.positions,
            publicationDate: PUBLICATION_DATE,
            deadlineDate: DEADLINE,
            examDate: EXAM_DATE,
            description: { fr: post.descriptionFr, ar: post.descriptionAr },
            requirements: { fr: COMMON_REQUIREMENTS_FR, ar: COMMON_REQUIREMENTS_AR },
            howToApply: { fr: COMMON_APPLY_FR, ar: COMMON_APPLY_AR },
            officialLink: OFFICIAL_LINK,
            source: 'emploi-public.ma',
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
    console.log(`[AddConcours] Done. created=${created} updated=${updated}`);
    await mongoose.disconnect();
}
main().catch((err) => {
    console.error('[AddConcours] Failed:', err);
    process.exit(1);
});
