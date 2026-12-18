/* Studio Exécutif PWA — Main controller (Mobile + PC, 3 free Voice Modes, Gemini DA + Local Fallback). */

import { isVoiceSupported, createDictation, speak, stopSpeaking, detectVoiceCommand } from './voice.js';
import { getGeminiKey, setGeminiKey, analyzeWithDA, generateImageWithGemini, STYLE_PROMPTS } from './gemini.js';
import { renderSlideToCanvas } from './renderer.js';
import { analyzePitch } from './coach.js';
import { exportPdf, exportPptx, exportPng, exportJson } from './exports.js';

const STATE_KEY = 'studio.pwa.v5.state';
const $ = id => document.getElementById(id);
const escapeHtml = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

const state = {
  step: 1,
  idea: '',
  audience: 'Dirigeants et décideurs',
  format: '4:5',
  pageCount: 'auto',
  imageStyle: 'photoreal',
  author: 'Xavier Flauder',
  tagline: 'IA et transformation',
  theme: '',
  voiceReadout: true,
  diagnostic: null,
  slides: [],
  active: 0,
  generating: false,
  stopRequested: false
};

const meta = () => ({ format: state.format, author: state.author, theme: state.theme, tagline: state.tagline });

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

function syncControlsFromState() {
  $('idea-input').value = state.idea || '';
  $('author-input').value = state.author || 'Xavier Flauder';
  $('pages-select').value = String(state.pageCount || 'auto');
  const syncGroup = (id, val) => {
    $(id).querySelectorAll('.pill').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === val)));
  };
  syncGroup('pills-format', state.format);
  syncGroup('pills-audience', state.audience);
  syncGroup('pills-style', state.imageStyle);
  updateVoiceToggle();
}

let saveTimer = null;
function saveLocal(immediate = false) {
  const write = () => {
    try {
      const snap = { ...state, generating: false, stopRequested: false };
      localStorage.setItem(STATE_KEY, JSON.stringify(snap));
    } catch {
      try {
        const light = { ...state, generating: false, stopRequested: false, slides: state.slides.map(s => ({ ...s, image: '' })) };
        localStorage.setItem(STATE_KEY, JSON.stringify(light));
      } catch {}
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
        lastCmdAt = Date.now(); state.active++; renderCoachView();
      } else if (cmd === 'prev' && state.active > 0) {
        lastCmdAt = Date.now(); state.active--; renderCoachView();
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
  $('kpi-box-wpm').className = 'kpi-box' + (res.wpm >= 115 && res.wpm <= 160 ? ' good' : res.wpm ? ' warn' : '');
  $('kpi-box-fillers').className = 'kpi-box' + (res.words && res.fillers === 0 ? ' good' : res.fillers > 2 ? ' warn' : '');
  $('coach-tips').innerHTML = res.tips.map(t => `<li><b>•</b> ${escapeHtml(t)}</li>`).join('');
  return res;
}

async function renderCoachView() {
  if (!state.slides.length) return;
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
            <option value="cover" ${s.kind === 'cover' ? 'selected' : ''}>Couverture</option>
            <option value="photo" ${s.kind === 'photo' ? 'selected' : ''}>Visuel + Thèse</option>
            <option value="metrics" ${s.kind === 'metrics' ? 'selected' : ''}>Chiffres clés</option>
            <option value="cycle" ${s.kind === 'cycle' ? 'selected' : ''}>Schéma Cycle</option>
            <option value="pillars" ${s.kind === 'pillars' ? 'selected' : ''}>4 Piliers pastel</option>
            <option value="infographic" ${s.kind === 'infographic' ? 'selected' : ''}>Infographie 4 col.</option>
            <option value="closing" ${s.kind === 'closing' ? 'selected' : ''}>Clôture CTA</option>
          </select>
          <button type="button" class="btn btn-ghost btn-sm sb-del" data-idx="${i}" title="Supprimer">×</button>
        </div>
      </div>
      <textarea class="txt sb-title" data-idx="${i}" rows="2" placeholder="Titre court">${escapeHtml(s.title)}</textarea>
      <textarea class="txt sb-caption" data-idx="${i}" rows="2" placeholder="Conclusion">${escapeHtml(s.caption || '')}</textarea>
      <div class="sb-meta">
        <strong>Métaphore visuelle</strong>
        ${escapeHtml(s.visualMetaphor || 'Visuel éditorial généré par Gemini')}
      </div>
    </div>
  `).join('');
}

/* ---------- Studio View (fast single-thumb updates + race-safe rebuild) ---------- */
let thumbsToken = 0;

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
      btn.onclick = () => { state.active = i; renderStudio(false); };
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

async function renderStudio(rebuildThumbs = false) {
  if (!state.slides.length) return;
  if (state.active >= state.slides.length) state.active = state.slides.length - 1;
  if (state.active < 0) state.active = 0;
  const s = state.slides[state.active];
  $('studio-frame').classList.toggle('wide', state.format === '16:9');
  $('slide-counter').textContent = `${state.active + 1} / ${state.slides.length}`;
  $('btn-prev').disabled = state.active <= 0;
  $('btn-next').disabled = state.active >= state.slides.length - 1;

  $('edit-kind').value = s.kind || 'photo';
  $('edit-title').value = s.title || '';
  $('edit-caption').value = s.caption || '';
  $('edit-left').value = s.leftCol || '';
  $('edit-right').value = s.rightCol || '';
  $('edit-prompt').value = s.imagePrompt || '';

  await renderSlideToCanvas($('slide-canvas'), s, state.active, state.slides.length, meta());
  if (rebuildThumbs || $('thumbs').children.length !== state.slides.length) renderThumbs();
  else syncThumbSelection();
}

async function generateAllMissingImages() {
  if (state.generating) return;
  const targets = state.slides.map((s, i) => ({ s, i })).filter(({ s }) => !s.image && !['cycle', 'pillars', 'infographic'].includes(s.kind) && s.imagePrompt);
  if (!targets.length) { setStatus('stage3-status', 'Toutes les images sont déjà prêtes !', 'ok'); return; }
  if (!getGeminiKey()) { $('key-dialog').returnValue = ''; $('key-dialog').showModal(); return; }

  state.generating = true;
  state.stopRequested = false;
  $('gen-progress-card').classList.remove('hidden');
  setStatus('stage3-status', '');

  let done = 0;
  for (const { s, i } of targets) {
    if (state.stopRequested) break;
    $('gen-progress-text').textContent = `Génération de l’image ${done + 1} / ${targets.length} (Page ${i + 1})…`;
    $('gen-progress-fill').style.width = `${Math.round((done / targets.length) * 100)}%`;
    s.loading = true;
    state.active = i;
    await renderStudio(false);
    try {
      s.image = await generateImageWithGemini(s.imagePrompt);
      s.loading = false;
      done++;
      await renderStudio(false);
      await updateSingleThumb(i);
      saveLocal(true);
    } catch (e) {
      s.loading = false;
      await renderStudio(false);
      setStatus('stage3-status', `Page ${i + 1} : ${e.message}`, 'err');
      if (String(e.message).includes('429')) break;
    }
  }
  $('gen-progress-fill').style.width = '100%';
  state.generating = false;
  setTimeout(() => $('gen-progress-card').classList.add('hidden'), 800);
  if (done === targets.length) {
    setStatus('stage3-status', `${done} images générées ! Votre support est prêt à exporter.`, 'ok');
    speak('Vos visuels sont prêts. Vous pouvez exporter en PDF ou répéter avec le Coach vocal.', state.voiceReadout);
  }
}

/* ---------- Demo ---------- */
function loadDemo() {
  state.theme = 'Comment fonctionne un agent IA';
  state.author = $('author-input').value.trim() || 'Xavier Flauder';
  state.diagnostic = {
    summary: 'Exemple signature chargé : 6 pages avec contraste immédiat, 4 piliers pastel, cycle bleu électrique, chiffres clés et clôture bleu nuit.',
    spokenReply: 'Voici l’exemple Agent IA. Vous pouvez tester le Studio, exporter le PDF ou lancer le Coach vocal pour répéter.',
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
    { kind: 'metrics', title: 'Qu’est-ce que ça\nvous rapporte ?', caption: '30 minutes gagnées sur vos e-mails. À comparer au coût des tokens.', leftCol: '45 min | Sans agent', rightCol: '15 min | Avec agent et relecture', visualMetaphor: 'Deux chronomètres bleu nuit côte à côte à 45 min et 15 min.', imagePrompt: 'Minimalist 3D studio render of two matte deep navy analog stopwatches side by side on a warm cream stone surface, electric blue dials showing 45 minutes and 15 minutes, soft natural shadows' },
    { kind: 'closing', title: 'À vous de jouer.', caption: 'Répondez en commentaire.', visualMetaphor: 'Post-it jaune entouré de 4 tâches automatisables sur mur crème.', imagePrompt: 'Ultra photorealistic warm cream wall with sunlit plant shadows, minimalist arrangement of one large yellow sticky note surrounded by four small pastel blue and cream blank sticky notes, clean studio photo, no text' }
  ];
  state.active = 0;
  renderDaBox();
  goStep(3);
  setStatus('stage3-status', 'Exemple chargé ! Cliquez « ✨ Générer cette image » (avec votre clé Gemini) ou exportez en PDF.', 'ok');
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

bindPills('pills-audience', v => { state.audience = v; saveLocal(); });
bindPills('pills-format', v => { state.format = v; saveLocal(); });
bindPills('pills-style', v => { state.imageStyle = v; saveLocal(); });
$('pages-select').addEventListener('change', e => { state.pageCount = e.target.value === 'auto' ? 'auto' : (Number(e.target.value) || 'auto'); saveLocal(); });

document.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => goStep(Number(b.dataset.step))));
$('btn-voice-out').addEventListener('click', () => { state.voiceReadout = !state.voiceReadout; if (!state.voiceReadout) stopSpeaking(); updateVoiceToggle(); saveLocal(); });

$('btn-key').addEventListener('click', () => {
  $('gemini-key-input').value = getGeminiKey();
  $('key-dialog').returnValue = '';
  $('key-dialog').showModal();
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
  state.idea = idea;
  state.author = $('author-input').value.trim() || 'Xavier Flauder';
  $('btn-analyze').disabled = true;
  setStatus('stage1-status', getGeminiKey() ? 'Votre Directeur Artistique analyse votre idée…' : 'Structuration locale en cours…');
  try {
    const res = await analyzeWithDA({ idea, audience: state.audience, format: state.format, pageCount: state.pageCount, imageStyle: state.imageStyle });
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
  $('btn-refine').disabled = true;
  setStatus('stage1-status', 'Votre DA ajuste le plan…');
  try {
    const res = await analyzeWithDA({ idea: state.idea, audience: state.audience, format: state.format, pageCount: state.pageCount, imageStyle: state.imageStyle, refineNote: note, currentSlides: state.slides });
    state.theme = res.theme || state.theme;
    state.diagnostic = { summary: res.summary, tips: res.tips, spokenReply: res.spokenReply };
    state.slides = res.slides.map(s => ({ ...s, image: '' }));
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
$('btn-prev').addEventListener('click', () => { state.active--; renderStudio(false); });
$('btn-next').addEventListener('click', () => { state.active++; renderStudio(false); });
$('btn-stop-gen').addEventListener('click', () => { state.stopRequested = true; });
$('btn-regen-all').addEventListener('click', generateAllMissingImages);

let editRaf = 0;
['edit-kind', 'edit-title', 'edit-caption', 'edit-left', 'edit-right', 'edit-prompt'].forEach(id => {
  $(id).addEventListener('input', () => {
    const s = state.slides[state.active]; if (!s) return;
    s.kind = $('edit-kind').value;
    s.title = $('edit-title').value;
    s.caption = $('edit-caption').value;
    s.leftCol = $('edit-left').value;
    s.rightCol = $('edit-right').value;
    s.imagePrompt = $('edit-prompt').value;
    cancelAnimationFrame(editRaf);
    editRaf = requestAnimationFrame(async () => {
      await renderSlideToCanvas($('slide-canvas'), s, state.active, state.slides.length, meta());
      updateSingleThumb(state.active);
    });
    saveLocal();
  });
});

$('btn-regen-one').addEventListener('click', async () => {
  const s = state.slides[state.active]; if (!s) return;
  if (!getGeminiKey()) { $('key-dialog').returnValue = ''; $('key-dialog').showModal(); return; }
  const prompt = $('edit-prompt').value.trim() || `${STYLE_PROMPTS[state.imageStyle]}. Subject: ${s.title}`;
  s.imagePrompt = prompt;
  $('btn-regen-one').disabled = true;
  s.loading = true;
  await renderSlideToCanvas($('slide-canvas'), s, state.active, state.slides.length, meta());
  setStatus('stage3-status', 'Génération de l’image avec Gemini…');
  try {
    s.image = await generateImageWithGemini(prompt);
    s.loading = false;
    await renderStudio(false);
    await updateSingleThumb(state.active);
    saveLocal(true);
    setStatus('stage3-status', 'Image générée !', 'ok');
  } catch (e) {
    s.loading = false;
    await renderSlideToCanvas($('slide-canvas'), s, state.active, state.slides.length, meta());
    setStatus('stage3-status', e.message, 'err');
  } finally {
    $('btn-regen-one').disabled = false;
  }
});

$('btn-upload-one').addEventListener('click', () => $('file-photo').click());
$('file-photo').addEventListener('change', e => {
  const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
  const r = new FileReader();
  r.onload = async () => {
    const s = state.slides[state.active]; if (!s) return;
    s.image = r.result;
    await renderStudio(false);
    await updateSingleThumb(state.active);
    saveLocal(true);
    setStatus('stage3-status', 'Photo importée.', 'ok');
  };
  r.readAsDataURL(f);
});

$('btn-export-pdf').addEventListener('click', async () => {
  $('btn-export-pdf').disabled = true;
  setStatus('stage3-status', 'Export PDF en cours…');
  try { await exportPdf(state.slides, meta()); setStatus('stage3-status', `PDF téléchargé (${state.slides.length} pages).`, 'ok'); }
  catch (e) { setStatus('stage3-status', 'Erreur PDF : ' + e.message, 'err'); }
  finally { $('btn-export-pdf').disabled = false; }
});
$('btn-export-pptx').addEventListener('click', async () => {
  $('btn-export-pptx').disabled = true;
  setStatus('stage3-status', 'Export PowerPoint en cours…');
  try { await exportPptx(state.slides, meta()); setStatus('stage3-status', 'Fichier PowerPoint (.pptx) téléchargé.', 'ok'); }
  catch (e) { setStatus('stage3-status', 'Erreur PPTX : ' + e.message, 'err'); }
  finally { $('btn-export-pptx').disabled = false; }
});
$('btn-export-png').addEventListener('click', () => exportPng($('slide-canvas'), state.active));
$('btn-save-json').addEventListener('click', () => exportJson({ author: state.author, theme: state.theme, format: state.format, slides: state.slides }));
$('btn-load-json').addEventListener('click', () => $('file-json').click());
$('file-json').addEventListener('change', e => {
  const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!Array.isArray(d.slides) || !d.slides.length) throw new Error('Format invalide');
      state.author = d.author || state.author;
      state.theme = d.theme || '';
      state.format = d.format === '16:9' ? '16:9' : '4:5';
      state.slides = d.slides;
      state.active = 0;
      syncControlsFromState();
      goStep(3);
      setStatus('stage3-status', 'Projet chargé.', 'ok');
    } catch { setStatus('stage3-status', 'Fichier JSON non reconnu.', 'err'); }
  };
  r.readAsText(f);
});

// Coach controls
$('btn-coach-prev').addEventListener('click', () => { state.active--; renderCoachView(); });
$('btn-coach-next').addEventListener('click', () => { state.active++; renderCoachView(); });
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
    state.active++; state.step === 3 ? renderStudio(false) : renderCoachView();
  } else if ((state.step === 3 || state.step === 4) && e.key === 'ArrowLeft' && state.active > 0) {
    state.active--; state.step === 3 ? renderStudio(false) : renderCoachView();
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

// Restore local state & sync all UI controls
try {
  const saved = JSON.parse(localStorage.getItem(STATE_KEY) || 'null');
  if (saved && Array.isArray(saved.slides) && saved.slides.length) {
    Object.assign(state, saved, { step: 1, generating: false, stopRequested: false });
    syncControlsFromState();
    renderDaBox();
  }
} catch {}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
