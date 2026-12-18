/* Studio Exécutif PWA — Main controller (Mobile + PC, 3 free Voice Modes, Gemini DA + Local Fallback). */

import { isVoiceSupported, createDictation, speak, stopSpeaking, detectVoiceCommand } from './voice.js';
import { getGeminiKey, setGeminiKey, analyzeWithDA, generateImageWithGemini, generateFreeImagePollinations, searchFreePhotosMulti, urlToSafeDataUrl, STYLE_PROMPTS } from './gemini.js';
import { renderSlideToCanvas, clearImgCache, THEMES, VISUAL_STYLES, FONT_STYLES, BG_TEXTURES, CORNER_STYLES, SLIDE_KINDS, getDefaultChartData } from './renderer.js';
import { analyzePitch } from './coach.js';
import { exportPdf, exportPptx, exportPng, exportJson } from './exports.js';
import { saveProjectState, loadProjectState, compressImageDataUrl } from './storage.js';

const CHART_KINDS = ['radar', 'bar', 'line', 'donut'];
const LIST_KINDS = ['pillars', 'timeline'];
const QUOTE_KINDS = ['quote', 'infographic'];
const NON_IMAGE_KINDS = ['cycle', 'pillars', 'timeline', 'split', 'quote', 'infographic', ...CHART_KINDS];
const VALID_KINDS = new Set(SLIDE_KINDS.map(k => k.id));
const $ = id => document.getElementById(id);
const escapeHtml = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

const state = {
  step: 1,
  idea: '',
  audience: 'Dirigeants et décideurs',
  format: '4:5',
  pageCount: 'auto',
  imageStyle: 'photoreal',
  themeId: 'ivory',
  visualStyle: 'editorial',
  fontStyle: 'modern',
  bgTexture: 'solid',
  corners: 'balanced',
  titleAlign: 'left',
  imagePreset: 'photo',
  author: '',
  tagline: 'IA et transformation',
  theme: '',
  voiceReadout: true,
  diagnostic: null,
  slides: [],
  active: 0,
  generating: false,
  exporting: false,
  stopRequested: false
};

function clampActive() {
  if (!state.slides.length) { state.active = 0; return; }
  if (state.active >= state.slides.length) state.active = state.slides.length - 1;
  if (state.active < 0) state.active = 0;
}

function hasAnySlideImage() {
  return state.slides.some(s => typeof s?.image === 'string' && s.image.length > 0);
}

function confirmOverwriteIfImages(actionLabel = 'remplacer le projet actuel') {
  if (!hasAnySlideImage()) return true;
  return window.confirm(`Certaines slides contiennent déjà des images. Voulez-vous vraiment ${actionLabel} ?`);
}

function hidePhotoPicker() {
  $('ov-grid')?.classList.add('hidden');
  $('ov-msg')?.classList.add('hidden');
}

function updateKindBadge(kind) {
  const badge = $('active-kind-badge');
  if (!badge) return;
  badge.textContent = SLIDE_KINDS.find(k => k.id === kind)?.label || kind;
}

const meta = () => ({
  format: state.format,
  author: state.author,
  theme: state.theme,
  tagline: state.tagline,
  themeId: state.themeId,
  visualStyle: state.visualStyle,
  fontStyle: state.fontStyle,
  bgTexture: state.bgTexture,
  corners: state.corners,
  titleAlign: state.titleAlign
});

function setStatus(id, msg, type = '') {
  const el = $(id);
  if (!el) return;
  if (!msg) { el.classList.add('hidden'); el.textContent = ''; return; }
  el.textContent = msg;
  el.className = 'status-banner' + (type ? ' ' + type : '');
}

function updateKeyBadge() {
  const ok = !!getGeminiKey();
  $('key-dot').classList.toggle('ok', ok);
  $('key-label').textContent = ok ? 'Gemini prêt' : 'Clé Gemini';
}

function updateVoiceToggle() {
  const b = $('btn-voice-out');
  b.setAttribute('aria-pressed', String(state.voiceReadout));
  b.textContent = state.voiceReadout ? '🔊 Voix DA' : '🔇 Muet';
}

function syncThemePills() {
  if (!THEMES[state.themeId]) state.themeId = 'ivory';
  $('theme-pills')?.querySelectorAll('.theme-btn').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.theme === state.themeId));
  });
}

function syncVStylePills() {
  if (!VISUAL_STYLES.some(v => v.id === state.visualStyle)) state.visualStyle = 'editorial';
  $('vstyle-pills')?.querySelectorAll('.shape-pill').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.vstyle === state.visualStyle));
  });
}

const DESIGN_VERSIONS = {
  A: { label: 'Version A · Exécutif clair',  themeId: 'ivory',      visualStyle: 'editorial', fontStyle: 'modern',    bgTexture: 'solid',    corners: 'balanced', titleAlign: 'left' },
  B: { label: 'Version B · Impact sombre',   themeId: 'night',      visualStyle: 'neon',      fontStyle: 'impact',    bgTexture: 'halo',     corners: 'round',    titleAlign: 'left' },
  C: { label: 'Version C · Magazine luxe',   themeId: 'terracotta', visualStyle: 'magazine',  fontStyle: 'editorial', bgTexture: 'grid',     corners: 'sharp',    titleAlign: 'left' }
};

function syncVersionCards() {
  $('version-cards')?.querySelectorAll('.ver-card').forEach(b => {
    const v = DESIGN_VERSIONS[b.dataset.ver];
    const match = v && v.themeId === state.themeId && v.visualStyle === state.visualStyle && v.fontStyle === state.fontStyle;
    b.setAttribute('aria-pressed', String(!!match));
  });
}

function renderMissingBox(s) {
  const box = $('missing-box');
  const title = $('missing-title');
  const actions = $('missing-actions');
  if (!box || !actions || !s) return;
  const missing = [];
  if (!s.image && !NON_IMAGE_KINDS.includes(s.kind)) {
    missing.push({ act: 'add-photo', label: '+ Choisir une photo' });
    missing.push({ act: 'to-radar', label: '+ Mettre un Radar' });
    missing.push({ act: 'to-bar', label: '+ Mettre un Graphique' });
  }
  if (!(s.caption || '').trim()) {
    missing.push({ act: 'add-caption', label: '+ Ajouter une conclusion' });
  }
  if (!(s.leftCol || '').trim() && !(s.rightCol || '').trim() && !['closing', 'infographic', 'quote', 'pillars'].includes(s.kind)) {
    missing.push({ act: 'add-kpis', label: '+ Ajouter 2 chiffres clés' });
  }
  if (missing.length) {
    box.classList.remove('complete');
    title.textContent = `💡 ${missing.length} élément${missing.length > 1 ? 's' : ''} à ajouter sur cette slide :`;
    actions.innerHTML = missing.map(m => `<button type="button" class="shape-pill" data-missing="${m.act}">${escapeHtml(m.label)}</button>`).join('');
  } else {
    box.classList.add('complete');
    title.textContent = '✓ Cette slide est complète — vous pouvez encore ajouter :';
    actions.innerHTML = `
      <button type="button" class="shape-pill" data-missing="add-photo">🔄 Changer la photo</button>
      <button type="button" class="shape-pill" data-missing="to-radar">🕸 Passer en Radar</button>
      <button type="button" class="shape-pill" data-missing="to-bar">📊 Passer en Barres</button>
    `;
  }
}

function syncDesignPills() {
  $('font-pills')?.querySelectorAll('.shape-pill').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.font === state.fontStyle)));
  $('texture-pills')?.querySelectorAll('.shape-pill').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.texture === state.bgTexture)));
  $('corner-pills')?.querySelectorAll('.shape-pill').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.corner === state.corners)));
  $('align-pills')?.querySelectorAll('.shape-pill').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.align === state.titleAlign)));
  syncVersionCards();
}

function syncPresetPills() {
  $('preset-pills')?.querySelectorAll('.shape-pill').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.preset === state.imagePreset));
  });
}

function syncShapePills(kind) {
  $('shape-pills')?.querySelectorAll('.shape-pill').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
  });
}

function syncControlsFromState() {
  $('idea-input').value = state.idea || '';
  $('author-input').value = state.author || '';
  $('pages-select').value = String(state.pageCount || 'auto');
  const syncGroup = (id, val) => {
    $(id).querySelectorAll('.pill').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === val)));
  };
  syncGroup('pills-format', state.format);
  syncGroup('pills-audience', state.audience);
  syncGroup('pills-style', state.imageStyle);
  syncThemePills();
  syncVStylePills();
  syncDesignPills();
  syncPresetPills();
  updateVoiceToggle();
}

let saveTimer = null;
function setSaveIndicator(text, isWarn = false) {
  const el = $('save-indicator');
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('warn', isWarn);
}

function saveLocal(immediate = false) {
  const write = async () => {
    const snap = { ...state, generating: false, exporting: false, stopRequested: false };
    const res = await saveProjectState(snap);
    if (!res.ok) {
      setSaveIndicator('⚠ Sauvegarde locale indisponible', true);
    } else if (res.stripped) {
      setSaveIndicator('⚠ Projet sauvé sans les images (stockage saturé)', true);
    } else {
      setSaveIndicator('✓ Sauvegardé localement', false);
    }
  };
  clearTimeout(saveTimer);
  if (immediate) write();
  else saveTimer = setTimeout(write, 400);
}

/* ---------- Voice Coordination (zero TTS/mic conflict) ---------- */
let coachTimer = null;
let coachStart = 0;
let coachTranscript = '';
let lastCmdAt = 0;

function stopAllVoice(except = null) {
  stopSpeaking();
  if (except !== 'brief') briefDictation.stop();
  if (except !== 'refine') refineDictation.stop();
  if (except !== 'coach') {
    coachDictation.stop();
    clearInterval(coachTimer);
    coachTimer = null;
  }
}

const briefDictation = createDictation({
  onState: listening => {
    $('btn-mic-brief').classList.toggle('listening', listening);
    $('btn-mic-brief').setAttribute('aria-pressed', String(listening));
    $('mic-brief-title').textContent = listening ? 'Écoute en cours… touchez pour arrêter' : 'Dicter votre brief à la voix';
    $('mic-brief-sub').textContent = listening ? 'Parlez naturellement, vos idées s’écrivent en direct.' : (isVoiceSupported() ? 'Gratuit · 100 % navigateur (Mobile & PC)' : 'Dictée non supportée par ce navigateur — saisissez au clavier.');
  },
  onTranscript: combined => {
    $('idea-input').value = combined;
    state.idea = combined;
  },
  onError: msg => setStatus('stage1-status', msg, 'err')
});

const refineDictation = createDictation({
  continuous: false,
  onState: listening => {
    $('btn-mic-refine').classList.toggle('listening', listening);
    $('btn-mic-refine').textContent = listening ? '⏹ Stop' : '🎙 Parler au DA';
  },
  onTranscript: (_combined, spoken) => {
    $('da-refine-input').value = spoken;
  },
  onError: msg => setStatus('stage1-status', msg, 'err')
});

function resetCoachForSlide() {
  coachDictation?.resetSegment();
  coachTranscript = '';
  coachStart = coachDictation.isActive() ? Date.now() : 0;
  $('coach-transcript').textContent = coachDictation.isActive()
    ? 'Je vous écoute… présentez cette slide à voix haute.'
    : 'Appuyez sur « Démarrer la répétition vocale » et présentez cette page.';
}

const coachDictation = createDictation({
  continuous: true,
  onState: listening => {
    $('btn-coach-rec').classList.toggle('listening', listening);
    $('btn-coach-rec').textContent = listening ? '⏹ Terminer l’essai' : '🎙 Démarrer la répétition vocale';
    if (!listening && coachTimer) {
      clearInterval(coachTimer);
      coachTimer = null;
      updateCoachMetrics();
    }
  },
  onTranscript: (_combined, spoken, isFinal) => {
    coachTranscript = spoken;
    $('coach-transcript').textContent = spoken || 'En attente de votre voix…';
    if (isFinal && Date.now() - lastCmdAt > 1500) {
      const cmd = detectVoiceCommand(spoken.split(/\s+/).slice(-3).join(' '));
      if (cmd === 'next' && state.active < state.slides.length - 1) {
        lastCmdAt = Date.now(); state.active++; resetCoachForSlide(); renderCoachView();
      } else if (cmd === 'prev' && state.active > 0) {
        lastCmdAt = Date.now(); state.active--; resetCoachForSlide(); renderCoachView();
      }
    }
    updateCoachMetrics();
  },
  onError: msg => setStatus('coach-status', msg, 'err')
});

function updateCoachMetrics() {
  const elapsed = coachStart ? (Date.now() - coachStart) / 1000 : 0;
  const res = analyzePitch(coachTranscript, elapsed);
  $('kpi-time').textContent = `${res.elapsedSec} s`;
  $('kpi-wpm').textContent = res.wpm ? `${res.wpm}` : '—';
  $('kpi-fillers').textContent = String(res.fillers);
  if ($('kpi-score')) $('kpi-score').textContent = res.words ? `${res.score}/100` : '—';
  $('kpi-box-wpm').className = 'kpi-box' + (res.wpm >= 115 && res.wpm <= 160 ? ' good' : res.wpm ? ' warn' : '');
  $('kpi-box-fillers').className = 'kpi-box' + (res.words && res.fillers === 0 ? ' good' : res.fillers > 2 ? ' warn' : '');
  if ($('kpi-box-score')) $('kpi-box-score').className = 'kpi-box' + (res.words ? (res.score >= 80 ? ' good' : res.score < 65 ? ' warn' : '') : '');
  $('coach-tips').innerHTML = res.tips.map(t => `<li><b>•</b> ${escapeHtml(t)}</li>`).join('');
  return res;
}

async function renderCoachView() {
  if (!state.slides.length) return;
  clampActive();
  const s = state.slides[state.active];
  $('coach-frame').classList.toggle('wide', state.format === '16:9');
  $('coach-counter').textContent = `Slide ${state.active + 1} / ${state.slides.length}`;
  $('btn-coach-prev').disabled = state.active <= 0;
  $('btn-coach-next').disabled = state.active >= state.slides.length - 1;
  await renderSlideToCanvas($('coach-canvas'), s, state.active, state.slides.length, meta());
  updateCoachMetrics();
}

function goStep(n) {
  stopAllVoice();
  state.step = n;
  [1, 2, 3, 4].forEach(i => {
    $('stage-' + i).classList.toggle('hidden', i !== n);
    document.querySelectorAll(`[data-step="${i}"]`).forEach(b => b.classList.toggle('active', i === n));
  });
  const hasSlides = state.slides.length > 0;
  document.querySelectorAll('[data-step="2"],[data-step="3"],[data-step="4"]').forEach(b => { b.disabled = !hasSlides; });
  if (n === 2) renderStoryboard();
  if (n === 3) renderStudio(true);
  if (n === 4) renderCoachView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- DA Box & Storyboard ---------- */
function renderDaBox() {
  if (!state.diagnostic) { $('da-box').classList.add('hidden'); return; }
  $('da-box').classList.remove('hidden');
  $('da-count').textContent = `${state.slides.length} page${state.slides.length > 1 ? 's' : ''} · ${state.format}`;
  $('da-summary').textContent = state.diagnostic.summary || '';
  $('da-tips').innerHTML = (state.diagnostic.tips || []).map(t => `<li><b>•</b> ${escapeHtml(t)}</li>`).join('');
  document.querySelectorAll('[data-step="2"],[data-step="3"],[data-step="4"]').forEach(b => { b.disabled = false; });
}

function renderStoryboard() {
  $('sb-list').innerHTML = state.slides.map((s, i) => `
    <div class="sb-card" data-idx="${i}">
      <div class="sb-card-top">
        <span class="sb-num">Page ${i + 1} / ${state.slides.length}</span>
        <div class="row-6">
          <select class="txt select-mini sb-kind" data-idx="${i}">
            ${SLIDE_KINDS.map(k => `<option value="${k.id}" ${s.kind === k.id ? 'selected' : ''}>${escapeHtml(k.label)}</option>`).join('')}
          </select>
          <button type="button" class="btn btn-ghost btn-sm sb-del" data-idx="${i}" title="Supprimer">×</button>
        </div>
      </div>
      <textarea class="txt sb-title" data-idx="${i}" rows="2" placeholder="Titre court">${escapeHtml(s.title)}</textarea>
      <textarea class="txt sb-caption" data-idx="${i}" rows="2" placeholder="Conclusion">${escapeHtml(s.caption || '')}</textarea>
      <div class="sb-meta">
        <strong>Métaphore visuelle</strong>
        ${escapeHtml(s.visualMetaphor || 'Visuel éditorial gratuit (IA ou photothèque)')}
      </div>
    </div>
  `).join('');
}

/* ---------- Studio View (fast single-thumb updates + race-safe rebuild) ---------- */
let thumbsToken = 0;
let studioRenderToken = 0;
let genAbort = null;

function syncThumbSelection() {
  $('thumbs').querySelectorAll('.thumb').forEach((b, i) => b.classList.toggle('active', i === state.active));
}

async function updateSingleThumb(idx) {
  const btn = $('thumbs').children[idx];
  if (!btn || !state.slides[idx]) return;
  const tmp = document.createElement('canvas');
  try {
    await renderSlideToCanvas(tmp, state.slides[idx], idx, state.slides.length, meta());
    const img = btn.querySelector('img');
    if (img) img.src = tmp.toDataURL('image/jpeg', 0.42);
  } finally {
    tmp.width = 0; tmp.height = 0;
  }
}

async function renderThumbs() {
  const token = ++thumbsToken;
  const root = $('thumbs');
  root.innerHTML = '';
  const tmp = document.createElement('canvas');
  const isWide = state.format === '16:9';
  try {
    for (let i = 0; i < state.slides.length; i++) {
      if (token !== thumbsToken) return;
      await renderSlideToCanvas(tmp, state.slides[i], i, state.slides.length, meta());
      if (token !== thumbsToken) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'thumb' + (isWide ? ' wide' : '') + (i === state.active ? ' active' : '');
      btn.onclick = () => { state.active = i; hidePhotoPicker(); renderStudio(false); };
      const img = document.createElement('img');
      img.src = tmp.toDataURL('image/jpeg', 0.42);
      const sp = document.createElement('span');
      sp.textContent = String(i + 1);
      btn.append(img, sp);
      root.append(btn);
    }
  } finally {
    tmp.width = 0; tmp.height = 0;
  }
}

function syncSlideEditors(s) {
  const kind = s.kind || 'photo';
  const isChart = CHART_KINDS.includes(kind);
  const isList = LIST_KINDS.includes(kind);
  const isQuote = QUOTE_KINDS.includes(kind);
  $('chart-data-wrap')?.classList.toggle('hidden', !isChart);
  if (isChart && $('edit-chart')) {
    if (!s.chartData) s.chartData = getDefaultChartData(kind);
    $('edit-chart').value = s.chartData;
  }
  $('list-data-wrap')?.classList.toggle('hidden', !isList);
  if (isList && $('edit-list')) {
    $('edit-list').value = Array.isArray(s.pillars) ? s.pillars.join('\n') : '';
  }
  $('quote-data-wrap')?.classList.toggle('hidden', !isQuote);
  if (isQuote && $('edit-quote')) {
    $('edit-quote').value = s.quote || '';
  }
}

async function renderStudio(rebuildThumbs = false) {
  if (!state.slides.length) return;
  clampActive();
  const tok = ++studioRenderToken;
  const activeIdx = state.active;
  const s = state.slides[activeIdx];
  $('studio-frame').classList.toggle('wide', state.format === '16:9');
  $('slide-counter').textContent = `${activeIdx + 1} / ${state.slides.length}`;
  $('btn-prev').disabled = activeIdx <= 0;
  $('btn-next').disabled = activeIdx >= state.slides.length - 1;

  const kind = s.kind || 'photo';
  updateKindBadge(kind);
  syncShapePills(kind);
  syncThemePills();
  syncVStylePills();
  syncDesignPills();
  syncPresetPills();
  syncSlideEditors(s);
  $('edit-title').value = s.title || '';
  $('edit-caption').value = s.caption || '';
  $('edit-left').value = s.leftCol || '';
  $('edit-right').value = s.rightCol || '';
  $('edit-prompt').value = s.imagePrompt || '';
  renderMissingBox(s);

  await renderSlideToCanvas($('slide-canvas'), s, activeIdx, state.slides.length, meta());
  if (tok !== studioRenderToken) return;
  if (rebuildThumbs || $('thumbs').children.length !== state.slides.length) renderThumbs();
  else syncThumbSelection();
}

async function generateAllMissingImages() {
  if (state.generating) return;
  const targets = state.slides.map((s, i) => ({ s, i })).filter(({ s }) => !s.image && !NON_IMAGE_KINDS.includes(s.kind));
  if (!targets.length) { setStatus('stage3-status', 'Toutes les images sont déjà prêtes !', 'ok'); return; }
  const useGemini = !!getGeminiKey();
  const providerLabel = useGemini ? 'Gemini' : 'Photothèque libre (sans clé)';

  state.generating = true;
  state.stopRequested = false;
  genAbort = new AbortController();
  $('gen-progress-card').classList.remove('hidden');
  setStatus('stage3-status', '');

  let done = 0;
  for (const { s, i } of targets) {
    if (state.stopRequested || genAbort.signal.aborted) break;
    const prompt = (s.imagePrompt || '').trim() || s.title || state.theme || 'modern executive workspace';
    s.imagePrompt = prompt;
    $('gen-progress-text').textContent = `Recherche ${providerLabel} ${done + 1} / ${targets.length} (Page ${i + 1})…`;
    $('gen-progress-fill').style.width = `${Math.round((done / targets.length) * 100)}%`;
    s.loading = true;
    state.active = i;
    await renderStudio(false);
    try {
      let imgData = null;
      if (useGemini) {
        imgData = await generateImageWithGemini(prompt, genAbort.signal);
      } else {
        const q = (s.title || state.theme || 'modern office workspace').replace(/\n/g, ' ');
        const photos = await searchFreePhotosMulti(q, i, genAbort.signal);
        if (!photos.length) throw new Error('Aucune photo libre trouvée pour cette slide.');
        const pick = photos[i % photos.length];
        imgData = await urlToSafeDataUrl(pick.url, pick.thumb, genAbort.signal);
        if (!imgData) throw new Error('Impossible de télécharger cette photo libre (CORS/réseau).');
      }
      s.image = await compressImageDataUrl(imgData);
      s.loading = false;
      done++;
      await renderStudio(false);
      await updateSingleThumb(i);
      saveLocal(true);
    } catch (e) {
      s.loading = false;
      await renderStudio(false);
      if (e.name === 'AbortError' || state.stopRequested) {
        setStatus('stage3-status', 'Génération arrêtée.', '');
        break;
      }
      setStatus('stage3-status', `Page ${i + 1} : ${e.message}`, 'err');
      if (/(401|403|429|billing|quota)/i.test(String(e.message))) break;
    }
  }
  $('gen-progress-fill').style.width = '100%';
  state.generating = false;
  genAbort = null;
  setTimeout(() => $('gen-progress-card').classList.add('hidden'), 800);
  if (done === targets.length) {
    setStatus('stage3-status', `${done} visuels générés (${providerLabel}) ! Votre support est prêt à exporter.`, 'ok');
    speak('Vos visuels sont prêts. Vous pouvez exporter en PDF ou répéter avec le Coach vocal.', state.voiceReadout);
  }
}

/* ---------- Demo ---------- */
function loadDemo() {
  if (!confirmOverwriteIfImages('charger l’exemple « Agent IA »')) return;
  clearImgCache();
  state.theme = 'Comment fonctionne un agent IA';
  state.author = $('author-input').value.trim();
  state.diagnostic = {
    summary: 'Exemple signature chargé : 7 pages avec contraste immédiat, 4 piliers pastel, cycle bleu électrique, radar 5 axes, chiffres clés et clôture bleu nuit.',
    spokenReply: 'Voici l’exemple Agent IA en 7 pages. Changez de style, testez les 15 formes visuelles ou générez des images gratuites sans clé.',
    tips: [
      'Contraste immédiat dès la page 1 : opposez le chatbot passif à l’agent qui exécute.',
      'Chiffres clés en bleu électrique (45 min vs 15 min) pour prouver le gain concret.',
      'Testez l’onglet 4 « Coach Oral » pour chronométrer votre prise de parole à voix haute.'
    ]
  };
  state.slides = [
    { kind: 'cover', title: 'Un chatbot répond.\nUn agent agit.', caption: 'Comment fonctionne un agent IA', leftCol: 'Le chatbot', rightCol: 'L’agent', visualMetaphor: 'Deux post-it côte à côte : liste non cochée vs "C\'est fait." coché en bleu.', imagePrompt: 'Top-down ultra photorealistic photo of two sticky notes on a warm cream desk, left white note with unchecked boxes, right yellow note with electric blue checkmarks, natural morning sunlight and soft plant shadow, editorial photography' },
    { kind: 'photo', title: 'Vous fixez l’objectif.\nIl choisit le chemin.', caption: 'Comme un robot laveur, il travaille dans les limites que vous fixez.', visualMetaphor: 'Robot aspirateur contournant un tapis avec une trajectoire bleu électrique.', imagePrompt: 'Ultra photorealistic sunlit Parisian living room with oak floor, sleek matte black robot vacuum moving around a beige rug, subtle electric blue navigation line along floor edge, 35mm architectural photography, no text' },
    { kind: 'pillars', title: 'Qu’y a-t-il\nsous le capot ?', caption: '', pillars: ['Le modèle | Il décide quoi faire', 'L’objectif | La mission confiée', 'Le contexte | Vos données utiles', 'Les outils | Vos logiciels, vos règles'], visualMetaphor: 'Grille 4 piliers pastel numérotés', imagePrompt: '' },
    { kind: 'cycle', title: 'Il agit, vérifie\net s’adapte.', caption: 'S’il reste bloqué, il doit vous demander de l’aide.', visualMetaphor: 'Schéma cycle bleu électrique Planifier → Agir → Vérifier → Corriger', imagePrompt: '' },
    { kind: 'radar', title: 'Agent IA vs Manuel :\nl’écart sur 5 critères.', caption: 'Vous gagnez en vitesse et autonomie tout en gardant le contrôle humain.', chartData: 'Vitesse : 94 | 42\nQualité : 88 | 65\nCoût : 84 | 50\nAutonomie : 91 | 30\nContrôle : 95 | 75', visualMetaphor: 'Radar comparatif 5 axes', imagePrompt: '' },
    { kind: 'metrics', title: 'Qu’est-ce que ça\nvous rapporte ?', caption: '30 minutes gagnées sur vos e-mails. À comparer au coût des tokens.', leftCol: '45 min | Sans agent', rightCol: '15 min | Avec agent et relecture', visualMetaphor: 'Deux chronomètres bleu nuit côte à côte à 45 min et 15 min.', imagePrompt: 'Minimalist 3D studio render of two matte deep navy analog stopwatches side by side on a warm cream stone surface, electric blue dials showing 45 minutes and 15 minutes, soft natural shadows' },
    { kind: 'closing', title: 'À vous de jouer.', caption: 'Répondez en commentaire.', visualMetaphor: 'Post-it jaune entouré de 4 tâches automatisables sur mur crème.', imagePrompt: 'Ultra photorealistic warm cream wall with sunlit plant shadows, minimalist arrangement of one large yellow sticky note surrounded by four small pastel blue and cream blank sticky notes, clean studio photo, no text' }
  ];
  state.active = 0;
  saveLocal(true);
  renderDaBox();
  goStep(3);
  setStatus('stage3-status', 'Exemple chargé (7 pages) ! Changez de style, de forme visuelle (15 choix) ou cliquez « 🖼 Photos auto » (sans clé).', 'ok');
}

/* ---------- Init & Event Bindings ---------- */
function bindPills(id, cb) {
  $(id).addEventListener('click', e => {
    const b = e.target.closest('.pill'); if (!b) return;
    $(id).querySelectorAll('.pill').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    cb(b.dataset.val);
  });
}

updateKeyBadge();
updateVoiceToggle();

if (!isVoiceSupported()) {
  $('mic-brief-sub').textContent = 'Dictée non supportée par ce navigateur — saisissez au clavier.';
  $('btn-mic-brief').disabled = true;
  $('btn-mic-refine').disabled = true;
  $('btn-coach-rec').disabled = true;
  $('btn-coach-rec').textContent = '🎙 Micro non supporté sur ce navigateur';
}

bindPills('pills-audience', v => { state.audience = v; saveLocal(); });
bindPills('pills-format', v => { state.format = v; saveLocal(); });
bindPills('pills-style', v => { state.imageStyle = v; saveLocal(); });
$('pages-select').addEventListener('change', e => { state.pageCount = e.target.value === 'auto' ? 'auto' : (Number(e.target.value) || 'auto'); saveLocal(); });
$('idea-input').addEventListener('input', e => { state.idea = e.target.value; saveLocal(); });
$('author-input').addEventListener('input', e => { state.author = e.target.value.trim(); saveLocal(); });

document.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => goStep(Number(b.dataset.step))));
$('btn-voice-out').addEventListener('click', () => { state.voiceReadout = !state.voiceReadout; if (!state.voiceReadout) stopSpeaking(); updateVoiceToggle(); saveLocal(); });

$('btn-key').addEventListener('click', () => {
  $('gemini-key-input').value = getGeminiKey();
  $('key-dialog').returnValue = '';
  $('key-dialog').showModal();
});
$('gemini-key-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    $('key-dialog').close('save');
  }
});
$('btn-clear-key').addEventListener('click', () => {
  $('gemini-key-input').value = '';
  setGeminiKey('');
  updateKeyBadge();
  $('key-dialog').close('clear');
});
$('key-dialog').addEventListener('close', () => {
  if ($('key-dialog').returnValue === 'save') {
    setGeminiKey($('gemini-key-input').value);
    updateKeyBadge();
  }
});

$('btn-mic-brief').addEventListener('click', () => {
  if (briefDictation.isActive()) { briefDictation.stop(); return; }
  stopAllVoice('brief');
  briefDictation.start($('idea-input').value);
});
$('btn-mic-refine').addEventListener('click', () => {
  if (refineDictation.isActive()) { refineDictation.stop(); return; }
  stopAllVoice('refine');
  refineDictation.start('');
});
$('btn-demo').addEventListener('click', loadDemo);

$('btn-analyze').addEventListener('click', async () => {
  stopAllVoice();
  const idea = $('idea-input').value.trim();
  if (!idea) { setStatus('stage1-status', 'Dictez ou écrivez d’abord votre sujet.', 'err'); $('idea-input').focus(); return; }
  if (!confirmOverwriteIfImages('générer un nouveau plan')) return;
  state.idea = idea;
  state.author = $('author-input').value.trim();
  $('btn-analyze').disabled = true;
  setStatus('stage1-status', getGeminiKey() ? 'Votre Directeur Artistique analyse votre idée…' : 'Structuration locale en cours…');
  try {
    const res = await analyzeWithDA({ idea, audience: state.audience, format: state.format, pageCount: state.pageCount, imageStyle: state.imageStyle });
    clearImgCache();
    state.theme = res.theme || idea.slice(0, 48);
    state.diagnostic = { summary: res.summary, tips: res.tips, spokenReply: res.spokenReply };
    state.slides = res.slides.map(s => ({ ...s, image: '' }));
    state.active = 0;
    saveLocal(true);
    setStatus('stage1-status', '');
    renderDaBox();
    $('da-box').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (res.spokenReply) speak(res.spokenReply, state.voiceReadout);
  } catch (e) {
    setStatus('stage1-status', e.message, 'err');
  } finally {
    $('btn-analyze').disabled = false;
  }
});

$('btn-refine').addEventListener('click', async () => {
  stopAllVoice();
  const note = $('da-refine-input').value.trim();
  if (!note) return;
  if (!getGeminiKey()) {
    setStatus('stage1-status', 'Ajoutez votre clé gratuite Gemini (en haut à droite) pour affiner le plan en conversation avec le DA.', 'err');
    return;
  }
  if (!confirmOverwriteIfImages('affiner et régénérer le plan')) return;
  $('btn-refine').disabled = true;
  setStatus('stage1-status', 'Votre DA ajuste le plan…');
  try {
    const res = await analyzeWithDA({ idea: state.idea, audience: state.audience, format: state.format, pageCount: state.pageCount, imageStyle: state.imageStyle, refineNote: note, currentSlides: state.slides });
    clearImgCache();
    state.theme = res.theme || state.theme;
    state.diagnostic = { summary: res.summary, tips: res.tips, spokenReply: res.spokenReply };
    state.slides = res.slides.map(s => ({ ...s, image: '' }));
    state.active = 0;
    $('da-refine-input').value = '';
    saveLocal(true);
    setStatus('stage1-status', 'Plan mis à jour !', 'ok');
    renderDaBox();
    if (res.spokenReply) speak(res.spokenReply, state.voiceReadout);
  } catch (e) {
    setStatus('stage1-status', e.message, 'err');
  } finally {
    $('btn-refine').disabled = false;
  }
});

$('btn-go-storyboard').addEventListener('click', () => goStep(2));
$('btn-direct-generate').addEventListener('click', () => { goStep(3); generateAllMissingImages(); });
$('btn-generate-all').addEventListener('click', () => { goStep(3); generateAllMissingImages(); });

// Storyboard editing
$('sb-list').addEventListener('input', e => {
  const s = state.slides[Number(e.target.dataset.idx)]; if (!s) return;
  if (e.target.classList.contains('sb-title')) s.title = e.target.value;
  if (e.target.classList.contains('sb-caption')) s.caption = e.target.value;
  saveLocal();
});
$('sb-list').addEventListener('change', e => {
  const s = state.slides[Number(e.target.dataset.idx)]; if (!s) return;
  if (e.target.classList.contains('sb-kind')) { s.kind = e.target.value; saveLocal(); }
});
$('sb-list').addEventListener('click', e => {
  const del = e.target.closest('.sb-del');
  if (!del || state.slides.length <= 1) return;
  state.slides.splice(Number(del.dataset.idx), 1);
  renderStoryboard(); saveLocal(true);
});
$('btn-add-slide').addEventListener('click', () => {
  state.slides.splice(Math.max(1, state.slides.length - 1), 0, {
    kind: 'photo', title: 'Nouvelle idée clé.', caption: 'Votre conclusion ici.',
    visualMetaphor: 'Métaphore visuelle à définir', imagePrompt: STYLE_PROMPTS[state.imageStyle], image: ''
  });
  renderStoryboard(); saveLocal(true);
});

// Studio controls
$('btn-prev').addEventListener('click', () => { state.active--; clampActive(); hidePhotoPicker(); renderStudio(false); });
$('btn-next').addEventListener('click', () => { state.active++; clampActive(); hidePhotoPicker(); renderStudio(false); });
$('btn-stop-gen').addEventListener('click', () => { state.stopRequested = true; genAbort?.abort(); });
$('btn-regen-all').addEventListener('click', generateAllMissingImages);

// Live theme switcher (all slides)
$('theme-pills').addEventListener('click', async e => {
  const b = e.target.closest('.theme-btn');
  if (!b || !THEMES[b.dataset.theme]) return;
  state.themeId = b.dataset.theme;
  syncThemePills();
  saveLocal(true);
  await renderStudio(true);
  setStatus('stage3-status', `Palette appliquée : ${THEMES[state.themeId].label}.`, 'ok');
});

// Live graphic visual style switcher (6 styles across all slides)
$('vstyle-pills').addEventListener('click', async e => {
  const b = e.target.closest('.shape-pill');
  if (!b || !VISUAL_STYLES.some(v => v.id === b.dataset.vstyle)) return;
  state.visualStyle = b.dataset.vstyle;
  syncVStylePills();
  saveLocal(true);
  await renderStudio(true);
  const lbl = VISUAL_STYLES.find(v => v.id === state.visualStyle)?.label || state.visualStyle;
  setStatus('stage3-status', `Habillage graphique : ${lbl}.`, 'ok');
});

function bindDesignGroup(id, attr, prop) {
  $(id)?.addEventListener('click', async e => {
    const b = e.target.closest('.shape-pill');
    if (!b || !b.dataset[attr]) return;
    state[prop] = b.dataset[attr];
    syncDesignPills();
    saveLocal(true);
    await renderStudio(true);
  });
}
bindDesignGroup('font-pills', 'font', 'fontStyle');
bindDesignGroup('texture-pills', 'texture', 'bgTexture');
bindDesignGroup('corner-pills', 'corner', 'corners');
bindDesignGroup('align-pills', 'align', 'titleAlign');

// Free photo art direction preset
$('preset-pills').addEventListener('click', e => {
  const b = e.target.closest('.shape-pill');
  if (!b || !b.dataset.preset) return;
  state.imagePreset = b.dataset.preset;
  syncPresetPills();
  saveLocal();
});

// 1-click visual shape / layout switcher
$('shape-pills').addEventListener('click', async e => {
  const b = e.target.closest('.shape-pill');
  const s = state.slides[state.active];
  if (!b || !s || !VALID_KINDS.has(b.dataset.kind)) return;
  s.kind = b.dataset.kind;
  updateKindBadge(s.kind);
  syncShapePills(s.kind);
  syncSlideEditors(s);
  renderMissingBox(s);
  await renderSlideToCanvas($('slide-canvas'), s, state.active, state.slides.length, meta());
  updateSingleThumb(state.active);
  saveLocal();
});

// 3 complete 1-click Visual Versions (A / B / C)
$('version-cards')?.addEventListener('click', async e => {
  const b = e.target.closest('.ver-card');
  const v = b && DESIGN_VERSIONS[b.dataset.ver];
  if (!v) return;
  state.themeId = v.themeId;
  state.visualStyle = v.visualStyle;
  state.fontStyle = v.fontStyle;
  state.bgTexture = v.bgTexture;
  state.corners = v.corners;
  state.titleAlign = v.titleAlign;
  syncThemePills();
  syncVStylePills();
  syncDesignPills();
  saveLocal(true);
  await renderStudio(true);
  setStatus('stage3-status', `${v.label} appliquée sur tout le support !`, 'ok');
});

// Per-slide missing-element 1-click actions
$('missing-actions')?.addEventListener('click', async e => {
  const b = e.target.closest('[data-missing]');
  const s = state.slides[state.active];
  if (!b || !s) return;
  const act = b.dataset.missing;
  if (act === 'add-photo') {
    if (NON_IMAGE_KINDS.includes(s.kind)) {
      s.kind = 'photo-round';
      updateKindBadge(s.kind);
      syncShapePills(s.kind);
      syncSlideEditors(s);
    }
    $('ov-query').value = (s.title || state.theme || 'modern workspace').replace(/\n/g, ' ').slice(0, 60);
    runOpenverseSearch(true);
    $('ov-query').scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  if (act === 'to-radar' || act === 'to-bar') {
    s.kind = act === 'to-radar' ? 'radar' : 'bar';
    if (!s.chartData) s.chartData = getDefaultChartData(s.kind);
    updateKindBadge(s.kind);
    syncShapePills(s.kind);
    syncSlideEditors(s);
  } else if (act === 'add-caption') {
    s.caption = 'Point clé à retenir pour passer à l’action dès aujourd’hui.';
    $('edit-caption').value = s.caption;
    $('edit-caption').focus();
  } else if (act === 'add-kpis') {
    s.leftCol = '45 min | Avant';
    s.rightCol = '15 min | Après';
    $('edit-left').value = s.leftCol;
    $('edit-right').value = s.rightCol;
    if (s.kind === 'photo') {
      s.kind = 'metrics';
      updateKindBadge('metrics');
      syncShapePills('metrics');
    }
  }
  renderMissingBox(s);
  await renderSlideToCanvas($('slide-canvas'), s, state.active, state.slides.length, meta());
  updateSingleThumb(state.active);
  saveLocal(true);
});

let editRaf = 0;
['edit-title', 'edit-caption', 'edit-left', 'edit-right', 'edit-prompt', 'edit-chart', 'edit-list', 'edit-quote'].forEach(id => {
  $(id)?.addEventListener('input', () => {
    const s = state.slides[state.active]; if (!s) return;
    s.title = $('edit-title').value;
    s.caption = $('edit-caption').value;
    s.leftCol = $('edit-left').value;
    s.rightCol = $('edit-right').value;
    s.imagePrompt = $('edit-prompt').value;
    if (CHART_KINDS.includes(s.kind) && $('edit-chart')) s.chartData = $('edit-chart').value;
    if (LIST_KINDS.includes(s.kind) && $('edit-list')) {
      s.pillars = $('edit-list').value.split('\n').map(x => x.trim()).filter(Boolean);
    }
    if (QUOTE_KINDS.includes(s.kind) && $('edit-quote')) {
      s.quote = $('edit-quote').value;
    }
    renderMissingBox(s);
    cancelAnimationFrame(editRaf);
    const targetIdx = state.active;
    const targetSlide = s;
    editRaf = requestAnimationFrame(async () => {
      if (state.active === targetIdx && state.slides[targetIdx] === targetSlide) {
        await renderSlideToCanvas($('slide-canvas'), targetSlide, targetIdx, state.slides.length, meta());
      }
      updateSingleThumb(targetIdx);
    });
    saveLocal();
  });
});

async function runFreeAiImage() {
  const targetIdx = state.active;
  const targetSlide = state.slides[targetIdx];
  if (!targetSlide) return;
  const typed = $('ov-query').value.trim();
  const prompt = typed || $('edit-prompt').value.trim() || targetSlide.title || state.theme || 'modern office workspace';
  targetSlide.imagePrompt = prompt;
  $('edit-prompt').value = prompt;
  $('btn-free-ai').disabled = true;
  $('btn-free-4').disabled = true;
  targetSlide.loading = true;
  await renderSlideToCanvas($('slide-canvas'), targetSlide, targetIdx, state.slides.length, meta());
  setStatus('stage3-status', `Création sur mesure de « ${prompt.slice(0, 48)} » (IA gratuite)…`);
  try {
    const seed = Math.floor(Math.random() * 999999);
    const imgData = await generateFreeImagePollinations(prompt, seed, state.imagePreset, 0);
    targetSlide.image = await compressImageDataUrl(imgData);
    targetSlide.loading = false;
    if (state.active === targetIdx) await renderStudio(false);
    await updateSingleThumb(targetIdx);
    saveLocal(true);
    setStatus('stage3-status', 'Image IA sur mesure générée !', 'ok');
  } catch (e) {
    targetSlide.loading = false;
    if (state.active === targetIdx) await renderSlideToCanvas($('slide-canvas'), targetSlide, targetIdx, state.slides.length, meta());
    setStatus('stage3-status', e.message, 'err');
  } finally {
    $('btn-free-ai').disabled = false;
    $('btn-free-4').disabled = false;
  }
}

$('btn-free-ai').addEventListener('click', runFreeAiImage);
$('btn-free-4').addEventListener('click', () => runOpenverseSearch(true));

$('btn-regen-one').addEventListener('click', async () => {
  const targetIdx = state.active;
  const targetSlide = state.slides[targetIdx];
  if (!targetSlide) return;
  if (!getGeminiKey()) { $('key-dialog').returnValue = ''; $('key-dialog').showModal(); return; }
  const typed = $('ov-query').value.trim();
  const prompt = typed || $('edit-prompt').value.trim() || `${STYLE_PROMPTS[state.imageStyle]}. Subject: ${targetSlide.title}`;
  targetSlide.imagePrompt = prompt;
  $('edit-prompt').value = prompt;
  $('btn-regen-one').disabled = true;
  targetSlide.loading = true;
  await renderSlideToCanvas($('slide-canvas'), targetSlide, targetIdx, state.slides.length, meta());
  setStatus('stage3-status', `Création sur mesure avec Gemini (« ${prompt.slice(0, 42)} »)…`);
  try {
    const imgData = await generateImageWithGemini(prompt);
    targetSlide.image = await compressImageDataUrl(imgData);
    targetSlide.loading = false;
    if (state.active === targetIdx) await renderStudio(false);
    await updateSingleThumb(targetIdx);
    saveLocal(true);
    setStatus('stage3-status', 'Image Gemini générée !', 'ok');
  } catch (e) {
    targetSlide.loading = false;
    if (state.active === targetIdx) await renderSlideToCanvas($('slide-canvas'), targetSlide, targetIdx, state.slides.length, meta());
    setStatus('stage3-status', e.message, 'err');
  } finally {
    $('btn-regen-one').disabled = false;
  }
});

// Free commercial stock photo search (Openverse + Wikimedia Commons)
async function runOpenverseSearch(fromSlide = false) {
  const s = state.slides[state.active];
  const slideQ = (s?.title || state.theme || 'modern workspace').replace(/\n/g, ' ').slice(0, 60);
  const q = fromSlide ? slideQ : ($('ov-query').value.trim() || slideQ);
  $('ov-query').value = q;
  $('btn-ov-search').disabled = true;
  $('btn-free-4').disabled = true;
  $('ov-msg').textContent = 'Recherche de photos réelles gratuites…';
  $('ov-msg').classList.remove('hidden');
  $('ov-grid').classList.add('hidden');
  try {
    const items = await searchFreePhotosMulti(q, state.active);
    if (!items.length) {
      $('ov-msg').textContent = 'Aucune photo réelle trouvée. Cliquez sur « ✨ Créer mon image IA » pour la générer sur mesure !';
      return;
    }
    $('ov-msg').textContent = `${items.length} photos réelles libres — pour créer exactement votre scène, cliquez sur « ✨ Créer mon image IA » :`;
    $('ov-grid').innerHTML = items.map(it => `
      <button type="button" class="ov-item" data-url="${escapeHtml(it.url)}" data-thumb="${escapeHtml(it.thumb)}" title="${escapeHtml(it.creator)} (${escapeHtml(it.license)})">
        <img src="${escapeHtml(it.thumb)}" alt="" loading="lazy">
        <span>${escapeHtml(it.license)}</span>
      </button>
    `).join('');
    $('ov-grid').classList.remove('hidden');
  } catch (e) {
    $('ov-msg').textContent = e.message;
  } finally {
    $('btn-ov-search').disabled = false;
    $('btn-free-4').disabled = false;
  }
}

$('btn-ov-search').addEventListener('click', () => runOpenverseSearch(false));
$('ov-query').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); runFreeAiImage(); } });
$('ov-grid').addEventListener('click', async e => {
  const btn = e.target.closest('.ov-item');
  const targetIdx = state.active;
  const targetSlide = state.slides[targetIdx];
  if (!btn || !targetSlide) return;
  setStatus('stage3-status', 'Téléchargement sécurisé de la photo libre…');
  const safeImg = await urlToSafeDataUrl(btn.dataset.url, btn.dataset.thumb || '');
  if (!safeImg) {
    setStatus('stage3-status', 'Cette photo bloque le téléchargement sécurisé (CORS). Choisissez une autre miniature ou importez votre image.', 'err');
    return;
  }
  targetSlide.image = await compressImageDataUrl(safeImg);
  if (state.active === targetIdx) await renderStudio(false);
  await updateSingleThumb(targetIdx);
  saveLocal(true);
  setStatus('stage3-status', 'Photo libre appliquée sur la page active !', 'ok');
});

$('btn-upload-one').addEventListener('click', () => $('file-photo').click());
$('file-photo').addEventListener('change', e => {
  const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
  const targetIdx = state.active;
  const targetSlide = state.slides[targetIdx];
  if (!targetSlide) return;
  const r = new FileReader();
  r.onload = async () => {
    targetSlide.image = await compressImageDataUrl(r.result);
    if (state.active === targetIdx) await renderStudio(false);
    await updateSingleThumb(targetIdx);
    saveLocal(true);
    setStatus('stage3-status', 'Photo importée.', 'ok');
  };
  r.readAsDataURL(f);
});

$('btn-export-pdf').addEventListener('click', async () => {
  if (state.exporting) return;
  state.exporting = true;
  $('btn-export-pdf').disabled = true;
  $('btn-export-pptx').disabled = true;
  $('btn-export-png').disabled = true;
  setStatus('stage3-status', 'Export PDF en cours…');
  try { await exportPdf(state.slides, meta()); setStatus('stage3-status', `PDF téléchargé (${state.slides.length} pages).`, 'ok'); }
  catch (e) { setStatus('stage3-status', 'Erreur PDF : ' + e.message, 'err'); }
  finally {
    state.exporting = false;
    $('btn-export-pdf').disabled = false;
    $('btn-export-pptx').disabled = false;
    $('btn-export-png').disabled = false;
  }
});
$('btn-export-pptx').addEventListener('click', async () => {
  if (state.exporting) return;
  state.exporting = true;
  $('btn-export-pdf').disabled = true;
  $('btn-export-pptx').disabled = true;
  $('btn-export-png').disabled = true;
  setStatus('stage3-status', 'Export PowerPoint en cours…');
  try { await exportPptx(state.slides, meta()); setStatus('stage3-status', 'Fichier PowerPoint (.pptx) téléchargé.', 'ok'); }
  catch (e) { setStatus('stage3-status', 'Erreur PPTX : ' + e.message, 'err'); }
  finally {
    state.exporting = false;
    $('btn-export-pdf').disabled = false;
    $('btn-export-pptx').disabled = false;
    $('btn-export-png').disabled = false;
  }
});
$('btn-export-png').addEventListener('click', () => {
  if (state.exporting) return;
  state.exporting = true;
  try {
    exportPng($('slide-canvas'), state.active, state.theme || state.slides[0]?.title || '');
    setStatus('stage3-status', `Slide ${state.active + 1} exportée en PNG.`, 'ok');
  } catch (e) {
    setStatus('stage3-status', 'Erreur PNG : ' + e.message, 'err');
  } finally {
    state.exporting = false;
  }
});
$('btn-save-json').addEventListener('click', () => exportJson({
  author: state.author,
  tagline: state.tagline,
  theme: state.theme,
  themeId: state.themeId,
  visualStyle: state.visualStyle,
  fontStyle: state.fontStyle,
  bgTexture: state.bgTexture,
  corners: state.corners,
  titleAlign: state.titleAlign,
  format: state.format,
  audience: state.audience,
  imageStyle: state.imageStyle,
  slides: state.slides
}));
$('btn-load-json').addEventListener('click', () => $('file-json').click());
$('file-json').addEventListener('change', e => {
  const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
  if (f.size > 15 * 1024 * 1024) {
    setStatus('stage3-status', 'Fichier JSON trop volumineux (max 15 Mo).', 'err');
    return;
  }
  if (!confirmOverwriteIfImages('ouvrir ce fichier projet')) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || !Array.isArray(d.slides) || !d.slides.length) throw new Error('Format invalide');
      const cleanSlides = d.slides.slice(0, 50).map(raw => {
        const s = raw && typeof raw === 'object' ? raw : {};
        const rawImg = typeof s.image === 'string' ? s.image.trim() : '';
        const safeImg = /^data:image\/(png|jpeg|webp|gif);base64,/i.test(rawImg) ? rawImg : '';
        const cleanCols = Array.isArray(s.columns)
          ? s.columns.filter(c => c && typeof c === 'object').slice(0, 4).map(c => ({
              name: String(c.name || ''),
              tag: String(c.tag || c.tagline || ''),
              tagline: String(c.tagline || c.tag || ''),
              items: Array.isArray(c.items) ? c.items.map(it => String(it || '')).filter(Boolean).slice(0, 6) : [],
              ideal: String(c.ideal || '')
            }))
          : undefined;
        return {
          ...s,
          kind: VALID_KINDS.has(s.kind) ? s.kind : 'photo',
          title: String(s.title || ''),
          caption: String(s.caption || ''),
          leftCol: String(s.leftCol || ''),
          rightCol: String(s.rightCol || ''),
          imagePrompt: String(s.imagePrompt || ''),
          quote: typeof s.quote === 'string' ? s.quote : '',
          chartData: typeof s.chartData === 'string' ? s.chartData : '',
          pillars: Array.isArray(s.pillars) ? s.pillars.map(p => String(p || '')) : [],
          ...(cleanCols ? { columns: cleanCols } : {}),
          image: safeImg,
          loading: false
        };
      });
      clearImgCache();
      state.author = typeof d.author === 'string' ? d.author.slice(0, 80) : '';
      state.tagline = typeof d.tagline === 'string' ? d.tagline.slice(0, 80) : state.tagline;
      state.theme = typeof d.theme === 'string' ? d.theme.slice(0, 120) : '';
      state.themeId = THEMES[d.themeId] ? d.themeId : 'ivory';
      state.visualStyle = VISUAL_STYLES.some(v => v.id === d.visualStyle) ? d.visualStyle : 'editorial';
      state.fontStyle = FONT_STYLES.some(x => x.id === d.fontStyle) ? d.fontStyle : 'modern';
      state.bgTexture = BG_TEXTURES.some(x => x.id === d.bgTexture) ? d.bgTexture : 'solid';
      state.corners = CORNER_STYLES.some(x => x.id === d.corners) ? d.corners : 'balanced';
      state.titleAlign = d.titleAlign === 'center' ? 'center' : 'left';
      state.format = d.format === '16:9' ? '16:9' : '4:5';
      if (typeof d.audience === 'string' && d.audience) state.audience = d.audience;
      if (typeof d.imageStyle === 'string' && STYLE_PROMPTS[d.imageStyle]) state.imageStyle = d.imageStyle;
      state.slides = cleanSlides;
      state.active = 0;
      syncControlsFromState();
      saveLocal(true);
      goStep(3);
      setStatus('stage3-status', `Projet chargé (${cleanSlides.length} pages).`, 'ok');
    } catch { setStatus('stage3-status', 'Fichier JSON non reconnu ou invalide.', 'err'); }
  };
  r.readAsText(f);
});

// Coach controls
$('btn-coach-prev').addEventListener('click', () => { state.active--; clampActive(); resetCoachForSlide(); renderCoachView(); });
$('btn-coach-next').addEventListener('click', () => { state.active++; clampActive(); resetCoachForSlide(); renderCoachView(); });
$('btn-coach-rec').addEventListener('click', () => {
  if (coachDictation.isActive()) {
    coachDictation.stop();
    clearInterval(coachTimer);
    coachTimer = null;
    const res = updateCoachMetrics();
    if (res.words > 0) speak(`Score oral : ${res.score} sur 100. ${res.tips[0]}`, state.voiceReadout);
  } else {
    stopAllVoice('coach');
    coachTranscript = '';
    coachStart = Date.now();
    $('coach-transcript').textContent = 'Je vous écoute… présentez cette slide à voix haute.';
    setStatus('coach-status', '');
    if (coachDictation.start('')) {
      clearInterval(coachTimer);
      coachTimer = setInterval(updateCoachMetrics, 500);
    }
  }
});

// Desktop keyboard shortcuts
document.addEventListener('keydown', e => {
  if (e.target.closest('input,textarea,select')) return;
  if ((state.step === 3 || state.step === 4) && e.key === 'ArrowRight' && state.active < state.slides.length - 1) {
    state.active++;
    clampActive();
    if (state.step === 3) { hidePhotoPicker(); renderStudio(false); }
    else { resetCoachForSlide(); renderCoachView(); }
  } else if ((state.step === 3 || state.step === 4) && e.key === 'ArrowLeft' && state.active > 0) {
    state.active--;
    clampActive();
    if (state.step === 3) { hidePhotoPicker(); renderStudio(false); }
    else { resetCoachForSlide(); renderCoachView(); }
  }
});

// PWA install prompt
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstall = e;
  $('btn-install').classList.remove('hidden');
});
$('btn-install').addEventListener('click', async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  $('btn-install').classList.add('hidden');
});

// Restore local state (localStorage + IndexedDB) & sync all UI controls
loadProjectState().then(saved => {
  if (saved && Array.isArray(saved.slides) && saved.slides.length) {
    Object.assign(state, saved, { step: 1, generating: false, exporting: false, stopRequested: false });
    clampActive();
    syncControlsFromState();
    renderDaBox();
  }
}).catch(() => {});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
