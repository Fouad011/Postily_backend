import json, os, re, datetime, csv

backup_dir = r"C:\space\github\Postily\server\backups\mongo-backup-2026-12-21T09-42-00-932Z"
ann = json.load(open(os.path.join(backup_dir,'announcements.json'),encoding='utf-8'))
orgs = {o['_id']:o for o in json.load(open(os.path.join(backup_dir,'organizations.json'),encoding='utf-8'))}
cats = {o['_id']:o for o in json.load(open(os.path.join(backup_dir,'categories.json'),encoding='utf-8'))}
cities = {o['_id']:o for o in json.load(open(os.path.join(backup_dir,'cityregions.json'),encoding='utf-8'))}

def strip_html(html):
    if not html: return ''
    s = html
    s = re.sub(r'<br\s*/?>', '\n', s, flags=re.I)
    s = re.sub(r'</(p|div|li|h\d|ul|ol|tr)>', '\n', s, flags=re.I)
    s = re.sub(r'<li[^>]*>', '- ', s, flags=re.I)
    s = re.sub(r'<[^>]+>', ' ', s)
    s = s.replace('&nbsp;',' ').replace('&amp;','&').replace('&lt;','<').replace('&gt;','>').replace('&quot;','"').replace('&#39;',"'")
    s = re.sub(r'[ \t]+',' ', s)
    s = re.sub(r'\s+\n','\n', s)
    s = re.sub(r'\n\s+','\n', s)
    s = re.sub(r'\n{3,}','\n\n', s)
    return s.strip()

def wc(s):
    t = re.sub(r'\s+',' ', (s or '')).strip()
    return len(t.split()) if t else 0

def clean(s):
    return re.sub(r'\s+',' ', (s or '')).strip()

def has(s):
    return len(clean(strip_html(s or ''))) > 0

def fmt_date(d):
    if not d: return "Non précisé dans l'annonce"
    if isinstance(d, dict) and '$date' in d:
        val = d['$date']
        if isinstance(val, dict) and '$numberLong' in val:
            dt = datetime.datetime.utcfromtimestamp(int(val['$numberLong'])/1000)
        else:
            try: dt = datetime.datetime.fromisoformat(str(val).replace('Z','+00:00'))
            except: return "Non précisé dans l'annonce"
    else:
        try:
            dt = datetime.datetime.fromisoformat(str(d).replace('Z','+00:00'))
        except:
            return "Non précisé dans l'annonce"
    months = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre']
    return f"{dt.day:02d} {months[dt.month-1]} {dt.year}"

diplomaLabels={"none":"Aucun diplôme spécifique exigé","bac":"Baccalauréat","bac2":"Bac+2 (DUT, DEUG, BTS, DTS ou équivalent)","bac3":"Bac+3 (Licence ou équivalent)","bac5":"Bac+5 (Master, Ingénieur ou équivalent)","doctorat":"Doctorat"}
contractLabels={"cdi":"CDI","cdd":"CDD","anapec":"Contrat ANAPEC","stage":"Stage","freelance":"Freelance","fonction_publique":"Fonction publique","other":"Autre"}
typeLabels={"job":"Offre d'emploi","concours":"Concours de recrutement","internship":"Offre de stage","result":"Résultat","guide":"Guide"}

def bullets_from_text(text):
    t = strip_html(text)
    if not t: return []
    lines = [re.sub(r'^[-*\d.)\s]+','',x).strip() for x in re.split(r'\n|;|•', t)]
    lines = [x for x in lines if len(x)>2]
    if len(lines) > 1: return lines
    sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', t) if len(s.strip())>10]
    return sentences if len(sentences)>1 else [t]

def bullet_block(items, fallback):
    items = [clean(i) for i in items if clean(i)]
    if not items: return f"- {fallback}"
    return "\n".join(f"- {i}" for i in items)

def extract_experience(doc):
    sources = " ".join([strip_html((doc.get('requirements') or {}).get('fr','')), strip_html((doc.get('description') or {}).get('fr','')), strip_html((doc.get('profile') or {}).get('fr',''))])
    m = re.search(r"(\d+\s*(?:an|ans|année|années)\s*d['’]expérience[^.]{0,80})", sources, re.I) or re.search(r"(expérience[^.]{0,120})", sources, re.I)
    return clean(m.group(0))[:140] if m else "Non précisé dans l'annonce"

def extract_age_other(doc):
    sources = " ".join([strip_html((doc.get('requirements') or {}).get('fr','')), strip_html((doc.get('description') or {}).get('fr','')), strip_html((doc.get('howToApply') or {}).get('fr',''))])
    parts=[]
    age = re.search(r"(âge[^.]{0,120}|18\s*ans[^.]{0,80}|45\s*ans[^.]{0,40})", sources, re.I)
    if age: parts.append(clean(age.group(0))[:140])
    nat = re.search(r"(nationalité[^.]{0,100})", sources, re.I)
    if nat: parts.append(clean(nat.group(0))[:140])
    out=[] 
    for p in parts:
        if p not in out: out.append(p)
    return " ; ".join(out) if out else "Non précisé dans l'annonce"

def get_name(obj, lang='fr'):
    if not obj: return ''
    n = obj.get('name')
    if isinstance(n, dict): return clean(n.get(lang) or n.get('ar') or '')
    return clean(str(n))

def get_city(obj, lang='fr'):
    if not obj: return ''
    n = obj.get('cityName')
    if isinstance(n, dict): return clean(n.get(lang) or n.get('ar') or '')
    return ''

def get_region(obj, lang='fr'):
    if not obj: return ''
    n = obj.get('regionName')
    if isinstance(n, dict): return clean(n.get(lang) or n.get('ar') or '')
    return ''

def build(doc):
    flags=[]
    typ = doc.get('type') or 'job'
    typeLabel = typeLabels.get(typ,'Offre')
    title = clean((doc.get('title') or {}).get('fr') or (doc.get('title') or {}).get('ar') or 'Poste')
    org = get_name(orgs.get(doc.get('organization'))) or "Organisme non précisé"
    cityObj = cities.get(doc.get('cityRegion'))
    city = get_city(cityObj) or "Non précisé dans l'annonce"
    region = get_region(cityObj)
    sector = get_name(cats.get(doc.get('sector'))) or "Non précisé dans l'annonce"
    diploma = diplomaLabels.get(doc.get('diplomaLevel'), "Non précisé dans l'annonce")
    contract = contractLabels.get(doc.get('contractType'), "Non précisé dans l'annonce")
    nop = doc.get('numberOfPositions')
    positions = str(nop) if nop not in (None,'') else "Non précisé dans l'annonce"
    deadline = fmt_date(doc.get('deadlineDate'))
    exam = fmt_date(doc.get('examDate'))
    pub = fmt_date(doc.get('publicationDate'))
    location = f"{city} ({region})" if region and region!=city else city
    officialLink = clean(doc.get('officialLink')) or "Non précisé dans l'annonce"
    source = clean(doc.get('source')) or "Non précisé dans l'annonce"
    profile_fr = (doc.get('profile') or {}).get('fr') or ''
    desc_fr = (doc.get('description') or {}).get('fr') or ''
    req_fr = (doc.get('requirements') or {}).get('fr') or ''
    how_fr = (doc.get('howToApply') or {}).get('fr') or ''

    org_short = org if len(org) <= 60 else (org[:57].rstrip() + '…')
    title_short = title if len(title) <= 90 else (title[:87].rstrip() + '…')
    s1 = f"## 1. Description de l'annonce ({title_short} – {org_short})\n{typeLabel} publiée par {org_short}. Poste : « {title_short} ». Secteur : {sector}."

    s2lines = [
        f"Offre publiée par {org_short} pour « {title_short} ». Lieu : {location}.",
        "Fiche basée sur les informations de l'annonce officielle."
    ]

    mission_items=[]
    if has(profile_fr): mission_items.append("Poste/profil visé : "+strip_html(profile_fr))
    desc_plain = strip_html(desc_fr)
    if desc_plain:
        words = desc_plain.split()
        extract = " ".join(words[:45]).strip()
        if len(words) > 45:
            # cut at sentence boundary if possible
            m = re.search(r'^(.+[.!?])(\s|$)', extract)
            if m and len(m.group(1).split())>=15:
                extract = m.group(1)
            else:
                extract = extract.rstrip(' ,;:') + '…'
        mission_items.append("Extrait source : " + extract)
    if not mission_items:
        mission_items.append("Non précisé dans l'annonce"); flags.append('missions_missing')
    seen=set(); mi=[]
    for x in mission_items:
        cx=clean(x)
        if cx.lower() in seen: continue
        seen.add(cx.lower()); mi.append(cx)
    mission_items=mi[:2]

    profile_items=[f"Niveau de diplôme demandé : {diploma}."]
    if has(profile_fr): profile_items.append("Profil mentionné : "+strip_html(profile_fr)+".")
    if has(req_fr):
        for r in bullets_from_text(req_fr)[:6]:
            profile_items.append(r if r.endswith('.') else r+'.')
    if not has(req_fr) and not has(profile_fr):
        profile_items.append("Autres exigences ou compétences : Non précisé dans l'annonce."); flags.append('profile_missing')
    seen=set(); pi=[]
    for x in profile_items:
        cx=clean(x)
        if cx.lower() in seen: continue
        seen.add(cx.lower()); pi.append(cx)
    profile_items=pi[:7]

    s5_items=[f"Type : {typeLabel}.", f"Organisation : {org}.", f"Lieu : {location}.", f"Secteur : {sector}.", f"Nombre de postes : {positions}.", f"Contrat : {contract}.", f"Publication : {pub}.", f"Date limite : {deadline}.", f"Examen/entretien : {exam}.", f"Lien officiel : {officialLink}.", f"Source : {source}."]
    s6_items=[f"Diplôme : {diploma}.", "Profil demandé : " + (strip_html(profile_fr) if has(profile_fr) else "Non précisé dans l'annonce") + ".", f"Expérience : {extract_experience(doc)}.", f"Âge/autres conditions : {extract_age_other(doc)}."]

    s7_items=[]
    if has(how_fr):
        for h in bullets_from_text(how_fr)[:6]:
            s7_items.append(h if h.endswith('.') else h+'.')
    else:
        s7_items.append("Modalités de candidature : Non précisé dans l'annonce."); flags.append('howtoapply_missing')
    if officialLink != "Non précisé dans l'annonce":
        s7_items.append(f"Lien de référence : {officialLink}.")
    seen=set(); s7u=[]
    for x in s7_items:
        cx=clean(x)
        if cx.lower() in seen: continue
        seen.add(cx.lower()); s7u.append(cx)
    s7_items=s7u[:6]

    advice=["Vérifiez la correspondance de votre profil avec les exigences de l'annonce officielle.","Préparez un dossier complet avec les documents demandés.","Respectez la date limite et la procédure de candidature indiquées.","Consultez la source officielle pour toute mise à jour."]

    def render(mission_limit, profile_limit, extra_s2, advice_limit, s2_limit=None, s7_limit=4, s5_limit=11, s6_limit=4):
        s2l = s2lines if s2_limit is None else s2lines[:s2_limit]
        s2 = "## 2. Présentation de l’opportunité\n" + " ".join(s2l + extra_s2)
        s3 = "## 3. Missions principales\n" + bullet_block(mission_items[:mission_limit], "Non précisé dans l'annonce")
        s4 = "## 4. Profil recherché\n" + bullet_block(profile_items[:profile_limit], "Non précisé dans l'annonce")
        s5 = "## 5. Informations pratiques\n" + bullet_block(s5_items[:s5_limit], "Non précisé dans l'annonce")
        s6 = "## 6. Conditions d'accès & Profil\n" + bullet_block(s6_items[:s6_limit], "Non précisé dans l'annonce")
        s7 = "## 7. Modalités de candidature\n" + bullet_block(s7_items[:s7_limit], "Non précisé dans l'annonce")
        s8 = "## 8. Conseils aux candidats\n" + bullet_block(advice[:advice_limit], "Consultez l'annonce officielle.")
        return "\n\n".join([s1,s2,s3,s4,s5,s6,s7,s8])

    # dynamic fitting to 200-300
    def fit():
        # try progressively tighter configs
        configs = [
            dict(mission_limit=2, profile_limit=3, extra_s2=[], advice_limit=3, s2_limit=None, s7_limit=4, s5_limit=11, s6_limit=4),
            dict(mission_limit=2, profile_limit=2, extra_s2=[], advice_limit=3, s2_limit=1, s7_limit=3, s5_limit=9, s6_limit=4),
            dict(mission_limit=1, profile_limit=2, extra_s2=[], advice_limit=2, s2_limit=1, s7_limit=2, s5_limit=8, s6_limit=3),
            dict(mission_limit=1, profile_limit=1, extra_s2=[], advice_limit=2, s2_limit=1, s7_limit=2, s5_limit=7, s6_limit=3),
            dict(mission_limit=1, profile_limit=1, extra_s2=[], advice_limit=2, s2_limit=1, s7_limit=1, s5_limit=6, s6_limit=2),
            dict(mission_limit=1, profile_limit=1, extra_s2=[], advice_limit=2, s2_limit=1, s7_limit=1, s5_limit=5, s6_limit=2),
            dict(mission_limit=1, profile_limit=1, extra_s2=[], advice_limit=2, s2_limit=1, s7_limit=1, s5_limit=5, s6_limit=1),
        ]
        for cfg in configs:
            t = render(**cfg)
            c = wc(strip_html(t))
            if 200 <= c <= 300:
                return t, c
        # if still over 300, shrink mission extract
        for trim in (35,25,18,12,8):
            mi_backup = list(mission_items)
            if mission_items:
                words0 = mission_items[-1].split()
                if len(words0) > trim:
                    mission_items[-1] = " ".join(words0[:trim]).rstrip(' ,;:') + '…'
            t = render(mission_limit=1, profile_limit=1, extra_s2=[], advice_limit=2, s2_limit=1, s7_limit=1, s5_limit=5, s6_limit=2)
            c = wc(strip_html(t))
            if c <= 300:
                if c < 200:
                    extras=["Cette fiche reprend uniquement les informations publiées dans l'annonce d'origine.", "Aucune information non mentionnée dans l'annonce n'a été ajoutée."]
                    t = render(mission_limit=1, profile_limit=1, extra_s2=extras, advice_limit=2, s2_limit=1, s7_limit=1, s5_limit=5, s6_limit=2)
                    c = wc(strip_html(t))
                return t, c
            mission_items[:] = mi_backup
        # last resort: minimal
        mission_items[:] = mission_items[:1]
        if mission_items:
            mission_items[0] = " ".join(mission_items[0].split()[:8]).rstrip(' ,;:') + '…'
        t = render(mission_limit=1, profile_limit=1, extra_s2=[], advice_limit=2, s2_limit=1, s7_limit=1, s5_limit=5, s6_limit=2)
        c = wc(strip_html(t))
        if c < 200:
            extras=["Cette fiche reprend uniquement les informations publiées dans l'annonce d'origine.", "Aucune information non mentionnée dans l'annonce n'a été ajoutée.", "Consultez la source officielle pour le détail complet."]
            t = render(mission_limit=1, profile_limit=1, extra_s2=extras, advice_limit=2, s2_limit=1, s7_limit=1, s5_limit=5, s6_limit=2)
            c = wc(strip_html(t))
        return t, c

    text, count = fit()
    # if under 200, pad
    if count < 200:
        extras=["Cette fiche reprend uniquement les informations publiées dans l'annonce d'origine."]
        if officialLink != "Non précisé dans l'annonce": extras.append("Pour le détail complet, référez-vous au lien officiel indiqué ci-dessus.")
        if source != "Non précisé dans l'annonce": extras.append(f"Source : {source}.")
        if deadline != "Non précisé dans l'annonce": extras.append(f"Date limite indiquée : {deadline}.")
        if exam != "Non précisé dans l'annonce": extras.append(f"Date d'examen/entretien : {exam}.")
        extras.append("Aucune information non mentionnée dans l'annonce n'a été ajoutée.")
        text = render(2,4,extras,3); count=wc(strip_html(text))
        if count > 300:
            text = render(1,2,extras[:3],2, s2_limit=1, s7_limit=2, s5_limit=8, s6_limit=3); count=wc(strip_html(text))
    if count<200: flags.append('under_200_without_invention')
    if count>300: flags.append('over_300_needs_manual_trim')
    return text, flags, count

stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
out_dir = os.path.join(r'C:\space\github\Postily\server\backups', f'description-review-{stamp}')
os.makedirs(out_dir, exist_ok=True)

report=[]
ok=0; flagged=0
for doc in ann:
    before = ((doc.get('description') or {}).get('fr') or '')
    after, flags, after_words = build(doc)
    before_words = wc(strip_html(before))
    status = 'OK' if (200 <= after_words <= 300 and len(flags)==0) else 'FLAG'
    if status=='OK': ok+=1
    else: flagged+=1
    report.append({
        '_id': doc.get('_id'),
        'slug': doc.get('slug'),
        'type': doc.get('type'),
        'titleFr': (doc.get('title') or {}).get('fr',''),
        'orgFr': get_name(orgs.get(doc.get('organization'))) or '',
        'status': status,
        'flags': flags,
        'beforeWords': before_words,
        'afterWords': after_words,
        'before': before,
        'after': after,
    })

summary = {'total':len(report),'ok':ok,'flagged':flagged,'note':'Planned DB change: update ONLY description.fr. description.ar and all other fields preserved. No documents deleted.'}
json.dump({'summary':summary,'items':report}, open(os.path.join(out_dir,'report.json'),'w',encoding='utf-8'), ensure_ascii=False, indent=2)

with open(os.path.join(out_dir,'report.csv'),'w',encoding='utf-8-sig',newline='') as f:
    w=csv.DictWriter(f, fieldnames=['_id','slug','type','status','beforeWords','afterWords','flags','titleFr','orgFr'])
    w.writeheader()
    for r in report:
        row={k:r.get(k,'') for k in w.fieldnames}
        row['flags']='|'.join(r.get('flags') or [])
        w.writerow(row)

lines=[]
lines.append('# Description migration review')
lines.append('')
lines.append(f"- Total: {len(report)}")
lines.append(f"- OK (200-300 words, no flags): {ok}")
lines.append(f"- Flagged for manual review: {flagged}")
lines.append("- Planned DB change: update ONLY `description.fr` (preserve `description.ar` and all other fields).")
lines.append("- No document deletions. No unrelated field changes.")
lines.append('')
flagged_items=[r for r in report if r['status']!='OK']
lines.append(f"## Flagged items ({len(flagged_items)})")
for r in flagged_items:
    lines.append(f"### {r['titleFr']} ({r['_id']})")
    lines.append(f"- slug: {r['slug']}")
    lines.append(f"- type: {r['type']} | before: {r['beforeWords']} words | after: {r['afterWords']} words | flags: {', '.join(r['flags']) or '-'}")
    lines.append('')
    lines.append('**AFTER (proposed)**')
    lines.append('```md')
    lines.append(r['after'])
    lines.append('```')
    lines.append('')
samples=[r for r in report if r['status']=='OK'][:15]
lines.append(f"## OK samples ({len(samples)} shown)")
for r in samples:
    lines.append(f"### {r['titleFr']} ({r['_id']})")
    lines.append(f"- before: {r['beforeWords']} words | after: {r['afterWords']} words")
    lines.append('```md')
    lines.append(r['after'])
    lines.append('```')
    lines.append('')
open(os.path.join(out_dir,'review.md'),'w',encoding='utf-8').write('\n'.join(lines))

json.dump([{ '_id': r['_id'], 'beforeFr': r['before'], 'afterFr': r['after'], 'afterWords': r['afterWords'], 'status': r['status'], 'flags': r['flags'] } for r in report], open(os.path.join(out_dir,'migration-plan.json'),'w',encoding='utf-8'), ensure_ascii=False, indent=2)

print(json.dumps({'outDir':out_dir, **summary}, ensure_ascii=False))
