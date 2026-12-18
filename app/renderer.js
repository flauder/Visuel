/* High-fidelity Canvas 2D renderer for Studio Exécutif PWA.
 * 6 curated editorial themes + 11 visual/shape layouts + 4:5 & 16:9 support.
 */

export const THEMES = {
  ivory:     { label: 'Ivoire & Bleu nuit',   bg: '#FAF7F2', surface: '#FFFFFF', soft: '#F1ECE2', ink: '#0A1130', muted: '#5B647A', accent: '#155EEF', accentLight: '#60A5FA', darkBar: '#0A1130', darkText: '#FFFFFF', pastels: ['#FFF4EC', '#EEF9F4', '#EFF6FF', '#F5F0FF'], pills: ['#FDE6D4', '#D5F0E3', '#DBEAFE', '#E9D5FF'] },
  pure:      { label: 'Blanc & Électrique',   bg: '#FFFFFF', surface: '#F8FAFC', soft: '#F1F5F9', ink: '#0B132B', muted: '#64748B', accent: '#1D5BFF', accentLight: '#60A5FA', darkBar: '#0B132B', darkText: '#FFFFFF', pastels: ['#EFF6FF', '#F0FDF4', '#FEF3C7', '#F5F3FF'], pills: ['#DBEAFE', '#DCFCE7', '#FDE68A', '#EDE9FE'] },
  night:     { label: 'Nuit Exécutive',       bg: '#0B1120', surface: '#162033', soft: '#1E293B', ink: '#F8FAFC', muted: '#94A3B8', accent: '#38BDF8', accentLight: '#7DD3FC', darkBar: '#1E293B', darkText: '#FFFFFF', pastels: ['#16243D', '#122B29', '#2A1F3D', '#2E2218'], pills: ['#1E3A5F', '#164E3B', '#3B2560', '#4A311D'] },
  gold:      { label: 'Carbone & Or',         bg: '#121214', surface: '#1C1C20', soft: '#26262B', ink: '#F9F6F0', muted: '#A8A29E', accent: '#D97706', accentLight: '#FBBF24', darkBar: '#1E1B18', darkText: '#F9F6F0', pastels: ['#241F17', '#1E2421', '#221E29', '#291E1C'], pills: ['#453214', '#1F3A2E', '#36274A', '#472822'] },
  terracotta:{ label: 'Sable & Terracotta',   bg: '#FBF6EE', surface: '#FFFFFF', soft: '#F2E7D8', ink: '#1C1917', muted: '#57534E', accent: '#C2410C', accentLight: '#FDBA74', darkBar: '#1C1917', darkText: '#FFFFFF', pastels: ['#FFF1E6', '#F5F0E6', '#FEF3C7', '#FDECE8'], pills: ['#FED7AA', '#E7D8C5', '#FDE68A', '#FECACA'] },
  forest:    { label: 'Vert Stratégie',       bg: '#F5F8F6', surface: '#FFFFFF', soft: '#E6EFEA', ink: '#0F241D', muted: '#466157', accent: '#15803D', accentLight: '#86EFAC', darkBar: '#0F241D', darkText: '#FFFFFF', pastels: ['#ECFDF5', '#F0F9FF', '#FEF9C3', '#F3F4F6'], pills: ['#D1FAE5', '#E0F2FE', '#FEF08A', '#E5E7EB'] },
  bordeaux:  { label: 'Bordeaux Éditorial',   bg: '#FBF7F8', surface: '#FFFFFF', soft: '#F2E6E9', ink: '#1F1215', muted: '#6B5A5E', accent: '#9F1239', accentLight: '#FDA4AF', darkBar: '#2A1219', darkText: '#FFFFFF', pastels: ['#FFF1F2', '#FEF3C7', '#F5F3FF', '#F3F4F6'], pills: ['#FFE4E6', '#FDE68A', '#EDE9FE', '#E5E7EB'] },
  ocean:     { label: 'Océan & Corail',       bg: '#F2F7FB', surface: '#FFFFFF', soft: '#E2EDF6', ink: '#0B2545', muted: '#4E6B8A', accent: '#E11D48', accentLight: '#FB7185', darkBar: '#0B2545', darkText: '#FFFFFF', pastels: ['#FFF1F2', '#E0F2FE', '#FEF3C7', '#ECFDF5'], pills: ['#FFE4E6', '#BAE6FD', '#FDE68A', '#D1FAE5'] },
  lavender:  { label: 'Studio Lavande',       bg: '#F7F5FF', surface: '#FFFFFF', soft: '#ECE7FE', ink: '#1E1B4B', muted: '#5B568A', accent: '#6D28D9', accentLight: '#C4B5FD', darkBar: '#1E1B4B', darkText: '#FFFFFF', pastels: ['#F5F3FF', '#EFF6FF', '#FDF2F8', '#ECFDF5'], pills: ['#DDD6FE', '#DBEAFE', '#FCE7F3', '#D1FAE5'] },
  sage:      { label: 'Sauge & Crème',        bg: '#F6F7F2', surface: '#FFFFFF', soft: '#E8ECE0', ink: '#1E2923', muted: '#55665C', accent: '#4D7C0F', accentLight: '#BEF264', darkBar: '#1E2923', darkText: '#FFFFFF', pastels: ['#F7FEE7', '#FEFCE8', '#F0FDF4', '#F5F5F4'], pills: ['#ECFCCB', '#FEF08A', '#DCFCE7', '#E7E5E4'] }
};

export const VISUAL_STYLES = [
  { id: 'editorial', label: 'Éditorial' },
  { id: 'magazine',  label: 'Magazine' },
  { id: 'neon',      label: 'Tech / Halo' },
  { id: 'bauhaus',   label: 'Géométrique' },
  { id: 'glass',     label: 'Organique' },
  { id: 'luxe',      label: 'Minimal Luxe' }
];

export const SLIDE_KINDS = [
  { id: 'cover',       label: 'Couverture (Glissez →)' },
  { id: 'photo',       label: 'Visuel bord-à-bord + Thèse' },
  { id: 'photo-round', label: 'Visuel carte arrondie' },
  { id: 'split',       label: 'Diptyque Avant / Après' },
  { id: 'metrics',     label: 'Chiffres clés + Visuel' },
  { id: 'cycle',       label: 'Schéma Cycle (4 étapes)' },
  { id: 'timeline',    label: 'Frise / Étapes (1 → 4)' },
  { id: 'pillars',     label: '4 Piliers pastel' },
  { id: 'quote',       label: 'Citation grand format' },
  { id: 'infographic', label: 'Infographie 4 colonnes' },
  { id: 'closing',     label: 'Clôture & Appel à l’action' }
];

const imgCache = new Map();

function loadImg(src) {
  if (!src) return Promise.resolve(null);
  if (imgCache.has(src)) return imgCache.get(src);
  const p = new Promise(resolve => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });
  imgCache.set(src, p);
  return p;
}

function wrapTextInfo(ctx, text, maxW, maxLines = 4) {
  const paragraphs = String(text || '').split(/\n/);
  const out = [];
  let truncated = false;
  for (const para of paragraphs) {
    const words = para.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    if (!words.length) continue;
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (line && ctx.measureText(test).width > maxW) {
        out.push(line);
        line = w;
        if (out.length === maxLines) { truncated = true; return { lines: out, truncated }; }
      } else {
        line = test;
      }
    }
    if (line) {
      if (out.length === maxLines) { truncated = true; return { lines: out, truncated }; }
      out.push(line);
    }
  }
  return { lines: out, truncated };
}

function wrapText(ctx, text, maxW, maxLines = 4) {
  return wrapTextInfo(ctx, text, maxW, maxLines).lines;
}

function fitTitle(ctx, text, maxW, maxLines, startSize, minSize = 38) {
  let size = startSize;
  ctx.font = `800 ${size}px Inter, sans-serif`;
  let res = wrapTextInfo(ctx, text, maxW, maxLines);
  while (size > minSize && (res.truncated || res.lines.some(l => ctx.measureText(l).width > maxW))) {
    size -= 4;
    ctx.font = `800 ${size}px Inter, sans-serif`;
    res = wrapTextInfo(ctx, text, maxW, maxLines);
  }
  return { size, lines: res.lines };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function drawCoverImage(ctx, img, x, y, w, h, radius = 0) {
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

function drawCycleDiagram(ctx, x, y, w, h, T) {
  ctx.fillStyle = T.surface;
  ctx.fillRect(x, y, w, h);
  const cx = x + w / 2, cy = y + h * 0.43;
  const r = Math.min(w, h) * 0.17;
  ctx.fillStyle = T.darkBar;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = T.darkText;
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.round(r * 0.28)}px Inter, sans-serif`;
  ctx.fillText('Objectif', cx, cy - 4);
  ctx.font = `500 ${Math.round(r * 0.21)}px Inter, sans-serif`;
  ctx.fillText('de la mission', cx, cy + r * 0.25);

  ctx.fillStyle = T.ink;
  ctx.font = `800 ${Math.round(r * 0.30)}px Inter, sans-serif`;
  ctx.fillText('Planifier', cx, cy - r - r * 0.72);
  ctx.fillText('Agir', cx + r + r * 1.25, cy + 8);
  ctx.fillText('Vérifier', cx, cy + r + r * 0.85);
  ctx.fillText('Corriger', cx - r - r * 1.25, cy + 8);

  ctx.strokeStyle = T.accent;
  ctx.lineWidth = Math.max(5, r * 0.07);
  ctx.lineCap = 'round';
  const ar = r * 1.5;
  [[-1.1, -0.35], [0.35, 1.1], [2.0, 2.75], [3.5, 4.25]].forEach(([a1, a2]) => {
    ctx.beginPath(); ctx.arc(cx, cy, ar, a1, a2); ctx.stroke();
  });

  const pw = Math.min(w * 0.64, 620), ph = Math.min(72, h * 0.12);
  const px = cx - pw / 2, py = y + h - ph - 24;
  ctx.fillStyle = T.darkBar;
  roundRect(ctx, px, py, pw, ph, ph / 2); ctx.fill();
  ctx.fillStyle = T.darkText;
  ctx.font = `700 ${Math.round(ph * 0.42)}px Inter, sans-serif`;
  ctx.fillText('Terminé : à vous de valider', cx, py + ph * 0.65, pw - 36);
  ctx.textAlign = 'left';
}

function drawTimeline(ctx, x, y, w, h, pillars, T) {
  const items = (pillars && pillars.length ? pillars : [
    'Étape 1 | Clarifier l’objectif',
    'Étape 2 | Structurer les preuves',
    'Étape 3 | Déployer simplement',
    'Étape 4 | Mesurer l’impact'
  ]).slice(0, 4);
  const pad = Math.round(w * 0.055);
  const rowH = (h - 40) / items.length;
  const lineX = x + pad + 26;

  ctx.strokeStyle = T.accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lineX, y + 48);
  ctx.lineTo(lineX, y + 48 + (items.length - 1) * rowH);
  ctx.stroke();

  items.forEach((raw, i) => {
    const [head, desc] = String(raw).split('|').map(s => s.trim());
    const cy = y + 20 + i * rowH;
    ctx.fillStyle = T.accent;
    ctx.beginPath(); ctx.arc(lineX, cy + 28, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 22px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), lineX, cy + 36);
    ctx.textAlign = 'left';

    const cardX = lineX + 44, cardW = w - (cardX - x) - pad;
    ctx.fillStyle = T.pastels[i % 4];
    roundRect(ctx, cardX, cy, cardW, rowH - 18, 20); ctx.fill();
    ctx.fillStyle = T.ink;
    ctx.font = '800 28px Inter, sans-serif';
    ctx.fillText(head || `Étape ${i + 1}`, cardX + 24, cy + 44, cardW - 48);
    if (desc) {
      ctx.fillStyle = T.muted;
      ctx.font = '500 22px Inter, sans-serif';
      wrapText(ctx, desc, cardW - 48, 2).forEach((l, k) => ctx.fillText(l, cardX + 24, cy + 80 + k * 28));
    }
  });
}

function drawSplitCompare(ctx, x, y, w, h, slide, T) {
  const pad = Math.round(w * 0.055), gap = 22;
  const cw = (w - pad * 2 - gap) / 2;
  const [lH, lS] = (slide.leftCol || 'Avant | Processus manuel et chronophage').split('|').map(s => s.trim());
  const [rH, rS] = (slide.rightCol || 'Après | Exécution rapide et fiable').split('|').map(s => s.trim());

  // Left card (soft neutral)
  ctx.fillStyle = T.soft;
  roundRect(ctx, x + pad, y + 10, cw, h - 20, 26); ctx.fill();
  ctx.fillStyle = T.muted;
  ctx.font = '800 24px Inter, sans-serif';
  ctx.fillText('AVANT', x + pad + 32, y + 66);
  ctx.fillStyle = T.ink;
  ctx.font = '800 42px Inter, sans-serif';
  wrapText(ctx, lH || 'Sans méthode', cw - 64, 3).forEach((l, k) => ctx.fillText(l, x + pad + 32, y + 140 + k * 52));
  if (lS) {
    ctx.fillStyle = T.muted;
    ctx.font = '500 26px Inter, sans-serif';
    wrapText(ctx, lS, cw - 64, 5).forEach((l, k) => ctx.fillText(l, x + pad + 32, y + 320 + k * 36));
  }

  // Right card (accent highlight)
  const rx = x + pad + cw + gap;
  ctx.fillStyle = T.darkBar;
  roundRect(ctx, rx, y + 10, cw, h - 20, 26); ctx.fill();
  ctx.fillStyle = T.accentLight;
  ctx.font = '800 24px Inter, sans-serif';
  ctx.fillText('APRÈS', rx + 32, y + 66);
  ctx.fillStyle = T.darkText;
  ctx.font = '800 42px Inter, sans-serif';
  wrapText(ctx, rH || 'Avec méthode', cw - 64, 3).forEach((l, k) => ctx.fillText(l, rx + 32, y + 140 + k * 52));
  if (rS) {
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 26px Inter, sans-serif';
    wrapText(ctx, rS, cw - 64, 5).forEach((l, k) => ctx.fillText(l, rx + 32, y + 320 + k * 36));
  }
}

function drawQuoteStage(ctx, x, y, w, h, slide, T) {
  const pad = Math.round(w * 0.055);
  ctx.fillStyle = T.darkBar;
  roundRect(ctx, x + pad, y + 20, w - pad * 2, h - 40, 32); ctx.fill();
  ctx.fillStyle = T.accentLight;
  ctx.font = '800 110px Inter, sans-serif';
  ctx.fillText('“', x + pad + 44, y + 135);
  ctx.fillStyle = T.darkText;
  const ft = fitTitle(ctx, slide.quote || slide.caption || slide.title || '', w - pad * 2 - 110, 5, 48, 30);
  ft.lines.forEach((l, k) => ctx.fillText(l, x + pad + 54, y + 205 + k * (ft.size * 1.25)));
  ctx.fillStyle = T.accentLight;
  ctx.fillRect(x + pad + 54, y + h - 104, 88, 6);
}

function drawPillarsGrid(ctx, x, y, w, h, pillars, T) {
  const items = (pillars && pillars.length ? pillars : [
    'Clarté | Un message par page',
    'Preuve | Un chiffre ou un exemple',
    'Contraste | Avant / Après immédiat',
    'Action | Une question ouverte'
  ]).slice(0, 4);
  const pad = Math.round(w * 0.05), gap = 20;
  const cw = (w - pad * 2 - gap) / 2;
  const ch = (h - 24 - gap) / 2;
  items.forEach((raw, i) => {
    const [head, desc] = String(raw).split('|').map(s => s.trim());
    const cx = x + pad + (i % 2) * (cw + gap);
    const cy = y + 12 + Math.floor(i / 2) * (ch + gap);
    ctx.fillStyle = T.pastels[i % 4];
    roundRect(ctx, cx, cy, cw, ch, 24); ctx.fill();
    ctx.fillStyle = T.accent;
    ctx.beginPath(); ctx.arc(cx + 38, cy + 40, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 22px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), cx + 38, cy + 48);
    ctx.textAlign = 'left';
    ctx.fillStyle = T.ink;
    ctx.font = '800 28px Inter, sans-serif';
    const hl = wrapText(ctx, head || '', cw - 48, 2);
    hl.forEach((l, k) => ctx.fillText(l, cx + 24, cy + 104 + k * 34));
    if (desc) {
      ctx.fillStyle = T.muted;
      ctx.font = '500 22px Inter, sans-serif';
      const dl = wrapText(ctx, desc, cw - 48, 3);
      dl.forEach((l, k) => ctx.fillText(l, cx + 24, cy + 150 + (hl.length - 1) * 34 + k * 28));
    }
  });
}

function drawInfographicPage(ctx, slide, meta, W, H, M, T) {
  const isWide = W > H;
  ctx.fillStyle = T.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = T.muted;
  ctx.font = '700 20px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText((meta.theme || 'GUIDE PRATIQUE 2026').toUpperCase(), M, 52, W * 0.55);
  ctx.textAlign = 'right';
  ctx.fillStyle = T.ink;
  ctx.fillText(meta.author || 'Studio Exécutif', W - M, 52, W * 0.35);
  ctx.textAlign = 'left';

  ctx.fillStyle = T.ink;
  const ft = fitTitle(ctx, slide.title || '', W - M * 2, 2, isWide ? 48 : 58, 36);
  ft.lines.forEach((l, i) => ctx.fillText(l, M, (isWide ? 112 : 124) + i * (ft.size * 1.12)));

  const cols = (Array.isArray(slide.columns) && slide.columns.length >= 2 ? slide.columns : [
    { name: 'Pilier 1', tag: 'L’expert', items: ['Structurer vos projets', 'Exécution précise', 'Qualité éditoriale'], ideal: 'Idéal pour : projets exigeants.' },
    { name: 'Pilier 2', tag: 'Le polyvalent', items: ['Créer au quotidien', 'Synthèse rapide', 'Prise en main simple'], ideal: 'Idéal pour : usages variés.' },
    { name: 'Pilier 3', tag: 'L’intégré', items: ['Relié à vos outils', 'Données centralisées', 'Travail en équipe'], ideal: 'Idéal pour : équipes connectées.' },
    { name: 'Pilier 4', tag: 'Le maîtrisé', items: ['Confidentialité forte', 'Règles sur mesure', 'Contrôle humain'], ideal: 'Idéal pour : enjeux sensibles.' }
  ]).slice(0, 4);

  const accents = [T.accent, '#15803D', '#C2410C', '#6D28D9'];
  const gap = 16, cw = (W - M * 2 - gap * (cols.length - 1)) / cols.length;
  const cy = isWide ? 212 : 272;
  const ch = isWide ? 470 : 685;

  cols.forEach((c, i) => {
    const x = M + i * (cw + gap);
    ctx.fillStyle = T.pastels[i % 4];
    roundRect(ctx, x, cy, cw, ch, 20); ctx.fill();
    ctx.fillStyle = T.ink;
    ctx.font = `800 ${isWide ? 22 : 24}px Inter, sans-serif`;
    wrapText(ctx, c.name || `Option ${i + 1}`, cw - 28, 2).forEach((l, k) => ctx.fillText(l, x + 16, cy + 36 + k * 26));

    const pillY = cy + (isWide ? 74 : 86);
    ctx.fillStyle = T.pills[i % 4];
    roundRect(ctx, x + 12, pillY, cw - 24, 34, 10); ctx.fill();
    ctx.fillStyle = T.ink;
    ctx.font = '700 15px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(c.tag || '').slice(0, 24), x + cw / 2, pillY + 22, cw - 32);
    ctx.textAlign = 'left';

    const idealH = isWide ? 84 : 102;
    const idealY = cy + ch - idealH - 12;
    let iy = pillY + (isWide ? 56 : 66);
    const itemSize = isWide ? 15 : 17;
    const itemLH = isWide ? 20 : 22;
    (c.items || []).slice(0, 3).forEach(item => {
      if (iy + itemLH > idealY - 8) return;
      ctx.fillStyle = accents[i % 4];
      ctx.beginPath(); ctx.arc(x + 22, iy - 5, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = T.ink;
      ctx.font = `600 ${itemSize}px Inter, sans-serif`;
      const il = wrapText(ctx, item, cw - 42, isWide ? 2 : 3);
      il.forEach((l, k) => ctx.fillText(l, x + 34, iy + k * itemLH));
      iy += il.length * itemLH + (isWide ? 12 : 18);
    });

    ctx.fillStyle = T.pills[i % 4];
    roundRect(ctx, x + 12, idealY, cw - 24, idealH, 12); ctx.fill();
    ctx.fillStyle = T.ink;
    ctx.font = `600 ${isWide ? 14 : 15}px Inter, sans-serif`;
    wrapText(ctx, c.ideal || '', cw - 40, 3).forEach((l, k) => ctx.fillText(l, x + 20, idealY + 26 + k * 20));
  });

  const by = cy + ch + 20;
  const bh = isWide ? 148 : 210;
  const leftW = Math.round((W - M * 2) * 0.60);
  ctx.fillStyle = T.surface;
  roundRect(ctx, M, by, leftW, bh, 20); ctx.fill();
  ctx.fillStyle = T.ink;
  ctx.font = '800 22px Inter, sans-serif';
  ctx.fillText('L’essentiel à retenir', M + 24, by + 42);
  ctx.fillStyle = T.muted;
  ctx.font = '500 20px Inter, sans-serif';
  wrapText(ctx, slide.caption || 'Comparez chaque option selon vos usages réels.', leftW - 48, 3).forEach((l, k) => ctx.fillText(l, M + 24, by + 78 + k * 28));

  ctx.fillStyle = T.darkBar;
  roundRect(ctx, M + leftW + 18, by, W - M * 2 - leftW - 18, bh, 20); ctx.fill();
  ctx.fillStyle = T.darkText;
  ctx.font = '700 20px Inter, sans-serif';
  wrapText(ctx, '« ' + (slide.quote || 'La bonne approche est celle qui sert votre réalité.') + ' »', W - M * 2 - leftW - 60, 4).forEach((l, k) => ctx.fillText(l, M + leftW + 40, by + 48 + k * 28));

  if (!isWide) {
    ctx.fillStyle = T.pills[0];
    roundRect(ctx, M, H - 104, W - M * 2, 68, 34); ctx.fill();
    ctx.fillStyle = T.ink;
    ctx.font = '700 22px Inter, sans-serif';
    ctx.textAlign = 'center';
    const ctaText = [meta.author, meta.tagline].filter(Boolean).join(' · ') || 'Enregistrez ce guide pour vos projets';
    ctx.fillText(ctaText, W / 2, H - 62, W - M * 2 - 48);
    ctx.textAlign = 'left';
  }
}

function drawVisualStyleDecor(ctx, W, H, M, T, styleId, index) {
  ctx.save();
  if (styleId === 'magazine') {
    ctx.strokeStyle = T.ink;
    ctx.globalAlpha = 0.045;
    ctx.lineWidth = 1;
    const step = 72;
    for (let x = step; x < W; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = step; y < H; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = T.accent;
    ctx.font = '800 220px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(String(index + 1).padStart(2, '0'), W - M + 12, 240);
    ctx.globalAlpha = 1;
    ctx.fillStyle = T.accent;
    ctx.fillRect(0, 0, W, 12);
    ctx.fillRect(M, 98, 74, 8);
  } else if (styleId === 'neon') {
    const g1 = ctx.createRadialGradient(W * 0.88, H * 0.12, 10, W * 0.88, H * 0.12, W * 0.55);
    g1.addColorStop(0, T.accent);
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);
    const g2 = ctx.createRadialGradient(W * 0.12, H * 0.9, 10, W * 0.12, H * 0.9, W * 0.45);
    g2.addColorStop(0, T.accentLight);
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = T.accent;
    ctx.lineWidth = 4;
    const b = 34;
    ctx.beginPath(); ctx.moveTo(24, 24 + b); ctx.lineTo(24, 24); ctx.lineTo(24 + b, 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - 24 - b, 24); ctx.lineTo(W - 24, 24); ctx.lineTo(W - 24, 24 + b); ctx.stroke();
  } else if (styleId === 'bauhaus') {
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = T.accent;
    ctx.beginPath(); ctx.arc(W - 40, 60, 190, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = T.accentLight;
    ctx.beginPath(); ctx.arc(70, H - 50, 150, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = T.accent;
    roundRect(ctx, M - 24, 122, 9, 150, 5); ctx.fill();
  } else if (styleId === 'glass') {
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = T.accent;
    ctx.beginPath(); ctx.ellipse(W * 0.82, H * 0.16, 260, 170, -0.35, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = T.accentLight;
    ctx.beginPath(); ctx.ellipse(W * 0.18, H * 0.84, 240, 150, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = T.surface;
    ctx.lineWidth = 3;
    roundRect(ctx, 26, 26, W - 52, H - 52, 32); ctx.stroke();
  } else if (styleId === 'luxe') {
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = T.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = T.ink;
    ctx.lineWidth = 1;
    ctx.strokeRect(34, 34, W - 68, H - 68);
    ctx.globalAlpha = 0.28;
    ctx.beginPath(); ctx.moveTo(M, 86); ctx.lineTo(W - M, 86); ctx.stroke();
  }
  ctx.restore();
}

function drawStyledCoverImage(ctx, img, x, y, w, h, radius, styleId, T) {
  let rx = x, ry = y, rw = w, rh = h, rad = radius;
  if (styleId === 'magazine' || styleId === 'glass' || styleId === 'luxe' || styleId === 'neon') {
    if (rx === 0) { rx = 44; rw = w - 88; }
    rad = styleId === 'glass' ? 32 : styleId === 'luxe' ? 8 : 22;
  }
  ctx.save();
  if (styleId === 'magazine' || styleId === 'glass') {
    ctx.shadowColor = 'rgba(10,17,48,0.18)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = T.surface;
    roundRect(ctx, rx, ry, rw, rh, rad);
    ctx.fill();
    ctx.shadowColor = 'transparent';
  }
  drawCoverImage(ctx, img, rx, ry, rw, rh, rad);
  if (styleId === 'neon') {
    ctx.strokeStyle = T.accent;
    ctx.lineWidth = 4;
    roundRect(ctx, rx + 2, ry + 2, rw - 4, rh - 4, rad);
    ctx.stroke();
  } else if (styleId === 'luxe') {
    ctx.strokeStyle = T.accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    roundRect(ctx, rx + 8, ry + 8, rw - 16, rh - 16, Math.max(2, rad - 4));
    ctx.stroke();
  } else if (styleId === 'bauhaus') {
    ctx.fillStyle = T.accent;
    ctx.fillRect(rx, ry + rh - 12, rw * 0.35, 12);
  }
  ctx.restore();
}

export async function renderSlideToCanvas(canvas, slide, index, total, meta = {}) {
  await document.fonts.ready;
  const T = THEMES[meta.themeId] || THEMES.ivory;
  const styleId = meta.visualStyle || 'editorial';
  const isWide = meta.format === '16:9';
  const W = isWide ? 1600 : 1080;
  const H = isWide ? 900 : 1350;
  const M = isWide ? 72 : 56;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  if (slide.kind === 'infographic') {
    drawInfographicPage(ctx, slide, meta, W, H, M, T);
    return;
  }

  ctx.fillStyle = T.bg;
  ctx.fillRect(0, 0, W, H);
  drawVisualStyleDecor(ctx, W, H, M, T, styleId, index);

  ctx.fillStyle = T.ink;
  ctx.font = '700 26px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(meta.author || 'Studio Exécutif', M, 62, W * 0.65);
  if (total > 1) {
    if (styleId === 'neon' || styleId === 'bauhaus') {
      ctx.fillStyle = T.accent;
      roundRect(ctx, W - M - 92, 34, 92, 38, 19); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = '800 21px Inter, sans-serif';
      ctx.fillText(`${index + 1} / ${total}`, W - M - 46, 60);
    } else {
      ctx.textAlign = 'right';
      ctx.fillText(`${index + 1} / ${total}`, W - M, 62);
    }
  }
  ctx.textAlign = 'left';

  if (isWide) {
    if (slide.kind === 'closing') {
      ctx.fillStyle = T.darkBar;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = T.accentLight;
      ctx.font = '700 24px Inter, sans-serif';
      ctx.fillText((meta.author || 'Studio Exécutif').toUpperCase(), M, 84, W - M * 2);
      ctx.fillStyle = T.darkText;
      const ft = fitTitle(ctx, slide.title || 'À vous de jouer.', W - M * 2, 2, 72, 48);
      ft.lines.forEach((l, i) => ctx.fillText(l, M, 340 + i * (ft.size * 1.18)));
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 34px Inter, sans-serif';
      wrapText(ctx, slide.caption || 'Répondez en commentaire.', W - M * 2, 2).forEach((l, i) => ctx.fillText(l, M, 550 + i * 48));
      ctx.fillStyle = T.accentLight;
      ctx.font = '700 26px Inter, sans-serif';
      ctx.fillText(meta.tagline || 'Présentation exécutive', M, H - 64, W - M * 2);
      return;
    }

    const leftW = 680;
    ctx.fillStyle = T.ink;
    const ft = fitTitle(ctx, slide.title || '', leftW, 3, 58, 38);
    ft.lines.forEach((l, i) => ctx.fillText(l, M, 200 + i * (ft.size * 1.15)));
    const titleBottom = 200 + ft.lines.length * (ft.size * 1.15);

    if (slide.caption) {
      ctx.fillStyle = T.muted;
      ctx.font = '600 28px Inter, sans-serif';
      wrapText(ctx, slide.caption, leftW, 4).forEach((l, i) => ctx.fillText(l, M, Math.max(410, titleBottom + 36) + i * 40));
    }

    if (slide.leftCol || slide.rightCol) {
      const [lb, ls] = (slide.leftCol || '').split('|').map(s => s.trim());
      const [rb, rs] = (slide.rightCol || '').split('|').map(s => s.trim());
      ctx.fillStyle = T.accent;
      ctx.font = '800 46px Inter, sans-serif';
      ctx.fillText(lb || '', M, 710, 320);
      ctx.fillText(rb || '', M + 340, 710, 320);
      ctx.fillStyle = T.ink;
      ctx.font = '600 22px Inter, sans-serif';
      if (ls) ctx.fillText(ls, M, 748, 320);
      if (rs) ctx.fillText(rs, M + 340, 748, 320);
    }

    const vx = M + leftW + 48, vy = 110, vw = W - vx - M, vh = H - 170;
    if (slide.kind === 'cycle') drawCycleDiagram(ctx, vx, vy, vw, vh, T);
    else if (slide.kind === 'pillars') drawPillarsGrid(ctx, vx, vy, vw, vh, slide.pillars, T);
    else if (slide.kind === 'timeline') drawTimeline(ctx, vx, vy, vw, vh, slide.pillars, T);
    else if (slide.kind === 'split') drawSplitCompare(ctx, vx, vy, vw, vh, slide, T);
    else if (slide.kind === 'quote') drawQuoteStage(ctx, vx, vy, vw, vh, slide, T);
    else {
      const img = await loadImg(slide.image);
      if (img) drawStyledCoverImage(ctx, img, vx, vy, vw, vh, 24, styleId, T);
      else {
        ctx.fillStyle = T.soft;
        roundRect(ctx, vx, vy, vw, vh, 24); ctx.fill();
        ctx.fillStyle = T.muted;
        ctx.textAlign = 'center';
        ctx.font = '700 26px Inter, sans-serif';
        ctx.fillText(slide.loading ? 'Génération en cours…' : 'Visuel IA gratuit ou photo', vx + vw / 2, vy + vh / 2, vw - 48);
        ctx.textAlign = 'left';
      }
    }
    return;
  }

  // 4:5 LinkedIn Carousel layout
  ctx.fillStyle = T.ink;
  const ft = fitTitle(ctx, slide.title || '', W - M * 2, 2, 72, 44);
  ft.lines.forEach((l, i) => ctx.fillText(l, M, 170 + i * (ft.size * 1.12)));

  const stageY = slide.kind === 'closing' ? 255 : 338;
  const stageH = slide.kind === 'closing' ? 855 : 645;

  if (slide.kind === 'cycle') {
    drawCycleDiagram(ctx, 0, stageY, W, stageH, T);
  } else if (slide.kind === 'pillars') {
    drawPillarsGrid(ctx, 0, stageY, W, stageH, slide.pillars, T);
  } else if (slide.kind === 'timeline') {
    drawTimeline(ctx, 0, stageY, W, stageH, slide.pillars, T);
  } else if (slide.kind === 'split') {
    drawSplitCompare(ctx, 0, stageY, W, stageH, slide, T);
  } else if (slide.kind === 'quote') {
    drawQuoteStage(ctx, 0, stageY, W, stageH, slide, T);
  } else {
    const img = await loadImg(slide.image);
    const padX = slide.kind === 'photo-round' ? M : 0;
    const rad = slide.kind === 'photo-round' ? 28 : 0;
    if (img) drawStyledCoverImage(ctx, img, padX, stageY, W - padX * 2, stageH, rad, styleId, T);
    else {
      ctx.fillStyle = T.soft;
      roundRect(ctx, padX, stageY, W - padX * 2, stageH, rad); ctx.fill();
      ctx.fillStyle = T.muted;
      ctx.textAlign = 'center';
      ctx.font = '700 28px Inter, sans-serif';
      ctx.fillText(slide.loading ? 'Génération du visuel…' : 'Cliquez « ⚡ Image IA gratuite » ou « 🖼 Photothèque »', W / 2, stageY + stageH / 2 - 14, W - 96);
      if (slide.visualMetaphor) {
        ctx.font = '500 22px Inter, sans-serif';
        wrapText(ctx, slide.visualMetaphor, W - 160, 3).forEach((l, k) => ctx.fillText(l, W / 2, stageY + stageH / 2 + 28 + k * 30));
      }
      ctx.textAlign = 'left';
    }
  }

  if (slide.kind === 'closing') {
    const barY = 1110;
    ctx.fillStyle = T.darkBar;
    ctx.fillRect(0, barY, W, H - barY);
    ctx.fillStyle = T.darkText;
    ctx.font = '800 50px Inter, sans-serif';
    ctx.fillText(slide.caption || 'Répondez en commentaire.', M, barY + 104, W - M * 2);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 26px Inter, sans-serif';
    ctx.fillText([meta.author, meta.tagline].filter(Boolean).join(' · '), M, barY + 186, W - M * 2 - 210);
    ctx.fillStyle = T.accentLight;
    ctx.textAlign = 'right';
    ctx.font = '700 28px Inter, sans-serif';
    ctx.fillText('Enregistrez', W - M, barY + 186);
    ctx.textAlign = 'left';
    return;
  }

  const footY = stageY + stageH;
  const hasCols = !!(slide.leftCol || slide.rightCol);

  if (slide.kind === 'metrics' && hasCols) {
    const [lBig, lSub] = (slide.leftCol || '').split('|').map(s => s.trim());
    const [rBig, rSub] = (slide.rightCol || '').split('|').map(s => s.trim());
    ctx.textAlign = 'center';
    ctx.fillStyle = T.accent;
    ctx.font = '800 66px Inter, sans-serif';
    ctx.fillText(lBig || '', W * 0.28, footY + 92, 420);
    ctx.fillText(rBig || '', W * 0.72, footY + 92, 420);
    ctx.fillStyle = T.ink;
    ctx.font = '700 28px Inter, sans-serif';
    ctx.fillText(lSub || '', W * 0.28, footY + 134, 420);
    ctx.fillText(rSub || '', W * 0.72, footY + 134, 420);
    ctx.textAlign = 'left';
    if (slide.caption) {
      ctx.fillStyle = T.ink;
      ctx.font = '700 32px Inter, sans-serif';
      wrapText(ctx, slide.caption, W - M * 2, 2).forEach((l, k) => ctx.fillText(l, M, footY + 218 + k * 42));
    }
  } else if (slide.kind === 'cover') {
    if (hasCols) {
      ctx.textAlign = 'center';
      ctx.fillStyle = T.ink;
      ctx.font = '800 44px Inter, sans-serif';
      ctx.fillText((slide.leftCol || '').split('|')[0].trim(), W * 0.27, footY + 92, 430);
      ctx.fillStyle = T.accent;
      ctx.fillText((slide.rightCol || '').split('|')[0].trim(), W * 0.73, footY + 92, 430);
      ctx.textAlign = 'left';
    } else if (slide.caption) {
      ctx.fillStyle = T.ink;
      ctx.font = '700 36px Inter, sans-serif';
      wrapText(ctx, slide.caption, W - M * 2, 2).forEach((l, k) => ctx.fillText(l, M, footY + 94 + k * 46));
    }
    ctx.fillStyle = T.ink;
    ctx.font = '700 28px Inter, sans-serif';
    ctx.fillText(meta.theme || slide.caption || '', M, H - 64, total > 1 ? W - M * 2 - 200 : W - M * 2);
    if (total > 1) {
      ctx.fillStyle = T.accent;
      ctx.textAlign = 'right';
      ctx.font = '700 30px Inter, sans-serif';
      ctx.fillText('Glissez →', W - M, H - 64);
    }
    ctx.textAlign = 'left';
  } else if (slide.kind !== 'split' && slide.kind !== 'quote') {
    let nextY = footY + 86;
    if (hasCols) {
      const [lH, lS] = (slide.leftCol || '').split('|').map(s => s.trim());
      const [rH, rS] = (slide.rightCol || '').split('|').map(s => s.trim());
      const colW = (W - M * 2 - 32) / 2;
      ctx.fillStyle = T.ink;
      ctx.font = '800 34px Inter, sans-serif';
      ctx.fillText(lH || '', M, nextY, colW);
      ctx.fillText(rH || '', W / 2 + 16, nextY, colW);
      ctx.fillStyle = T.muted;
      ctx.font = '500 26px Inter, sans-serif';
      if (lS) ctx.fillText(lS, M, nextY + 38, colW);
      if (rS) ctx.fillText(rS, W / 2 + 16, nextY + 38, colW);
      nextY += 108;
    }
    if (slide.caption) {
      ctx.fillStyle = T.ink;
      ctx.font = '700 36px Inter, sans-serif';
      wrapText(ctx, slide.caption, W - M * 2, 3).forEach((l, k) => ctx.fillText(l, M, nextY + k * 48));
    }
  } else if (slide.caption) {
    ctx.fillStyle = T.ink;
    ctx.font = '700 34px Inter, sans-serif';
    wrapText(ctx, slide.caption, W - M * 2, 2).forEach((l, k) => ctx.fillText(l, M, footY + 96 + k * 44));
  }
}
