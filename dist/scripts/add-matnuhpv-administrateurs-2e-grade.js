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
const COMMON_REQUIREMENTS_FR = `<ul>
  <li>Être de nationalité marocaine.</li>
  <li>Être âgé(e) d'au moins 18 ans et de 45 ans au plus au cours de l'année en cours, selon la formulation de l'avis. La limite d'âge supérieure peut être prolongée d'une durée équivalente aux services valables ou susceptibles d'être validés pour la retraite, sans dépasser 45 ans.</li>
  <li>Être titulaire du diplôme d'études supérieures approfondies, du diplôme d'études supérieures spécialisées, du Master, du Master spécialisé ou de l'un des diplômes prévus à l'article 9 du décret n° 2.06.377 du 20 kaada 1431 (29 octobre 2010) portant statut particulier du corps interministériel des administrateurs.</li>
  <li>Le diplôme doit correspondre au niveau et à la spécialité exigés pour le poste concerné.</li>
  <li>25 % des postes sont réservés aux personnes ayant la qualité de résistant, pupille de la Nation, ancien militaire ou ancien combattant ; 7 % sont réservés aux personnes en situation de handicap.</li>
</ul>`;
const COMMON_REQUIREMENTS_AR = `<ul dir="rtl">
  <li>التوفر على الجنسية المغربية.</li>
  <li>أن يتراوح عمر المترشح بين 18 سنة على الأقل و45 سنة على الأكثر خلال السنة الجارية، وفق صياغة الإعلان. ويمكن تمديد الحد الأقصى للسن بمدة تعادل الخدمات الصحيحة أو القابلة للتصحيح لأجل التقاعد، دون تجاوز 45 سنة.</li>
  <li>التوفر على دبلوم الدراسات العليا المعمقة أو الدراسات العليا المتخصصة أو الماستر أو الماستر المتخصص أو إحدى الشهادات المنصوص عليها في المادة 9 من المرسوم رقم 2.06.377 الصادر في 20 ذي القعدة 1431 (29 أكتوبر 2010) بشأن النظام الأساسي الخاص بهيئة المتصرفين المشتركة بين الوزارات.</li>
  <li>يجب أن يتوافق الدبلوم مع المستوى والتخصص المطلوبين للمنصب.</li>
  <li>تخصيص نسبة 25% من المناصب للمترشحين المتوفرين على صفة مقاوم أو مكفول الأمة أو عسكري قديم أو محارب قديم، ونسبة 7% للأشخاص في وضعية إعاقة.</li>
</ul>`;
const COMMON_APPLY_FR = `<p>La candidature s'effectue par le dépôt électronique de copies lisibles de toutes les pièces requises sur le portail de l'emploi public : <a href="http://ma.public-emploi.depot" target="_blank" rel="noopener noreferrer">ma.public-emploi.depot</a>.</p>
<p><strong>Date limite :</strong> vendredi 18 décembre 2026 à 16 h 30.</p>
<p><strong>Dossier de candidature :</strong></p>
<ol>
  <li>Demande manuscrite ou écrite de participation indiquant les nom et prénom, le numéro de téléphone, l'adresse personnelle et électronique, le grade et la spécialité choisie, avec signature.</li>
  <li>Curriculum vitae (CV) comportant une photo récente.</li>
  <li>Copie de la carte nationale d'identité électronique en cours de validité.</li>
  <li>Copie certifiée conforme à l'original du diplôme requis ou d'un diplôme équivalent reconnu conformément aux dispositions en vigueur. Pour les diplômes délivrés par des établissements étrangers ou privés, joindre une copie de la décision d'équivalence publiée au Bulletin officiel.</li>
  <li>Copie de l'attestation ou de la carte justifiant la qualité de résistant, pupille de la Nation, ancien militaire ou personne en situation de handicap, délivrée par les autorités compétentes, pour les candidats concernés.</li>
  <li>Autorisation définitive du chef de l'administration pour les candidats fonctionnaires ou employés, sous peine de radiation de la liste des admis.</li>
</ol>
<p><strong>Conditions techniques :</strong> les documents doivent être numérisés au moyen d'un scanner, enregistrés au format PDF. Si un document comporte plusieurs pages, toutes les pages peuvent être regroupées dans un seul fichier PDF. La taille de chaque fichier ne doit pas dépasser 1 Mo.</p>
<p><strong>Épreuves :</strong></p>
<ul>
  <li>Épreuve écrite (3 heures, coefficient 4) : question générale ou questions à choix multiples (QCM) portant sur les missions ou fonctions à exercer, les attributions du ministère ou les spécialités demandées.</li>
  <li>Épreuve orale et/ou pratique (15 à 30 minutes, coefficient 3) : discussion avec le jury sur des sujets et questions liés aux attributions du secteur concerné, ou épreuve pratique relevant des missions du corps des administrateurs, ou les deux.</li>
</ul>
<p>Seuls les candidats ayant obtenu au moins 12/20 à l'épreuve écrite sont admis à passer l'épreuve orale.</p>`;
const COMMON_APPLY_AR = `<p dir="rtl">يتم الترشيح عبر إيداع نسخ إلكترونية واضحة لجميع الوثائق المطلوبة في بوابة التشغيل العمومي: <a href="http://ma.public-emploi.depot" target="_blank" rel="noopener noreferrer">ma.public-emploi.depot</a>.</p>
<p dir="rtl"><strong>آخر أجل:</strong> يوم الجمعة 18 دجنبر 2026 على الساعة الرابعة والنصف بعد الزوال (16:30).</p>
<p dir="rtl"><strong>ملف الترشيح:</strong></p>
<ol dir="rtl">
  <li>طلب للمشاركة في المباراة يتضمن الاسم الشخصي والعائلي ورقم الهاتف والعنوان الشخصي والبريد الإلكتروني والدرجة والتخصص المختار، مع التوقيع.</li>
  <li>سيرة ذاتية (CV) مرفقة بصورة حديثة للمترشح(ة).</li>
  <li>نسخة من البطاقة الوطنية للتعريف الإلكترونية سارية الصلاحية.</li>
  <li>نسخة مصادق على مطابقتها للأصل من الدبلوم المطلوب أو شهادة معادلة وفق المقتضيات الجاري بها العمل. وبالنسبة للشهادات المسلمة من مؤسسات أجنبية أو خاصة، ترفق بنسخة من قرار المعادلة المنشور بالجريدة الرسمية.</li>
  <li>نسخة من الشهادة أو البطاقة التي تثبت صفة مقاوم أو مكفول الأمة أو عسكري قديم أو شخص في وضعية إعاقة، مسلمة من السلطات المختصة، بالنسبة للمعنيين بالأمر.</li>
  <li>ترخيص نهائي من رئيس الإدارة بالنسبة للموظفين أو المستخدمين، تحت طائلة التشطيب من لائحة الناجحين.</li>
</ol>
<p dir="rtl"><strong>شروط تقنية:</strong> يجب نسخ الوثائق باستخدام الماسح الضوئي (Scanner) وحفظها في ملفات PDF. إذا كانت الوثيقة مكونة من عدة صفحات يمكن جمعها في ملف PDF واحد. يجب ألا يتجاوز حجم كل ملف 1 ميغابايت.</p>
<p dir="rtl"><strong>الاختبارات:</strong></p>
<ul dir="rtl">
  <li>الاختبار الكتابي (3 ساعات، معامل 4): سؤال عام أو أسئلة متعددة الاختيارات (QCM) تتعلق بالمهام أو الوظائف المطلوب شغلها أو باختصاصات الوزارة أو بالتخصصات المطلوبة.</li>
  <li>الاختبار الشفوي و/أو التطبيقي (من 15 إلى 30 دقيقة، معامل 3): مناقشة مع لجنة المباراة حول مواضيع وقضايا مرتبطة باختصاصات القطاع المعني، أو اجتياز اختبار تطبيقي يدخل ضمن مهام هيئة المتصرفين، أو الأمرين معاً.</li>
</ul>
<p dir="rtl">لا يجتاز الاختبار الشفوي إلا المترشحون الحاصلون على نقطة لا تقل عن 12 من 20 في الاختبار الكتابي.</p>`;
const OFFICIAL_LINK = 'https://www.matnuhpv.gov.ma/fr/concours/';
const DEADLINE = new Date('2026-12-18T16:30:00+01:00');
const EXAM_DATE = new Date('2027-01-03T09:00:00+01:00');
const PUBLICATION_DATE = new Date('2026-05-02T08:00:00+01:00');
const POSTS = [
    {
        titleFr: "Concours de recrutement de 2 Administrateurs de 2ème grade – Droit des contrats et immobilier",
        titleAr: "مباراة توظيف متصرفين اثنين من الدرجة الثانية – قانون العقود والعقار",
        slug: "concours-matnuhpv-2-administrateurs-2eme-grade-droit-contrats-immobilier-2026",
        sectorSlug: "juridique",
        sectorNameFr: "Juridique & Réglementation",
        sectorNameAr: "القانون والتنظيم",
        sectorIcon: "scale",
        sectorOrder: 30,
        positions: 2,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire National, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement de <strong>2 Administrateurs de 2ème grade</strong> spécialisés en <strong>Droit des contrats et immobilier</strong>.</p>
<p>Cette spécialité porte sur l'analyse juridique des contrats et des opérations immobilières, deux domaines essentiels dans l'action d'une administration publique chargée de l'aménagement du territoire, de l'urbanisme et de l'habitat. Le droit des contrats permet d'examiner la formation des engagements, les conditions de validité, les obligations des parties, l'exécution des conventions, les conséquences de l'inexécution ainsi que les mécanismes de responsabilité et de règlement des différends. Dans un contexte administratif, ces connaissances peuvent contribuer à la préparation, à l'analyse et au suivi des actes et conventions conclus par l'administration, dans le respect des textes applicables et des principes de sécurité juridique.</p>
<p>La dimension immobilière concerne notamment la compréhension des droits portant sur les biens, des actes relatifs à la propriété, des règles de publicité foncière et des opérations susceptibles d'avoir une incidence sur le foncier. Elle suppose une lecture rigoureuse des documents juridiques et une capacité à identifier les effets d'une situation foncière sur un projet ou une procédure. Les questions immobilières peuvent être liées aux opérations d'aménagement, aux projets urbains, à l'habitat et aux relations entre les différents intervenants concernés.</p>
<p>Un profil relevant de cette spécialité doit être capable de raisonner à partir de textes, de qualifier juridiquement des faits, de repérer les risques contractuels et de présenter une analyse structurée. Les missions concrètes dépendront des besoins du service d'affectation (administration centrale ou services déconcentrés).</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>متصرفين اثنين من الدرجة الثانية</strong> متخصصين في <strong>قانون العقود والعقار</strong>.</p>
<p dir="rtl">يهتم هذا التخصص بالتحليل القانوني للعقود والعمليات العقارية، وهما مجالان يرتبطان بقواعد أساسية في عمل الإدارة العمومية المكلفة بإعداد التراب والتعمير والإسكان. يتيح قانون العقود دراسة كيفية تكوين الالتزامات، وشروط صحة الاتفاقات، وحقوق الأطراف والتزاماتهم، وتنفيذ العقود، والآثار المترتبة عن عدم التنفيذ، فضلاً عن قواعد المسؤولية وآليات تسوية النزاعات.</p>
<p dir="rtl">أما الجانب العقاري فيتعلق بفهم الحقوق الواردة على العقارات، والتصرفات المرتبطة بالملكية، وقواعد الإشهار العقاري، والعمليات التي يمكن أن تؤثر في الوضعية القانونية للعقار. ويتطلب ذلك القدرة على قراءة الوثائق القانونية بدقة، وتحديد آثار الوضعية العقارية على مشروع أو مسطرة معينة.</p>
<p dir="rtl">ويحتاج المترشح في هذا المجال إلى القدرة على الاستدلال انطلاقاً من النصوص القانونية، والتكييف القانوني للوقائع، ورصد المخاطر المرتبطة بالعقود، وتقديم تحليل منظم وواضح. أما المهام الفعلية فتتوقف على حاجيات المصلحة التي سيتم التعيين بها (الإدارة المركزية أو المصالح اللاممركزة).</p>`,
        tags: ["concours", "administrateur", "droit", "contrats", "immobilier", "juridique", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement de 2 Administrateurs de 2ème grade – Performance politique et institutionnelle",
        titleAr: "مباراة توظيف متصرفين اثنين من الدرجة الثانية – الأداء السياسي والمؤسساتي",
        slug: "concours-matnuhpv-2-administrateurs-2eme-grade-performance-politique-institutionnelle-2026",
        sectorSlug: "administration-publique",
        sectorNameFr: "Administration Publique",
        sectorNameAr: "الإدارة العمومية",
        sectorIcon: "landmark",
        sectorOrder: 1,
        positions: 2,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire National, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement de <strong>2 Administrateurs de 2ème grade</strong> spécialisés en <strong>Performance politique et institutionnelle</strong>.</p>
<p>Cette spécialité s'intéresse à l'analyse du fonctionnement des institutions, à l'action publique et aux méthodes permettant d'apprécier les résultats des politiques et des dispositifs institutionnels. Elle se situe au croisement de la science politique, de l'analyse des politiques publiques, de la gouvernance et de l'évaluation. Elle invite à comprendre comment les orientations publiques sont formulées, traduites en programmes, mises en œuvre par les institutions et suivies au moyen d'indicateurs ou de mécanismes de contrôle.</p>
<p>L'étude de la performance institutionnelle peut notamment porter sur la cohérence entre les objectifs annoncés et les actions réalisées, la coordination entre acteurs, la qualité des processus décisionnels, la transparence, la redevabilité et l'efficacité de l'organisation. Dans le champ de l'aménagement du territoire, de l'urbanisme et de l'habitat, ces approches peuvent éclairer la compréhension des politiques sectorielles, de leur gouvernance et de leurs effets attendus.</p>
<p>Un travail d'analyse dans ce domaine mobilise généralement la recherche documentaire, l'exploitation d'informations qualitatives et quantitatives, la comparaison de données, la construction d'indicateurs et la rédaction de notes de synthèse. Les responsabilités précises dépendront de l'affectation administrative.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>متصرفين اثنين من الدرجة الثانية</strong> متخصصين في <strong>الأداء السياسي والمؤسساتي</strong>.</p>
<p dir="rtl">يهتم هذا التخصص بتحليل سير المؤسسات والعمل العمومي، وبالأساليب التي تسمح بتقييم نتائج السياسات والآليات المؤسساتية. ويقع هذا المجال عند تقاطع العلوم السياسية وتحليل السياسات العمومية والحكامة والتقييم. كما يقتضي فهم كيفية صياغة التوجهات العمومية، وتحويلها إلى برامج، وتنفيذها من طرف المؤسسات، ثم تتبعها بواسطة المؤشرات أو آليات المراقبة والتقييم.</p>
<p dir="rtl">يمكن أن يشمل تحليل الأداء المؤسساتي دراسة مدى الانسجام بين الأهداف المعلنة والأنشطة المنجزة، والتنسيق بين الفاعلين، وجودة عمليات اتخاذ القرار، والشفافية، وربط المسؤولية بالمحاسبة، وفعالية التنظيم. وفي مجال إعداد التراب والتعمير والإسكان، يمكن لهذه المقاربات أن تسهم في فهم السياسات القطاعية وأنماط حكامتها والنتائج المنتظرة منها.</p>
<p dir="rtl">يتطلب العمل التحليلي في هذا المجال عادة البحث الوثائقي، واستغلال المعطيات الكمية والنوعية، ومقارنة المعلومات، وإعداد المؤشرات، وصياغة مذكرات تركيبية. أما المهام الفعلية فتتوقف على مصلحة التعيين وحاجيات الإدارة.</p>`,
        tags: ["concours", "administrateur", "performance", "politiques-publiques", "gouvernance", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement de 2 Administrateurs de 2ème grade – Droit des affaires et fiscalité",
        titleAr: "مباراة توظيف متصرفين اثنين من الدرجة الثانية – قانون الأعمال والجبايات",
        slug: "concours-matnuhpv-2-administrateurs-2eme-grade-droit-affaires-fiscalite-2026",
        sectorSlug: "juridique",
        sectorNameFr: "Juridique & Réglementation",
        sectorNameAr: "القانون والتنظيم",
        sectorIcon: "scale",
        sectorOrder: 30,
        positions: 2,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire National, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement de <strong>2 Administrateurs de 2ème grade</strong> spécialisés en <strong>Droit des affaires et fiscalité</strong>.</p>
<p>Le droit des affaires et la fiscalité constituent un domaine juridique et économique consacré à l'encadrement des activités professionnelles, des opérations commerciales et des obligations fiscales. Le droit des affaires permet d'étudier les règles applicables aux entreprises, aux commerçants, aux sociétés, aux actes de commerce et aux relations économiques. Il couvre notamment les principes de constitution et de fonctionnement des sociétés, les engagements commerciaux, les mécanismes de responsabilité et les règles qui sécurisent les échanges.</p>
<p>La fiscalité porte sur les règles relatives à l'établissement, au calcul, à la déclaration et au recouvrement des impositions. Elle suppose de comprendre les principes de l'impôt, les obligations déclaratives, les mécanismes de contrôle et les voies de contestation prévues par les textes. L'articulation entre droit des affaires et fiscalité permet d'appréhender les conséquences juridiques et fiscales des décisions économiques.</p>
<p>Dans un environnement administratif, ces connaissances peuvent être utiles pour l'analyse de dossiers comportant des dimensions contractuelles, économiques ou fiscales, ainsi que pour la lecture de textes et la préparation de documents de synthèse. Cette description est éditoriale et n'ajoute aucune exigence au texte de l'avis.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>متصرفين اثنين من الدرجة الثانية</strong> متخصصين في <strong>قانون الأعمال والجبايات</strong>.</p>
<p dir="rtl">يشكل قانون الأعمال والجبايات مجالاً قانونياً واقتصادياً يهتم بتأطير الأنشطة المهنية والعمليات التجارية والالتزامات الضريبية. يتيح قانون الأعمال دراسة القواعد المطبقة على المقاولات والتجار والشركات والأعمال التجارية والعلاقات الاقتصادية، بما في ذلك مبادئ تأسيس الشركات وتسييرها، والالتزامات التجارية، وقواعد المسؤولية.</p>
<p dir="rtl">أما الجبايات فتتناول القواعد المتعلقة بتحديد الضرائب واحتسابها والتصريح بها واستخلاصها. ويقتضي ذلك فهم المبادئ العامة للضريبة، والالتزامات التصريحية، وآليات المراقبة، وطرق الطعن التي تنص عليها القوانين.</p>
<p dir="rtl">وفي المحيط الإداري، يمكن الاستفادة من هذه المعارف في تحليل الملفات التي تتضمن جوانب تعاقدية أو اقتصادية أو ضريبية، وفي قراءة النصوص وإعداد الوثائق التركيبية. ويعد هذا النص وصفاً تحريرياً للتخصص ولا يضيف أي شرط إلى الإعلان.</p>`,
        tags: ["concours", "administrateur", "droit-des-affaires", "fiscalite", "juridique", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement de 2 Administrateurs de 2ème grade – Ingénierie financière et comptable",
        titleAr: "مباراة توظيف متصرفين اثنين من الدرجة الثانية – الهندسة المالية والمحاسباتية",
        slug: "concours-matnuhpv-2-administrateurs-2eme-grade-ingenierie-financiere-comptable-2026",
        sectorSlug: "finance-banque",
        sectorNameFr: "Finance, Banque & Audit",
        sectorNameAr: "المالية والبنوك والتدقيق",
        sectorIcon: "coins",
        sectorOrder: 5,
        positions: 2,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire National, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement de <strong>2 Administrateurs de 2ème grade</strong> spécialisés en <strong>Ingénierie financière et comptable</strong>.</p>
<p>L'ingénierie financière et comptable associe l'analyse financière, les méthodes comptables et les outils de suivi de la situation économique d'une organisation. La dimension comptable concerne l'enregistrement et la classification des opérations, la compréhension des états financiers, la justification des soldes et l'application des règles comptables pertinentes. Elle permet de lire les documents qui retracent les ressources, les charges, les actifs, les dettes et les résultats d'une entité.</p>
<p>L'ingénierie financière s'intéresse à l'analyse des ressources et des besoins de financement, à l'évaluation de projets, à l'étude des coûts et à l'appréciation des équilibres financiers. Elle mobilise des méthodes quantitatives pour examiner des données, comparer des scénarios et éclairer la prise de décision. Les notions de budget, de trésorerie, de rentabilité, de risque et de soutenabilité financière peuvent faire partie des connaissances mobilisées.</p>
<p>Dans le secteur public et dans le champ de l'aménagement, de l'urbanisme et de l'habitat, ces connaissances peuvent contribuer à la compréhension des documents budgétaires, au suivi de ressources et de dépenses et à l'analyse financière de projets ou d'opérations. Les missions précises dépendront de l'affectation.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>متصرفين اثنين من الدرجة الثانية</strong> متخصصين في <strong>الهندسة المالية والمحاسباتية</strong>.</p>
<p dir="rtl">تجمع الهندسة المالية والمحاسباتية بين التحليل المالي والمناهج المحاسباتية وأدوات تتبع الوضعية الاقتصادية للمؤسسات. ويتعلق الجانب المحاسباتي بتسجيل العمليات وتصنيفها، وفهم القوائم المالية، وتبرير الأرصدة، وتطبيق القواعد المحاسبية المناسبة.</p>
<p dir="rtl">أما الهندسة المالية فتهتم بتحليل الموارد والحاجيات التمويلية، وتقييم المشاريع، ودراسة التكاليف، وفحص التوازنات المالية. وتعتمد على مناهج كمية لدراسة المعطيات ومقارنة السيناريوهات والمساعدة على اتخاذ القرار. وقد تشمل المعارف المرتبطة بهذا المجال مفاهيم الميزانية والخزينة والمردودية والمخاطر والاستدامة المالية.</p>
<p dir="rtl">وفي القطاع العام ومجال إعداد التراب والتعمير والإسكان، يمكن لهذه المعارف أن تساعد على فهم الوثائق الميزانياتية وتتبع الموارد والنفقات وتحليل الجوانب المالية للمشاريع والعمليات. أما المهام الدقيقة فتتوقف على مصلحة التعيين.</p>`,
        tags: ["concours", "administrateur", "finance", "comptabilite", "ingenierie-financiere", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement d'un Administrateur de 2ème grade – Production de contenu audiovisuel et numérique",
        titleAr: "مباراة توظيف متصرف من الدرجة الثانية – إنتاج المحتوى السمعي البصري والرقمي",
        slug: "concours-matnuhpv-1-administrateur-2eme-grade-production-contenu-audiovisuel-numerique-2026",
        sectorSlug: "audiovisuel",
        sectorNameFr: "Audiovisuel & Communication",
        sectorNameAr: "السمعي البصري والتواصل",
        sectorIcon: "camera",
        sectorOrder: 22,
        positions: 1,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire National, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement d'<strong>un (1) Administrateur de 2ème grade</strong> spécialisé en <strong>Production de contenu audiovisuel et numérique</strong>.</p>
<p>La production de contenu audiovisuel et numérique couvre la conception, la préparation, la réalisation et la mise à disposition de contenus destinés à des supports audiovisuels ou à des plateformes numériques. Elle associe des compétences éditoriales, narratives et techniques. La démarche commence généralement par l'identification du public visé, du message à transmettre et du format adapté, puis par la préparation d'un concept, d'un scénario ou d'un conducteur.</p>
<p>Le volet audiovisuel peut inclure la prise de vue, la prise de son, l'éclairage, le montage et le traitement des séquences. Le volet numérique concerne notamment l'adaptation des contenus aux différents supports, les formats de diffusion, l'accessibilité, la lisibilité sur les écrans et les contraintes propres aux plateformes. La cohérence éditoriale, la qualité technique et la vérification des informations sont des éléments importants d'une production responsable.</p>
<p>Dans le contexte d'une institution publique, les contenus audiovisuels et numériques peuvent servir à expliquer des politiques, présenter des projets, diffuser des informations pratiques ou rendre accessibles des actions institutionnelles. Cette description est éditoriale et ne remplace pas les dispositions officielles du concours.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>متصرف واحد (1) من الدرجة الثانية</strong> متخصص في <strong>إنتاج المحتوى السمعي البصري والرقمي</strong>.</p>
<p dir="rtl">يشمل إنتاج المحتوى السمعي البصري والرقمي تصميم المحتويات الموجهة إلى الوسائط السمعية البصرية والمنصات الرقمية وإعدادها وإنجازها ونشرها. ويجمع هذا المجال بين المهارات التحريرية والسردية والتقنية. وتنطلق عملية الإنتاج عادة من تحديد الجمهور المستهدف والرسالة المراد إيصالها والصيغة المناسبة.</p>
<p dir="rtl">وقد يشمل الجانب السمعي البصري التصوير والتسجيل الصوتي والإضاءة والمونتاج ومعالجة المقاطع. أما الجانب الرقمي فيتعلق بتكييف المحتويات مع مختلف الوسائط، وصيغ النشر، وسهولة الولوج، ووضوح العرض على الشاشات، والقيود الخاصة بالمنصات الرقمية.</p>
<p dir="rtl">وفي سياق المؤسسات العمومية، يمكن استعمال المحتويات السمعية البصرية والرقمية لشرح السياسات، وتقديم المشاريع، ونشر المعلومات العملية، والتعريف بالأنشطة المؤسساتية. ويظل هذا الوصف تحريرياً ولا يعوض المقتضيات الرسمية للمباراة.</p>`,
        tags: ["concours", "administrateur", "audiovisuel", "numerique", "communication", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement d'un Administrateur de 2ème grade – Relations et coopération internationales",
        titleAr: "مباراة توظيف متصرف من الدرجة الثانية – العلاقات والتعاون الدولي",
        slug: "concours-matnuhpv-1-administrateur-2eme-grade-relations-cooperation-internationales-2026",
        sectorSlug: "relations-internationales",
        sectorNameFr: "Relations Internationales & Coopération",
        sectorNameAr: "العلاقات الدولية والتعاون",
        sectorIcon: "globe",
        sectorOrder: 31,
        positions: 1,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire National, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement d'<strong>un (1) Administrateur de 2ème grade</strong> spécialisé en <strong>Relations et coopération internationales</strong>.</p>
<p>Cette spécialité porte sur l'étude des relations entre États, organisations internationales, institutions publiques et autres acteurs intervenant dans les échanges et les partenariats transnationaux. Elle mobilise des connaissances en relations internationales, en droit international, en géopolitique, en politiques de coopération et en analyse des institutions. Elle vise à comprendre les cadres dans lesquels se construisent les relations bilatérales et multilatérales.</p>
<p>La coopération internationale peut prendre différentes formes : échanges d'expertise, programmes conjoints, partenariats institutionnels, assistance technique, participation à des réseaux ou contribution à des initiatives régionales et internationales. L'analyse de ces dispositifs suppose de comprendre les objectifs des partenaires, les cadres juridiques et institutionnels, les modalités de coordination et les résultats recherchés.</p>
<p>Pour un département chargé de l'aménagement du territoire, de l'urbanisme et de l'habitat, la dimension internationale peut notamment être pertinente pour comprendre les échanges d'expériences, les initiatives de coopération et les enjeux communs liés au développement territorial et urbain. Cette description est éditoriale et ne remplace pas les dispositions officielles du concours.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>متصرف واحد (1) من الدرجة الثانية</strong> متخصص في <strong>العلاقات والتعاون الدولي</strong>.</p>
<p dir="rtl">يهتم هذا التخصص بدراسة العلاقات بين الدول والمنظمات الدولية والمؤسسات العمومية وباقي الفاعلين المشاركين في التبادلات والشراكات العابرة للحدود. ويستند إلى معارف في العلاقات الدولية والقانون الدولي والجغرافيا السياسية وسياسات التعاون وتحليل المؤسسات.</p>
<p dir="rtl">يمكن أن يتخذ التعاون الدولي أشكالاً متعددة، من بينها تبادل الخبرات، والبرامج المشتركة، والشراكات المؤسساتية، والمساعدة التقنية، والمشاركة في الشبكات، والمساهمة في المبادرات الإقليمية والدولية. ويتطلب تحليل هذه الآليات فهم أهداف الشركاء والأطر القانونية والمؤسساتية وطرق التنسيق والنتائج المنشودة.</p>
<p dir="rtl">وبالنسبة إلى قطاع إعداد التراب والتعمير والإسكان، يمكن للبعد الدولي أن يكون مفيداً في فهم تبادل التجارب ومبادرات التعاون والقضايا المشتركة المرتبطة بالتنمية الترابية والحضرية. ويظل هذا النص تقديماً تحريرياً ولا يعوض المقتضيات الرسمية للمباراة.</p>`,
        tags: ["concours", "administrateur", "relations-internationales", "cooperation", "diplomatie", "rabat", "matnuhpv"],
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
            diplomaLevel: 'bac5',
            contractType: 'fonction_publique',
            profile: { fr: 'Administrateur de 2ème grade', ar: 'متصرف من الدرجة الثانية' },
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
