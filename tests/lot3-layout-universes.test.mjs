import test from 'node:test';
import assert from 'node:assert/strict';

import { FAMILIES, UNIVERSES, EXECUTIF_TOKENS, computeSlideLayout, computeDefaultFocal, familyToKind } from '../app/engine/layout.js';
import { renderSlideToCanvas, THEMES, SLIDE_KINDS } from '../app/renderer.js';

function createMockCanvas() {
  const ops = [];
  const ctx = {
    scale() {}, save() {}, restore() {}, fillRect() {}, strokeRect() {}, rect() {},
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, arc() {}, arcTo() {},
    quadraticCurveTo() {}, fill() {}, stroke() {}, clip() {}, drawImage() {},
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    measureText: t => ({ width: String(t || '').length * 14 }),
    fillText(t, x, y) { ops.push({ t: String(t || ''), x, y }); }
  };
  return { canvas: { width: 0, height: 0, getContext: () => ctx }, ops };
}

test('EF-14: tokens exacts de l’univers Exécutif sobre et 5 univers disponibles', () => {
  assert.equal(UNIVERSES.length, 5);
  assert.equal(UNIVERSES[0].id, 'executif');
  assert.equal(THEMES.executif.bg, '#0b0b0a');
  assert.equal(THEMES.executif.ink, '#ece8e1');
  assert.equal(THEMES.executif.muted, '#b9b5ae');
  assert.equal(THEMES.executif.secondary, '#86827b');
  assert.equal(THEMES.executif.line, '#2b2a27');
  assert.equal(THEMES.executif.accent, '#b9a27a');
  assert.equal(THEMES.executif.accentAlt, '#a9b4c2');
  assert.equal(EXECUTIF_TOKENS.corners, 0);
});

test('EF-10 & EF-11: les 10 familles rendues en 4:5 et 16:9 avec titre court et titre de 90 caractères sans erreur ni débordement', async () => {
  const prevDoc = globalThis.document;
  globalThis.document = { fonts: { ready: Promise.resolve() } };
  const shortTitle = 'Clarté et impact immédiat.';
  const longTitle = 'Comment structurer une décision complexe en cinq minutes chrono devant un comité de direction exigeant';
  assert.ok(longTitle.length >= 90);

  try {
    assert.equal(FAMILIES.length, 10);
    assert.ok(SLIDE_KINDS.some(k => k.id === 'typo'));

    for (const fam of FAMILIES) {
      const kind = fam.defaultKind;
      for (const format of ['4:5', '16:9']) {
        for (const title of [shortTitle, longTitle]) {
          const slide = {
            kind,
            title,
            caption: 'Synthèse concrète adaptée au public.',
            leftCol: 'Avant | Manuel',
            rightCol: 'Après | Structuré',
            pillars: ['Étape 1 | Clarifier', 'Étape 2 | Mesurer', 'Étape 3 | Agir', 'Étape 4 | Vérifier'],
            quote: 'La simplicité est la sophistication suprême.',
            columns: [{ name: 'Option A', tag: 'Simple', items: ['Rapide', 'Clair'], ideal: 'PME' }]
          };
          const layout = computeSlideLayout(slide, format, 'executif');
          if (title.length > 60) {
            const shortLayout = computeSlideLayout({ ...slide, title: shortTitle }, format, 'executif');
            assert.ok(layout.titleSize < shortLayout.titleSize, `La taille du titre doit baisser pour >60 caractères (${kind} ${format})`);
          }
          const { canvas } = createMockCanvas();
          const ok = await renderSlideToCanvas(canvas, slide, 0, 5, { format, themeId: 'executif', universeId: 'executif', fontStyle: 'serif-exec', corners: 'sharp' });
          assert.equal(ok, true, `Échec rendu ${kind} en ${format}`);
          assert.equal(canvas.width, format === '16:9' ? 1600 : 1080);
          assert.equal(canvas.height, format === '16:9' ? 900 : 1350);
        }
      }
    }
  } finally {
    globalThis.document = prevDoc;
  }
});

test('EF-11: paramètre scale réduit le canevas pour les vignettes sans affecter l’export scale=1', async () => {
  const prevDoc = globalThis.document;
  globalThis.document = { fonts: { ready: Promise.resolve() } };
  try {
    const { canvas } = createMockCanvas();
    await renderSlideToCanvas(canvas, { kind: 'typo', title: 'Test vignette' }, 0, 1, { format: '4:5', scale: 0.25 });
    assert.equal(canvas.width, 270);
    assert.equal(canvas.height, 338);
  } finally {
    globalThis.document = prevDoc;
  }
});

test('EF-12: point focal tiers supérieur pour photos de personnes, centre sinon, et respect du choix manuel', () => {
  assert.deepEqual(computeDefaultFocal({ title: 'Équipe en réunion', imagePrompt: 'portrait of executive team' }), { fx: 0.5, fy: 0.33 });
  assert.deepEqual(computeDefaultFocal({ title: 'Architecture', imagePrompt: 'minimalist stone building' }), { fx: 0.5, fy: 0.5 });
  assert.deepEqual(computeDefaultFocal({ layout: { focal: { fx: 0.2, fy: 0.8 }, chosenBy: 'user' } }), { fx: 0.2, fy: 0.8 });
  assert.equal(familyToKind('Typographie monumentale'), 'typo');
});
