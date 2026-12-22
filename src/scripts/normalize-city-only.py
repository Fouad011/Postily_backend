import os, json, re, html, copy, datetime, unicodedata

BACKUP = r"C:\space\github\Postily\server\backups\mongo-backup-2026-12-21T11-41-54-356Z"
ORIGINAL = r"C:\space\github\Postily\server\backups\mongo-backup-2026-12-21T09-42-00-932Z"
OUT = r"C:\space\github\Postily\server\backups\normalize-city-only-20261221-1142"
os.makedirs(OUT, exist_ok=True)

def load(name):
    with open(os.path.join(BACKUP, name + ".json"), encoding="utf-8") as f:
        return json.load(f)

announcements = load("announcements")
organizations = {str(x["_id"]): x for x in load("organizations")}
cities = {str(x["_id"]): x for x in load("cityregions")}
categories = {str(x["_id"]): x for x in load("categories")}

def load_from(root, name):
    with open(os.path.join(root, name + ".json"), encoding="utf-8") as f:
        return json.load(f)

original_by_id = {str(x["_id"]): x for x in load_from(ORIGINAL, "announcements")}

PLACEHOLDER_ORG = "__NEW_ORG_ESHOP__"

def clean(s):
    if not s:
        return ""
    s = re.sub(r"<[^>]+>", " ", str(s))
    s = html.unescape(s)
    s = re.sub(r"\s+", " ", s).strip()
    return s

def wc(s):
    return len(clean(s).split())

def strip_parens(s):
    return re.sub(r"\s*\([^)]*\)", "", str(s or "")).strip()

def esc(s):
    return html.escape(str(s or ""), quote=True).replace("\u2019", "&#x27;")

def name_fr(obj):
    return (obj or {}).get("name", {}).get("fr", "") or ""

def name_ar(obj):
    return (obj or {}).get("name", {}).get("ar", "") or ""

def city_fr(obj):
    return strip_parens((obj or {}).get("cityName", {}).get("fr", "") or "")

def city_ar(obj):
    return strip_parens((obj or {}).get("cityName", {}).get("ar", "") or "")

def region_fr(obj):
    return strip_parens((obj or {}).get("regionName", {}).get("fr", "") or "")

def region_ar(obj):
    return strip_parens((obj or {}).get("regionName", {}).get("ar", "") or "")

def fmt_date(value, lang):
    if not value:
        return "Non précisé dans l'annonce" if lang == "fr" else "غير محدد في الإعلان"
    try:
        dt = datetime.datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        return dt.strftime("%d/%m/%Y")
    except Exception:
        return str(value)

DIPLOMA = {
    "bac": ("Baccalauréat", "البكالوريا"),
    "bac2": ("Bac+2 (DUT, DEUG, BTS, DTS ou équivalent)", "البكالوريا + سنتين (Bac+2) أو ما يعادلها"),
    "bac3": ("Bac+3 (Licence, DUT avancé ou équivalent)", "البكالوريا + 3 سنوات (Bac+3) أو ما يعادلها"),
    "bac4": ("Bac+4", "البكالوريا + 4 سنوات"),
    "bac5": ("Bac+5 (Master, Ingénieur ou équivalent)", "البكالوريا + 5 سنوات (ماستر أو مهندس أو ما يعادلها)"),
    "bac8": ("Doctorat / Bac+8", "الدكتوراه / البكالوريا + 8 سنوات"),
}

TYPE_FR = {"job": "d'emploi", "concours": "de concours", "internship": "de stage", "result": "de résultat", "guide": "informatif"}
TYPE_AR = {"job": "تشغيل", "concours": "مباراة", "internship": "تدريب", "result": "نتيجة", "guide": "معلوماتي"}

CONTRACT_FR = {
    "cdi": "CDI", "cdd": "CDD", "stage": "Stage", "fonction_publique": "Fonction publique",
    "alternance": "Alternance", "freelance": "Freelance", "temporaire": "Intérimaire",
}
CONTRACT_AR = {
    "cdi": "عقد دائم (CDI)", "cdd": "عقد محدد المدة (CDD)", "stage": "تدريب",
    "fonction_publique": "وظيفة عمومية", "alternance": "تناوب", "freelance": "عمل حر", "temporaire": "عمل مؤقت",
}

SECTOR_AR = {
    "Administration Publique": "الإدارة العمومية",
    "Ingénierie & IT": "الهندسة وتكنولوجيا المعلومات",
    "Santé & Médecine": "الصحة والطب",
    "Éducation & Enseignement": "التعليم والتدريس",
    "Finance, Banque & Audit": "المالية والبنوك والتدقيق",
    "Industrie, Énergie & Mines": "الصناعة والطاقة والمناجم",
    "Transport & Logistique": "النقل واللوجستيات",
    "Juridique & Réglementation": "القانون والتنظيم",
    "Audiovisuel & Communication": "السمع البصري والاتصال",
    "Relations Internationales & Coopération": "العلاقات الدولية والتعاون",
    "Urbanisme & BTP": "التخطيط العمراني والبناء",
    "Télécoms & Réseaux": "الاتصالات والشبكات",
    "Informatique & IT": "المعلوماتية وتكنولوجيا المعلومات",
    "RH / BTP": "الموارد البشرية / البناء",
    "Logistique / Supply Chain": "اللوجستيات / سلسلة الإمداد",
    "Automobile / Ingénierie": "السيارات / الهندسة",
    "IT / Conseil": "تقنية المعلومات / الاستشارات",
    "IT / Cybersécurité": "تقنية المعلومات / الأمن السيبراني",
    "IT / Réseaux et sécurité": "تقنية المعلومات / الشبكات والأمن",
    "Textile": "النسيج",
    "IT / Cloud": "تقنية المعلومات / الحوسبة السحابية",
    "Conseil / Expertise métier": "الاستشارات / الخبرة القطاعية",
    "Conseil, secteur bancaire et financier": "الاستشارات / القطاع البنكي والمالي",
    "Industrie / Câblage": "الصناعة / التمديدات",
    "Éducation / Formation": "التعليم / التكوين",
    "Distribution / Retail": "التوزيع / التجزئة",
    "Marketing digital": "التسويق الرقمي",
    "Télécoms / Services": "الاتصالات / الخدمات",
    "Doctorat en Sciences économiques": "الدكتوراه في العلوم الاقتصادية",
    "Génie civil": "الهندسة المدنية",
    "Architecture": "العمارة",
    "Gestion des ressources humaines": "إدارة الموارد البشرية",
    "Droit privé ou Sciences économiques": "القانون الخاص أو العلوم الاقتصادية",
    "Météorologie": "الأرصاد الجوية",
    "Télécommunications / Fibre optique": "الاتصالات / الألياف البصرية",
    "Automobile / Électronique embarquée": "السيارات / الإلكترونيات المدمجة",
    "Banque / Core Banking System": "البنوك / نظام الخدمات المصرفية الأساسية",
    "Informatique / Support IT / Réseaux": "المعلوماتية / الدعم التقني / الشبكات",
    "Informatique / Support / ERP": "المعلوماتية / الدعم / ERP",
    "Cybersécurité / Sécurité réseau": "الأمن السيبراني / أمن الشبكات",
    "Cybersécurité / IA / Cloud / IoT": "الأمن السيبراني / الذكاء الاصطناعي / الحوسبة السحابية / إنترنت الأشياء",
    "Réseaux / Cybersécurité": "الشبكات / الأمن السيبراني",
    "Informatique / IT / Développement / Cloud": "المعلوماتية / تقنية المعلومات / التطوير / الحوسبة السحابية",
    "Cloud / Microsoft 365 / Azure": "الحوسبة السحابية / Microsoft 365 / Azure",
    "Conseil / Organisation / Juridique / Finance / RH": "الاستشارات / التنظيم / القانون / المالية / الموارد البشرية",
    "Conseil / Expertise sectorielle / Banque et finance": "الاستشارات / الخبرة القطاعية / البنوك والمالية",
    "Audit / Finance / Contrôle interne": "التدقيق / المالية / الرقابة الداخلية",
    "Éducation / Encadrement": "التعليم / الإطار",
    "Réseaux informatiques": "شبكات الحاسوب",
    "Télécommunications / Réseaux / Coordination opérationnelle": "الاتصالات / الشبكات / التنسيق العملياتي",
}

BAD_FR = re.compile(r"candidature|postuler|envoyer|cv\b|e-?mail|courriel|dossier|lien|date limite|âge|nationalité|rémunération|salaire|avantage|modalité|conditions d|description de l'annonce|présentation de l.opportunité|missions principales|profil recherché|informations pratiques|conseils aux candidats|posséder|faire preuve|motivation|sérieux|esprit d.équipe|bonnes connaissances|compétences techniques", re.I)
BAD_AR = re.compile(r"الترشيح|تقديم|إرسال|البريد|السيرة الذاتية|رابط|آخر أجل|شروط|الشروط|الأجر|الراتب|المزايا|عمر|السن\b|للسن|جنسية|ملف الترشيح|ينبغي|يستحسن|من الأفضل|من المهم|ينصح|تقديم فرصة العمل|السياق والهدف من المنصب|المهام ومجال التدخل|المؤهلات والكفاءات|المهارات المهنية|المعلومات العملية|إعداد وإرسال|إرشادات للمترشحين")

def sentences(text):
    text = clean(text)
    if not text:
        return []
    parts = re.split(r"(?<=[.!?؟۔])\s+", text)
    return [p.strip() for p in parts if wc(p) >= 4]

def pick(sents, budget, bad=None):
    out, total = [], 0
    for s in sents:
        if bad and bad.search(s):
            continue
        n = wc(s)
        if total + n > budget:
            continue
        out.append(s)
        total += n
        if total >= budget * 0.75:
            break
    return out

def li(items):
    return "".join(f"<li>{esc(x)}</li>" for x in items if x)

def trim_sections(out):
    order = [3, 4, 6, 5, 2, 1]
    guard = 0
    while wc(out) > 300 and guard < 250:
        changed = False
        for n in order:
            m = re.search(r"<h3[^>]*>\s*" + str(n) + r"\.", out, re.I)
            if not m:
                continue
            nxt = re.search(r"<h3[^>]*>\s*" + str(n + 1) + r"\.", out[m.end():], re.I)
            end = m.end() + nxt.start() if nxt else len(out)
            sec = out[m.start():end]
            items = re.findall(r"<li[^>]*>.*?</li>", sec, re.S | re.I)
            if len(items) > 1:
                sec = sec.replace(items[-1], "", 1)
                out = out[:m.start()] + sec + out[end:]
                changed = True
                break
        if not changed:
            all_items = list(re.finditer(r"<li[^>]*>(.*?)</li>", out, re.S | re.I))
            if not all_items:
                break
            longest = max(all_items, key=lambda x: wc(x.group(1)))
            words = clean(longest.group(1)).split()
            if len(words) <= 12:
                break
            out = out[:longest.start(1)] + esc(" ".join(words[:12]) + "…") + out[longest.end(1):]
        guard += 1
    return out

def infer_city(d):
    current = cities.get(str(d.get("cityRegion")), {})
    label = city_fr(current)
    if label and not re.search(r"non précis|maroc", label, re.I):
        return str(d.get("cityRegion")), label, city_ar(current), region_fr(current), region_ar(current)
    original = original_by_id.get(str(d["_id"]), d)
    hay = " ".join([
        clean(d.get("source")), clean((d.get("description") or {}).get("fr")),
        clean((d.get("description") or {}).get("ar")),
        clean((original.get("description") or {}).get("fr")),
        clean((original.get("description") or {}).get("ar")),
        clean((d.get("requirements") or {}).get("fr")),
    ])
    best = None
    for cid, c in cities.items():
        fr, ar = city_fr(c), city_ar(c)
        if not fr or re.search(r"non précis|maroc", fr, re.I):
            continue
        if re.search(r"(?<!\w)" + re.escape(fr) + r"(?!\w)", hay, re.I) or (ar and ar in hay):
            if best is None or len(fr) < len(best[1]):
                best = (cid, fr, ar, region_fr(c), region_ar(c))
    if best:
        return best
    return str(d.get("cityRegion")), label or "Non précisé", city_ar(current) or "غير محدد", region_fr(current), region_ar(current)

def infer_org(d):
    current = organizations.get(str(d.get("organization")), {})
    label = name_fr(current)
    if not re.search(r"non précis", label, re.I):
        return str(d.get("organization")), label, name_ar(current), False
    original = original_by_id.get(str(d["_id"]), d)
    hay = " ".join([
        clean((d.get("description") or {}).get("fr")), clean((d.get("description") or {}).get("ar")),
        clean((original.get("description") or {}).get("fr")),
        clean((original.get("description") or {}).get("ar")),
        clean(d.get("source")), clean((d.get("howToApply") or {}).get("fr")),
    ])
    if re.search(r"\beshop\b|eshop\.ma", hay, re.I):
        return PLACEHOLDER_ORG, "Eshop", "Eshop", True
    return str(d.get("organization")), label or "Non précisée", name_ar(current) or "غير محددة", False

def build_fr(d, ctx, source_text):
    title, org = ctx["title_fr"], ctx["org_fr"]
    parts = []
    parts.append(f"<h3>1. Description de l'annonce ({esc(title)} – {esc(org)})</h3>")
    parts.append(f"<p>Annonce {TYPE_FR.get(d.get('type'), 'd')} publiée par {esc(org)}. Poste : « {esc(title)} ». Secteur : {esc(ctx['sector_fr'])}.</p>")
    parts.append("<h3>2. Présentation de l’opportunité</h3>")
    parts.append(f"<p>L'offre porte sur « {esc(title)} » proposée par {esc(org)}. Lieu : {esc(ctx['city_fr'])}. Fiche établie à partir des informations de l'annonce officielle.</p>")
    facts = pick(sentences(source_text), 95, BAD_FR)
    if not facts:
        facts = [f"Les missions portent sur les activités liées au poste « {title} » dans le secteur {ctx['sector_fr']}."]
    parts.append("<h3>3. Missions principales</h3>")
    parts.append("<ul>" + li(facts) + "</ul>")
    req = clean((d.get("requirements") or {}).get("fr"))
    req_items = [s for s in sentences(req) if not BAD_FR.search(s)][:3]
    dipl = DIPLOMA.get(d.get("diplomaLevel"), ("Non précisé dans l'annonce", ""))[0]
    prof_items = [f"Niveau de diplôme : {dipl}."]
    if ctx["profile_fr"]:
        prof_items.append(f"Profil visé : {ctx['profile_fr']}.")
    prof_items.extend(req_items)
    parts.append("<h3>4. Profil recherché</h3>")
    parts.append("<ul>" + li(prof_items) + "</ul>")
    contract = CONTRACT_FR.get(d.get("contractType"), "Non précisé dans l'annonce")
    practical = [
        f"Type : annonce {TYPE_FR.get(d.get('type'), 'd')}.",
        f"Organisation : {org}.",
        f"Lieu : {ctx['city_fr']}.",
        f"Secteur : {ctx['sector_fr']}.",
        f"Nombre de postes : {d.get('numberOfPositions') if d.get('numberOfPositions') is not None else 'Non précisé dans l’annonce'}.",
        f"Contrat : {contract}.",
        f"Publication : {fmt_date(d.get('publicationDate'), 'fr')}.",
        f"Date limite : {fmt_date(d.get('deadlineDate'), 'fr')}.",
    ]
    if d.get("officialLink"):
        practical.append(f"Lien officiel : {d.get('officialLink')}.")
    parts.append("<h3>5. Informations pratiques</h3>")
    parts.append("<ul>" + li(practical) + "</ul>")
    advice = [
        "Vérifiez la correspondance de votre profil avec les exigences de l'annonce officielle.",
        "Préparez un dossier complet avec les documents demandés.",
        "Respectez la date limite et la procédure indiquées.",
        "Consultez les informations officielles détaillées de l'annonce avant de postuler.",
    ]
    parts.append("<h3>6. Conseils aux candidats</h3>")
    parts.append("<ul>" + li(advice) + "</ul>")
    out = "\n".join(parts).strip()
    n = wc(out)
    i = 0
    extra = [
        "Demandez, si besoin, une clarification directe à l'organisation avant d'envoyer votre candidature.",
        "Présentez votre parcours de manière claire et factuelle.",
        "Évitez d'affirmer des qualifications ou des expériences qui ne sont pas documentées.",
        "La fiche distingue les informations officielles des conseils rédactionnels généraux.",
        "Les détails non publiés doivent être confirmés auprès de l'organisation.",
        "Une lecture attentive de l'annonce permet d'adapter le dossier au poste visé.",
    ]
    while n < 200 and i < len(extra):
        pos = out.rfind("</ul>")
        out = out[:pos] + f"<li>{esc(extra[i])}</li>" + out[pos:]
        n = wc(out)
        i += 1
    out = trim_sections(out)
    return out

def build_ar(d, ctx, source_text):
    title, org = ctx["title_ar"], ctx["org_ar"]
    city = ctx["city_ar"] or "غير محدد"
    loc = city
    parts = []
    parts.append("<h3 dir=\"rtl\">1. تقديم الإعلان (" + esc(title) + " – " + esc(org) + ")</h3>")
    parts.append("<p dir=\"rtl\">إعلان " + esc(TYPE_AR.get(d.get("type"), "")) + " صادر عن " + esc(org) + " بشأن « " + esc(title) + " ». القطاع: " + esc(ctx["sector_ar"]) + ".</p>")
    parts.append("<h3 dir=\"rtl\">2. عرض الفرصة</h3>")
    parts.append("<p dir=\"rtl\">تتعلق الفرصة بـ « " + esc(title) + " » لدى " + esc(org) + "، ومكانها " + esc(loc) + ". يستند هذا العرض إلى المعطيات الواردة في الإعلان الرسمي، دون إضافة شروط أو امتيازات غير معلنة.</p>")
    facts = pick(sentences(source_text), 75, BAD_AR)
    if not facts:
        facts = [f"تتركز المهام المرتبطة بـ {title} في الأنشطة ذات الصلة بقطاع {ctx['sector_ar']}، وفق تنظيم الجهة المشغلة واحتياجات فريق العمل."]
    parts.append("<h3 dir=\"rtl\">3. المهام الرئيسية</h3>")
    parts.append("<ul dir=\"rtl\">" + li(facts) + "</ul>")
    req = clean((d.get("requirements") or {}).get("ar"))
    req_items = [s for s in sentences(req) if not BAD_AR.search(s)][:3]
    dipl = DIPLOMA.get(d.get("diplomaLevel"), ("", "غير محدد في الإعلان"))[1]
    prof = [f"المستوى الدراسي: {dipl}."]
    if ctx["profile_ar"]:
        prof.append("الملف المطلوب: " + ctx["profile_ar"] + ".")
    prof.extend(req_items)
    if not prof or all(not x for x in prof):
        prof = ["المؤهلات المطلوبة غير محددة في الإعلان."]
    parts.append("<h3 dir=\"rtl\">4. الملف الشخصي المطلوب</h3>")
    parts.append("<ul dir=\"rtl\">" + li(prof) + "</ul>")
    contract = CONTRACT_AR.get(d.get("contractType"), "غير محدد في الإعلان")
    practical = [
        "نوع الإعلان: " + TYPE_AR.get(d.get("type"), "غير محدد") + ".",
        "الجهة: " + org + ".",
        "المكان: " + loc + ".",
        "القطاع: " + ctx["sector_ar"] + ".",
        "عدد المناصب: " + str(d.get("numberOfPositions") if d.get("numberOfPositions") is not None else "غير محدد في الإعلان") + ".",
        "نوع العقد: " + contract + ".",
        "تاريخ النشر: " + fmt_date(d.get("publicationDate"), "ar") + ".",
        "آخر أجل: " + fmt_date(d.get("deadlineDate"), "ar") + ".",
    ]
    if d.get("officialLink"):
        practical.append("الرابط الرسمي: " + str(d.get("officialLink")) + ".")
    parts.append("<h3 dir=\"rtl\">5. المعلومات العملية</h3>")
    parts.append("<ul dir=\"rtl\">" + li(practical) + "</ul>")
    advice = [
        "راجع مطابقة ملفك مع المتطلبات الواردة في الإعلان الرسمي.",
        "حضّر الوثائق المطلوبة بشكل واضح وكامل قبل الإرسال.",
        "احترم آخر أجل وطريقة الترشيح الموضحة في الإعلان الرسمي.",
        "اطلب توضيحا مباشرا من الجهة المشغلة إذا بقيت معلومات أساسية غير واضحة.",
        "لا تذكر خبرات أو شهادات غير مثبتة في ملف الترشيح.",
    ]
    parts.append("<h3 dir=\"rtl\">6. إرشادات للمترشحين</h3>")
    parts.append("<ul dir=\"rtl\">" + li(advice) + "</ul>")
    out = "\n".join(parts).strip()
    n = wc(out)
    extra = [
        "رتب المعلومات في سيرتك الذاتية بشكل يسهل على مسؤول التوظيف التعرف على مسارك.",
        "يميز هذا النص بين المعطيات الرسمية والتوجيهات التحريرية العامة.",
        "يمكن الاستفسار عن تفاصيل التنظيم العملي خلال التواصل الأولي.",
        "تظل البيانات الرسمية للإعلان هي المرجع المعتمد عند الترشيح.",
    ]
    i = 0
    while n < 200 and i < len(extra):
        pos = out.rfind("</ul>")
        out = out[:pos] + f"<li>{esc(extra[i])}</li>" + out[pos:]
        n = wc(out)
        i += 1
    out = trim_sections(out)
    return out

def extract_url(d):
    hay = " ".join([
        str(d.get("officialLink") or ""), clean((d.get("howToApply") or {}).get("fr")),
        clean((d.get("howToApply") or {}).get("ar")), clean((d.get("description") or {}).get("fr")),
    ])
    m = re.search(r"https?://[^\s<>\"')]+", hay)
    return m.group(0).rstrip(".,;") if m else (d.get("officialLink") or "")

items, created_orgs, problems = [], [], []
used_category_ids = set()
for d in announcements:
    before = copy.deepcopy(d)
    original = original_by_id.get(str(d["_id"]), d)
    source_fr = clean((original.get("description") or {}).get("fr"))
    source_ar = clean((original.get("description") or {}).get("ar"))
    org_id, org_fr, org_ar, is_new = infer_org(d)
    city_id, city_fr_v, city_ar_v, region_fr_v, region_ar_v = infer_city(d)
    cat = categories.get(str(d.get("sector")), {})
    used_category_ids.add(str(d.get("sector")))
    sector_fr_v = name_fr(cat) or "Non précisé dans l'annonce"
    sector_ar_v = SECTOR_AR.get(sector_fr_v, name_ar(cat)) or "غير محدد في الإعلان"
    ctx = {
        "title_fr": clean((d.get("title") or {}).get("fr")),
        "title_ar": clean((d.get("title") or {}).get("ar")),
        "org_fr": org_fr, "org_ar": org_ar, "city_fr": city_fr_v, "city_ar": city_ar_v,
        "region_fr": region_fr_v, "region_ar": region_ar_v,
        "sector_fr": sector_fr_v,
        "sector_ar": sector_ar_v,
        "profile_fr": clean((d.get("profile") or {}).get("fr")),
        "profile_ar": clean((d.get("profile") or {}).get("ar")),
    }
    after = copy.deepcopy(before)
    after["title"] = {
        "fr": clean((d.get("title") or {}).get("fr")),
        "ar": clean((d.get("title") or {}).get("ar")),
    }
    after["organization"] = org_id
    after["cityRegion"] = city_id
    after["officialLink"] = extract_url(d)
    fr_html = build_fr(d, ctx, source_fr)
    ar_html = build_ar(d, ctx, source_ar)
    after["description"] = {"fr": fr_html, "ar": ar_html}
    fr_ok = 200 <= wc(fr_html) <= 300 and "<h2" not in fr_html.lower() and "conditions d'accès" not in clean(fr_html).lower() and "modalités de candidature" not in clean(fr_html).lower()
    ar_ok = 200 <= wc(ar_html) <= 300 and "<h2" not in ar_html.lower()
    if not fr_ok or not ar_ok:
        problems.append({"_id": str(d["_id"]), "fr": wc(fr_html), "ar": wc(ar_html), "fr_ok": fr_ok, "ar_ok": ar_ok})
    changes = {}
    for k in after:
        if json.dumps(after[k], ensure_ascii=False, sort_keys=True) != json.dumps(before.get(k), ensure_ascii=False, sort_keys=True):
            changes[k] = {"before": before.get(k), "after": after[k]}
    items.append({
        "_id": str(d["_id"]), "slug": d.get("slug"), "before": before, "after": after,
        "changes": changes, "frWords": wc(fr_html), "arWords": wc(ar_html),
    })
    if is_new and not any(x["placeholder"] == PLACEHOLDER_ORG for x in created_orgs):
        created_orgs.append({"placeholder": PLACEHOLDER_ORG, "name": {"fr": org_fr, "ar": org_ar}, "slug": "eshop", "city": city_fr_v, "type": "private_company", "sourceOffer": str(d["_id"])})

city_updates = []
for cid, c in cities.items():
    before_names = {
        "cityName": copy.deepcopy(c.get("cityName", {})),
        "regionName": copy.deepcopy(c.get("regionName", {})),
    }
    after_names = {
        "cityName": {
            "fr": strip_parens(c.get("cityName", {}).get("fr", "")),
            "ar": strip_parens(c.get("cityName", {}).get("ar", "")),
        },
        "regionName": {
            "fr": strip_parens(c.get("regionName", {}).get("fr", "")),
            "ar": strip_parens(c.get("regionName", {}).get("ar", "")),
        },
    }
    if json.dumps(before_names, ensure_ascii=False, sort_keys=True) != json.dumps(after_names, ensure_ascii=False, sort_keys=True):
        city_updates.append({"_id": cid, "before": before_names, "after": after_names})

category_updates = []
for cid in sorted(used_category_ids):
    cat = categories.get(cid)
    if not cat:
        continue
    fr = name_fr(cat)
    translated = SECTOR_AR.get(fr)
    if translated and name_ar(cat) != translated:
        category_updates.append({
            "_id": cid,
            "before": copy.deepcopy(cat.get("name", {})),
            "after": {"fr": fr, "ar": translated},
        })

with open(os.path.join(OUT, "city-updates.json"), "w", encoding="utf-8") as f:
    json.dump(city_updates, f, ensure_ascii=False, indent=2)
with open(os.path.join(OUT, "category-updates.json"), "w", encoding="utf-8") as f:
    json.dump(category_updates, f, ensure_ascii=False, indent=2)
with open(os.path.join(OUT, "migration-plan.json"), "w", encoding="utf-8") as f:
    json.dump(items, f, ensure_ascii=False, indent=2)
with open(os.path.join(OUT, "created-organizations.json"), "w", encoding="utf-8") as f:
    json.dump(created_orgs, f, ensure_ascii=False, indent=2)
summary = {
    "total": len(items),
    "frOk": sum(200 <= x["frWords"] <= 300 for x in items),
    "arOk": sum(200 <= x["arWords"] <= 300 for x in items),
    "frMin": min(x["frWords"] for x in items), "frMax": max(x["frWords"] for x in items),
    "arMin": min(x["arWords"] for x in items), "arMax": max(x["arWords"] for x in items),
    "changedOffers": sum(bool(x["changes"]) for x in items),
    "createdOrganizations": len(created_orgs), "updatedCategories": len(category_updates), "updatedCities": len(city_updates), "problems": problems,
}
with open(os.path.join(OUT, "summary.json"), "w", encoding="utf-8") as f:
    json.dump(summary, f, ensure_ascii=False, indent=2)
print(json.dumps({"out": OUT, **{k: v for k, v in summary.items() if k != "problems"}, "problems": len(problems)}, ensure_ascii=False))
