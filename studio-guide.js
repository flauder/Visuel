'use strict';
/* STUDIO GUIDE 1.0 — no network calls, no SDK, no API key.
 * Content is the user's own text. Context answers direct the local layout rules.
 * Product copy must not imply a generative AI model ran on the content.
 */
(()=>{
 const $=id=>document.getElementById(id);
 const STORE_DRAFT='studio.guide.draft.v1';
 const STORE_PENDING='studio.guide.pending.v1';
 const MAX_CONTENT=16000;
 const OPTIONS={
  audience:[
   {id:'public',label:'Grand public',desc:'Accessible à tous'},
   {id:'clients',label:'Clients ou prospects',desc:'Valoriser une idée ou une offre'},
   {id:'professionnels',label:'Professionnels',desc:'Un public averti'},
   {id:'equipe',label:'Mon équipe',desc:'Communication interne'}
  ],
  goal:[
   {id:'informer',label:'Expliquer',desc:'Rendre le sujet clair'},
   {id:'convaincre',label:'Convaincre',desc:'Défendre une idée'},
   {id:'inspirer',label:'Marquer les esprits',desc:'Créer une émotion'},
   {id:'former',label:'Faire apprendre',desc:'Retenir l’essentiel'}
  ],
  medium:[
   {id:'auto',label:'Laissez Studio choisir',desc:'Selon votre contenu'},
   {id:'linkedin',label:'Post LinkedIn',desc:'Un visuel marquant'},
   {id:'carrousel',label:'Carrousel',desc:'Plusieurs pages'},
   {id:'presentation',label:'Présentation',desc:'Pour un écran'},
   {id:'story',label:'Story',desc:'Vertical, plein écran'},
   {id:'affiche',label:'Affiche',desc:'Une image forte'},
   {id:'a4',label:'Document A4',desc:'Pour imprimer'}
  ],
  mood:[
   {id:'auto',label:'Studio choisit',desc:'Trois ambiances différentes'},
   {id:'premium',label:'Élégant',desc:'Sobre et premium'},
   {id:'impact',label:'Audacieux',desc:'Un contraste fort'},
   {id:'warm',label:'Chaleureux',desc:'Proche et humain'},
   {id:'future',label:'Futuriste',desc:'Créatif et technologique'}
  ]
 };
 const QUESTIONS=[
  {id:'audience',title:'À qui s’adresse votre création ?',subtitle:'Le même message ne se présente pas de la même façon selon le public.',eyebrow:'LE PUBLIC'},
  {id:'goal',title:'Que doit-elle provoquer ?',subtitle:'Studio adaptera la hiérarchie et la mise en scène à cet objectif.',eyebrow:'VOTRE INTENTION'},
  {id:'medium',title:'Où allez-vous la montrer ?',subtitle:'Vous pouvez laisser Studio choisir le format le plus adapté.',eyebrow:'LA MISE EN FORME'},
  {id:'mood',title:'Quelle impression souhaitez-vous laisser ?',subtitle:'Une préférence suffit. Studio proposera plusieurs interprétations.',eyebrow:'L’UNIVERS VISUEL'}
 ];
 const TOTAL=QUESTIONS.length+2;
 const state={step:0,answers:{audience:'',goal:'',medium:'auto',mood:'auto'}};
 let isBusy=false,recognition=null,originalSpeech='',speechHadResult=false,afterVoice=null;
 function text(s){return String(s??'')}
 function labelFor(key,val){const match=OPTIONS[key].find(x=>x.id===val);return match?.label||(val||'Studio choisira')}
 function saveDraft(){try{sessionStorage.setItem(STORE_DRAFT,JSON.stringify({step:state.step,answers:state.answers,content:$('source-content').value}))}catch{}}
 function restoreDraft(){try{const data=JSON.parse(sessionStorage.getItem(STORE_DRAFT)||'null');if(!data||typeof data!=='object')return;if(typeof data.content==='string')$('source-content').value=data.content.slice(0,MAX_CONTENT);for(const q of QUESTIONS){if(typeof data.answers?.[q.id]==='string')state.answers[q.id]=data.answers[q.id].slice(0,100)}state.step=Number.isInteger(data.step)?Math.max(0,Math.min(TOTAL-1,data.step)):0}catch{}}
 function error(message){$('error').textContent=message;$('error').hidden=!message}
 function updateContent(){const n=$('source-content').value.length;$('char-count').textContent=n+' caractère'+(n>1?'s':'');saveDraft()}
 function activeQuestion(){return QUESTIONS[state.step-1]||null}
 function persistCustom(){
  const q=activeQuestion();if(!q||$('custom-panel').hidden)return;
  const raw=$('custom-answer').value.trim().slice(0,100);
  if(raw)state.answers[q.id]=raw;
  else if(!OPTIONS[q.id].some(x=>x.id===state.answers[q.id]))state.answers[q.id]='';
  saveDraft();
 }
 function move(step){persistCustom();state.step=Math.max(0,Math.min(TOTAL-1,step));render()}
 function focusStep(){
  const target=state.step===0?$('content-title'):state.step===TOTAL-1?$('review-title'):$('question-title');
  if(!target)return;target.setAttribute('tabindex','-1');target.focus({preventScroll:true});
 }
 
 function orderedOptions(key){
  const values=OPTIONS[key];
  // Deterministic, contextual ordering; all options remain available.
  let suggested=null;
  if(key==='medium'&&state.answers.goal==='former')suggested='presentation';
  else if(key==='medium'&&state.answers.goal==='inspirer')suggested='linkedin';
  else if(key==='mood'&&state.answers.goal==='convaincre')suggested='premium';
  else if(key==='mood'&&state.answers.goal==='inspirer')suggested='impact';
  if(!suggested)return values;
  return [...values.filter(x=>x.id===suggested),...values.filter(x=>x.id!==suggested)];
 }
 function renderQuestion(){
  const q=activeQuestion();if(!q)return;
  $('question-eyebrow').textContent=q.eyebrow;
  $('question-title').textContent=q.title;
  $('question-description').textContent=q.subtitle;
  const root=$('choices');root.replaceChildren();
  for(const entry of orderedOptions(q.id)){
   const b=document.createElement('button');b.type='button';b.className='choice';b.dataset.value=entry.id;b.setAttribute('aria-pressed',String(state.answers[q.id]===entry.id));
   const a=document.createElement('span');a.className='choice-title';a.textContent=entry.label;
   const d=document.createElement('span');d.className='choice-desc';d.textContent=entry.desc;b.append(a,d);
   b.addEventListener('click',()=>{if(isBusy)return;state.answers[q.id]=entry.id;$('custom-panel').hidden=true;$('custom-answer').value='';saveDraft();next()});root.append(b);
  }
  $('custom-toggle').setAttribute('aria-expanded','false');$('custom-panel').hidden=true;$('custom-answer').value='';
  if(state.answers[q.id]&&!OPTIONS[q.id].some(x=>x.id===state.answers[q.id])){
   $('custom-panel').hidden=false;$('custom-toggle').setAttribute('aria-expanded','true');$('custom-answer').value=state.answers[q.id];
  }
 }
 function renderReview(){
  $('review-content').textContent=$('source-content').value.trim();
  const root=$('review-answers');root.replaceChildren();
  const names={audience:'Pour qui',goal:'Objectif',medium:'Format',mood:'Ambiance'};
  for(let i=0;i<QUESTIONS.length;i++){
   const q=QUESTIONS[i],row=document.createElement('div');row.className='review-row';
   const left=document.createElement('div');const a=document.createElement('span');a.textContent=names[q.id];const b=document.createElement('strong');b.textContent=labelFor(q.id,state.answers[q.id]);left.append(a,b);
   const button=document.createElement('button');button.type='button';button.textContent='Modifier';button.addEventListener('click',()=>move(i+1));
   row.append(left,button);root.append(row);
  }
 }
 function render(shouldFocus=true){
  const s=state.step,review=s===TOTAL-1,question=s>0&&!review;
  $('content-step').hidden=s!==0;
  $('question-step').hidden=!question;
  $('review-step').hidden=!review;
  $('phase-label').textContent=s===0?'Votre contenu':review?'Vérification':QUESTIONS[s-1].eyebrow.toLocaleLowerCase('fr-FR');
  $('step-count').textContent=String(s+1).padStart(2,'0')+' / '+String(TOTAL).padStart(2,'0');
  const pct=Math.round(s/(TOTAL-1)*100);$('progress-fill').style.width=pct+'%';$('progress').setAttribute('aria-valuenow',String(pct));
  $('back').hidden=s===0;$('skip').hidden=!question;
  $('next').innerHTML='';$('next').append(document.createTextNode(review?'Créer 3 propositions':'Continuer '));
  if(!review){const arrow=document.createElement('span');arrow.setAttribute('aria-hidden','true');arrow.textContent='→';$('next').append(arrow)}
  if(question)renderQuestion();
  if(review)renderReview();
  error('');updateContent();
  if(window.scrollY>100)window.scrollTo({top:0,behavior:'auto'});
  if(shouldFocus)focusStep();
 }
 function validateContent(){
  const value=$('source-content').value.trim();if(!value){error('Ajoutez votre contenu avant de continuer.');$('source-content').focus();return false}
  if(value.length>MAX_CONTENT){error('Contenu trop long. Limite de 16 000 caractères.');return false}
  return true;
 }
 function next(){
  if(isBusy)return;
  if(state.step===0&&!validateContent())return;
  persistCustom();
  if(state.step===TOTAL-1){submit();return}
  state.step++;render()
 }
 function prev(){if(isBusy||state.step===0)return;move(state.step-1)}
 function skip(){if(isBusy||!activeQuestion())return;state.answers[activeQuestion().id]='';$('custom-panel').hidden=true;$('custom-answer').value='';state.step++;render()}
 function submit(){
  if(!validateContent())return;
  isBusy=true;$('next').disabled=true;
  const payload={
   version:1,
   createdAt:Date.now(),
   content:$('source-content').value.trim(),
   context:{...state.answers}
  };
  try{sessionStorage.setItem(STORE_PENDING,JSON.stringify(payload));sessionStorage.removeItem(STORE_DRAFT);location.assign('./studio.html?guided=1')}
  catch(e){error('Le navigateur bloque la transmission entre les pages. Votre contenu est toujours présent : téléchargez une copie avant de quitter.');$('backup-draft').hidden=false;isBusy=false;$('next').disabled=false}
 }
 function toggleCustom(){
  const box=$('custom-panel');const show=box.hidden;
  if(!show)persistCustom();
  box.hidden=!show;$('custom-toggle').setAttribute('aria-expanded',String(show));
  if(show)$('custom-answer').focus()
 }
 // Voice is an optional browser capability. No audio is sent to Studio's backend.
 function stopVoice(){if(recognition){try{recognition.stop()}catch{}}}
 function beginVoice(){
  if(recognition)return;
  if(!window.isSecureContext){$('voice-notice').textContent='La dictée requiert une connexion HTTPS ou localhost.';return}
  if(navigator.onLine===false)$('voice-notice').textContent='Vous êtes hors ligne. La dictée ne fonctionnera que si votre navigateur prend en charge la reconnaissance locale.';
  const API=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!API){$('voice-notice').textContent='Dictée indisponible sur ce navigateur. Saisissez votre contenu au clavier.';return}
  try{
   const r=new API();recognition=r;r.lang='fr-FR';r.continuous=true;r.interimResults=true;
   originalSpeech=$('source-content').value.trim();speechHadResult=false;
   $('mic-start').setAttribute('aria-pressed','true');$('mic-start').hidden=true;$('mic-stop').hidden=false;
   $('voice-notice').textContent='Dictée en cours. Terminer lorsque vous avez fini.';
   r.onresult=event=>{
    if(recognition!==r)return;
    // event.results contient les segments finaux ET provisoires de la session.
    // On reconstruit le transcript une fois à chaque événement.
    const segments=[];for(let i=0;i<event.results.length;i++){const value=text(event.results[i][0]?.transcript).trim();if(value)segments.push(value)}
    const transcript=segments.join(' ');speechHadResult=!!transcript;
    const prefix=originalSpeech?originalSpeech+'\n':'';
    $('source-content').value=(prefix+transcript).slice(0,MAX_CONTENT);updateContent();
   };
   r.onerror=e=>{if(recognition!==r)return;$('voice-notice').textContent='Dictée interrompue : '+(e.error||'erreur du navigateur')+'. Votre texte reste modifiable.'};
   r.onend=()=>{if(recognition!==r)return;recognition=null;$('mic-start').hidden=false;$('mic-start').setAttribute('aria-pressed','false');$('mic-stop').hidden=true;if(speechHadResult)$('voice-notice').textContent='Dictée ajoutée au contenu. Relisez avant de continuer.';updateContent();
    const continuation=afterVoice;afterVoice=null;if(typeof continuation==='function')continuation()};
   r.start();
  }catch{recognition=null;$('mic-start').hidden=false;$('mic-stop').hidden=true;$('voice-notice').textContent='Impossible de démarrer la dictée. Vérifiez l’autorisation du micro.'}
 }
 $('backup-draft').addEventListener('click',()=>{
  const data={version:1,content:$('source-content').value,context:{...state.answers},exportedAt:new Date().toISOString()};
  const file=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(file),a=document.createElement('a');
  a.href=url;a.download='studio-brouillon.json';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1200);
 });
 $('mic-start').addEventListener('click',beginVoice);
 $('mic-stop').addEventListener('click',stopVoice);
 $('next').addEventListener('click',()=>{if(recognition){afterVoice=next;stopVoice()}else next()});
 $('back').addEventListener('click',prev);
 $('skip').addEventListener('click',skip);
 $('custom-toggle').addEventListener('click',toggleCustom);
 $('custom-answer').addEventListener('input',persistCustom);
 $('custom-answer').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();next()}});
 $('source-content').addEventListener('input',()=>{
  if(recognition){
   const r=recognition;recognition=null;afterVoice=null;
   try{r.abort()}catch{}
   $('mic-start').hidden=false;$('mic-start').setAttribute('aria-pressed','false');
   $('mic-stop').hidden=true;
   $('voice-notice').textContent='Dictée arrêtée : vos modifications manuelles sont conservées.';
  }
  updateContent()
 });
 document.querySelectorAll('[data-edit-step]').forEach(b=>b.addEventListener('click',()=>{state.step=Number(b.dataset.editStep);render()}));
 restoreDraft();render(false);
 if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./sw.js').catch(()=>{});
 if(window.visualViewport){
  const adjust=()=>{const v=window.visualViewport;document.documentElement.style.setProperty('--keyboard-lift',Math.max(0,window.innerHeight-v.height-v.offsetTop)+'px')};
  window.visualViewport.addEventListener('resize',adjust);window.visualViewport.addEventListener('scroll',adjust);adjust();
 }
 
})();
