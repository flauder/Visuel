/* High-fidelity Canvas 2D renderer for Studio Exécutif PWA.
 * Supports 4:5 (1080x1350 LinkedIn / Infographic) and 16:9 (1600x900 Presentation).
 */

export const PALETTE = {
  ivory: '#FAF7F2',
  navy: '#0A1130',
  blue: '#155EEF',
  blueLight: '#60A5FA',
  muted: '#5B647A',
  soft: '#F1ECE2',
  pastels: ['#FFF4EC', '#EEF9F4', '#EFF6FF', '#F5F0FF']
};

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

function fitTitle(ctx, text, maxW, maxLines, startSize, minSize = 40) {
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

function drawCoverImage(ctx, img, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

function drawCycleDiagram(ctx, x, y, w, h) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x, y, w, h);
  const cx = x + w / 2, cy = y + h * 0.43;
  const r = Math.min(w, h) * 0.17;
  ctx.fillStyle = PALETTE.navy;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.round(r * 0.28)}px Inter, sans-serif`;
  ctx.fillText('Objectif', cx, cy - 4);
  ctx.font = `500 ${Math.round(r * 0.21)}px Inter, sans-serif`;
  ctx.fillText('de la mission', cx, cy + r * 0.25);

  ctx.fillStyle = PALETTE.navy;
  ctx.font = `800 ${Math.round(r * 0.30)}px Inter, sans-serif`;
  ctx.fillText('Planifier', cx, cy - r - r * 0.72);
  ctx.fillText('Agir', cx + r + r * 1.25, cy + 8);
  ctx.fillText('Vérifier', cx, cy + r + r * 0.85);
  ctx.fillText('Corriger', cx - r - r * 1.25, cy + 8);

  ctx.strokeStyle = PALETTE.blue;
  ctx.lineWidth = Math.max(5, r * 0.07);
  ctx.lineCap = 'round';
  const ar = r * 1.5;
  [[-1.1, -0.35], [0.35, 1.1], [2.0, 2.75], [3.5, 4.25]].forEach(([a1, a2]) => {
    ctx.beginPath(); ctx.arc(cx, cy, ar, a1, a2); ctx.stroke();
  });

  const pw = Math.min(w * 0.62, 620), ph = Math.min(72, h * 0.12);
  const px = cx - pw / 2, py = y + h - ph - 24;
  ctx.fillStyle = PALETTE.navy;
  roundRect(ctx, px, py, pw, ph, ph / 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${Math.round(ph * 0.42)}px Inter, sans-serif`;
  ctx.fillText('Terminé : à vous de valider', cx, py + ph * 0.65, pw - 36);
  ctx.textAlign = 'left';
}

function drawPillarsGrid(ctx, x, y, w, h, pillars) {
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
    ctx.fillStyle = PALETTE.pastels[i % 4];
    roundRect(ctx, cx, cy, cw, ch, 24); ctx.fill();
    ctx.fillStyle = PALETTE.navy;
    ctx.beginPath(); ctx.arc(cx + 38, cy + 40, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 22px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), cx + 38, cy + 48);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.navy;
    ctx.font = '800 28px Inter, sans-serif';
    const hl = wrapText(ctx, head || '', cw - 48, 2);
    hl.forEach((l, k) => ctx.fillText(l, cx + 24, cy + 104 + k * 34));
    if (desc) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '500 22px Inter, sans-serif';
      const dl = wrapText(ctx, desc, cw - 48, 3);
      dl.forEach((l, k) => ctx.fillText(l, cx + 24, cy + 150 + (hl.length - 1) * 34 + k * 28));
    }
  });
}

function drawInfographicPage(ctx, slide, meta, W, H, M) {
  const isWide = W > H;
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 20px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText((meta.theme || 'GUIDE PRATIQUE 2026').toUpperCase(), M, 52, W * 0.55);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.navy;
  ctx.fillText(meta.author || 'Studio Exécutif', W - M, 52, W * 0.35);
  ctx.textAlign = 'left';

  ctx.fillStyle = PALETTE.navy;
  const ft = fitTitle(ctx, slide.title || '', W - M * 2, 2, isWide ? 48 : 58, 36);
  ft.lines.forEach((l, i) => ctx.fillText(l, M, (isWide ? 112 : 124) + i * (ft.size * 1.12)));

  const cols = (Array.isArray(slide.columns) && slide.columns.length >= 2 ? slide.columns : [
    { name: 'Pilier 1', tag: 'L’expert', items: ['Structurer vos projets', 'Exécution précise', 'Qualité éditoriale'], ideal: 'Idéal pour : projets exigeants.' },
    { name: 'Pilier 2', tag: 'Le polyvalent', items: ['Créer au quotidien', 'Synthèse rapide', 'Prise en main simple'], ideal: 'Idéal pour : usages variés.' },
    { name: 'Pilier 3', tag: 'L’intégré', items: ['Relié à vos outils', 'Données centralisées', 'Travail en équipe'], ideal: 'Idéal pour : équipes connectées.' },
    { name: 'Pilier 4', tag: 'Le maîtrisé', items: ['Confidentialité forte', 'Règles sur mesure', 'Contrôle humain'], ideal: 'Idéal pour : enjeux sensibles.' }
  ]).slice(0, 4);

  const pills = ['#FDE6D4', '#D5F0E3', '#DBEAFE', '#E9D5FF'];
  const accents = ['#C2410C', '#15803D', '#155EEF', '#6D28D9'];
  const gap = 16, cw = (W - M * 2 - gap * (cols.length - 1)) / cols.length;
  const cy = isWide ? 212 : 272;
  const ch = isWide ? 470 : 685;

  cols.forEach((c, i) => {
    const x = M + i * (cw + gap);
    ctx.fillStyle = PALETTE.pastels[i % 4];
    roundRect(ctx, x, cy, cw, ch, 20); ctx.fill();
    ctx.fillStyle = PALETTE.navy;
    ctx.font = `800 ${isWide ? 22 : 24}px Inter, sans-serif`;
    wrapText(ctx, c.name || `Option ${i + 1}`, cw - 28, 2).forEach((l, k) => ctx.fillText(l, x + 16, cy + 36 + k * 26));

    const pillY = cy + (isWide ? 74 : 86);
    ctx.fillStyle = pills[i % 4];
    roundRect(ctx, x + 12, pillY, cw - 24, 34, 10); ctx.fill();
    ctx.fillStyle = accents[i % 4];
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
      ctx.fillStyle = PALETTE.navy;
      ctx.font = `600 ${itemSize}px Inter, sans-serif`;
      const il = wrapText(ctx, item, cw - 42, isWide ? 2 : 3);
      il.forEach((l, k) => ctx.fillText(l, x + 34, iy + k * itemLH));
      iy += il.length * itemLH + (isWide ? 12 : 18);
    });

    ctx.fillStyle = pills[i % 4];
    roundRect(ctx, x + 12, idealY, cw - 24, idealH, 12); ctx.fill();
    ctx.fillStyle = PALETTE.navy;
    ctx.font = `600 ${isWide ? 14 : 15}px Inter, sans-serif`;
    wrapText(ctx, c.ideal || '', cw - 40, isWide ? 3 : 3).forEach((l, k) => ctx.fillText(l, x + 20, idealY + 26 + k * 20));
  });

  const by = cy + ch + 20;
  const bh = isWide ? 148 : 210;
  const leftW = Math.round((W - M * 2) * 0.60);
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, M, by, leftW, bh, 20); ctx.fill();
  ctx.fillStyle = PALETTE.navy;
  ctx.font = '800 22px Inter, sans-serif';
  ctx.fillText('L’essentiel à retenir', M + 24, by + 42);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 20px Inter, sans-serif';
  wrapText(ctx, slide.caption || 'Comparez chaque option selon vos usages réels.', leftW - 48, 3).forEach((l, k) => ctx.fillText(l, M + 24, by + 78 + k * 28));

  ctx.fillStyle = PALETTE.navy;
  roundRect(ctx, M + leftW + 18, by, W - M * 2 - leftW - 18, bh, 20); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 20px Inter, sans-serif';
  wrapText(ctx, '« ' + (slide.quote || 'La bonne approche est celle qui sert votre réalité.') + ' »', W - M * 2 - leftW - 60, 4).forEach((l, k) => ctx.fillText(l, M + leftW + 40, by + 48 + k * 28));

  if (!isWide) {
    ctx.fillStyle = '#FDE6D4';
    roundRect(ctx, M, H - 104, W - M * 2, 68, 34); ctx.fill();
    ctx.fillStyle = PALETTE.navy;
    ctx.font = '700 22px Inter, sans-serif';
    ctx.textAlign = 'center';
    const ctaText = [meta.author, meta.tagline].filter(Boolean).join(' · ') || 'Enregistrez ce guide pour vos projets';
    ctx.fillText(ctaText, W / 2, H - 62, W - M * 2 - 48);
    ctx.textAlign = 'left';
  }
}

export async function renderSlideToCanvas(canvas, slide, index, total, meta = {}) {
  await document.fonts.ready;
  const isWide = meta.format === '16:9';
  const W = isWide ? 1600 : 1080;
  const H = isWide ? 900 : 1350;
  const M = isWide ? 72 : 56;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  if (slide.kind === 'infographic') {
    drawInfographicPage(ctx, slide, meta, W, H, M);
    return;
  }

  ctx.fillStyle = PALETTE.ivory;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = PALETTE.navy;
  ctx.font = '700 26px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(meta.author || 'Studio Exécutif', M, 62, W * 0.65);
  if (total > 1) {
    ctx.textAlign = 'right';
    ctx.fillText(`${index + 1} / ${total}`, W - M, 62);
  }
  ctx.textAlign = 'left';

  if (isWide) {
    if (slide.kind === 'closing') {
      ctx.fillStyle = PALETTE.navy;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = PALETTE.blueLight;
      ctx.font = '700 24px Inter, sans-serif';
      ctx.fillText((meta.author || 'Studio Exécutif').toUpperCase(), M, 84, W - M * 2);
      ctx.fillStyle = '#FFFFFF';
      const ft = fitTitle(ctx, slide.title || 'À vous de jouer.', W - M * 2, 2, 72, 48);
      ft.lines.forEach((l, i) => ctx.fillText(l, M, 340 + i * (ft.size * 1.18)));
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 34px Inter, sans-serif';
      wrapText(ctx, slide.caption || 'Répondez en commentaire.', W - M * 2, 2).forEach((l, i) => ctx.fillText(l, M, 550 + i * 48));
      ctx.fillStyle = PALETTE.blueLight;
      ctx.font = '700 26px Inter, sans-serif';
      ctx.fillText(meta.tagline || 'Présentation exécutive', M, H - 64, W - M * 2);
      return;
    }

    const leftW = 680;
    ctx.fillStyle = PALETTE.navy;
    const ft = fitTitle(ctx, slide.title || '', leftW, 3, 58, 38);
    ft.lines.forEach((l, i) => ctx.fillText(l, M, 200 + i * (ft.size * 1.15)));
    const titleBottom = 200 + ft.lines.length * (ft.size * 1.15);

    if (slide.caption) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '600 28px Inter, sans-serif';
      wrapText(ctx, slide.caption, leftW, 4).forEach((l, i) => ctx.fillText(l, M, Math.max(410, titleBottom + 36) + i * 40));
    }

    if (slide.leftCol || slide.rightCol) {
      const [lb, ls] = (slide.leftCol || '').split('|').map(s => s.trim());
      const [rb, rs] = (slide.rightCol || '').split('|').map(s => s.trim());
      ctx.fillStyle = PALETTE.blue;
      ctx.font = '800 46px Inter, sans-serif';
      ctx.fillText(lb || '', M, 710, 320);
      ctx.fillText(rb || '', M + 340, 710, 320);
      ctx.fillStyle = PALETTE.navy;
      ctx.font = '600 22px Inter, sans-serif';
      if (ls) ctx.fillText(ls, M, 748, 320);
      if (rs) ctx.fillText(rs, M + 340, 748, 320);
    }

    const vx = M + leftW + 48, vy = 110, vw = W - vx - M, vh = H - 170;
    if (slide.kind === 'cycle') drawCycleDiagram(ctx, vx, vy, vw, vh);
    else if (slide.kind === 'pillars') drawPillarsGrid(ctx, vx, vy, vw, vh, slide.pillars);
    else {
      const img = await loadImg(slide.image);
      if (img) drawCoverImage(ctx, img, vx, vy, vw, vh);
      else {
        ctx.fillStyle = PALETTE.soft;
        roundRect(ctx, vx, vy, vw, vh, 24); ctx.fill();
        ctx.fillStyle = PALETTE.muted;
        ctx.textAlign = 'center';
        ctx.font = '700 26px Inter, sans-serif';
        ctx.fillText(slide.loading ? 'Génération Gemini…' : 'Visuel prêt à générer', vx + vw / 2, vy + vh / 2, vw - 48);
        ctx.textAlign = 'left';
      }
    }
    return;
  }

  // 4:5 LinkedIn Carousel layout
  ctx.fillStyle = PALETTE.navy;
  const ft = fitTitle(ctx, slide.title || '', W - M * 2, 2, 72, 44);
  ft.lines.forEach((l, i) => ctx.fillText(l, M, 170 + i * (ft.size * 1.12)));

  const stageY = slide.kind === 'closing' ? 255 : 338;
  const stageH = slide.kind === 'closing' ? 855 : 645;

  if (slide.kind === 'cycle') {
    drawCycleDiagram(ctx, 0, stageY, W, stageH);
  } else if (slide.kind === 'pillars') {
    drawPillarsGrid(ctx, 0, stageY, W, stageH, slide.pillars);
  } else {
    const img = await loadImg(slide.image);
    if (img) drawCoverImage(ctx, img, 0, stageY, W, stageH);
    else {
      ctx.fillStyle = PALETTE.soft;
      ctx.fillRect(0, stageY, W, stageH);
      ctx.fillStyle = PALETTE.muted;
      ctx.textAlign = 'center';
      ctx.font = '700 28px Inter, sans-serif';
      ctx.fillText(slide.loading ? 'Génération de l’image avec Gemini…' : 'Visuel prêt à générer ou importer', W / 2, stageY + stageH / 2 - 14, W - 96);
      if (slide.visualMetaphor) {
        ctx.font = '500 22px Inter, sans-serif';
        wrapText(ctx, slide.visualMetaphor, W - 160, 3).forEach((l, k) => ctx.fillText(l, W / 2, stageY + stageH / 2 + 28 + k * 30));
      }
      ctx.textAlign = 'left';
    }
  }

  if (slide.kind === 'closing') {
    const barY = 1110;
    ctx.fillStyle = PALETTE.navy;
    ctx.fillRect(0, barY, W, H - barY);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 50px Inter, sans-serif';
    ctx.fillText(slide.caption || 'Répondez en commentaire.', M, barY + 104, W - M * 2);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 26px Inter, sans-serif';
    ctx.fillText([meta.author, meta.tagline].filter(Boolean).join(' · '), M, barY + 186, W - M * 2 - 210);
    ctx.fillStyle = PALETTE.blueLight;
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
    ctx.fillStyle = PALETTE.blue;
    ctx.font = '800 66px Inter, sans-serif';
    ctx.fillText(lBig || '', W * 0.28, footY + 92, 420);
    ctx.fillText(rBig || '', W * 0.72, footY + 92, 420);
    ctx.fillStyle = PALETTE.navy;
    ctx.font = '700 28px Inter, sans-serif';
    ctx.fillText(lSub || '', W * 0.28, footY + 134, 420);
    ctx.fillText(rSub || '', W * 0.72, footY + 134, 420);
    ctx.textAlign = 'left';
    if (slide.caption) {
      ctx.fillStyle = PALETTE.navy;
      ctx.font = '700 32px Inter, sans-serif';
      wrapText(ctx, slide.caption, W - M * 2, 2).forEach((l, k) => ctx.fillText(l, M, footY + 218 + k * 42));
    }
  } else if (slide.kind === 'cover') {
    if (hasCols) {
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.navy;
      ctx.font = '800 44px Inter, sans-serif';
      ctx.fillText((slide.leftCol || '').split('|')[0].trim(), W * 0.27, footY + 92, 430);
      ctx.fillStyle = PALETTE.blue;
      ctx.fillText((slide.rightCol || '').split('|')[0].trim(), W * 0.73, footY + 92, 430);
      ctx.textAlign = 'left';
    } else if (slide.caption) {
      ctx.fillStyle = PALETTE.navy;
      ctx.font = '700 36px Inter, sans-serif';
      wrapText(ctx, slide.caption, W - M * 2, 2).forEach((l, k) => ctx.fillText(l, M, footY + 94 + k * 46));
    }
    ctx.fillStyle = PALETTE.navy;
    ctx.font = '700 28px Inter, sans-serif';
    ctx.fillText(meta.theme || slide.caption || '', M, H - 64, total > 1 ? W - M * 2 - 200 : W - M * 2);
    if (total > 1) {
      ctx.fillStyle = PALETTE.blue;
      ctx.textAlign = 'right';
      ctx.font = '700 30px Inter, sans-serif';
      ctx.fillText('Glissez →', W - M, H - 64);
    }
    ctx.textAlign = 'left';
  } else {
    let nextY = footY + 86;
    if (hasCols) {
      const [lH, lS] = (slide.leftCol || '').split('|').map(s => s.trim());
      const [rH, rS] = (slide.rightCol || '').split('|').map(s => s.trim());
      const colW = (W - M * 2 - 32) / 2;
      ctx.fillStyle = PALETTE.navy;
      ctx.font = '800 34px Inter, sans-serif';
      ctx.fillText(lH || '', M, nextY, colW);
      ctx.fillText(rH || '', W / 2 + 16, nextY, colW);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '500 26px Inter, sans-serif';
      if (lS) ctx.fillText(lS, M, nextY + 38, colW);
      if (rS) ctx.fillText(rS, W / 2 + 16, nextY + 38, colW);
      nextY += 108;
    }
    if (slide.caption) {
      ctx.fillStyle = PALETTE.navy;
      ctx.font = '700 36px Inter, sans-serif';
      wrapText(ctx, slide.caption, W - M * 2, 3).forEach((l, k) => ctx.fillText(l, M, nextY + k * 48));
    }
  }
}
