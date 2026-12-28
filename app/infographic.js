/* Schémas haut de gamme via AntV Infographic (MIT, vendor/antv-infographic.esm.js).
 *
 * Principe : on construit la syntaxe déclarative AntV à partir des données de la slide
 * (piliers, étapes de cycle, frise), on rend le SVG dans une scène hors écran, on
 * l'exporte avec les polices du dépôt embarquées en base64, puis on renvoie une
 * HTMLImageElement (data URL, donc canvas non « tainted ») que renderer.js dessine
 * dans la zone du schéma. En cas d'échec (bibliothèque absente, syntaxe refusée,
 * délai dépassé), la fonction renvoie null et le renderer garde son dessin canvas.
 *
 * Ce module est importable sous Node (tests) : aucune API du DOM n'est touchée à l'import.
 */

import { pickIcons, iconSvgMarkup } from './engine/icons.js';

// Les piliers restent en canvas natif (grammaire éditoriale + icônes Lucide, plus sobre que
// les cartes AntV) ; AntV sert les schémas difficiles à dessiner à la main.
export const ANTV_KINDS = new Set(['cycle', 'timeline']);

export const DEFAULT_ITEMS = {
  pillars: [
    'Clarté | Un message par page',
    'Preuve | Un chiffre ou un exemple',
    'Contraste | Avant / Après immédiat',
    'Action | Une question ouverte'
  ],
  cycle: ['Planifier', 'Agir', 'Vérifier', 'Corriger'],
  timeline: [
    'Étape 1 | Clarifier l’objectif',
    'Étape 2 | Structurer les preuves',
    'Étape 3 | Déployer simplement',
    'Étape 4 | Mesurer l’impact'
  ]
};

const MAX_ITEMS = 6;
const LABEL_MAX = 48;
const DESC_MAX = 120;

/* ---------- Textes ---------- */

// Une valeur de la syntaxe tient sur une ligne : on retire retours à la ligne, caractères
// de contrôle et séparateurs de début (« : » ou « = » seraient lus comme séparateur clé/valeur).
export function sanitizeText(raw, max = 120) {
  let s = String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[:=\-#/\s]+/, '')
    .trim();
  if (s.length > max) {
    const cut = s.slice(0, max - 1);
    const sp = cut.lastIndexOf(' ');
    s = (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:.–-]+$/, '') + '…';
  }
  return s;
}

export function parseItems(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map(raw => {
      const parts = String(raw ?? '').split('|');
      const label = sanitizeText(parts[0], LABEL_MAX);
      const desc = sanitizeText(parts.slice(1).join(' '), DESC_MAX);
      return { label, desc };
    })
    .filter(it => it.label)
    .slice(0, MAX_ITEMS);
}

export function getDiagramItems(slide) {
  if (!slide) return [];
  if (slide.kind === 'cycle') {
    const steps = slide.cycleSteps || slide.analysis?.cycleSteps || slide.pillars;
    // Même règle que le dessin canvas : moins de 3 étapes → cycle par défaut.
    const items = parseItems(Array.isArray(steps) && steps.length >= 3 ? steps : DEFAULT_ITEMS.cycle);
    return items.length >= 3 ? items : [];
  }
  // Liste vide → exemple par défaut (comme le canvas) ; un seul élément → pas de schéma AntV
  // (le canvas garde la main plutôt que d'inventer des piliers).
  const src = slide.pillars?.length ? slide.pillars : slide.analysis?.enumItems;
  const items = parseItems(src && src.length ? src : DEFAULT_ITEMS[slide.kind] || []);
  return items.length >= 2 ? items : [];
}

/* ---------- Pictogrammes : Lucide, choisis selon le sens (app/engine/icons.js) ---------- */

function luminance(hexColor) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hexColor || ''));
  if (!m) return 0;
  const n = parseInt(m[1], 16);
  const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}

// Les pastilles d'icônes AntV sont remplies de la couleur d'accent : trait sombre sur accent clair.
export function iconColorOn(accent) {
  return luminance(accent) > 0.35 ? '#14130f' : '#ffffff';
}

/* ---------- Choix du modèle AntV ---------- */

// Noms vérifiés dans le registre de @antv/infographic 0.2.20 (getTemplates()).
// structure : remplace la structure du modèle (même type, options de colonnes).
export function chooseTemplate(kind, count, wide) {
  const n = Math.max(2, Math.min(MAX_ITEMS, count | 0));
  if (kind === 'cycle') {
    // Anneau resserré et plus fin que le réglage d'origine (180/120/310) : texte plus grand une
    // fois cadré dans la zone, trait plus sobre.
    // Anneau plus petit et plus fin que le réglage d'origine (180/120/310) : une fois cadré dans
    // la zone, le texte est plus grand. Distance des libellés calculée pour ne jamais chevaucher
    // les pastilles : rayon + pastille + demi-largeur du libellé + marge.
    const ring = { outerRadius: 100, innerRadius: 89, iconBgRadius: 26, iconRadius: 23, iconSize: 22 };
    const itemWidth = 190;
    return {
      template: 'sequence-circular-underline-text',
      dataKey: 'sequences',
      structure: { type: 'sequence-circular', ...ring, gapAngle: 4, itemDistance: ring.outerRadius + ring.iconBgRadius + itemWidth / 2 + 16 },
      itemType: 'underline-text',
      itemWidth,
      fontSizes: { label: 24, desc: 16 }
    };
  }
  if (kind === 'timeline') {
    // Frise verticale sobre dans les deux formats (les variantes 3D / zigzag sont trop voyantes).
    // Les pictogrammes sont posés sur le fond : trait en couleur d'accent.
    return { template: 'sequence-timeline-simple', dataKey: 'sequences', iconOn: 'background', fontSizes: { label: 22 } };
  }
  // Piliers (non branché par défaut, voir ANTV_KINDS) : grille 2 colonnes.
  const columns = wide || n === 4 ? 2 : Math.min(3, n);
  return { template: 'list-grid-badge-card', dataKey: 'lists', structure: { type: 'list-grid', columns, gap: 28 }, itemType: 'badge-card', itemWidth: wide ? 300 : 330 };
}

/* ---------- Thème ---------- */

const HEX = /^#[0-9a-fA-F]{6}$/;
function hex(v, fallback) { return HEX.test(String(v || '')) ? String(v) : fallback; }

export function buildThemeSpec(T = {}) {
  const exec = !!T.isExec;
  const bg = hex(T.bg, exec ? '#0b0b0a' : '#FFFFFF');
  const accent = hex(T.accent, exec ? '#b9a27a' : '#155EEF');
  return {
    colorBg: bg,
    colorPrimary: accent,
    palette: [accent],
    textFont: 'Inter',
    labelFont: exec ? 'Instrument Serif' : 'Inter',
    labelWeight: exec ? '400' : '700',
    descColor: hex(T.muted, exec ? '#b9b5ae' : '#5B647A')
  };
}

/* ---------- Syntaxe ---------- */

export function buildInfographicSyntax(slide, T, opts = {}) {
  if (!slide || !['pillars', 'cycle', 'timeline'].includes(slide.kind)) return null;
  const items = getDiagramItems(slide);
  if (items.length < 2) return null;
  const choice = chooseTemplate(slide.kind, items.length, !!opts.wide);
  const theme = buildThemeSpec(T);
  const icons = pickIcons(items);
  const iconColor = choice.iconOn === 'background' ? theme.colorPrimary : iconColorOn(theme.colorPrimary);
  const lines = [`infographic ${choice.template}`];
  if (choice.structure || choice.itemWidth) {
    lines.push('design');
    if (choice.structure) {
      lines.push('  structure');
      for (const [k, v] of Object.entries(choice.structure)) lines.push(`    ${k} ${v}`);
    }
    if (choice.itemWidth && choice.itemType) {
      lines.push('  items');
      lines.push(`    - ${choice.itemType}`);
      lines.push(`      width ${choice.itemWidth}`);
    }
  }
  lines.push('data', `  ${choice.dataKey}`);
  items.forEach((it, i) => {
    lines.push(`    - label ${it.label}`);
    if (it.desc) lines.push(`      desc ${it.desc}`);
    // Icône toujours fournie en ligne : sinon AntV interroge un service d'icônes distant.
    lines.push(`      icon ${iconSvgMarkup(icons[i], iconColor, 1.6)}`);
  });
  lines.push(
    'theme',
    `  colorBg ${theme.colorBg}`,
    `  colorPrimary ${theme.colorPrimary}`,
    `  palette ${theme.palette.join(' ')}`,
    '  base',
    '    text',
    `      font-family ${theme.textFont}`,
    '  item',
    '    label',
    `      font-family ${theme.labelFont}`,
    `      font-weight ${theme.labelWeight}`
  );
  if (choice.fontSizes?.label) lines.push(`      font-size ${choice.fontSizes.label}`);
  lines.push('    desc', `      fill ${theme.descColor}`);
  if (choice.fontSizes?.desc) lines.push(`      font-size ${choice.fontSizes.desc}`);
  return { syntax: lines.join('\n') + '\n', template: choice.template, items, icons, theme };
}

/* ---------- Cadrage : rapport de la zone, échelle maximale ---------- */

// Agrandit la viewBox (sans jamais rogner) pour épouser le rapport de la zone et plafonner
// l'agrandissement : le texte AntV (14 px) ne dépasse pas ~14 × maxScale px sur la slide.
export function fitViewBox(vb, boxW, boxH, maxScale = 2.2) {
  let { x, y, w, h } = vb;
  if (!(w > 0 && h > 0 && boxW > 0 && boxH > 0)) return vb;
  const minW = boxW / maxScale, minH = boxH / maxScale;
  if (w < minW) { x -= (minW - w) / 2; w = minW; }
  if (h < minH) { y -= (minH - h) / 2; h = minH; }
  const target = boxW / boxH;
  if (w / h > target) { const nh = w / target; y -= (nh - h) / 2; h = nh; }
  else { const nw = h * target; x -= (nw - w) / 2; w = nw; }
  return { x, y, w, h };
}

/* ---------- Rendu navigateur ---------- */

const hasDom = () => typeof document !== 'undefined' && typeof window !== 'undefined' && typeof Image !== 'undefined';
const VENDOR_URL = new URL('../vendor/antv-infographic.esm.js', import.meta.url).href;
const FONT_FILES = [
  ['Inter', 400, 'inter-latin-400-normal.woff2'],
  ['Inter', 500, 'inter-latin-500-normal.woff2'],
  ['Inter', 700, 'inter-latin-700-normal.woff2'],
  ['Instrument Serif', 400, 'instrument-serif-latin-400-normal.woff2']
];
const RENDER_TIMEOUT_MS = 6000;
const CACHE_MAX = 24;
const cache = new Map();
let libPromise = null;
let libFailed = false;
let fontCssPromise = null;
let queue = Promise.resolve();

function loadLib() {
  if (libFailed) return Promise.resolve(null);
  if (!libPromise) {
    libPromise = import(VENDOR_URL).catch(err => {
      libFailed = true;
      console.warn('[infographic] bibliothèque AntV indisponible, dessin canvas conservé.', err?.message || err);
      return null;
    });
  }
  return libPromise;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(blob);
  });
}

// @font-face embarquées en base64 : une SVG affichée comme image ne charge aucune ressource externe.
function loadFontCss() {
  if (!fontCssPromise) {
    fontCssPromise = Promise.all(FONT_FILES.map(async ([family, weight, file]) => {
      try {
        const res = await fetch(new URL(`../fonts/${file}`, import.meta.url).href);
        if (!res.ok) return '';
        const url = await blobToDataUrl(await res.blob());
        return `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};src:url(${url}) format('woff2')}`;
      } catch { return ''; }
    })).then(parts => parts.join(''));
  }
  return fontCssPromise;
}

function getStage() {
  let stage = document.querySelector('.antv-stage');
  if (!stage) {
    stage = document.createElement('div');
    stage.className = 'antv-stage';
    stage.setAttribute('aria-hidden', 'true');
    document.body.appendChild(stage);
  }
  return stage;
}

function keyOf(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${(h >>> 0).toString(36)}_${str.length}`;
}

function withTimeout(promise, ms) {
  return new Promise(resolve => {
    const t = setTimeout(() => resolve(null), ms);
    promise.then(v => { clearTimeout(t); resolve(v); }, () => { clearTimeout(t); resolve(null); });
  });
}

async function renderOnce(lib, built, boxW, boxH, density) {
  const parsed = lib.parseSyntax(built.syntax);
  if (parsed.errors?.length) throw new Error('syntaxe AntV refusée : ' + parsed.errors.map(e => e.message).join(' ; '));
  if (!lib.getTemplate(built.template)) throw new Error('modèle AntV inconnu : ' + built.template);
  const stage = getStage();
  const host = document.createElement('div');
  host.className = 'antv-stage-host';
  stage.appendChild(host);
  const ig = new lib.Infographic({ container: host, width: 1200, height: 900, padding: 16, editable: false });
  try {
    const loaded = new Promise((resolve, reject) => {
      ig.on('loaded', resolve);
      ig.on('error', err => reject(err instanceof Error ? err : new Error('rendu AntV en erreur')));
    });
    ig.render(built.syntax);
    await withTimeoutStrict(loaded, RENDER_TIMEOUT_MS);
    const live = host.querySelector('svg');
    if (!live) throw new Error('aucun SVG produit');
    const svg = await lib.exportToSVG(live, { removeBackground: true, embedResources: false });
    const vb = String(svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    if (vb.length !== 4 || vb.some(v => !Number.isFinite(v)) || vb[2] <= 0 || vb[3] <= 0) throw new Error('viewBox invalide');
    const fit = fitViewBox({ x: vb[0], y: vb[1], w: vb[2], h: vb[3] }, boxW, boxH);
    svg.setAttribute('viewBox', `${fit.x} ${fit.y} ${fit.w} ${fit.h}`);
    svg.setAttribute('width', String(Math.round(boxW * density)));
    svg.setAttribute('height', String(Math.round(boxH * density)));
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.removeAttribute('style');
    const css = await loadFontCss();
    if (css) {
      const fontFaces = document.createElementNS('http://www.w3.org/2000/svg', 'style');
      fontFaces.textContent = css;
      svg.insertBefore(fontFaces, svg.firstChild);
    }
    const xml = new XMLSerializer().serializeToString(svg);
    // data URL (et non blob:) : Chrome « contamine » le canvas avec une SVG blob: contenant
    // des foreignObject, ce qui bloquerait les exports PNG/PDF/GIF/MP4.
    const img = new Image();
    img.decoding = 'async';
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    await img.decode();
    img.dataset.antvTemplate = built.template;
    return img;
  } finally {
    try { ig.destroy(); } catch { /* rien */ }
    host.remove();
  }
}

function withTimeoutStrict(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('délai AntV dépassé')), ms);
    promise.then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); });
  });
}

/**
 * Renvoie une HTMLImageElement prête à dessiner dans une zone boxW × boxH (unités de la slide),
 * ou null (pas de DOM, type non concerné, bibliothèque indisponible, rendu en échec).
 */
export function getDiagramImage(slide, T, { boxW, boxH, wide = false, density = 2 } = {}) {
  if (!hasDom() || !slide || !ANTV_KINDS.has(slide.kind) || !(boxW > 0 && boxH > 0)) return Promise.resolve(null);
  const built = buildInfographicSyntax(slide, T, { wide });
  if (!built) return Promise.resolve(null);
  const key = keyOf(`${built.syntax}|${Math.round(boxW)}x${Math.round(boxH)}@${density}`);
  if (cache.has(key)) {
    const val = cache.get(key);
    cache.delete(key);
    cache.set(key, val);
    return val;
  }
  const job = queue.then(async () => {
    const lib = await loadLib();
    if (!lib) return null;
    try {
      return await renderOnce(lib, built, boxW, boxH, density);
    } catch (err) {
      console.warn('[infographic] repli sur le dessin canvas :', err?.message || err);
      cache.delete(key);
      return null;
    }
  });
  queue = job.catch(() => null);
  const guarded = withTimeout(job, RENDER_TIMEOUT_MS * 2);
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, guarded);
  return guarded;
}

export function clearDiagramCache() { cache.clear(); }
