import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBrief } from '../app/engine/brief.js';
import { generateLocalStoryboard } from '../app/gemini.js';

const PARA = "Rappeler les leads plus vite. Aujourd'hui nos conseillers rappellent un lead en 4 h en moyenne, demain en 15 min. Le client compare trois concessions le même jour. Trois leviers : une alerte immédiate, un script court, un suivi quotidien. Objectif : plus de rendez-vous en atelier.";

test('brief en un seul paragraphe : une idée par phrase', () => {
  const lines = parseBrief(PARA).contentLines;
  assert.equal(lines.length, 5);
  assert.equal(lines[0], 'Rappeler les leads plus vite.');
});

test('brief en un seul paragraphe : titres complets et tous différents', () => {
  const sb = generateLocalStoryboard({ idea: PARA, pageCount: 'auto' });
  const titles = sb.slides.map(s => s.title);
  assert.ok(sb.slides.length >= 5, `seulement ${sb.slides.length} slides`);
  assert.equal(new Set(titles).size, titles.length, `doublons : ${titles.join(' / ')}`);
  for (const t of titles) assert.ok(!/\S…$/.test(t) || t.length <= 81);
});

test('brief structuré en lignes : inchangé', () => {
  assert.deepEqual(parseBrief('Titre\nIdée un\nIdée deux').contentLines, ['Titre', 'Idée un', 'Idée deux']);
});
