/* Real browser runner for the 10 Section 11 demonstrations.
 * Uses the REAL pipeline: semantic -> narrative -> creative -> layout -> visual -> renderSlideToCanvas -> exportPdf,
 * plus 3-proposals-side-by-side PNG contact sheets and RAPPORT-10-DEMONSTRATIONS.md.
 */

import { getGeminiKey, generateLocalStoryboard, searchOpenversePhotos, searchWikimediaPhotos, urlToSafeDataUrl, generateImageWithGemini, verifyImageWithGemini } from './gemini.js';
import { preloadLexicon, analyzeSlide, hashSlideText } from './engine/semantic.js';
import { analyzeDeck } from './engine/narrative.js';
import { preloadMetaphors, generateConceptsForDeck } from './engine/creative.js';
import { computeSlideLayout, familyToKind } from './engine/layout.js';
import { rankImageCandidates, computeAspectRatioForBox, RELEVANCE_THRESHOLD } from './engine/visual.js';
import { renderSlideToCanvas, clearImgCache } from './renderer.js';
import { exportPdf } from './exports.js';
import { compressImageDataUrl } from './storage.js';

const $ = id => document.getElementById(id);
const escapeHtml = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const NON_IMAGE_KINDS = new Set(['cycle', 'pillars', 'timeline', 'split', 'quote', 'infographic', 'typo', 'radar', 'bar', 'line', 'donut']);

const LOT1_REF_PHRASES = [
  ['Un chatbot répond. Un agent agit.', 'Comparaison'],
  ['Comment fonctionne un agent IA ?', 'Explication'],
  ['30 minutes gagnées par jour', 'Statistique'],
  ['Vous fixez l’objectif. Il choisit le chemin.', 'Métaphore'],
  ['À vous de jouer.', 'Appel à l\'action'],
  ['Étape 1 : clarifier, puis déployer.', 'Processus'],
  ['« La clarté fait la différence. »', 'Citation']
];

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

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 6000);
}

function setDemoStatus(msg, type = '') {
  const el = $('demo-status');
  if (!msg) { el.classList.add('hidden'); el.textContent = ''; return; }
  el.textContent = msg;
  el.className = 'status-banner' + (type ? ' ' + type : '');
}

function setProgress(pct, text) {
  $('demo-progress-wrap').classList.remove('hidden');
  $('demo-progress-fill').style.width = `${Math.max(0, Math.min(100, Math.round(pct)))}%`;
  $('demo-progress-pct').textContent = `${Math.max(0, Math.min(100, Math.round(pct)))} %`;
  $('demo-progress-text').textContent = text;
}

function makeMeta(spec, format) {
  return {
    format,
    author: 'Studio Exécutif',
    theme: spec.title,
    tagline: spec.audience,
    universeId: 'executif',
    themeId: 'executif',
    visualStyle: 'editorial',
    fontStyle: 'serif-exec',
    bgTexture: 'solid',
    corners: 'sharp',
    titleAlign: 'left'
  };
}

async function resolveSlideImageReal(slide, layout, useGemini, signal) {
  if (NON_IMAGE_KINDS.has(slide.kind)) {
    return { status: 'non-image' };
  }
  const activeC = slide.concepts?.[slide.conceptChosen?.index ?? 0] || slide.concepts?.[0];
  const query = String(activeC?.visualQuery || slide.analysis?.visualQuery || '').trim();

  if (useGemini && getGeminiKey()) {
    try {
      const ratio = computeAspectRatioForBox(layout.imageBox);
      let prompt = activeC?.imagePrompt || slide.imagePrompt || activeC?.scene || slide.title;
      let imgData = null;
      let check = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        imgData = await generateImageWithGemini(prompt, signal, ratio);
        check = await verifyImageWithGemini(imgData, slide.analysis?.keyMessage || slide.title, signal);
        if (!check || check.score >= 7 || !check.correctedPrompt) break;
        prompt = check.correctedPrompt;
      }
      slide.image = await compressImageDataUrl(imgData);
      if (check?.focal) slide.layout = { ...(slide.layout || {}), focal: check.focal, chosenBy: 'auto' };
      const score = check ? Number((check.score / 10).toFixed(2)) : 0.8;
      slide.imageMeta = {
        source: 'gemini',
        creator: 'Gemini',
        license: 'IA',
        sourceUrl: '',
        score,
        verified: !!check,
        textHash: hashSlideText(slide),
        chosenBy: 'auto'
      };
      return { status: 'photo', query: prompt.slice(0, 70), score, bestScore: score, creator: 'Gemini', license: 'IA' };
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      // Fallback transparently to Openverse/Wikimedia
    }
  }

  if (!query) {
    return { status: 'concept-c', query: '(vide)', bestScore: 0, reason: 'Requête visuelle vide' };
  }

  const [ov, wm] = await Promise.allSettled([
    searchOpenversePhotos(query, signal),
    searchWikimediaPhotos(query, signal)
  ]);
  const candidates = [
    ...(ov.status === 'fulfilled' ? ov.value : []),
    ...(wm.status === 'fulfilled' ? wm.value : [])
  ];

  if (!candidates.length) {
    return { status: 'concept-c', query, bestScore: 0, reason: 'Aucun candidat retourné par Openverse/Wikimedia' };
  }

  const ranked = rankImageCandidates(candidates, activeC, slide.analysis || {}, layout);
  const bestScore = ranked[0]?.score ?? 0;
  const eligible = ranked.filter(c => c.score >= RELEVANCE_THRESHOLD).slice(0, 3);

  for (const cand of eligible) {
    const safeUrl = await urlToSafeDataUrl(cand.url, cand.thumb || '', signal);
    if (!safeUrl) continue;
    slide.image = await compressImageDataUrl(safeUrl);
    slide.imageMeta = {
      source: cand.source || 'stock',
      creator: cand.creator || 'Auteur inconnu',
      license: cand.license || 'CC',
      sourceUrl: cand.sourceUrl || cand.url || '',
      score: cand.score,
      verified: false,
      textHash: hashSlideText(slide),
      chosenBy: 'auto'
    };
    return {
      status: 'photo',
      query,
      score: cand.score,
      bestScore,
      creator: slide.imageMeta.creator,
      license: slide.imageMeta.license
    };
  }

  return {
    status: 'concept-c',
    query,
    bestScore,
    reason: bestScore < RELEVANCE_THRESHOLD
      ? `Meilleur score (${bestScore}) < seuil (${RELEVANCE_THRESHOLD})`
      : 'CORS/téléchargement refusé sur les 3 meilleurs candidats'
  };
}

/**
 * Render a single PNG contact sheet showing EVERY slide of the project with its 3 proposals (A, B, C) side by side,
 * rendered by the REAL renderSlideToCanvas engine.
 */
async function buildProposalsSheetBlob(spec, slides) {
  const thumbScale = 0.28; // 1080*0.28 = 302px wide, 1350*0.28 = 378px tall
  const tw = Math.round(1080 * thumbScale);
  const th = Math.round(1350 * thumbScale);
  const pad = 28;
  const colGap = 22;
  const headerH = 84;
  const rowHeadH = 38;
  const rowH = rowHeadH + th + 28;
  const totalW = pad * 2 + tw * 3 + colGap * 2;
  const totalH = headerH + slides.length * rowH + pad;

  const sheet = document.createElement('canvas');
  sheet.width = totalW;
  sheet.height = totalH;
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = '#0b0b0a';
  ctx.fillRect(0, 0, totalW, totalH);

  // Sheet header
  ctx.fillStyle = '#ece8e1';
  ctx.font = '600 24px Inter, sans-serif';
  ctx.fillText(`${spec.n}. ${spec.title} (${spec.audience}) — Planche des 3 propositions`, pad, 40, totalW - pad * 2);
  ctx.fillStyle = '#86827b';
  ctx.font = '500 14px Inter, sans-serif';
  ctx.fillText('Chaque ligne montre les concepts A (Métaphore), B (Situation réelle) et C (Typo / Pédagogie) rendus par le moteur réel.', pad, 64, totalW - pad * 2);

  const tmp = document.createElement('canvas');
  const baseMeta = { ...makeMeta(spec, '4:5'), scale: thumbScale };

  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    const ry = headerH + i * rowH;
    const chosenIdx = s.conceptChosen?.index ?? 0;

    ctx.strokeStyle = '#2b2a27';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, ry - 6); ctx.lineTo(totalW - pad, ry - 6); ctx.stroke();

    ctx.fillStyle = '#b9a27a';
    ctx.font = '700 14px Inter, sans-serif';
    ctx.fillText(`PAGE ${i + 1} · ${String(s.title || '').replace(/\n/g, ' ').slice(0, 72)}`, pad, ry + 18, totalW - pad * 2);

    const concepts = Array.isArray(s.concepts) && s.concepts.length === 3 ? s.concepts : [{ id: 'A', approach: 'A', family: 'Photographie immersive' }, { id: 'B', approach: 'B', family: 'Image et texte côte à côte' }, { id: 'C', approach: 'C', family: 'Typographie monumentale' }];

    for (let ci = 0; ci < 3; ci++) {
      const c = concepts[ci];
      const cx = pad + ci * (tw + colGap);
      const cy = ry + rowHeadH;
      const variantSlide = {
        ...s,
        kind: familyToKind(c.family, s),
        image: ci === 2 ? '' : s.image
      };
      await renderSlideToCanvas(tmp, variantSlide, i, slides.length, baseMeta);
      ctx.drawImage(tmp, cx, cy, tw, th);

      // Highlight chosen concept in champagne accent
      ctx.strokeStyle = ci === chosenIdx ? '#b9a27a' : '#2b2a27';
      ctx.lineWidth = ci === chosenIdx ? 3 : 1;
      ctx.strokeRect(cx + 0.5, cy + 0.5, tw - 1, th - 1);

      ctx.fillStyle = ci === chosenIdx ? '#b9a27a' : '#b9b5ae';
      ctx.font = '600 12px Inter, sans-serif';
      const label = `${c.id || String.fromCharCode(65 + ci)} · ${c.family}${ci === chosenIdx ? ' ★' : ''}`;
      ctx.fillText(label, cx, cy + th + 17, tw);
    }
  }
  tmp.width = 0; tmp.height = 0;

  return new Promise((resolve, reject) => {
    sheet.toBlob(blob => {
      sheet.width = 0; sheet.height = 0;
      if (!blob) reject(new Error('Planche PNG vide'));
      else resolve(blob);
    }, 'image/png');
  });
}

/* Init Lot 1 reference table & Gemini badge */
async function initPage() {
  await Promise.all([preloadLexicon(), preloadMetaphors()]);
  const hasKey = !!getGeminiKey();
  $('demo-key-dot').classList.toggle('ok', hasKey);
  $('demo-key-label').textContent = hasKey ? 'Clé Gemini détectée' : 'Mode sans clé (Openverse + Wikimedia)';
  $('wrap-use-gemini').classList.toggle('hidden', !hasKey);

  $('lot1-tbody').innerHTML = LOT1_REF_PHRASES.map(([phrase, expected]) => {
    const a = analyzeSlide({ title: phrase }, { index: 2, total: 7, audience: 'Dirigeants', objective: 'expliquer' });
    const ok = a.intent === expected;
    return `<tr>
      <td>${escapeHtml(phrase)}</td>
      <td>${escapeHtml(expected)}</td>
      <td>${ok ? '✓' : '✗'} ${escapeHtml(a.intent)}</td>
      <td>${escapeHtml(a.rule)} (${a.confidence})</td>
      <td>${escapeHtml(a.recommendedFamily)}</td>
    </tr>`;
  }).join('');
}

let running = false;
let runAbort = null;
let latestReportMd = '';

$('btn-stop-demos').addEventListener('click', () => {
  runAbort?.abort();
});

$('btn-dl-report').addEventListener('click', () => {
  if (!latestReportMd) return;
  downloadBlob(new Blob([latestReportMd], { type: 'text/markdown;charset=utf-8' }), 'RAPPORT-10-DEMONSTRATIONS.md');
});

$('btn-run-demos').addEventListener('click', async () => {
  if (running) return;
  running = true;
  runAbort = new AbortController();
  const useGemini = $('chk-use-gemini').checked && !!getGeminiKey();
  const autoDl = $('chk-auto-dl').checked;

  $('btn-run-demos').disabled = true;
  $('btn-stop-demos').classList.remove('hidden');
  $('btn-dl-report').classList.add('hidden');
  $('demos-results').innerHTML = '';
  setDemoStatus('Initialisation du moteur réel (lexique + métaphores)…');

  await Promise.all([preloadLexicon(), preloadMetaphors()]);

  let md = `# Jalon Lot 4 — Rapport des 10 démonstrations (${useGemini ? 'Mode Gemini + repli libre' : 'Mode sans clé : Openverse + Wikimedia'}, Univers Exécutif sobre)\n\n`;
  md += `Généré dans le navigateur par le vrai moteur de rendu (\`renderSlideToCanvas\` + \`exportPdf\`).\n\n`;
  md += `## Vérification Lot 1 — 7 phrases de référence (position 3/7)\n\n`;
  md += `| Phrase | Intention attendue | Intention obtenue | Règle | Confiance | Famille recommandée |\n`;
  md += `|---|---|---|---|---|---|\n`;
  for (const [phrase, expected] of LOT1_REF_PHRASES) {
    const a = analyzeSlide({ title: phrase }, { index: 2, total: 7, audience: 'Dirigeants', objective: 'expliquer' });
    md += `| ${phrase} | ${expected} | ${a.intent === expected ? '✓' : '✗'} ${a.intent} | ${a.rule} | ${a.confidence} | ${a.recommendedFamily} |\n`;
  }
  md += `\n`;

  try {
    for (let idx = 0; idx < DEMO_SPECS.length; idx++) {
      if (runAbort.signal.aborted) break;
      const spec = DEMO_SPECS[idx];
      const basePct = (idx / DEMO_SPECS.length) * 100;
      setProgress(basePct, `Projet ${spec.n} / 10 : ${spec.title} (${spec.audience})…`);

      const ctx = { theme: spec.title, audience: spec.audience, objective: 'expliquer', tone: 'sobre' };
      const slides = spec.customSlides
        ? generateConceptsForDeck(analyzeDeck(spec.customSlides.map(s => ({ ...s })), ctx), ctx)
        : generateLocalStoryboard({ idea: spec.idea, audience: spec.audience, objective: 'expliquer', tone: 'sobre', pageCount: spec.pages, imageStyle: 'photoreal' }).slides;

      const photoLogs = [];
      for (let si = 0; si < slides.length; si++) {
        if (runAbort.signal.aborted) break;
        const s = slides[si];
        setProgress(basePct + ((si + 0.5) / slides.length) * 7, `Projet ${spec.n}/10 · Slide ${si + 1}/${slides.length} : recherche image…`);
        const layout = computeSlideLayout(s, '4:5', 'executif');
        const res = await resolveSlideImageReal(s, layout, useGemini, runAbort.signal);
        if (res.status === 'concept-c' && s.kind !== 'metrics') {
          s.kind = 'typo';
          if (s.concepts?.[2]) {
            s.conceptChosen = { index: 2, chosenBy: 'auto' };
            s.why = s.concepts[2].why;
          }
        }
        photoLogs.push(res);
      }
      if (runAbort.signal.aborted) break;

      // Build 3-proposals PNG contact sheet via real renderSlideToCanvas
      setProgress(basePct + 7.5, `Projet ${spec.n}/10 : rendu planche 3 propositions PNG…`);
      const sheetBlob = await buildProposalsSheetBlob(spec, slides);
      const sheetName = `${spec.slug}-planches-3-propositions.png`;
      const sheetUrl = URL.createObjectURL(sheetBlob);

      // Export real 4:5 and 16:9 PDFs via real exportPdf
      if (autoDl) {
        setProgress(basePct + 8.5, `Projet ${spec.n}/10 : export PDF 4:5 et 16:9…`);
        await exportPdf(slides, makeMeta(spec, '4:5'), `${spec.slug}-4x5.pdf`);
        await exportPdf(slides, makeMeta(spec, '16:9'), `${spec.slug}-16x9.pdf`);
        downloadBlob(sheetBlob, sheetName);
      }

      // Append to Markdown report
      md += `## ${spec.n}. ${spec.title} (${spec.audience} · ${slides.length} page${slides.length > 1 ? 's' : ''})\n`;
      md += `- Fichiers : \`demos/${spec.slug}-4x5.pdf\`, \`demos/${spec.slug}-16x9.pdf\`, \`demos/${sheetName}\`\n`;
      slides.forEach((s, si) => {
        const chosen = s.concepts?.[s.conceptChosen?.index ?? 0];
        const pl = photoLogs[si];
        md += `- **Page ${si + 1}** (\`${s.kind}\`, rôle \`${s.narrativeRole}\`) — *${s.title.replace(/\n/g, ' ')}*\n`;
        md += `  - **Concept retenu** : **${chosen?.id || 'A'}** (${chosen?.approach} · ${chosen?.family})\n`;
        md += `  - **3 concepts** : A = ${s.concepts?.[0]?.title} (${s.concepts?.[0]?.family}) | B = ${s.concepts?.[1]?.title} (${s.concepts?.[1]?.family}) | C = ${s.concepts?.[2]?.title} (${s.concepts?.[2]?.family})\n`;
        if (pl?.status === 'photo') {
          md += `  - **Photo** : requête \`${pl.query}\` · score **${pl.score}** · auteur : ${pl.creator} · licence : ${pl.license}\n`;
        } else if (pl?.status === 'concept-c') {
          md += `  - **Bascule Concept C (sans photo)** : requête \`${pl.query}\` · meilleur score trouvé : **${pl.bestScore}** (${pl.reason})\n`;
        }
        md += `  - **Why** : ${s.why}\n`;
      });
      md += `\n`;

      // Render project card in live results UI with individual download buttons
      const card = document.createElement('div');
      card.className = 'card stack-12';
      const photosOk = photoLogs.filter(p => p.status === 'photo').length;
      const fallbacks = photoLogs.filter(p => p.status === 'concept-c').length;
      card.innerHTML = `
        <div class="row-between">
          <div>
            <strong>${spec.n}. ${escapeHtml(spec.title)}</strong>
            <p class="p-muted">${escapeHtml(spec.audience)} · ${slides.length} page(s) · ${photosOk} photo(s) · ${fallbacks} bascule(s) Concept C</p>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-blue btn-sm dl-45">PDF 4:5</button>
            <button type="button" class="btn btn-primary btn-sm dl-169">PDF 16:9</button>
            <button type="button" class="btn btn-ghost btn-sm dl-sheet">Planche 3 propositions PNG</button>
          </div>
        </div>
        <img class="demo-sheet-img" src="${sheetUrl}" alt="Planche 3 propositions ${escapeHtml(spec.title)}">
      `;
      card.querySelector('.dl-45').addEventListener('click', () => exportPdf(slides, makeMeta(spec, '4:5'), `${spec.slug}-4x5.pdf`));
      card.querySelector('.dl-169').addEventListener('click', () => exportPdf(slides, makeMeta(spec, '16:9'), `${spec.slug}-16x9.pdf`));
      card.querySelector('.dl-sheet').addEventListener('click', () => downloadBlob(sheetBlob, sheetName));
      $('demos-results').appendChild(card);

      clearImgCache();
    }

    latestReportMd = md;
    $('btn-dl-report').classList.remove('hidden');
    if (!runAbort.signal.aborted) {
      setProgress(100, '10 démonstrations générées avec le moteur de rendu réel !');
      if (autoDl) downloadBlob(new Blob([md], { type: 'text/markdown;charset=utf-8' }), 'RAPPORT-10-DEMONSTRATIONS.md');
      setDemoStatus('Terminé : les 10 démos (PDF 4:5, PDF 16:9, planches 3 propositions PNG et RAPPORT-10-DEMONSTRATIONS.md) sont prêtes.', 'ok');
    } else {
      setDemoStatus('Génération arrêtée par l’utilisateur.', '');
    }
  } catch (e) {
    setDemoStatus('Erreur pendant la génération : ' + (e?.message || String(e)), 'err');
  } finally {
    running = false;
    runAbort = null;
    $('btn-run-demos').disabled = false;
    $('btn-stop-demos').classList.add('hidden');
  }
});

initPage().catch(() => {});
