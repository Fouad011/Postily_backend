import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

function stripHtml(html) {
  return (html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h\d|ul|ol|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+\n/g, '\n').replace(/\n\s+/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}
function wc(s){ const t=(s||'').replace(/\s+/g,' ').trim(); return t? t.split(' ').filter(Boolean).length : 0; }
function clean(s){ return (s||'').replace(/\s+/g,' ').trim(); }
function has(s){ return clean(stripHtml(s||'')).length>0; }
function fmtDate(d){ if(!d) return "Non précisé dans l'annonce"; const dt=new Date(d); if(isNaN(dt.getTime())) return "Non précisé dans l'annonce"; return dt.toLocaleDateString('fr-FR',{day:'2-digit',month:'long',year:'numeric'}); }
const diplomaLabels={none:"Aucun diplôme spécifique exigé",bac:"Baccalauréat",bac2:"Bac+2 (DUT, DEUG, BTS, DTS ou équivalent)",bac3:"Bac+3 (Licence ou équivalent)",bac5:"Bac+5 (Master, Ingénieur ou équivalent)",doctorat:"Doctorat"};
const contractLabels={cdi:'CDI',cdd:'CDD',anapec:'Contrat ANAPEC',stage:'Stage',freelance:'Freelance',fonction_publique:'Fonction publique',other:'Autre'};
const typeLabels={job:"Offre d'emploi",concours:'Concours de recrutement',internship:"Offre de stage",result:'Résultat',guide:'Guide'};
function bulletsFromText(text){ const t=stripHtml(text); if(!t) return []; const lines=t.split(/\n|;|•/).map(x=>x.replace(/^[-*\d.)\s]+/,'').trim()).filter(x=>x.length>2); if(lines.length>1) return lines; const sentences=t.split(/(?<=[.!?])\s+/).map(s=>s.trim()).filter(s=>s.length>10); return sentences.length>1?sentences:[t]; }
function toBulletBlock(items,fallback){ const cleanItems=items.map(i=>clean(i)).filter(Boolean); return cleanItems.length===0?('- '+fallback):cleanItems.map(i=>'- '+i).join('\n'); }
function extractExperience(doc){ const sources=[doc.requirements?.fr,doc.description?.fr,doc.profile?.fr].map(stripHtml).join(' '); const m=sources.match(/(\d+\s*(?:an|ans|année|années)\s*d['’]expérience[^.]{0,80})/i)||sources.match(/(expérience[^.]{0,120})/i); return m?clean(m[0]).slice(0,140):"Non précisé dans l'annonce"; }
function extractAgeOrOther(doc){ const sources=[doc.requirements?.fr,doc.description?.fr,doc.howToApply?.fr].map(stripHtml).join(' '); const parts=[]; const age=sources.match(/(âge[^.]{0,120}|18\s*ans[^.]{0,80}|45\s*ans[^.]{0,40})/i); if(age) parts.push(clean(age[0]).slice(0,140)); const nat=sources.match(/(nationalité[^.]{0,100})/i); if(nat) parts.push(clean(nat[0]).slice(0,140)); return parts.length?Array.from(new Set(parts)).join(' ; '):"Non précisé dans l'annonce"; }

function buildDescription(doc, ctx){
  const flags=[];
  const type=doc.type||'job';
  const typeLabel=typeLabels[type]||'Offre';
  const title=clean(doc.title?.fr)||clean(doc.title?.ar)||'Poste';
  const org=clean(ctx.org?.name?.fr)||clean(ctx.org?.name?.ar)||"Organisme non précisé";
  const city=clean(ctx.city?.cityName?.fr)||clean(ctx.city?.cityName?.ar)||"Non précisé dans l'annonce";
  const region=clean(ctx.city?.regionName?.fr)||clean(ctx.city?.regionName?.ar)||'';
  const sector=clean(ctx.sector?.name?.fr)||clean(ctx.sector?.name?.ar)||"Non précisé dans l'annonce";
  const diploma=diplomaLabels[doc.diplomaLevel]||"Non précisé dans l'annonce";
  const contract=contractLabels[doc.contractType]||"Non précisé dans l'annonce";
  const positions=(doc.numberOfPositions!==undefined && doc.numberOfPositions!==null && doc.numberOfPositions!=='')?String(doc.numberOfPositions):"Non précisé dans l'annonce";
  const deadline=fmtDate(doc.deadlineDate); const exam=fmtDate(doc.examDate); const pub=fmtDate(doc.publicationDate);
  const location = region && region !== city ? (city+' ('+region+')') : city;
  const officialLink=clean(doc.officialLink)||"Non précisé dans l'annonce";
  const source=clean(doc.source)||"Non précisé dans l'annonce";

  const s1 = "## 1. Description de l'annonce ("+title+" – "+org+")\n"+typeLabel+" publiée par "+org+". Cette annonce concerne le poste de « "+title+" » et s'adresse aux candidats intéressés par une opportunité dans le secteur "+sector+".";

  const s2Lines = [
    org+" lance cette "+typeLabel.toLowerCase()+" au titre de l'annonce « "+title+" ».",
    "Le poste ou la mission s'inscrit dans le domaine suivant : "+sector+".",
    "Le lieu de travail ou de rattachement indiqué est : "+location+".",
    "Cette opportunité s'adresse aux profils correspondant aux conditions précisées dans l'annonce officielle, sans exigence supplémentaire inventée dans cette fiche."
  ];

  let missionItems=[];
  if(has(doc.profile?.fr)) missionItems.push('Poste/profil visé : '+stripHtml(doc.profile.fr));
  const descText=stripHtml(doc.description?.fr||'');
  const descSentences=descText.split(/(?<=[.!?])\s+/).map(s=>s.trim()).filter(s=>s.length>25);
  for(const s of descSentences){ if(missionItems.length>=4) break; if(/^##\s/.test(s)) continue; missionItems.push(s); }
  if(missionItems.length===0){ missionItems.push("Non précisé dans l'annonce"); flags.push('missions_missing'); }
  missionItems = Array.from(new Set(missionItems.map(x=>clean(x)))).slice(0,5);

  const profileItems=[];
  profileItems.push('Niveau de diplôme demandé : '+diploma+'.');
  if(has(doc.profile?.fr)) profileItems.push('Profil mentionné : '+stripHtml(doc.profile.fr)+'.');
  if(has(doc.requirements?.fr)){ const reqs=bulletsFromText(doc.requirements.fr).slice(0,6); for(const r of reqs) profileItems.push(r.endsWith('.')?r:r+'.'); }
  if(!has(doc.requirements?.fr) && !has(doc.profile?.fr)){ profileItems.push("Autres exigences ou compétences : Non précisé dans l'annonce."); flags.push('profile_missing'); }
  const uniqProfile = Array.from(new Set(profileItems.map(x=>clean(x)))).slice(0,7);

  const s5Items = ["Type d'annonce : "+typeLabel+".","Organisation : "+org+".","Lieu : "+location+".","Secteur : "+sector+".","Nombre de postes : "+positions+".","Type de contrat : "+contract+".","Date de publication : "+pub+".","Date limite : "+deadline+".","Date d'examen/entretien : "+exam+".","Lien officiel : "+officialLink+".","Source : "+source+"."];
  const s6Items = ["Diplôme requis : "+diploma+".","Profil/grade demandé : "+(has(doc.profile?.fr)?stripHtml(doc.profile.fr):"Non précisé dans l'annonce")+".","Expérience exigée : "+extractExperience(doc)+".","Conditions d'âge ou autres conditions : "+extractAgeOrOther(doc)+"."];

  const s7Items=[];
  if(has(doc.howToApply?.fr)){ const how=bulletsFromText(doc.howToApply.fr).slice(0,6); for(const h of how) s7Items.push(h.endsWith('.')?h:h+'.'); }
  else { s7Items.push("Modalités de candidature : Non précisé dans l'annonce."); flags.push('howtoapply_missing'); }
  if(officialLink !== "Non précisé dans l'annonce") s7Items.push('Lien de référence : '+officialLink+'.');

  const advice=["Vérifiez que votre profil correspond aux exigences mentionnées dans l'annonce officielle avant de postuler.","Préparez un dossier clair et complet comprenant les documents demandés par l'organisme recruteur.","Respectez scrupuleusement la date limite et la procédure de candidature indiquées.","Consultez la source officielle pour toute mise à jour ou précision sur l'offre."];

  function render(missionLimit, profileLimit, s2Extra, adviceLimit){
    const s2 = "## 2. Présentation de l’opportunité\n"+[...s2Lines, ...s2Extra].join(' ');
    const s3 = "## 3. Missions principales\n"+toBulletBlock(missionItems.slice(0,missionLimit),"Non précisé dans l'annonce");
    const s4 = "## 4. Profil recherché\n"+toBulletBlock(uniqProfile.slice(0,profileLimit),"Non précisé dans l'annonce");
    const s5 = "## 5. Informations pratiques\n"+toBulletBlock(s5Items,"Non précisé dans l'annonce");
    const s6 = "## 6. Conditions d'accès & Profil\n"+toBulletBlock(s6Items,"Non précisé dans l'annonce");
    const s7 = "## 7. Modalités de ca
