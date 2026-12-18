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
  <li>Être âgé d'au moins 18 ans et de 45 ans au maximum au cours de l'année en cours.</li>
  <li>Être titulaire du diplôme d'Ingénieur d'État délivré par les écoles, instituts ou établissements universitaires nationaux habilités, dans la spécialité demandée, ou d'un diplôme équivalent.</li>
  <li>25 % des postes sont réservés aux candidats ayant la qualité de résistant, pupille de la Nation, ancien militaire ou ancien combattant.</li>
  <li>7 % des postes sont réservés aux personnes en situation de handicap.</li>
</ul>`;
const COMMON_REQUIREMENTS_AR = `<ul dir="rtl">
  <li>أن يكون المترشح مغربي الجنسية.</li>
  <li>أن يتراوح عمره بين 18 و45 سنة على الأكثر خلال السنة الجارية.</li>
  <li>أن يكون حاصلاً على شهادة مهندس دولة، مسلمة من طرف المدارس أو المعاهد أو المؤسسات الجامعية الوطنية المؤهلة لتسليمها، في التخصص المطلوب، أو إحدى الشهادات المعادلة لها.</li>
  <li>تخصص نسبة 25% من المناصب لفائدة المترشحين المتوفرين على صفة مقاوم أو مكفول الأمة أو عسكري قديم أو محارب قديم.</li>
  <li>تخصص نسبة 7% لفائدة الأشخاص في وضعية إعاقة.</li>
</ul>`;
const COMMON_APPLY_FR = `<p>Les candidatures doivent être déposées exclusivement par voie électronique sur le portail de l'emploi public : <a href="https://depot.emploi-public.ma" target="_blank" rel="noopener noreferrer">https://depot.emploi-public.ma</a></p>
<p><strong>Date limite :</strong> vendredi 18 décembre 2026 à 16h30.</p>
<p><strong>Dossier de candidature :</strong></p>
<ol>
  <li>Une demande manuscrite de participation indiquant les nom et prénom, le numéro de téléphone, l'adresse personnelle et électronique, le grade et la spécialité choisie, avec signature.</li>
  <li>Un curriculum vitae (CV) accompagné d'une photographie récente.</li>
  <li>Une copie de la carte nationale d'identité électronique en cours de validité.</li>
  <li>Une copie certifiée conforme à l'original du diplôme requis ou d'un diplôme équivalent. Pour les diplômes délivrés par des établissements étrangers ou privés, joindre également une copie de la décision d'équivalence publiée au Bulletin officiel.</li>
  <li>Une copie de l'attestation ou de la carte justifiant la qualité de résistant, pupille de la Nation, ancien militaire ou personne en situation de handicap, délivrée par les autorités compétentes, pour les candidats concernés.</li>
  <li>Une autorisation définitive du chef de l'administration pour les candidats fonctionnaires ou employés, sous peine d'élimination de la liste des admis.</li>
</ol>
<p><strong>Conditions techniques :</strong> les documents doivent être numérisés à l'aide d'un scanner, enregistrés au format PDF. Lorsque le document comporte plusieurs pages, toutes les pages peuvent être regroupées dans un seul fichier PDF. La taille de chaque fichier ne doit pas dépasser 1 Mo.</p>
<p><strong>Épreuves :</strong></p>
<ul>
  <li>Épreuve écrite (3 heures, coefficient 4) : question générale ou questions à choix multiples (QCM) relatives aux missions, aux attributions du ministère ou aux spécialités demandées.</li>
  <li>Épreuve orale, pratique ou les deux (15 à 30 minutes, coefficient 3) : entretien portant sur différentes questions liées aux compétences du secteur concerné, ou épreuve pratique relevant des fonctions des ingénieurs d'État et des architectes.</li>
</ul>
<p>Seuls les candidats ayant obtenu une note d'au moins 12/20 à l'épreuve écrite seront autorisés à passer l'épreuve orale.</p>`;
const COMMON_APPLY_AR = `<p dir="rtl">يتم الترشيح عن طريق رفع نسخ إلكترونية واضحة من جميع الوثائق المطلوبة عبر بوابة التشغيل العمومي: <a href="https://depot.emploi-public.ma" target="_blank" rel="noopener noreferrer">https://depot.emploi-public.ma</a></p>
<p dir="rtl"><strong>آخر أجل:</strong> الجمعة 18 دجنبر 2026 على الساعة الرابعة والنصف زوالاً (16:30).</p>
<p dir="rtl"><strong>ملف الترشيح:</strong></p>
<ol dir="rtl">
  <li>طلب خطي للمشاركة في المباراة، يتضمن الاسم الشخصي والعائلي، ورقم الهاتف، والعنوان الشخصي والإلكتروني، والدرجة والتخصص المختار، مع التوقيع.</li>
  <li>سيرة ذاتية للمترشح (CV) مرفقة بصورة حديثة.</li>
  <li>نسخة من البطاقة الوطنية للتعريف الإلكترونية سارية الصلاحية.</li>
  <li>نسخة مشهود بمطابقتها للأصل من الدبلوم المطلوب أو إحدى الشهادات المعادلة. وبالنسبة للشهادات المسلمة من مؤسسات أجنبية أو خاصة، يجب إرفاق نسخة من قرار المعادلة المنشور بالجريدة الرسمية.</li>
  <li>نسخة من الشهادة أو البطاقة المثبتة لصفة مقاوم أو مكفول الأمة أو عسكري قديم أو شخص في وضعية إعاقة، مسلمة من طرف السلطات المختصة، بالنسبة للمترشحين المعنيين.</li>
  <li>ترخيص نهائي من رئيس الإدارة بالنسبة للمترشحين الموظفين أو المستخدمين، تحت طائلة الحذف من لائحة الناجحين.</li>
</ol>
<p dir="rtl"><strong>الشروط التقنية:</strong> نسخ الوثائق باستخدام الماسح الضوئي (Scanner)، حفظ الوثائق في ملفات PDF. إذا كانت الوثيقة مكونة من عدة صفحات يمكن حفظ جميع صفحاتها في ملف PDF واحد. يجب ألا يتجاوز حجم كل ملف 1 ميغابايت.</p>
<p dir="rtl"><strong>الاختبارات:</strong></p>
<ul dir="rtl">
  <li>اختبار كتابي (3 ساعات، معامل 4): سؤال عام أو أسئلة متعددة الاختيارات (QCM) تتعلق بالمهام والوظائف المطلوب شغلها أو باختصاصات الوزارة أو بالتخصصات المطلوبة.</li>
  <li>اختبار شفوي أو تطبيقي أو هما معاً (من 15 إلى 30 دقيقة، معامل 3): تناقش فيه لجنة المباراة مع المترشح مواضيع وقضايا مختلفة ذات صلة باختصاصات القطاع المعني، أو يخضع لاختبار تطبيقي يدخل ضمن مهام إطار مهندس دولة والمهندسين المعماريين.</li>
</ul>
<p dir="rtl">يتأهل لاجتياز الاختبار الشفوي المترشحون الحاصلون على نقطة لا تقل عن 12 من 20 في الاختبار الكتابي.</p>`;
const OFFICIAL_LINK = 'https://www.emploi-public.ma/fr/concours/download/arrete/33d57a78-3cc1-4712-8369-bcf43e9c1173';
const DEADLINE = new Date('2026-12-18T16:30:00+01:00');
const EXAM_DATE = new Date('2027-01-03T09:00:00+01:00');
const PUBLICATION_DATE = new Date('2026-05-03T08:00:00+01:00');
const POSTS = [
    {
        titleFr: "Concours de recrutement de 4 Ingénieurs d'État de 1er grade – Systèmes d'Information Géographique (SIG)",
        titleAr: "مباراة توظيف 4 مهندسي دولة من الدرجة الأولى – نظم المعلومات الجغرافية (SIG)",
        slug: "concours-matnuhpv-4-ingenieurs-etat-1er-grade-sig-2026",
        sectorSlug: "ingenieur",
        sectorNameFr: "Ingénierie & IT",
        sectorNameAr: "الهندسة والمعلوميات",
        sectorIcon: "cpu",
        sectorOrder: 2,
        positions: 4,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire national, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement de <strong>quatre (4) Ingénieurs d’État de 1er grade</strong>, spécialisés en <strong>Systèmes d’Information Géographique (SIG)</strong>.</p>
<p>Ce recrutement s'inscrit dans le cadre du renforcement des compétences techniques et scientifiques du ministère, notamment dans les domaines de l'aménagement du territoire, de l'urbanisme et de la gestion de l'information géographique.</p>
<p>Les Systèmes d'Information Géographique constituent des outils essentiels pour la collecte, le traitement, l'organisation, l'analyse et la représentation des données spatiales. Ils permettent de regrouper différentes informations géographiques dans un environnement numérique afin de faciliter leur exploitation et leur interprétation. Dans le contexte de l'aménagement du territoire, ces systèmes contribuent à la compréhension de la répartition spatiale des populations, des infrastructures, des équipements, des zones urbaines et des ressources territoriales.</p>
<p>La spécialité SIG repose notamment sur la maîtrise des données géographiques, de la cartographie numérique, des systèmes de coordonnées, de la géomatique et des méthodes d'analyse spatiale. Elle permet également de produire des cartes thématiques et des supports cartographiques destinés à accompagner les études territoriales et les opérations de planification.</p>
<p>Les candidats retenus seront affectés à l'administration centrale ou aux services déconcentrés du ministère, selon les besoins de l'administration.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>أربعة (4) مهندسي دولة من الدرجة الأولى</strong> في تخصص <strong>نظم المعلومات الجغرافية (SIG)</strong>، وذلك في إطار تعزيز الموارد البشرية والكفاءات التقنية والعلمية للوزارة في المجالات المرتبطة بإعداد التراب الوطني والتعمير والتخطيط المجالي.</p>
<p dir="rtl">تعتبر نظم المعلومات الجغرافية من الأدوات الرقمية الأساسية التي تتيح جمع المعطيات الجغرافية وتخزينها وتنظيمها ومعالجتها وتحليلها وتمثيلها على شكل خرائط ومعلومات مكانية. وتسمح هذه النظم بدمج مختلف البيانات المرتبطة بالمجال الترابي، مما يسهل فهم توزيع السكان والبنيات التحتية والتجهيزات والمناطق الحضرية والموارد الطبيعية.</p>
<p dir="rtl">ويرتكز هذا التخصص على مجموعة من المعارف التقنية، من بينها الجيوماتيك، والخرائط الرقمية، وأنظمة الإحداثيات، وقواعد البيانات الجغرافية، وتقنيات التحليل المكاني. كما يتيح إنتاج الخرائط الموضوعاتية والوثائق الجغرافية التي يمكن الاستفادة منها في الدراسات الترابية وأعمال التخطيط والتهيئة.</p>
<p dir="rtl">وسيتم تعيين المترشحين الناجحين بالإدارة المركزية أو بالمصالح اللاممركزة التابعة للوزارة، وفقاً لحاجيات الإدارة.</p>`,
        tags: ["concours", "ingenieur-etat", "sig", "geomatique", "cartographie", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement de 3 Ingénieurs d'État de 1er grade – Topographie",
        titleAr: "مباراة توظيف 3 مهندسي دولة من الدرجة الأولى – الطبوغرافيا",
        slug: "concours-matnuhpv-3-ingenieurs-etat-1er-grade-topographie-2026",
        sectorSlug: "urbanisme-btp",
        sectorNameFr: "Urbanisme & BTP",
        sectorNameAr: "التعمير والبناء والأشغال العمومية",
        sectorIcon: "building-2",
        sectorOrder: 20,
        positions: 3,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire national, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement de <strong>trois (3) Ingénieurs d’État de 1er grade</strong> dans la spécialité <strong>Topographie</strong>.</p>
<p>Cette opération vise à renforcer les compétences techniques de l'administration dans les domaines liés à la connaissance du territoire, aux relevés topographiques et à la production de données géométriques nécessaires aux études d'aménagement et d'urbanisme.</p>
<p>La topographie est une discipline technique qui consiste à mesurer, représenter et décrire les caractéristiques géométriques d'une portion de terrain. Elle permet notamment de déterminer les positions, les distances, les altitudes et les formes des éléments naturels et artificiels présents sur un territoire. Ces informations constituent une base importante pour les études techniques, les projets d'aménagement et les opérations de planification territoriale.</p>
<p>Le domaine fait appel à différentes méthodes de mesure et à des équipements spécialisés, ainsi qu'à des outils informatiques permettant le traitement et l'exploitation des données recueillies. Dans le secteur de l'urbanisme et de l'aménagement du territoire, les données topographiques présentent un intérêt particulier pour l'analyse des terrains et la préparation des études.</p>
<p>Les candidats admis seront affectés à l'administration centrale ou aux services déconcentrés, conformément aux besoins de l'administration.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>ثلاثة (3) مهندسي دولة من الدرجة الأولى</strong> في تخصص <strong>الطبوغرافيا</strong>، وذلك بهدف تعزيز الكفاءات التقنية المتخصصة في المجالات المرتبطة بمعرفة المجال الترابي والقياسات الطبوغرافية وإعداد المعطيات الهندسية الضرورية للدراسات والمشاريع المتعلقة بالتهيئة والتعمير.</p>
<p dir="rtl">يعتبر تخصص الطبوغرافيا من التخصصات التقنية التي تهتم بقياس وتمثيل الخصائص الهندسية والمكانية لسطح الأرض، من خلال تحديد المواقع والمسافات والارتفاعات والأشكال الطبيعية والاصطناعية الموجودة داخل مجال جغرافي معين. وتوفر هذه القياسات معطيات أساسية يمكن الاعتماد عليها في إعداد الدراسات التقنية وفهم الخصائص الفيزيائية للأراضي.</p>
<p dir="rtl">ويعتمد هذا المجال على مجموعة من تقنيات القياس والأجهزة المتخصصة، إضافة إلى البرامج المعلوماتية التي تتيح معالجة البيانات الميدانية وتحليلها وتحويلها إلى وثائق وخرائط ومخططات تقنية. وتكتسي الطبوغرافيا أهمية خاصة في مجال إعداد التراب الوطني والتعمير.</p>
<p dir="rtl">وسيتم تعيين المترشحين الناجحين بالإدارة المركزية أو بالمصالح اللاممركزة التابعة للوزارة، وفقاً لحاجيات الإدارة.</p>`,
        tags: ["concours", "ingenieur-etat", "topographie", "urbanisme", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement d'un Ingénieur d'État de 1er grade – Génie civil (Ingénierie des bâtiments / Bâtiments, Ponts et Routes)",
        titleAr: "مباراة توظيف مهندس دولة من الدرجة الأولى – الهندسة المدنية (هندسة المباني أو المباني والقناطر والطرق)",
        slug: "concours-matnuhpv-1-ingenieur-etat-1er-grade-genie-civil-batiments-2026",
        sectorSlug: "urbanisme-btp",
        sectorNameFr: "Urbanisme & BTP",
        sectorNameAr: "التعمير والبناء والأشغال العمومية",
        sectorIcon: "building-2",
        sectorOrder: 20,
        positions: 1,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire national, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours pour le recrutement d'<strong>un (1) Ingénieur d’État de 1er grade</strong> dans la filière <strong>Génie civil</strong>, spécialité <strong>Ingénierie des bâtiments ou Bâtiments, Ponts et Routes</strong>.</p>
<p>Ce recrutement vise à renforcer les compétences techniques du ministère dans un domaine essentiel à la conception, à l'étude et à la réalisation des infrastructures et des constructions.</p>
<p>Le génie civil est une discipline de l'ingénierie qui concerne notamment l'étude, la conception, le dimensionnement et la réalisation des ouvrages de construction et des infrastructures. Il mobilise des connaissances scientifiques et techniques en mécanique des structures, résistance des matériaux, géotechnique, matériaux de construction et méthodes de calcul.</p>
<p>La spécialisation en ingénierie des bâtiments concerne principalement les constructions et les structures immobilières. La spécialisation Bâtiments, Ponts et Routes couvre également des domaines liés aux infrastructures de transport et aux ouvrages d'art. Dans le contexte de l'aménagement du territoire et de l'urbanisme, le génie civil représente un domaine important pour la compréhension des contraintes techniques associées aux projets.</p>
<p>Le candidat retenu sera affecté à l'administration centrale ou aux services déconcentrés du ministère.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>مهندس دولة واحد (1) من الدرجة الأولى</strong> في مسلك <strong>الهندسة المدنية</strong>، تخصص <strong>هندسة المباني أو المباني والقناطر والطرق</strong>، وذلك في إطار تعزيز الكفاءات الهندسية والتقنية داخل الوزارة في المجالات المرتبطة بالبناء والمنشآت والبنيات التحتية.</p>
<p dir="rtl">تعتبر الهندسة المدنية من التخصصات الهندسية التي تهتم بدراسة وتصميم وحساب وتنفيذ مختلف المنشآت والمباني والبنيات التحتية. وتعتمد على مجموعة من المعارف العلمية والتقنية، من بينها ميكانيك المنشآت ومقاومة المواد والجيولوجيا الهندسية وخصائص مواد البناء وطرق الحساب والتصميم الهندسي.</p>
<p dir="rtl">ويشمل تخصص هندسة المباني دراسة العناصر الإنشائية للمباني، مثل الأساسات والأعمدة والجدران والأسقف. أما تخصص المباني والقناطر والطرق فيشمل كذلك المجالات المرتبطة بمنشآت النقل والمنشآت الفنية والبنيات التحتية الطرقية.</p>
<p dir="rtl">وسيتم تعيين المترشح الناجح بالإدارة المركزية أو بالمصالح اللاممركزة التابعة للوزارة، وفقاً لحاجيات الإدارة.</p>`,
        tags: ["concours", "ingenieur-etat", "genie-civil", "batiments", "btp", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement d'un Ingénieur d'État de 1er grade – Statistiques",
        titleAr: "مباراة توظيف مهندس دولة من الدرجة الأولى – الإحصاء",
        slug: "concours-matnuhpv-1-ingenieur-etat-1er-grade-statistiques-2026",
        sectorSlug: "ingenieur",
        sectorNameFr: "Ingénierie & IT",
        sectorNameAr: "الهندسة والمعلوميات",
        sectorIcon: "cpu",
        sectorOrder: 2,
        positions: 1,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire national, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement d'<strong>un (1) Ingénieur d’État de 1er grade</strong> dans la spécialité <strong>Statistiques</strong>.</p>
<p>Ce recrutement s'inscrit dans le cadre du renforcement des compétences scientifiques et analytiques nécessaires à l'exploitation des données et à l'étude des phénomènes liés à l'aménagement du territoire, à l'urbanisme et à l'habitat.</p>
<p>Les statistiques constituent une discipline fondamentale pour la collecte, l'organisation, le traitement, l'analyse et l'interprétation des données quantitatives. Elles permettent de transformer des informations brutes en résultats structurés et exploitables, grâce à des méthodes mathématiques et probabilistes adaptées à différents types d'études.</p>
<p>La spécialité mobilise des connaissances en probabilités, statistiques descriptives et inférentielles, échantillonnage, analyse de données et méthodes de modélisation. Elle peut également faire appel à des outils informatiques et à des logiciels spécialisés pour organiser les bases de données, réaliser des calculs, produire des tableaux et représenter les résultats.</p>
<p>Le candidat retenu sera affecté à l'administration centrale ou aux services déconcentrés, en fonction des besoins de l'administration.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>مهندس دولة واحد (1) من الدرجة الأولى</strong> في تخصص <strong>الإحصاء</strong>، وذلك في إطار تعزيز الكفاءات العلمية والتحليلية الضرورية لمعالجة المعطيات ودراسة الظواهر المرتبطة بإعداد التراب الوطني والتعمير والإسكان.</p>
<p dir="rtl">يعتبر علم الإحصاء من التخصصات الأساسية التي تهتم بجمع البيانات وتنظيمها ومعالجتها وتحليلها وتفسيرها، اعتماداً على أساليب رياضية واحتمالية تساعد على تحويل المعطيات الأولية إلى نتائج ومؤشرات قابلة للاستغلال.</p>
<p dir="rtl">ويرتكز هذا التخصص على معارف متعددة، من بينها الإحصاء الوصفي والاستدلالي، ونظرية الاحتمالات، وتقنيات أخذ العينات، وتحليل البيانات، وأساليب النمذجة الإحصائية. كما يمكن توظيف البرامج المعلوماتية والأدوات الرقمية المتخصصة لتنظيم قواعد البيانات وإجراء العمليات الحسابية.</p>
<p dir="rtl">وسيتم تعيين المترشح الناجح بالإدارة المركزية أو بالمصالح اللاممركزة التابعة للوزارة، وفقاً لحاجيات الإدارة.</p>`,
        tags: ["concours", "ingenieur-etat", "statistiques", "data", "rabat", "matnuhpv"],
    },
    {
        titleFr: "Concours de recrutement d'un Ingénieur d'État de 1er grade – Informatique (Systèmes d'information et bases de données)",
        titleAr: "مباراة توظيف مهندس دولة من الدرجة الأولى – الإعلاميات (نظم المعلومات وقواعد البيانات)",
        slug: "concours-matnuhpv-1-ingenieur-etat-1er-grade-informatique-si-bdd-2026",
        sectorSlug: "ingenieur",
        sectorNameFr: "Ingénierie & IT",
        sectorNameAr: "الهندسة والمعلوميات",
        sectorIcon: "cpu",
        sectorOrder: 2,
        positions: 1,
        descriptionFr: `<p>Le Ministère de l’Aménagement du Territoire national, de l’Urbanisme, de l’Habitat et de la Politique de la Ville organise un concours de recrutement d'<strong>un (1) Ingénieur d'État de 1er grade</strong> dans la filière <strong>Informatique</strong>, spécialité <strong>Systèmes d'information et bases de données</strong>.</p>
<p>Ce recrutement vise à renforcer les compétences informatiques et techniques de l'administration dans un contexte où les systèmes numériques et la gestion structurée des données occupent une place importante dans le fonctionnement des institutions publiques.</p>
<p>Les systèmes d'information regroupent les ressources humaines, matérielles, logicielles et organisationnelles permettant de collecter, traiter, stocker, gérer et diffuser les informations nécessaires au fonctionnement d'une organisation. La spécialité des bases de données concerne principalement la conception, l'organisation, l'administration et l'exploitation des données numériques.</p>
<p>Elle repose sur des connaissances en modélisation des données, systèmes de gestion de bases de données, langages de requêtes, architecture informatique et gestion des accès. Dans le contexte des domaines de l'aménagement du territoire, de l'urbanisme et de l'habitat, les systèmes numériques peuvent contribuer à organiser les données nécessaires aux études et aux activités administratives.</p>
<p>Le candidat retenu sera affecté à l'administration centrale ou aux services déconcentrés, selon les besoins de l'administration.</p>`,
        descriptionAr: `<p dir="rtl">تنظم وزارة إعداد التراب الوطني والتعمير والإسكان وسياسة المدينة مباراة لتوظيف <strong>مهندس دولة واحد (1) من الدرجة الأولى</strong> في مسلك <strong>الإعلاميات</strong>، تخصص <strong>نظم المعلومات وقواعد البيانات</strong>، وذلك في إطار تعزيز الكفاءات المعلوماتية والتقنية داخل الإدارة.</p>
<p dir="rtl">تعتبر نظم المعلومات من المكونات الأساسية للتدبير الإداري والرقمي، إذ تشمل الموارد البشرية والمادية والبرمجية والتنظيمية التي تتيح جمع المعلومات ومعالجتها وتخزينها وتنظيمها وتبادلها بين مختلف المصالح.</p>
<p dir="rtl">أما قواعد البيانات، فتختص بتنظيم المعلومات الرقمية وتخزينها وإدارتها واستغلالها بطريقة منظمة وفعالة. ويعتمد هذا المجال على مجموعة من المعارف التقنية، من بينها تصميم قواعد البيانات ونمذجة المعطيات وأنظمة إدارة قواعد البيانات ولغات الاستعلام وتنظيم الصلاحيات وإدارة الولوج إلى المعلومات.</p>
<p dir="rtl">وسيتم تعيين المترشح الناجح بالإدارة المركزية أو بالمصالح اللاممركزة التابعة للوزارة، وفقاً لحاجيات الإدارة.</p>`,
        tags: ["concours", "ingenieur-etat", "informatique", "systemes-information", "bases-de-donnees", "rabat", "matnuhpv"],
    },
];
async function main() {
    await mongoose.connect(MONGODB_URI);
    console.log('[AddConcours] Connected to MongoDB');
    const org = await upsertOrganization();
    console.log(`[AddConcours] Organization: ${org.slug} (${org._id})`);
    const rabat = await CityRegion.findOne({ slug: 'rabat' });
    if (!rabat)
        throw new Error('CityRegion "rabat" not found. Run the seed first or create the region.');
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
            profile: { fr: "Ingénieur d'État de 1er grade", ar: 'مهندس دولة من الدرجة الأولى' },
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
