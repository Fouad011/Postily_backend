import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
const siteUrl = (process.env.SITE_URL || "https://postily.ma").replace(/\/$/, "");

const groups = [
  {
    fr: "Intelligence artificielle et solutions AgriDigitales",
    ar: "الذكاء الاصطناعي والحلول الرقمية الزراعية",
    slugs: [
      "stage-pfe-de-veille-agritech-collecte-et-analyse-automatisees-par-ia",
      "stage-pfe-de-application-mobile-ia-de-detection-des-maladies-des-cultures",
      "stage-pfe-de-developpement-de-fonctionnalites-pour-une-plateforme-de-chatbots-agricoles",
      "stage-pfe-de-plateforme-intelligente-d-accompagnement-des-jeunes-entrepreneurs-agricoles",
      "stage-pfe-de-suivi-mobile-des-ravageurs-et-donnees-phytosanitaires-par-degres-jours",
    ],
  },
  {
    fr: "Télédétection et SIG",
    ar: "الاستشعار عن بعد ونظم المعلومات الجغرافية",
    slugs: [
      "stage-pfe-de-comparaison-des-outils-cloud-geospatiaux-gee-et-dunia",
      "stage-pfe-de-cartographie-des-cultures-par-teledetection-et-deep-learning",
      "stage-pfe-de-estimation-du-rendement-des-cereales-par-teledetection-et-deep-learning",
    ],
  },
  {
    fr: "IoT et jumeaux numériques",
    ar: "إنترنت الأشياء والتوأمة الرقمية",
    slugs: [
      "stage-pfe-de-jumeau-numerique-d-une-exploitation-agricole-pour-optimiser-l-irrigation",
      "stage-pfe-de-jumeau-numerique-intelligent-pour-le-suivi-et-la-prediction-de-l-etat-des-ruches-ferme-digitale-fouarat",
    ],
  },
  {
    fr: "Agronomie et fermes digitales",
    ar: "الزراعة والمزارع الرقمية",
    slugs: [
      "stage-pfe-de-irrigation-de-precision-de-l-olivier-par-donnees-iot-ena-meknes",
      "stage-pfe-de-suivi-hydrique-et-irrigation-de-precision-de-la-vigne-ipsm-mohammedia",
      "stage-pfe-de-comparaison-de-trois-dispositifs-de-suivi-meteo-et-d-irrigation-en-cultures-maraicheres",
      "stage-pfe-de-evaluation-technico-economique-de-la-pollinisation-du-palmier-dattier-par-drone",
      "stage-pfe-de-apport-des-colliers-connectes-au-suivi-des-vaches-laitieres-ferme-digitale-fouarat",
      "stage-pfe-de-digitalisation-des-haras-nationaux-par-erp-equin-bouznika-et-el-jadida",
    ],
  },
  {
    fr: "Cybersécurité",
    ar: "الأمن السيبراني",
    slugs: [
      "stage-pfe-de-audit-de-securite-et-supervision-des-plateformes-du-pole-digital",
      "stage-pfe-de-securisation-d-une-plateforme-de-chatbots-agricoles",
    ],
  },
  {
    fr: "E-services et e-gouvernement",
    ar: "الخدمات الإلكترونية والحكومة الرقمية",
    slugs: [
      "stage-pfe-de-adoption-des-e-services-du-pole-digital-par-les-acteurs-agricoles-fes-meknes",
      "stage-pfe-de-strategie-de-communication-du-pole-digital",
    ],
  },
];

const allSlugs = groups.flatMap((group) => group.slugs);
const docs = await db.collection("announcements").find({ slug: { $in: allSlugs } }).toArray();
const bySlug = new Map(docs.map((doc) => [doc.slug, doc]));

const missing = allSlugs.filter((slug) => !bySlug.has(slug));
if (missing.length) throw new Error(`Missing announcements: ${missing.join(", ")}`);

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function list(lang) {
  return groups
    .map((group) => {
      const heading = escapeHtml(lang === "fr" ? group.fr : group.ar);
      const label = lang === "fr" ? "Lire plus" : "اقرأ المزيد";
      const style = "color:#0b57d0;text-decoration:underline;font-weight:600;";
      const items = group.slugs
        .map((slug) => {
          const doc = bySlug.get(slug);
          const title = escapeHtml(doc.title[lang] || doc.title.fr);
          const url = escapeHtml(`${siteUrl}/annonce/${slug}`);
          return `<li>${title} — <a href="${url}" style="${style}">${label}</a></li>`;
        })
        .join("");
      return `<h3>${heading}</h3><ul>${items}</ul>`;
    })
    .join("");
}

const contentFr = `<p>Le Pôle Digital de l'Agriculture, de la Forêt et Observatoire de la Sécheresse propose 20 sujets de projet de fin d'études (PFE) dédiés à la transformation digitale de l'agriculture au Maroc. Ces stages de 4 à 6 mois sont basés à Rabat et prévoient une bourse de stage.</p>
<h2>Profils recherchés</h2>
<p>Les sujets s'adressent aux élèves-ingénieurs et aux étudiants en Master en informatique, intelligence artificielle, data science, cybersécurité, agronomie, agro-économie et communication. La date limite de candidature est fixée au 23 décembre 2026 à 23h59.</p>
<h2>Les 20 offres de stage</h2>
${list("fr")}
<h2>Comment candidater ?</h2>
<p>Cliquez sur le titre de chaque offre pour consulter sa fiche détaillée sur Postily, puis suivez le lien officiel indiqué dans l'annonce pour déposer votre candidature avant la date limite.</p>`;

const contentAr = `<p>يقترح القطب الرقمي للفلاحة والغابات ومرصد الجفاف 20 موضوعا لمشروع نهاية الدراسة (PFE) مخصصا للتحول الرقمي للفلاحة بالمغرب. تستمر هذه التدريبات من 4 إلى 6 أشهر بالرباط، مع منحة تدريب.</p>
<h2>الملفات المطلوبة</h2>
<p>المواضيع موجهة لطلاب المدارس الهندسية وطلاب الماستر في الإعلاميات والذكاء الاصطناعي وعلم البيانات والأمن السيبراني والزراعة والاقتصاد الزراعي والتواصل. أجل الترشح هو 23 ديسمبر 2026 في الساعة 23:59.</p>
<h2>عروض التدريب العشرون</h2>
${list("ar")}
<h2>كيفية الترشح؟</h2>
<p>انقر على عنوان كل عرض للاطلاع على بطاقته التفصيلية في بوستيلي، ثم اتبع الرابط الرسمي المذكور في الإعلان لإرسال ترشحك قبل انتهاء الأجل.</p>`;

const slug = "20-stages-pfe-agriculture-digitale-pole-digital";
const article = {
  title: {
    fr: "20 stages PFE en agriculture digitale au Maroc",
    ar: "20 فرصة تدريب PFE في الفلاحة الرقمية بالمغرب",
  },
  slug,
  excerpt: {
    fr: "20 sujets de PFE à Rabat en agriculture digitale, IA, télédétection, IoT, cybersécurité et e-services.",
    ar: "20 موضوعا لل تدريب بالرباط في الفلاحة الرقمية والذكاء الاصطناعي والاستشعار عن بعد وإنترنت الأشياء والأمن السيبراني.",
  },
  content: { fr: contentFr, ar: contentAr },
  coverImage: "",
  category: null,
  tags: ["PFE2027", "Stages", "AgricultureDigitale", "AgriTech", "Maroc", "Pôle Digital"],
  authorName: "Rédaction Postily",
  status: "published",
  featured: false,
  publishedAt: new Date(),
};

const existing = await db.collection("articles").findOne({ slug });
if (existing) {
  await db.collection("articles").updateOne({ _id: existing._id }, { $set: { ...article, updatedAt: new Date() } });
  console.log(JSON.stringify({ action: "updated", id: String(existing._id), slug }));
} else {
  const created = await db.collection("articles").insertOne({ ...article, views: 0, createdAt: new Date(), updatedAt: new Date() });
  console.log(JSON.stringify({ action: "inserted", id: String(created.insertedId), slug }));
}

await mongoose.disconnect();
