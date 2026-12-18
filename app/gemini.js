/* Gemini API client (free Google AI Studio tier) + 100% offline local fallback.
 * Key is stored ONLY in localStorage and sent via x-goog-api-key header (never in URL).
 */

const KEY_STORAGE = 'studio.geminiKey';
const LEGACY_KEYS = ['studio.da.geminiKey', 'studio.v4.geminiKey', 'studio-executif-gemini-key'];
const TEXT_MODEL = 'gemini-2.5-flash';
const IMAGE_MODEL = 'gemini-2.5-flash-image';

export const STYLE_PROMPTS = {
  photoreal: 'Ultra photorealistic editorial photograph, natural warm daylight, 35mm lens, shallow depth of field, clean minimalist visual metaphor, warm ivory and deep navy tones, no random text',
  '3d': 'Minimalist 3D studio render on a warm ivory surface (#FAF7F2) with soft natural shadows, tactile matte materials, deep navy (#0A1130) and electric blue (#155EEF) accents, clean visual metaphor, no random text',
  people: 'Ultra photorealistic candid editorial photograph of real professionals in a sunlit modern workspace, 35mm lens, authentic natural light, shallow depth of field, warm ivory and navy tones, no text',
  mixed: 'Editorial magazine visual metaphor matching a warm ivory (#FAF7F2), deep navy (#0A1130), and electric blue (#155EEF) aesthetic, ultra clean studio lighting, sharp focus, no random text'
};

export function getGeminiKey() {
  try {
    let k = (localStorage.getItem(KEY_STORAGE) || '').trim();
    if (!k) {
      for (const old of LEGACY_KEYS) {
        const v = (localStorage.getItem(old) || '').trim();
        if (v) { localStorage.setItem(KEY_STORAGE, v); k = v; break; }
      }
    }
    return k;
  } catch { return ''; }
}

export function setGeminiKey(val) {
  try {
    const v = String(val || '').trim();
    if (v) localStorage.setItem(KEY_STORAGE, v);
    else localStorage.removeItem(KEY_STORAGE);
  } catch {}
}

export async function analyzeWithDA({ idea, audience, format, pageCount, imageStyle, refineNote = '', currentSlides = [] }) {
  const key = getGeminiKey();
  if (!key) return generateLocalStoryboard({ idea, audience, format, pageCount, imageStyle });

  const styleDesc = STYLE_PROMPTS[imageStyle] || STYLE_PROMPTS.photoreal;
  const isAuto = pageCount === 'auto';
  const isOnePage = Number(pageCount) === 1;
  const ratioLabel = format === '16:9' ? 'Présentation 16:9' : 'Carrousel LinkedIn 4:5';
  const formatInstruction = isAuto
    ? `${ratioLabel} au nombre de pages optimal que TU choisis (1 page si une infographie/visuel fort suffit, sinon 5 à 10 pages)`
    : isOnePage ? `VISUEL UNIQUE 1 PAGE (${format})` : `${ratioLabel} de EXACTEMENT ${pageCount} pages`;

  const pageRules = isOnePage
    ? `- Crée EXACTEMENT 1 seule slide autonome et complète (pas de pagination).
- Si le sujet compare plusieurs options, outils, piliers ou étapes, utilise kind="infographic" avec "columns" (4 objets { "name", "tag", "items": ["Point 1", "Point 2", "Point 3"], "ideal": "Idéal pour : ..." }) et "quote".
- Sinon, utilise kind="photo" ou kind="metrics".`
    : `- Si tu crées 1 page : kind="infographic" ou "photo"/"metrics".
- Si tu crées plusieurs pages : Slide 1 DOIT avoir kind="cover", dernière slide DOIT avoir kind="closing" avec title="À vous de jouer." (ou question forte), caption="Répondez en commentaire.".
- Varie les slides intermédiaires : surtout "photo" (métaphores visuelles fortes), au moins 1 "metrics" (comparaison chiffrée frappante), éventuellement 1 "cycle" ou 1 "pillars".`;

  const sys = `Tu es un Directeur Artistique éditorial d'exception (style ivoire #FAF7F2, bleu nuit #0A1130, bleu électrique #155EEF).
Tu conçois : ${formatInstruction}, pour l'auditoire "${audience}", style visuel "${imageStyle}".

Renvoie UNIQUEMENT un objet JSON valide (sans markdown) :
{
  "summary": "1 phrase directe et encourageante sur le potentiel du sujet.",
  "spokenReply": "2 phrases naturelles à lire à voix haute à l'utilisateur pour lui expliquer ton choix de structure et ce qui peut encore renforcer le message.",
  "tips": ["Conseil concret 1 (chiffre, exemple, contraste).", "Conseil concret 2.", "Conseil concret 3."],
  "theme": "Sous-titre court (3 à 6 mots)",
  "slides": [
    {
      "kind": "cover | photo | metrics | cycle | pillars | infographic | closing",
      "title": "Titre percutant en 2 lignes max (6 à 10 mots)",
      "caption": "Conclusion courte en bas de slide (1 à 2 lignes)",
      "leftCol": "Optionnel : '45 min | Sans agent' ou 'Le chatbot'",
      "rightCol": "Optionnel : '15 min | Avec agent' ou 'L\\'agent'",
      "pillars": ["Optionnel si kind==='pillars' : 4 points 'Titre | explication'"],
      "columns": [{"name":"Option","tag":"Sous-titre","items":["Point 1","Point 2","Point 3"],"ideal":"Idéal pour : ..."}],
      "quote": "Optionnel si kind==='infographic'",
      "visualMetaphor": "Métaphore visuelle concrète en français",
      "imagePrompt": "Prompt ANGLAIS soigné (horizontal), métaphore concrète (zéro cliché abstrait), cohérent avec : ${styleDesc}"
    }
  ]
}
Règles strictes :
${pageRules}
- Français impeccable, concis, très lisible sur mobile et PC.`;

  const userMsg = refineNote
    ? `Sujet initial :\n${idea}\n\nPlan actuel :\n${JSON.stringify(currentSlides.map(s => ({ kind: s.kind, title: s.title, caption: s.caption })))}\n\nAjustement demandé :\n${refineNote}`
    : `Idée de l'utilisateur :\n${idea}`;

async function fetchWithTimeout(url, options, ms = 35000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Délai dépassé : Gemini met trop de temps à répondre.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

  const res = await fetchWithTimeout(`https://generativelanguage.googleapis.com/v1beta/models/${TEXT_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: sys }] },
      contents: [{ parts: [{ text: userMsg }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.7 }
    })
  }, 35000);
  if (!res.ok) {
    if (res.status === 429) throw new Error('Quota gratuit Gemini atteint (429). Patientez une minute et réessayez.');
    if (res.status === 401 || res.status === 403) throw new Error('Clé API Gemini invalide ou refusée (' + res.status + ').');
    throw new Error('Erreur Gemini (' + res.status + ').');
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Format JSON inattendu renvoyé par Gemini.');
  const parsed = JSON.parse(match[0]);
  if (!Array.isArray(parsed.slides) || !parsed.slides.length) throw new Error('Réponse incomplète du DA.');
  return { ...parsed, mode: 'gemini' };
}

export async function generateImageWithGemini(prompt) {
  const key = getGeminiKey();
  if (!key) throw new Error('Ajoutez votre clé gratuite Gemini pour générer des images automatiquement.');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60000);
  let res;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${IMAGE_MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ['IMAGE'] }
      }),
      signal: ctrl.signal
    });
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Délai dépassé (60 s) lors de la génération d’image.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    if (res.status === 429) throw new Error('Quota gratuit Gemini atteint (429). Patientez une minute.');
    if (res.status === 401 || res.status === 403) throw new Error('Clé API Gemini refusée (' + res.status + ').');
    throw new Error('Erreur image Gemini (' + res.status + ').');
  }
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imgPart = parts.find(p => p.inlineData?.data);
  if (!imgPart) throw new Error('Aucune image renvoyée par Gemini pour cette slide.');
  const mime = imgPart.inlineData.mimeType || 'image/png';
  return `data:${mime};base64,${imgPart.inlineData.data}`;
}

async function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('Lecture image impossible'));
    r.readAsDataURL(blob);
  });
}

/* 100% free AI image generation with NO API key (Pollinations Flux) */
export async function generateFreeImagePollinations(prompt, seed = Math.floor(Math.random() * 999999)) {
  const clean = String(prompt || 'modern editorial workspace, natural light, 35mm photography').slice(0, 380);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(clean)}?width=1080&height=720&nologo=true&model=flux&seed=${seed}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45000);
  try {
    const res = await fetch(url, { mode: 'cors', signal: ctrl.signal });
    if (!res.ok) throw new Error('Service image gratuit occupé (' + res.status + '). Réessayez.');
    return await blobToDataUrl(await res.blob());
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Délai dépassé sur le générateur gratuit.');
    return url;
  } finally {
    clearTimeout(timer);
  }
}

/* 100% free commercial-use stock photo search with NO API key (Openverse) */
export async function searchOpenversePhotos(query) {
  const q = String(query || 'modern office workspace').trim().slice(0, 120);
  const res = await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=12&license_type=commercial`);
  if (!res.ok) throw new Error('Photothèque Openverse indisponible (' + res.status + ').');
  const data = await res.json();
  return (data?.results || []).filter(r => r && (r.thumbnail || r.url)).map(r => ({
    thumb: r.thumbnail || r.url,
    url: r.url || r.thumbnail,
    creator: r.creator || 'Auteur libre',
    license: (r.license || 'CC').toUpperCase()
  }));
}

export async function urlToSafeDataUrl(url) {
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) return url;
    return await blobToDataUrl(await res.blob());
  } catch {
    return url;
  }
}

/* 100% free local deterministic fallback when no Gemini API key is configured */
export function generateLocalStoryboard({ idea, audience, pageCount, imageStyle }) {
  const raw = String(idea || '').trim();
  const lines = raw.split(/\n+/).map(s => s.trim()).filter(Boolean);
  const title = (lines[0] || 'Votre idée structurée.').slice(0, 72);
  const points = lines.slice(1);
  const styleDesc = STYLE_PROMPTS[imageStyle] || STYLE_PROMPTS.photoreal;

  if (Number(pageCount) === 1) {
    return {
      mode: 'local',
      theme: title.slice(0, 42),
      summary: 'Mode local actif (sans clé Gemini) : une infographie 1 page prête à personnaliser.',
      spokenReply: 'J’ai préparé une infographie complète sur une seule page en mode local. Ajoutez votre clé gratuite Gemini si vous voulez que je rédige et génère les photos automatiquement.',
      tips: [
        'Ajoutez un chiffre clé concret pour ancrer votre promesse.',
        'Précisez un exemple terrain adapté à votre auditoire (' + audience + ').',
        'Renseignez votre clé gratuite Gemini (en haut à droite) pour générer des visuels ultra-réalistes.'
      ],
      slides: [{
        kind: 'infographic',
        title,
        caption: points[0] || 'Comparez chaque levier sur vos usages réels avant de décider.',
        quote: 'La clarté d’exécution fait toujours la différence.',
        columns: [0, 1, 2, 3].map(i => ({
          name: points[i] ? points[i].split(':')[0].slice(0, 26) : `Pilier ${i + 1}`,
          tag: ['Diagnostic', 'Méthode', 'Exécution', 'Résultat'][i],
          items: [points[i] || `Point concret ${i + 1}`, 'Action mesurable', 'Gain immédiat'],
          ideal: 'Idéal pour : ' + audience.toLowerCase() + '.'
        })),
        visualMetaphor: 'Infographie comparative 4 colonnes pastel',
        imagePrompt: ''
      }]
    };
  }

  const target = pageCount === 'auto' ? Math.max(5, Math.min(8, points.length + 3)) : Math.max(3, Number(pageCount) || 6);
  const slides = [{
    kind: 'cover', title, caption: 'Synthèse structurée pour ' + audience,
    leftCol: 'Aujourd’hui', rightCol: 'Demain',
    visualMetaphor: 'Scène d’ouverture contrastée illustrant le sujet',
    imagePrompt: `${styleDesc}. Visual metaphor for: ${title}`, image: ''
  }];
  const midCount = target - 2;
  const kinds = ['photo', 'pillars', 'cycle', 'metrics', 'photo'];
  for (let i = 0; i < midCount; i++) {
    const k = kinds[i % kinds.length];
    const txt = points[i] || `Point clé n°${i + 1} de votre démonstration.`;
    slides.push({
      kind: k,
      title: txt.split(':')[0].slice(0, 62),
      caption: txt,
      leftCol: k === 'metrics' ? 'Avant | Processus manuel' : '',
      rightCol: k === 'metrics' ? 'Après | Gain mesuré' : '',
      pillars: k === 'pillars' ? [0, 1, 2, 3].map(j => `${j + 1}. ${points[j] ? points[j].slice(0, 36) : 'Point clé ' + (j + 1)}`) : [],
      visualMetaphor: k === 'cycle' ? 'Schéma cycle bleu électrique' : `Illustration concrète : ${txt.slice(0, 70)}`,
      imagePrompt: (k === 'cycle' || k === 'pillars') ? '' : `${styleDesc}. Subject: ${txt.slice(0, 140)}`,
      image: ''
    });
  }
  slides.push({
    kind: 'closing', title: 'À vous de jouer.', caption: 'Répondez en commentaire.',
    visualMetaphor: 'Scène finale engageante invitant à l’action',
    imagePrompt: `${styleDesc}. Minimalist warm cream wall with sunlit sticky notes, clean studio photo`, image: ''
  });

  return {
    mode: 'local',
    theme: title.slice(0, 42),
    summary: `Plan local de ${slides.length} pages prêt (sans clé API). Ajoutez votre clé gratuite Gemini pour la rédaction DA + génération d’images automatique.`,
    spokenReply: `J’ai structuré votre idée en ${slides.length} pages. Vous pouvez ajuster le storyboard, ou ajouter votre clé gratuite Gemini pour que je génère automatiquement toutes les illustrations.`,
    tips: [
      'Précisez un chiffre clé concret (temps gagné, coût ou impact) pour la slide Chiffres clés.',
      'Adaptez chaque titre en 2 lignes maximum pour une lecture instantanée sur téléphone.',
      'Utilisez le mode Coach vocal (onglet 4) pour répéter votre présentation à voix haute.'
    ],
    slides
  };
}
