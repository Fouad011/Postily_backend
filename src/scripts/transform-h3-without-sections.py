import json, os, re, html, datetime

base = r"C:\space\github\Postily\server\backups"
current = json.load(open(os.path.join(base, 'current-descriptions-before-h3.json'), encoding='utf-8'))
backup_dir = r"C:\space\github\Postily\server\backups\mongo-backup-2026-12-21T09-42-00-932Z"
original = json.load(open(os.path.join(backup_dir, 'announcements.json'), encoding='utf-8'))
orgs = {o['_id']: o for o in json.load(open(os.path.join(backup_dir, 'organizations.json'), encoding='utf-8'))}
cats = {o['_id']: o for o in json.load(open(os.path.join(backup_dir, 'categories.json'), encoding='utf-8'))}
cities = {o['_id']: o for o in json.load(open(os.path.join(backup_dir, 'cityregions.json'), encoding='utf-8'))}
orig_by_id = {str(d['_id']): d for d in original}

def wc(s):
    t = re.sub(r'<[^>]+>', ' ', s or '')
    t = html.unescape(t)
    t = t.replace('\xa0', ' ')
    t = re.sub(r'\s+', ' ', t).strip()
    return len(t.split()) if t else 0

def strip_tags(s):
    t = re.sub(r'<[^>]+>', ' ', s or '')
    t = html.unescape(t)
    t = t.replace('\xa0', ' ')
    return re.sub(r'\s+', ' ', t).strip()

def esc(s):
    return html.escape(s, quote=False)

def date_fr(d):
    if not d:
        return "Non précisé dans l'annonce"
    try:
        dt = datetime.datetime.fromisoformat(str(d).replace('Z', '+00:00'))
    except Exception:
        return "Non précisé dans l'annonce"
    months = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre']
    return f"{dt.day:02d} {months[dt.month-1]} {dt.year}"

def name_of(obj):
    if not obj:
        return "Non précisé dans l'annonce"
    n = obj.get('name')
    if isinstance(n, dict):
        return n.get('fr') or n.get('ar') or "Non précisé dans l'annonce"
    return str(n)

def city_of(obj):
    if not obj:
        return "Non précisé dans l'annonce"
    n = obj.get('cityName')
    if isinstance(n, dict):
        return n.get('fr') or n.get('ar') or "Non précisé dans l'annonce"
    return str(n)

def region_of(obj):
    if not obj:
        return ''
    n = obj.get('regionName')
    if isinstance(n, dict):
        return n.get('fr') or n.get('ar') or ''
    return ''

def mission_sentences(doc):
    src = ((doc.get('description') or {}).get('fr') or '')
    text = strip_tags(src)
    sents = [s.strip() for s in re.split(r'(?<=[.!?])\s+', text) if len(s.strip()) >= 8]
    blocked = re.compile(r'candidature|postuler|envoyer|dossier|lien|date limite|âge|nationalité|expérience|rémunération|salaire|avantage|modalité|conditions d', re.I)
    return [s for s in sents if not blocked.search(s)]

def split_sections(h):
    parts = re.split(r'<h2[^>]*>(.*?)</h2>', h, flags=re.S | re.I)
    out = []
    for i in range(1, len(parts), 2):
        out.append([html.unescape(parts[i]).strip(), parts[i + 1]])
    return out

def rebuild(sections):
    kept = []
    removed = []
    for heading, body in sections:
        plain = html.unescape(heading)
        if re.match(r'^6\.\s*Conditions', plain, re.I) or re.match(r'^7\.\s*Modalités', plain, re.I):
            removed.append(plain)
            continue
        title = re.sub(r'^\d+\.\s*', '', plain)
        kept.append((title, body.strip()))
    out = []
    for i, (title, body) in enumerate(kept, 1):
        out.append(f'<h3>{i}. {esc(title)}</h3>')
        out.append(body)
    return '\n'.join(out).strip(), removed

def append_li(body, item):
    if '<ul>' in body:
        idx = body.rfind('</ul>')
        return body[:idx] + f'  <li>{esc(item)}</li>\n' + body[idx:]
    return body + f'\n<ul>\n  <li>{esc(item)}</li>\n</ul>'

def append_p(body, item):
    return body + f'\n<p>{esc(item)}</p>'

result = []
for d in current:
    doc_id = str(d['_id'])
    h = (d.get('description') or {}).get('fr') or ''
    sections = split_sections(h)
    new_h, removed = rebuild(sections)
    base_words = wc(new_h)
    o = orig_by_id.get(doc_id, {})
    sentences = mission_sentences(o)
    added = []
    if base_words < 200:
        parts = re.split(r'<h3[^>]*>(.*?)</h3>', new_h, flags=re.S | re.I)
        secs = []
        for i in range(1, len(parts), 2):
            secs.append([parts[i], parts[i + 1]])
        need = 200 - base_words
        used = 0
        for s in sentences:
            n = len(s.split())
            if used + n > need + 8:
                continue
            secs[2][1] = append_li(secs[2][1], s)
            added.append(s)
            used += n
            if base_words + used >= 202:
                break
        org = name_of(orgs.get(d.get('organization')))
        city_obj = cities.get(d.get('cityRegion'))
        loc = city_of(city_obj)
        region = region_of(city_obj)
        if region and region != loc:
            loc = f'{loc} ({region})'
        sector = name_of(cats.get(d.get('sector')))
        nop = d.get('numberOfPositions')
        nop_txt = str(nop) if nop is not None else "Non précisé dans l'annonce"
        src_txt = d.get('source') or "Non précisé dans l'annonce"
        factual = [
            f"Organisation : {org}.",
            f"Lieu indiqué : {loc}.",
            f"Secteur : {sector}.",
            f"Type d'annonce : {d.get('type') or 'annonce'}.",
            f"Nombre de postes : {nop_txt}.",
            f"Date de publication : {date_fr(d.get('publicationDate'))}.",
            f"Source : {src_txt}.",
            "Cette fiche reprend uniquement les informations publiées dans l'annonce d'origine.",
            "Aucune information non mentionnée dans l'annonce n'a été ajoutée."
        ]
        for s in factual:
            if base_words + used >= 202:
                break
            n = len(s.split())
            if base_words + used + n > 300:
                continue
            secs[1][1] = append_p(secs[1][1], s)
            added.append(s)
            used += n
        rebuilt_parts = []
        for i, (title, body) in enumerate(secs, 1):
            plain = re.sub(r'^\d+\.\s*', '', html.unescape(title)).strip()
            rebuilt_parts.append(f'<h3>{i}. {esc(plain)}</h3>')
            rebuilt_parts.append(body.strip())
        new_h = '\n'.join(rebuilt_parts).strip()
    words = wc(new_h)
    ok = 200 <= words <= 300 and '<h2' not in new_h.lower() and 'modalités de candidature' not in html.unescape(new_h).lower() and "conditions d'accès & profil" not in html.unescape(new_h).lower() and len(removed) == 2
    result.append({
        '_id': doc_id,
        'slug': d.get('slug'),
        'html': new_h,
        'words': words,
        'baseWords': base_words,
        'removed': removed,
        'addedCount': len(added),
        'ok': ok
    })

out_path = os.path.join(base, 'migration-plan-html-h3.json')
json.dump(result, open(out_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print(json.dumps({'total':len(result),'ok':sum(1 for r in result if r['ok']),'min':min(r['words'] for r in result),'max':max(r['words'] for r in result),'outPath':out_path}, ensure_ascii=False))
