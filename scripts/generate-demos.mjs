#!/usr/bin/env node
/* Generate the 10 milestone demonstrations (20 PDFs: 4:5 & 16:9) + demos/RAPPORT-10-DEMONSTRATIONS.md.
 * Usage:
 *   node scripts/generate-demos.mjs                  # Mode sans clé (Openverse + Wikimedia)
 *   GEMINI_API_KEY=xxx node scripts/generate-demos.mjs --gemini   # + mode Gemini dans demos/gemini/
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { generateLocalStoryboard, searchOpenversePhotos, searchWikimediaPhotos, generateImageWithGemini, verifyImageWithGemini, setGeminiKey } from '../app/gemini.js';
import { analyzeSlide } from '../app/engine/semantic.js';
import { analyzeDeck } from '../app/engine/narrative.js';
import { generateConceptsForDeck } from '../app/engine/creative.js';
import { computeSlideLayout, EXECUTIF_TOKENS } from '../app/engine/layout.js';
import { rankImageCandidates, computeAspectRatioForBox, RELEVANCE_THRESHOLD } from '../app/engine/visual.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEMOS_DIR = path.join(ROOT, 'demos');
fs.mkdirSync(DEMOS_DIR, { recursive: true });

// Minimal localStorage shim for Node when using Gemini key from env
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map();
  globalThis.localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  };
}

// Load bundled jsPDF
const jspdfSrc = fs.readFileSync(path.join(ROOT, 'vendor/jspdf.umd.min.js'), 'utf8');
const sandbox = {
  window: {}, self: {}, navigator: { userAgent: 'node' },
  document: { createElementNS: () => ({}) },
  console, Uint8Array, ArrayBuffer, DataView,
  Blob: globalThis.Blob, atob: globalThis.atob, btoa: globalThis.btoa
};
sandbox.window = sandbox;
sandbox.self = sandbox;
vm.runInNewContext(jspdfSrc, sandbox);
const { jsPDF } = sandbox.jspdf || sandbox.window.jspdf;

const NON_IMAGE_KINDS = new Set(['cycle', 'pillars', 'timeline', 'split', 'quote', 'infographic', 'typo', 'radar', 'bar', 'line', 'donut']);

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function cleanPdfText(s) {
  return String(s || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014|\u2013/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00AB/g, '"')
    .replace(/\u00BB/g, '"')
    .replace(/\u2192/g, '->')
    .replace(/\u2022/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '');
}

async function fetchImageDataUrlNode(url, timeoutMs = 12000) {
  if (!url) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'StudioExecutifPWA/3.0' } });
    if (!res.ok) return null;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.startsWith('image/jpeg') && !ct.startsWith('image/png')) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length || buf.length > 8 * 1024 * 1024) return null;
    const mime = ct.startsWith('image/png') ? 'image/png' : 'image/jpeg';
    return { dataUrl: `data:${mime};base64,${buf.toString('base64')}`, format: mime === 'image/png' ? 'PNG' : 'JPEG' };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveSlidePhotoOfflineSafe(slide, layout, useGemini) {
  const activeC = slide.concepts?.[slide.conceptChosen?.index ?? 0] || slide.concepts?.[0];
  const query = String(activeC?.visualQuery || slide.analysis?.visualQuery || '').trim();

  if (NON_IMAGE_KINDS.has(slide.kind)) {
    return { status: 'non-image', query: '', score: null, bestScore: null };
  }

  if (useGemini) {
    try {
      const ratio = computeAspectRatioForBox(layout.imageBox);
      const prompt = activeC?.imagePrompt || slide.imagePrompt || activeC?.scene || slide.title;
      const dataUrl = await generateImageWithGemini(prompt, null, ratio);
      const check = await verifyImageWithGemini(dataUrl, slide.analysis?.keyMessage || slide.title);
      return {
        status: 'photo',
        query: prompt.slice(0, 70),
        score: check ? Number((check.score / 10).toFixed(2)) : 0.8,
        bestScore: check ? Number((check.score / 10).toFixed(2)) : 0.8,
        creator: 'Gemini',
        license: 'IA',
        img: { dataUrl, format: dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG' }
      };
    } catch (e) {
      return { status: 'concept-c', query, bestScore: 0, reason: `Gemini indisponible (${e.message})` };
    }
  }

  if (!query) {
    return { status: 'concept-c', query: '(vide)', bestScore: 0, reason: 'Requête visuelle vide' };
  }

  const [ov, wm] = await Promise.allSettled([searchOpenversePhotos(query), searchWikimediaPhotos(query)]);
  const candidates = [
    ...(ov.status === 'fulfilled' ? ov.value : []),
    ...(wm.status === 'fulfilled' ? wm.value : [])
  ];

  if (!candidates.length) {
    const netBlocked = ov.status === 'rejected' && wm.status === 'rejected';
    return {
      status: 'concept-c',
      query,
      bestScore: 0,
      reason: netBlocked ? 'Accès réseau externe indisponible (Openverse/Wikimedia injoignables)' : 'Aucun candidat retourné'
    };
  }

  const ranked = rankImageCandidates(candidates, activeC, slide.analysis || {}, layout);
  const bestScore = ranked[0]?.score ?? 0;
  const eligible = ranked.filter(c => c.score >= RELEVANCE_THRESHOLD).slice(0, 3);

  for (const cand of eligible) {
    const img = (await fetchImageDataUrlNode(cand.url)) || (cand.thumb && cand.thumb !== cand.url ? await fetchImageDataUrlNode(cand.thumb) : null);
    if (img) {
      return {
        status: 'photo',
        query,
        score: cand.score,
        bestScore,
        creator: cand.creator || 'Auteur inconnu',
        license: cand.license || 'CC',
        sourceUrl: cand.sourceUrl || cand.url,
        img
      };
    }
  }

  return {
    status: 'concept-c',
    query,
    bestScore,
    reason: bestScore < RELEVANCE_THRESHOLD
      ? `Meilleur score (${bestScore}) inférieur au seuil (${RELEVANCE_THRESHOLD})`
      : 'Téléchargement image JPEG/PNG impossible sur les 3 meilleurs candidats'
  };
}

function renderDeckToPdf(deck, format, outPath) {
  const isWide = format === '16:9';
  const W = isWide ? 297 : 216;
  const H = isWide ? 167 : 270;
  const M = isWide ? 18 : 16;
  const pdf = new jsPDF({ orientation: isWide ? 'landscape' : 'portrait', unit: 'mm', format: [W, H], compress: true });
  const bg = hexToRgb(EXECUTIF_TOKENS.bg);
  const ink = hexToRgb(EXECUTIF_TOKENS.ink);
  const muted = hexToRgb(EXECUTIF_TOKENS.muted);
  const sec = hexToRgb(EXECUTIF_TOKENS.secondary);
  const line = hexToRgb(EXECUTIF_TOKENS.line);
  const acc = hexToRgb(EXECUTIF_TOKENS.accent);

  deck.slides.forEach((s, idx) => {
    if (idx > 0) pdf.addPage([W, H], isWide ? 'landscape' : 'portrait');
    const layout = computeSlideLayout(s, format, 'executif');
    pdf.setFillColor(...bg);
    pdf.rect(0, 0, W, H, 'F');

    pdf.setTextColor(...sec);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    const eyebrow = cleanPdfText(`${deck.audience}  |  ${s.narrativeRole || 'slide'}  |  ${layout.family}`).toUpperCase();
    pdf.text(eyebrow, M, 13);
    if (deck.slides.length > 1) {
      pdf.setTextColor(...acc);
      pdf.text(`${idx + 1} / ${deck.slides.length}`, W - M, 13, { align: 'right' });
    }
    pdf.setDrawColor(...line);
    pdf.setLineWidth(0.3);
    pdf.line(M, 16, W - M, 16);

    pdf.setTextColor(...ink);
    pdf.setFont('times', 'normal');
    const titleSizePt = isWide ? (s.title.length > 60 ? 22 : 28) : (s.title.length > 60 ? 24 : 30);
    pdf.setFontSize(titleSizePt);
    const titleMaxW = isWide ? W * 0.48 : W - M * 2;
    const titleLines = pdf.splitTextToSize(cleanPdfText(s.title), titleMaxW).slice(0, 4);
    pdf.text(titleLines, M, 32);
    let yAfterTitle = 32 + titleLines.length * (titleSizePt * 0.44) + 6;

    pdf.setDrawColor(...acc);
    pdf.setLineWidth(0.5);
    pdf.line(M, yAfterTitle, M + 18, yAfterTitle);
    yAfterTitle += 8;

    if (s.caption) {
      pdf.setTextColor(...muted);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(11);
      const capLines = pdf.splitTextToSize(cleanPdfText(s.caption), titleMaxW).slice(0, 5);
      pdf.text(capLines, M, yAfterTitle);
      yAfterTitle += capLines.length * 5.2 + 6;
    }

    const bx = isWide ? M + W * 0.50 : M;
    const by = isWide ? 24 : Math.max(yAfterTitle + 2, 92);
    const bw = isWide ? W - bx - M : W - M * 2;
    const bh = isWide ? H - 42 : H - by - 26;
    pdf.setDrawColor(...line);
    pdf.setLineWidth(0.35);
    pdf.rect(bx, by, bw, bh);

    if (s._resolvedPhoto?.img?.dataUrl) {
      try {
        pdf.addImage(s._resolvedPhoto.img.dataUrl, s._resolvedPhoto.img.format, bx + 0.4, by + 0.4, bw - 0.8, bh - 0.8, undefined, 'FAST');
      } catch {}
    } else {
      let iy = by + 10;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9);
      pdf.setTextColor(...acc);
      const activeC = s.concepts?.[s.conceptChosen?.index ?? 0];
      pdf.text(cleanPdfText(`CONCEPT ${activeC?.id || 'C'} · ${activeC?.approach || layout.family}`).toUpperCase(), bx + 6, iy);
      iy += 8;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(...ink);
      if (s.chartData) {
        for (const row of s.chartData.split(/\n+/).slice(0, 6)) {
          pdf.text(cleanPdfText(row), bx + 6, iy);
          iy += 7;
        }
      }
      if (s.leftCol || s.rightCol) {
        pdf.setTextColor(...acc);
        pdf.text(cleanPdfText([s.leftCol, s.rightCol].filter(Boolean).join('   |   ')), bx + 6, iy);
        iy += 8;
        pdf.setTextColor(...ink);
      }
      if (Array.isArray(s.pillars) && s.pillars.length) {
        const romans = ['I', 'II', 'III', 'IV', 'V'];
        s.pillars.slice(0, 4).forEach((p, pi) => {
          const pl = pdf.splitTextToSize(cleanPdfText(`${romans[pi]}. ${p}`), bw - 12).slice(0, 2);
          pdf.text(pl, bx + 6, iy);
          iy += pl.length * 5.5 + 3;
        });
      } else if (Array.isArray(s.columns) && s.columns.length) {
        s.columns.slice(0, 4).forEach(c => {
          const cl = pdf.splitTextToSize(cleanPdfText(`${c.name} (${c.tag || ''}) : ${(c.items || []).join(' · ')}`), bw - 12).slice(0, 2);
          pdf.text(cl, bx + 6, iy);
          iy += cl.length * 5.5 + 3;
        });
      } else if (s.quote) {
        pdf.setFont('times', 'italic');
        pdf.setFontSize(13);
        pdf.text(pdf.splitTextToSize(cleanPdfText(`"${s.quote}"`), bw - 12).slice(0, 4), bx + 6, iy + 4);
      } else if (activeC) {
        pdf.setTextColor(...muted);
        pdf.text(pdf.splitTextToSize(cleanPdfText(`Scene : ${activeC.scene}`), bw - 12).slice(0, 5), bx + 6, iy);
      }
    }

    // Attribution + why footer
    pdf.setDrawColor(...line);
    pdf.line(M, H - 15, W - M, H - 15);
    pdf.setTextColor(...sec);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.2);
    const credit = s._resolvedPhoto?.status === 'photo' && s._resolvedPhoto.license
      ? `Photo : ${s._resolvedPhoto.creator} (${s._resolvedPhoto.license})  |  `
      : '';
    const whyLines = pdf.splitTextToSize(cleanPdfText(`${credit}Pourquoi : ${s.why || ''}`), W - M * 2).slice(0, 2);
    pdf.text(whyLines, M, H - 10);
  });

  fs.writeFileSync(outPath, Buffer.from(pdf.output('arraybuffer')));
}

const DEMO_SPECS = [
  {
    n: 1, slug: '01-agent-ia', title: 'Comment fonctionne un agent IA', audience: 'Dirigeants', pages: 7,
    customSlides: [
      { kind: 'cover', title: 'Un chatbot répond.\nUn agent agit.', caption: 'Comment fonctionne un agent IA', leftCol: 'Le chatbot', rightCol: 'L’agent' },
      { kind: 'photo', title: 'Vous fixez l’objectif.\nIl choisit le chemin.', caption: 'Comme un robot laveur, il travaille dans les limites que vous fixez.' },
      { kind: 'pillars', title: 'Qu’y a-t-il sous le capot ?', caption: '', pillars: ['Le modèle | Il décide quoi faire', 'L’objectif | La mission confiée', 'Le contexte | Vos données utiles', 'Les outils | Vos logiciels, vos règles'] },
      { kind: 'cycle', title: 'Il agit, vérifie et s’adapte.', caption: 'S’il reste bloqué, il doit vous demander de l’aide.' },
      { kind: 'radar', title: 'Agent IA vs Manuel : l’écart sur 5 critères.', caption: 'Vitesse et autonomie sous contrôle humain.', chartData: 'Vitesse : 94 | 42\nQualité : 88 | 65\nCoût : 84 | 50\nAutonomie : 91 | 30\nContrôle : 95 | 75', dataSource: 'user' },
      { kind: 'metrics', title: 'Qu’est-ce que ça vous rapporte ?', caption: '30 minutes gagnées sur vos e-mails.', leftCol: '45 min | Sans agent', rightCol: '15 min | Avec agent', dataSource: 'user' },
      { kind: 'closing', title: 'À vous de jouer.', caption: 'Répondez en commentaire.' }
    ]
  },
  { n: 2, slug: '02-ia-collegiens', title: 'L’intelligence artificielle expliquée', audience: 'Collégiens', pages: 6, idea: 'L’intelligence artificielle expliquée simplement\nUne machine qui reconnaît des exemples\nComment elle apprend sans tout comprendre\nCe qu’elle fait bien à l’école et dans les jeux\nPourquoi il faut toujours vérifier ses réponses' },
  { n: 3, slug: '03-rentabilite-boulangerie', title: 'Rentabilité d’une boulangerie', audience: 'Artisans', pages: 6, idea: 'Rentabilité d’une boulangerie artisanale\nMaîtriser le coût des matières premières et la farine\nOrganiser les fournées pour limiter les invendus\nValoriser les produits à forte marge en vitrine\nFidéliser les clients du quartier au quotidien' },
  { n: 4, slug: '04-performance-commerciale', title: 'Améliorer sa performance commerciale', audience: 'Équipes internes', pages: 8, idea: 'Améliorer sa performance commerciale en équipe\nQualifier les besoins réels avant de présenter l’offre\nPréparer chaque rendez-vous client avec méthode\nStructurer un suivi clair après chaque échange\nPartager les bonnes pratiques entre commerciaux\nS’appuyer sur des preuves concrètes en clientèle\nMaintenir une cadence régulière toute l’année' },
  { n: 5, slug: '05-vehicule-premium', title: 'Présentation d’un véhicule premium', audience: 'Clients', pages: 5, idea: 'Présentation d’un véhicule premium\nUne silhouette sculpturale pensée pour la route\nUn habitacle silencieux aux matériaux durables\nUne conduite fluide qui s’adapte à chaque trajet' },
  { n: 6, slug: '06-formation-professionnelle', title: 'Programme de formation professionnelle', audience: 'Professionnels', pages: 7, idea: 'Programme de formation professionnelle\nIdentifier vos priorités métier dès le démarrage\nAcquérir une méthode opérationnelle pas à pas\nPratiquer sur vos propres cas concrets en atelier\nRecevoir un retour personnalisé sur vos livrables\nDéployer les acquis immédiatement dans votre équipe' },
  { n: 7, slug: '07-comparer-logiciels', title: 'Comparer trois solutions logicielles', audience: 'Dirigeants', pages: 1, idea: 'Comparer trois solutions logicielles avant de décider\nSolution A : déploiement rapide pour équipes autonomes\nSolution B : gouvernance avancée pour structures multi-sites\nSolution C : outil ouvert personnalisable selon vos règles' },
  { n: 8, slug: '08-processus-cinq-etapes', title: 'Un processus en cinq étapes', audience: 'Étudiants', pages: 7, idea: 'Un processus clair en cinq étapes\nÉtape 1 : clarifier le problème et le périmètre\nÉtape 2 : collecter des faits vérifiés\nÉtape 3 : structurer les options possibles\nÉtape 4 : tester sur un cas réel\nÉtape 5 : ajuster et présenter la synthèse' },
  { n: 9, slug: '09-retour-experience-linkedin', title: 'Retour d’expérience personnel', audience: 'Grand public', pages: 5, idea: 'Ce que j’ai appris en changeant ma façon de travailler\nJ’ai longtemps confondu agitation et efficacité\nSimplifier mon organisation a libéré du temps réel\nCe qui compte vraiment se mesure sur la durée' },
  {
    n: 10, slug: '10-infographie-statistique', title: 'Infographie statistique — Impact Agent IA', audience: 'Dirigeants', pages: 1,
    customSlides: [{
      kind: 'radar',
      title: 'Impact mesuré d’un agent IA en direction',
      caption: '45 min sans agent vs 15 min avec agent sur le traitement quotidien.',
      leftCol: '45 min | Sans agent',
      rightCol: '15 min | Avec agent',
      chartData: 'Vitesse : 94 | 42\nQualité : 88 | 65\nCoût : 84 | 50\nAutonomie : 91 | 30\nContrôle : 95 | 75',
      dataSource: 'user'
    }]
  }
];

const LOT1_REF_PHRASES = [
  ['Un chatbot répond. Un agent agit.', 'Comparaison'],
  ['Comment fonctionne un agent IA ?', 'Explication'],
  ['30 minutes gagnées par jour', 'Statistique'],
  ['Vous fixez l’objectif. Il choisit le chemin.', 'Métaphore'],
  ['À vous de jouer.', 'Appel à l\'action'],
  ['Étape 1 : clarifier, puis déployer.', 'Processus'],
  ['« La clarté fait la différence. »', 'Citation']
];

async function runMode(outDir, useGemini) {
  fs.mkdirSync(outDir, { recursive: true });
  let md = `# Jalon Lot 4 — Rapport des 10 démonstrations (${useGemini ? 'Mode Gemini' : 'Mode sans clé : Openverse + Wikimedia'}, Univers Exécutif sobre)\n\n`;

  // Tableau des 7 phrases de référence du Lot 1
  md += `## Vérification Lot 1 — 7 phrases de référence (position 3/7)\n\n`;
  md += `| Phrase | Intention attendue | Intention obtenue | Règle | Confiance | Famille recommandée |\n`;
  md += `|---|---|---|---|---|---|\n`;
  for (const [phrase, expected] of LOT1_REF_PHRASES) {
    const a = analyzeSlide({ title: phrase }, { index: 2, total: 7, audience: 'Dirigeants', objective: 'expliquer' });
    const ok = a.intent === expected ? '✓' : '✗';
    md += `| ${phrase} | ${expected} | ${ok} ${a.intent} | ${a.rule} | ${a.confidence} | ${a.recommendedFamily} |\n`;
  }
  md += `\n`;

  let photosLoaded = 0;
  let conceptCFallbacks = 0;

  for (const spec of DEMO_SPECS) {
    const ctx = { theme: spec.title, audience: spec.audience, objective: 'expliquer', tone: 'sobre' };
    let slides = spec.customSlides
      ? generateConceptsForDeck(analyzeDeck(spec.customSlides, ctx), ctx)
      : generateLocalStoryboard({ idea: spec.idea, audience: spec.audience, objective: 'expliquer', tone: 'sobre', pageCount: spec.pages, imageStyle: 'photoreal' }).slides;

    if (spec.n === 3) {
      const forbidden = new Set(['radar', 'bar', 'line', 'donut', 'metrics']);
      for (const s of slides) {
        if (forbidden.has(s.kind) || /\d+\s*(%|€|min)/.test(`${s.title} ${s.caption} ${s.leftCol} ${s.rightCol}`)) {
          throw new Error('Démo #3 contient un chiffre inventé !');
        }
      }
    }

    for (const s of slides) {
      const layout = computeSlideLayout(s, '4:5', 'executif');
      const res = await resolveSlidePhotoOfflineSafe(s, layout, useGemini);
      s._resolvedPhoto = res;
      if (res.status === 'photo') photosLoaded++;
      if (res.status === 'concept-c') {
        conceptCFallbacks++;
        s.kind = 'typo';
        if (s.concepts?.[2]) {
          s.conceptChosen = { index: 2, chosenBy: 'auto' };
          s.why = s.concepts[2].why;
        }
      }
    }

    const deck = { ...spec, slides };
    const relPrefix = path.relative(ROOT, outDir);
    renderDeckToPdf(deck, '4:5', path.join(outDir, `${spec.slug}-4x5.pdf`));
    renderDeckToPdf(deck, '16:9', path.join(outDir, `${spec.slug}-16x9.pdf`));

    md += `## ${spec.n}. ${spec.title} (${spec.audience} · ${slides.length} page${slides.length > 1 ? 's' : ''})\n`;
    md += `- Fichiers : \`${relPrefix}/${spec.slug}-4x5.pdf\` et \`${relPrefix}/${spec.slug}-16x9.pdf\`\n`;
    slides.forEach((s, i) => {
      const chosen = s.concepts?.[s.conceptChosen?.index ?? 0];
      const rp = s._resolvedPhoto;
      md += `- **Page ${i + 1}** (\`${s.kind}\`, rôle \`${s.narrativeRole}\`) — *${s.title.replace(/\n/g, ' ')}*\n`;
      md += `  - **Concept retenu** : **${chosen?.id || 'A'}** (${chosen?.approach} · ${chosen?.family})\n`;
      md += `  - **3 concepts** : A = ${s.concepts?.[0]?.title} (${s.concepts?.[0]?.family}) | B = ${s.concepts?.[1]?.title} (${s.concepts?.[1]?.family}) | C = ${s.concepts?.[2]?.title} (${s.concepts?.[2]?.family})\n`;
      if (rp?.status === 'photo') {
        md += `  - **Photo** : requête \`${rp.query}\` · score **${rp.score}** · auteur : ${rp.creator} · licence : ${rp.license}\n`;
      } else if (rp?.status === 'concept-c') {
        md += `  - **Bascule Concept C (sans photo)** : requête \`${rp.query}\` · meilleur score trouvé : **${rp.bestScore}** (${rp.reason})\n`;
      }
      md += `  - **Why** : ${s.why}\n`;
    });
    md += `\n`;
  }

  fs.writeFileSync(path.join(outDir, 'RAPPORT-10-DEMONSTRATIONS.md'), md, 'utf8');
  console.log(`MODE=${useGemini ? 'gemini' : 'free'} PHOTOS=${photosLoaded} CONCEPT_C_FALLBACKS=${conceptCFallbacks} OUT=${outDir}`);
}

await runMode(DEMOS_DIR, false);

const wantGemini = process.argv.includes('--gemini') && !!process.env.GEMINI_API_KEY;
if (wantGemini) {
  setGeminiKey(process.env.GEMINI_API_KEY);
  await runMode(path.join(DEMOS_DIR, 'gemini'), true);
}
