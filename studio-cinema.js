'use strict';
/* Director's room: deterministic, editable compositions. No external API required. */
(()=>{
const get=id=>document.getElementById(id);
const styles=[
 {name:'01 / Prestige — champagne & noir',bg:'#101211',ink:'#f7f0e2',accent:'#d7b982',soft:'#36392f',light:'#7c7059',font:'Georgia',body:'Inter'},
 {name:'02 / Odyssey — bleu nuit',bg:'#070e1c',ink:'#e9f2ff',accent:'#70c9ea',soft:'#172b46',light:'#3a668a',font:'Inter',body:'Inter'},
 {name:'03 / Indépendant — film d’auteur',bg:'#1d2018',ink:'#efecce',accent:'#e9ab69',soft:'#474a34',light:'#887b54',font:'Georgia',body:'Inter'},
 {name:'04 / Éditorial — ivoire & encre',bg:'#f3ede1',ink:'#202d28',accent:'#9a6d3d',soft:'#e3d6c3',light:'#b8a78d',font:'Georgia',body:'Inter'},
 {name:'05 / Noir — rouge signature',bg:'#111111',ink:'#f6f1e8',accent:'#e34f42',soft:'#303030',light:'#6d302c',font:'Inter',body:'Inter'},
 {name:'06 / Horizon — désert minéral',bg:'#e8d1b3',ink:'#39271f',accent:'#9b4635',soft:'#cba78a',light:'#b67552',font:'Georgia',body:'Inter'},
 {name:'07 / Neon — science-fiction',bg:'#110d23',ink:'#f3ecff',accent:'#d9a1f4',soft:'#30234c',light:'#704d9e',font:'Inter',body:'Inter'},
 {name:'08 / Documentary — glacier',bg:'#e6edf0',ink:'#142c39',accent:'#126b7c',soft:'#c1d3da',light:'#89aab7',font:'Inter',body:'Inter'},
 {name:'09 / Iris — lavande nocturne',bg:'#2b1749',ink:'#fbf2ff',accent:'#e5a8d1',soft:'#62417d',light:'#b182c9',font:'Georgia',body:'Inter'},
 {name:'10 / Chrome — bleu électrique',bg:'#17283c',ink:'#f0f8ff',accent:'#94c8ed',soft:'#344f68',light:'#657fa7',font:'Inter',body:'Inter'},
 {name:'11 / Corail — lumière douce',bg:'#f3bcae',ink:'#3b2645',accent:'#7e4c96',soft:'#f9e3dd',light:'#d67b87',font:'Georgia',body:'Inter'},
 {name:'12 / Silence — papier ivoire',bg:'#fbf7f0',ink:'#392b3e',accent:'#ad7aa7',soft:'#eae5de',light:'#b7a5a9',font:'Georgia',body:'Inter'},
 {name:'13 / Botanique — vert profond',bg:'#204439',ink:'#f6efdb',accent:'#b6d59a',soft:'#47715c',light:'#7cae8c',font:'Georgia',body:'Inter'}
];
const layouts=['Affiche héroïque','Éclipse / science-fiction','Manifeste typographique','Éditorial asymétrique','Séquence / storyboard','Écran divisé','Galerie de détails','Chiffre monumental'];
const style=()=>styles[Number(get('cinema-style').value)]||styles[0];
function art(p,s){
 const W=p.w,H=p.h,U=Math.min(W,H);const objects=p.objects;
 function sh(type,x,y,w,h,fill,extra={}){const o=Object.assign(shape(type,x,y,w,h,fill),extra);objects.push(o);return o}
 function rect(x,y,w,h,fill,extra={}){return sh('rect',x,y,w,h,fill,extra)}
 function orb(x,y,w,h,c1,c2,opacity=1){return sh('ellipse',x,y,w,h,c1,{gradient:'radial',fill2:c2,opacity})}
 function line(x,y,w,h,fill,extra={}){return sh('line',x,y,w,h,fill,Object.assign({strokeWidth:Math.max(1,U*.002)},extra))}
 function txt(text,x,y,w,h,size,fill=s.ink,weight=400,font=s.body,align='left'){
   if(!text)return null;const t=textObject(text,x,y,w,h,Math.max(8,size),fill,font,weight);t.align=align;
   while(t.size>8&&(lines(t).length*t.size*1.22>h+t.size*.2||lines(t).some(str=>measure.measureText(str).width>w+1)))t.size=Math.max(8,t.size*.94);
   objects.push(t);return t;
 }
 return {W,H,U,rect,orb,line,txt,sh};
}
function buildCinema({title,kicker,copy,style:s,layout,w,h}){
 const p=page(w,h);p.bg=s.bg;const a=art(p,s),{W,H,U,rect,orb,line,txt}=a;const m=U*.065;const portrait=H>W*1.12;const body=copy.filter(Boolean);const footerY=H-m*.85;const usable=W-2*m;const innerH=H-2*m;
 const bg=()=>rect(0,0,W,H,s.bg,{gradient:'linear',fill2:s.soft,angle:145});
 const label=(x=m,y=m)=>txt(kicker||'DIRECTION ARTISTIQUE',x,y,W-2*x,U*.05,U*.018,s.accent,700);
 const foot=()=>{line(m,footerY-U*.015,usable,0.5,s.accent,{opacity:.55})};
 function bodyStack(items,x,y,bw,bh,color=s.ink){if(!items.length)return;const rh=bh/items.length;items.forEach((v,i)=>{txt(v,x,y+i*rh,bw,rh-U*.008,Math.min(U*.034,rh*.32),color,400)})}
 function captioned(items,x,y,bw,bh){if(!items.length)return;const count=items.length,rh=bh/count;items.forEach((v,i)=>{line(x,y+i*rh,bw,0.5,s.accent,{opacity:.6});txt(String(i+1).padStart(2,'0'),x,y+i*rh+U*.012,bw*.15,rh*.5,U*.026,s.accent,700);txt(v,x+bw*.17,y+i*rh+U*.012,bw*.83,rh-U*.02,Math.min(U*.034,rh*.32),s.ink,400)})}
 bg();
 if(layout===0){
   const ow=portrait?W*.74:U*.76,oh=ow;
   const ox=portrait?(W-ow)/2:W-m-ow,oy=portrait?H*.23:H*.12;
   orb(ox,oy,ow,oh,s.accent,s.soft,.92);orb(ox+ow*.11,oy+oh*.11,ow*.78,oh*.78,s.light,s.bg,.95);
   line(ox+ow*.08,oy+oh*.48,ow*.84,0.5,s.accent,{opacity:.4});
   label();const tw=portrait?usable:W*.52;const ty=portrait?H*.12:H*.2;
   txt(title,m,ty,tw,portrait?H*.19:H*.48,U*.108,s.ink,700,s.font);
   bodyStack(body,m,portrait?H*.69:H*.69,portrait?usable:W*.55,H*.19);
   foot();
 }else if(layout===1){
   const size=Math.min(W*.78,H*.68),x=(W-size)/2,y=H*.12;
   orb(x,y,size,size,s.accent,s.bg,.88);orb(x+size*.06,y+size*.06,size*.88,size*.88,s.bg,s.soft,1);
   orb(x+size*.15,y+size*.15,size*.7,size*.7,s.light,s.bg,.82);
   label();txt(title,m,H*.33,usable,H*.26,U*.105,s.ink,700,s.font,'center');
   bodyStack(body,m+usable*.1,H*.73,usable*.8,H*.14);foot();
 }else if(layout===2){
   rect(0,0,U*.014,H,s.accent);label();
   txt(title,m,H*.17,usable,H*.45,U*.16,s.ink,700,s.font);
   line(m,H*.64,usable,0.5,s.accent);bodyStack(body,m,H*.67,usable,H*.20);foot();
 }else if(layout===3){
   label();const half=portrait?usable:W*.44;
   txt(title,m,H*.14,half,H*.29,U*.09,s.ink,700,s.font);
   if(portrait){rect(m,H*.43,usable,H*.15,s.accent,{gradient:'linear',fill2:s.light,angle:0});captioned(body,m,H*.63,usable,H*.24)}
   else{rect(W*.57,m+U*.055,W*.36,H*.66,s.soft,{gradient:'linear',fill2:s.light,angle:135});orb(W*.62,H*.20,W*.24,H*.45,s.accent,s.bg,.85);captioned(body,m,H*.48,half,H*.38)}
   foot();
 }else if(layout===4){
   label();txt(title,m,H*.13,usable,H*.19,U*.08,s.ink,700,s.font);
   const count=Math.max(1,body.length),cols=portrait?1:Math.min(count,3),rows=Math.ceil(count/cols),gap=U*.025,cw=(usable-(cols-1)*gap)/cols,ch=(H*.51-(rows-1)*gap)/rows;
   (body.length?body:['']).forEach((v,i)=>{const x=m+i%cols*(cw+gap),y=H*.36+Math.floor(i/cols)*(ch+gap);rect(x,y,cw,ch,s.soft,{gradient:'linear',fill2:s.bg,angle:90});txt('SCÈNE '+String(i+1).padStart(2,'0'),x+gap,y+gap,cw-2*gap,ch*.23,U*.018,s.accent,700);txt(v,x+gap,y+ch*.30,cw-2*gap,ch*.62-gap,U*.041,s.ink,700,s.body)});
   foot();
 }else if(layout===5){
   const split=portrait?H*.48:W*.53;
   if(portrait){rect(0,split,W,H-split,s.soft,{gradient:'linear',fill2:s.bg,angle:135});label();txt(title,m,H*.15,usable,H*.27,U*.1,s.ink,700,s.font);bodyStack(body,m,split+U*.07,usable,H-split-U*.18,s.ink)}
   else{rect(split,0,W-split,H,s.soft,{gradient:'linear',fill2:s.bg,angle:125});label();txt(title,m,H*.2,split-m*2,H*.60,U*.10,s.ink,700,s.font);bodyStack(body,split+m,H*.2,W-split-2*m,H*.60,s.ink)}
   foot();
 }else if(layout===6){
   label();txt(title,m,H*.13,usable,H*.24,U*.085,s.ink,700,s.font);
   const n=Math.max(1,body.length),cols=portrait?2:Math.min(3,n),rows=Math.ceil(n/cols),gap=U*.023,cw=(usable-(cols-1)*gap)/cols,ch=(H*.49-(rows-1)*gap)/rows;
   (body.length?body:['']).forEach((v,i)=>{const x=m+i%cols*(cw+gap),y=H*.40+Math.floor(i/cols)*(ch+gap);rect(x,y,cw,ch,s.soft,{gradient:'linear',fill2:s.bg,angle:45+i*40});orb(x+cw*.6,y+ch*.06,cw*.32,ch*.36,s.accent,s.soft,.8);txt(String(i+1).padStart(2,'0'),x+gap,y+gap,cw*.45,ch*.28,U*.036,s.accent,700);txt(v,x+gap,y+ch*.41,cw-2*gap,ch*.55-gap,U*.035,s.ink,700)});
   foot();
 }else{
   const first=body[0]||title,metric=first.match(/[-+−]?\d[\d\s,.]*\s?(?:%|€|[kKmM]|×)?/);
   label();const main=metric?metric[0].trim():title;
   txt(main,m,H*.12,usable,H*.41,U*.23,s.accent,700,s.font,'center');
   txt(metric?title:'',m,H*.55,usable,H*.13,U*.065,s.ink,700,s.font,'center');
   bodyStack(metric?body:body,m,H*.69,usable,H*.17);foot();
 }
 return p;
}
function form(){const [w,h]=get('cinema-format').value.split(',').map(Number);return{title:get('cinema-title').value.trim(),kicker:get('cinema-kicker').value.trim(),copy:get('cinema-copy').value.split(/\n+/).map(v=>v.trim()).filter(Boolean),style:style(),layout:Number(get('cinema-layout').value),w,h}}
function showSwatches(){const root=get('cinema-swatches');root.replaceChildren();['bg','ink','accent','soft','light'].forEach(k=>{const span=el('span',{title:style()[k]});span.style.background=style()[k];root.append(span)})}
function readBrief(){const text=get('brief').value.trim(),parts=text.split(/\n+/).map(x=>x.trim()).filter(Boolean);if(!parts.length){status('Ajoutez ou dictez un brief dans Créer.');return}if(parts[0].length>160){get('cinema-title').value='';get('cinema-copy').value=text;status('Brief transféré. Renseignez une accroche courte.')}else{get('cinema-title').value=parts.shift();get('cinema-copy').value=parts.join('\n');status('Brief transféré dans Direction artistique')}}
function explore(){const f=form();if(!f.title){status('Ajoutez une accroche.');get('cinema-title').focus();return}if(f.copy.length>5){status('Plus de 5 messages : utilisez le storyboard pour éviter de perdre du contenu.');return}const root=get('cinema-previews');root.replaceChildren();[f.layout,(f.layout+3)%layouts.length,(f.layout+5)%layouts.length].forEach(i=>{const p=buildCinema({...f,layout:i});const b=button('',()=>{if(current().objects.length&&!confirm('Remplacer la page active par cette composition ?'))return;applyPage(p);status('Mise en scène appliquée')},'concept'),s=svg('svg');draw(p,s);b.append(s,el('strong',{},layouts[i]));root.append(b)});status('3 mises en scène éditables')}
async function series(){const f=form();if(!f.title){status('Ajoutez une accroche');return}if(f.copy.length>48){status('Limite : 48 messages par storyboard.');return}const chunks=[];for(let i=0;i<f.copy.length;i+=3)chunks.push(f.copy.slice(i,i+3));const pages=[buildCinema({...f,layout:0,copy:[]}),...chunks.map((copy,i)=>buildCinema({...f,title:f.title,kicker:(f.kicker||'CHAPITRE')+' / '+String(i+1).padStart(2,'0'),layout:[3,4,5,6,2][i%5],copy}))];if(!confirm('Créer '+pages.length+' pages dans un nouveau projet ? Le projet courant sera conservé.'))return;try{await save(false,true)}catch{status('Storyboard annulé : projet courant non sauvegardé. Exportez-le en JSON.');return}doc=fresh();doc.name=f.title;doc.pages=pages;selected=null;undoStack=[];redoStack=[];changed();status('Storyboard créé : '+pages.length+' pages');document.dispatchEvent(new CustomEvent('studio:creation-ready'))}
function rgb(hex){return[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]}
function nearest(hex,source,target){if(!/^#[0-9a-f]{6}$/i.test(hex))return hex;const c=rgb(hex);const keys=['bg','ink','accent','soft','light'];const distance=k=>rgb(source[k]).reduce((a,v,i)=>a+(v-c[i])**2,0);keys.sort((a,b)=>distance(a)-distance(b));return target[keys[0]]}
function regrade(all){const s=style(),pages=all?doc.pages:[current()];if(!confirm('Appliquer la nouvelle palette aux éléments non verrouillés ?'))return;mutate(()=>{for(const p of pages){const source=styles.find(x=>x.bg.toLowerCase()===p.bg.toLowerCase());const old=p.bg;p.bg=s.bg;for(const o of p.objects){if(o.locked||o.type==='image')continue;if(source){o.fill=nearest(o.fill,source,s);if(o.fill2)o.fill2=nearest(o.fill2,source,s)}else if(o.type==='text')o.fill=s.ink;else if(o.fill===old)o.fill=s.bg;else{o.fill=s.accent;if(o.fill2)o.fill2=s.soft}}}});status(all?'Palette harmonisée sur toutes les pages':'Palette appliquée')}
const assetNames=['Lueur optique','Halo planétaire','Cadre cinéma','Filets éditoriaux','Monolithe','Architecture'];
function assetParts(index,p,s){const W=p.w,H=p.h,U=Math.min(W,H),q=page(W,H),a=art(q,s);switch(index){case 0:a.orb(W*.56,H*.1,U*.64,U*.64,s.accent,s.bg,.68);break;case 1:a.orb(W*.35,H*.15,U*.68,U*.68,s.accent,s.soft,.95);a.orb(W*.35+U*.045,H*.15+U*.045,U*.59,U*.59,s.bg,s.light,.96);break;case 2:a.rect(0,0,W,H*.08,s.bg);a.rect(0,H*.92,W,H*.08,s.bg);break;case 3:for(let i=0;i<3;i++)a.line(U*.06,H*(.16+i*.06),W-U*.12,.5,s.accent,{opacity:.7});break;case 4:a.rect(W*.66,H*.08,W*.24,H*.78,s.light,{gradient:'linear',fill2:s.bg,angle:135});break;case 5:for(let i=0;i<4;i++)a.rect(W*.64+i*U*.045,H*.22+i*U*.05,U*.26,U*.46,s.soft,{gradient:'linear',fill2:s.accent,angle:45,opacity:.85});break}return q.objects}
function assets(){const root=get('cinema-assets');root.replaceChildren();assetNames.forEach((name,i)=>{const b=button('',()=>{const p=current(),parts=assetParts(i,p,style());if(p.objects.length+parts.length>200){status('Limite de 200 calques par page');return}mutate(()=>{p.objects.push(...parts);selected=parts[0]?.id||null});status(name+' ajouté')});const q=page(1600,900);q.bg=style().bg;q.objects=assetParts(i,q,style());const s=svg('svg');draw(q,s);b.append(s,el('span',{},name));root.append(b)})}
let playing=0;
function showSlide(){const p=doc.pages[playing],screen=get('cinema-screen'),s=svg('svg',{role:'img','aria-label':'Page '+(playing+1)});draw(p,s);screen.replaceChildren(s);get('cinema-count').textContent=(playing+1)+' / '+doc.pages.length;get('cinema-prev').disabled=playing===0;get('cinema-next').disabled=playing===doc.pages.length-1}
function step(n){playing=clamp(playing+n,0,doc.pages.length-1);showSlide()}
function present(){playing=doc.active;showSlide();get('cinema-player').showModal()}
function align(){const o=obj(),p=current();if(!o||o.locked){status('Sélectionnez un calque non verrouillé');return}mutate(()=>{o.x=(p.w-o.w)/2;o.y=(p.h-o.h)/2});status('Calque centré')}
function load(src,test){if(test())return Promise.resolve();return new Promise((resolve,reject)=>{const script=el('script',{src});script.onload=()=>test()?resolve():reject(Error('Bibliothèque indisponible'));script.onerror=()=>reject(Error('Chargement impossible : '+src));document.head.append(script)})}
const dataURL=blob=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob)});
const filename=()=>doc.name.replace(/[^\p{L}\p{N}_-]+/gu,'-')||'studio';
async function pdfExport(){await load('vendor/jspdf.umd.min.js',()=>!!window.jspdf?.jsPDF);const {jsPDF}=window.jspdf;const p0=doc.pages[0];const mm=p=>[p.w*0.264583333,p.h*0.264583333];const orient=p=>p.w>=p.h?'landscape':'portrait';const pdf=new jsPDF({orientation:orient(p0),unit:'mm',format:mm(p0),compress:true});for(let i=0;i<doc.pages.length;i++){const p=doc.pages[i],size=mm(p);if(i)pdf.addPage(size,orient(p));const data=await dataURL(await renderPng(p,Math.min(2,4096/Math.max(p.w,p.h))));pdf.addImage(data,'PNG',0,0,...size,undefined,'FAST')}pdf.save(filename()+'.pdf')}
async function pptExport(){await load('vendor/pptxgen.bundle.js',()=>typeof window.PptxGenJS==='function');await document.fonts.ready;const ppt=new window.PptxGenJS();const first=doc.pages[0],sw=13.3333,sh=sw*first.h/first.w;ppt.defineLayout({name:'STUDIO',width:sw,height:sh});ppt.layout='STUDIO';ppt.author='Studio Design Intelligence';ppt.subject='Création éditable';const X=c=>c.replace('#','');
 for(const p of doc.pages){const slide=ppt.addSlide();slide.background={color:X(p.bg)};const k=Math.min(sw/p.w,sh/p.h),dx=(sw-p.w*k)/2,dy=(sh-p.h*k)/2;
  for(const o of p.objects.filter(o=>!o.hidden)){
   const box={x:dx+o.x*k,y:dy+o.y*k,w:o.w*k,h:o.h*k,rotate:((o.rotation%360)+360)%360};
   if(o.type==='text'){slide.addText(lines(o).join('\n'),{...box,fontFace:o.font,fontSize:o.size*k*72,bold:o.weight>=600,color:X(o.fill),transparency:Math.round((1-o.opacity)*100),align:o.align,valign:'top',margin:0,breakLine:false,lineSpacingMultiple:122,fit:'shrink'});continue}
   const simple=['rect','ellipse'].includes(o.type)&&(!o.gradient||o.gradient==='none')&&!(o.radius>0);
   if(simple){slide.addShape(o.type==='rect'?ppt.ShapeType.rect:ppt.ShapeType.ellipse,{...box,line:{transparency:100},fill:{color:X(o.fill),transparency:Math.round((1-o.opacity)*100)}});continue}
   // Complex fills, images and lines are rasterized individually, not flattened into a slide.
   const pad=o.type==='line'?Math.max(4,o.strokeWidth||4):0;const local={w:Math.ceil(o.w+pad*2),h:Math.ceil(o.h+pad*2),bg:'rgba(0,0,0,0)',objects:[{...o,x:pad,y:pad,rotation:0}]};const data=await dataURL(await renderPng(local,Math.min(2,4096/Math.max(local.w,local.h))));slide.addImage({data,...box,x:box.x-pad*k,y:box.y-pad*k,w:local.w*k,h:local.h*k});
  }
 }
 await ppt.writeFile({fileName:filename()+'.pptx'})
}
async function proExport(kind){if(!['pptx','carousel'].includes(kind))return;const b=get('cinema-pro-export');b.disabled=true;status('Export en cours…');try{if(kind==='pptx')await pptExport();else await pdfExport();status('Export terminé')}catch(e){status('Export : '+e.message)}finally{b.disabled=false}}

/* Express — local composition, no network requests and no silent content truncation. */
function expressSplit(text){
 const raw=String(text||'').trim();if(!raw)return null;if(raw.length>16000)throw Error('Brief trop long : 16 000 caractères maximum.');
 const source=raw.split(/\n+/).map(s=>s.trim()).filter(Boolean);
 // Natural dictation often arrives as one paragraph. Preserve words and punctuation.
 if(source.length===1){const sentences=source[0].match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g);if(sentences&&sentences.join('').replace(/\s/g,'')===source[0].replace(/\s/g,'')&&sentences.length>1)source.splice(0,1,...sentences.map(s=>s.trim()))}
 let title=source.shift(),copy=source;
 if(title.length>100){const words=title.split(/\s+/);let short=words.slice(0,9).join(' ');if(short.length>90)short=short.slice(0,87)+'…';copy.unshift(title);title=short}
 const parts=[];for(const paragraph of copy){let chunk='';for(const word of paragraph.split(/\s+/)){if(word.length>200)throw Error('Un mot dépasse 200 caractères : raccourcissez-le.');if(chunk&&chunk.length+word.length+1>170){parts.push(chunk);chunk=word}else chunk=chunk?chunk+' '+word:word}if(chunk)parts.push(chunk)}
 if(parts.length>144)throw Error('Plus de 144 blocs : divisez le brief en plusieurs projets.');
 return{title,copy:parts};
}
function expressPlans(f,choice,round=0){
 const suggested=Number.isInteger(f.suggestedStyle)?f.suggestedStyle:0;
 const guide=f.guide||null;
 const mood={
 premium:[3,0,8,11],modern:[9,7,11,3],impact:[10,4,6,8],
 minimal:[11,3,7,0],future:[9,1,6,8],nature:[12,5,2,3],warm:[10,5,3,2]
 };
 const audiences={clients:[0,3,5],professionnels:[3,7,0],equipe:[3,1,2],public:[1,3,0]};
 const recommended=mood[guide?.mood]||audiences[guide?.audience]||[suggested,3,1];
 const base=[...new Set([...recommended,suggested,3,1,0,4,5,6,7,2])];
 const offset=round===0?0:(round*2)%base.length;
 const styleSet=choice==='auto'?[0,1,2].map(i=>base[(i+offset)%base.length]):[Number(choice),Number(choice),Number(choice)];
 const one=f.copy.length<=3&&(!f.forceSeries||!f.copy.length);
 const byGoal={informer:[3,6,2],convaincre:[0,2,5],inspirer:[1,0,3],former:[4,3,6]};
 const preferred=byGoal[guide?.goal]||[0,3,2];
 return styleSet.map((index,i)=>{const s=styles[index],firstLayout=(preferred[i]+round*2)%8,detailLayouts=[3,4,6,5];const cfg={...f,style:s};let pages;
 if(one)pages=[buildCinema({...cfg,layout:firstLayout})];
 else{pages=[buildCinema({...cfg,layout:firstLayout,copy:[]})];for(let k=0;k<f.copy.length;k+=3){pages.push(buildCinema({...cfg,layout:detailLayouts[(k/3+i)%detailLayouts.length],copy:f.copy.slice(k,k+3),kicker:'PARTIE '+String(k/3+1).padStart(2,'0')}))}}
 return{label:choice==='auto'?s.name.replace(/^\d+\s*\/\s*/,''):layouts[firstLayout],pages,guide};
 })
}
function expressInfer(raw){
 const s=raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const format=/\b(story|reel|tiktok|9\s*:\s*16)\b/.test(s)?'1080,1920':/\b(carrousel|carousel|linkedin|instagram|affiche|poster|4\s*:\s*5)\b/.test(s)?'1080,1350':/\b(a4|fiche|imprimer)\b/.test(s)?'794,1123':/\b(carre|1\s*:\s*1)\b/.test(s)?'1080,1080':/\b(21\s*:\s*9|2[.,]35\s*:\s*1)\b/.test(s)?'1920,816':'1600,900';
 const suggestedStyle=/\b(bleu nuit|technolog|futur|scientifique|digital|numerique|ia)\w*/.test(s)?1:/\b(ivoire|magazine|editorial|minimaliste|sobre)\b/.test(s)?3:/\b(rouge|dramatique|noir)\b/.test(s)?4:/\b(chaud|desert|terre|sable)\b/.test(s)?5:/\b(neon|violet)\b/.test(s)?6:/\b(data|statistique|chiffre|rapport)\w*/.test(s)?7:0;
 const forceSeries=/\b(carrousel|carousel|diaporama|slides|presentation multipage)\b/.test(s);
 return{format,suggestedStyle,forceSeries};
}
function expressInput(){const raw=get('brief').value;const info=expressSplit(raw);if(!info)throw Error('Écrivez ou dictez votre idée.');const inferred=expressInfer(raw);const chosen=get('format').value;const [w,h]=(chosen==='auto'?inferred.format:chosen).split(',').map(Number);const guide=window.STUDIO_GUIDE_CONTEXT||null;return{...info,...inferred,forceSeries:inferred.forceSeries||guide?.medium==='carrousel',w,h,kicker:'',guide}}
let remixRound=0;
function simpleScreen(results){get('simple-compose').hidden=results;get('simple-results').hidden=!results;get('library').scrollTop=0;}
let expressBusy=false;
async function expressUse(plan,title){if(expressBusy)return;expressBusy=true;const msg=get('express-status'),main=document.querySelector('main'),header=document.querySelector('header');main.inert=true;header.inert=true;try{const old=clone(doc);await writeQueue;await writeProject(old);projectCache=[old,...projectCache.filter(p=>p.id!==old.id)];doc=fresh();doc.name=title;doc.pages=clone(plan.pages);doc.creativeBrief=plan.guide?{...plan.guide}:null;selected=null;undoStack=[];redoStack=[];changed();msg.textContent='Projet créé : '+doc.pages.length+' page(s). Modifiez les éléments directement.';status('Nouvelle création prête');document.dispatchEvent(new CustomEvent('studio:creation-ready'))}catch(e){msg.textContent='Impossible de sauvegarder le projet courant : '+e.message+'. Exportez-le en JSON avant de réessayer.'}finally{expressBusy=false;main.inert=false;header.inert=false}}
async function expressGenerate(){const msg=get('express-status'),root=get('concept-list'),b=get('concepts');if(expressBusy)return;root.replaceChildren();b.disabled=true;try{const f=expressInput();await document.fonts.ready;const plans=expressPlans(f,get('express-style').value,remixRound);for(const [i,plan] of plans.entries()){const item=button('',()=>expressUse(plan,f.title),'concept'),s=svg('svg');draw(plan.pages[0],s);item.append(s);if(i===0)item.append(el('div',{class:'simple-recommended'},'Suggestion'));item.append(el('strong',{},plan.label),el('small',{},plan.pages.length+' page(s) · toucher pour modifier'));root.append(item)}msg.textContent='3 propositions locales. '+(plans[0].pages.length>1?'Tous les messages sont répartis sur '+plans[0].pages.length+' pages.':'Choisissez votre direction visuelle.');simpleScreen(true);status('Propositions prêtes');galleryUpdate();document.dispatchEvent(new CustomEvent('studio:proposals-ready'))}catch(e){msg.textContent=e.message;status(e.message)}finally{b.disabled=false}}

/* Accessible carousel, powered by existing vector previews. */
const galleryRoot=get('concept-list');
function gallerySlides(){return Array.from(galleryRoot.querySelectorAll('.concept'))}
function galleryIndex(){
 const slides=gallerySlides();if(!slides.length)return 0;
 let closest=0,best=Infinity;
 for(let i=0;i<slides.length;i++){
  const diff=Math.abs(slides[i].getBoundingClientRect().left-galleryRoot.getBoundingClientRect().left);
  if(diff<best){best=diff;closest=i}
 }return closest
}
function galleryUpdate(){
 const slides=gallerySlides(),index=galleryIndex();
 get('gallery-count').textContent=slides.length?String(index+1)+' / '+slides.length:'0 / 0';
 get('gallery-prev').disabled=!slides.length||index===0;
 get('gallery-next').disabled=!slides.length||index===slides.length-1
}
function galleryMove(delta){
 const slides=gallerySlides();if(!slides.length)return;
 const target=slides[Math.max(0,Math.min(slides.length-1,galleryIndex()+delta))];
 if(!target)return;
 const left=galleryRoot.scrollLeft+target.getBoundingClientRect().left-galleryRoot.getBoundingClientRect().left;
 galleryRoot.scrollTo({left,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
get('gallery-prev').onclick=()=>galleryMove(-1);
get('gallery-next').onclick=()=>galleryMove(1);
galleryRoot.addEventListener('scroll',galleryUpdate,{passive:true});
window.addEventListener('resize',galleryUpdate);

styles.forEach((s,i)=>get('express-style').append(el('option',{value:i},s.name.replace(/^\d+\s*\/\s*/,''))));
get('concepts').onclick=()=>{remixRound=0;expressGenerate()};
get('simple-back').onclick=()=>{simpleScreen(false);get('brief').focus()};
get('simple-remix').onclick=()=>{remixRound=(remixRound+1)%4;expressGenerate()};
get('simple-tools').onclick=()=>{const w=document.querySelector('.workspace'),b=get('simple-tools'),open=w.dataset.simpleTools!=='open';w.dataset.simpleTools=open?'open':'closed';b.setAttribute('aria-expanded',String(open));requestAnimationFrame(fit)};
for(const id of ['brief','format','express-style'])get(id).addEventListener('input',()=>{get('concept-list').replaceChildren();get('express-status').textContent='';get('express-image-prompt').hidden=true;get('express-copy').hidden=true;simpleScreen(false)});
get('express-example').onclick=()=>{if(get('brief').value.trim()&&!confirm('Remplacer le brief actuel par un exemple ?'))return;get('brief').value='Les agents IA changent la donne\nComprendre un objectif\nAgir dans les outils du quotidien\nGarder la validation humaine';get('brief').dispatchEvent(new Event('input',{bubbles:true}));get('express-status').textContent='Exemple prêt. Touchez Créer mon visuel.'};
get('express-clear').onclick=()=>{if(get('brief').value.trim()&&!confirm('Effacer le brief ?'))return;get('brief').value='';get('concept-list').replaceChildren();get('express-status').textContent='';get('brief').focus()};
get('express-prompt').onclick=()=>{try{const f=expressInput(),choice=get('express-style').value,s=styles[choice==='auto'?f.suggestedStyle:Number(choice)];const prompt='Crée une illustration éditoriale cinématographique, sans texte ni logo. Sujet : '+f.title+'. Contexte : '+f.copy.join(' ; ')+'. Format : '+f.w+':'+f.h+'. Direction artistique : '+s.name+'. Palette : '+[s.bg,s.ink,s.accent,s.soft].join(', ')+'. Composition lisible, point focal fort, lumière travaillée, réserver une zone calme pour un titre ajouté ensuite.';get('express-image-prompt').value=prompt;get('express-image-prompt').hidden=false;get('express-copy').hidden=false}catch(e){get('express-status').textContent=e.message}};
get('express-copy').onclick=async()=>{const t=get('express-image-prompt');try{await navigator.clipboard.writeText(t.value);get('express-status').textContent='Prompt copié. Collez-le dans votre outil IA habituel.'}catch{t.focus();t.select();get('express-status').textContent='Copiez le texte sélectionné manuellement.'}};
get('express-import').onclick=()=>{document.querySelector('[data-tab=elements]').click();get('image').click()};
get('express-png').onclick=async()=>{const b=get('express-png');b.disabled=true;try{await exportFile('png');status('PNG exporté')}catch(e){status(e.message)}finally{b.disabled=false}};

styles.forEach((s,i)=>get('cinema-style').append(el('option',{value:i},s.name)));layouts.forEach((s,i)=>get('cinema-layout').append(el('option',{value:i},s)));
get('cinema-style').onchange=()=>{showSwatches();assets()};get('cinema-brief').onclick=readBrief;get('cinema-generate').onclick=explore;get('cinema-series').onclick=series;get('cinema-regrade').onclick=()=>regrade(false);get('cinema-regrade-all').onclick=()=>regrade(true);get('cinema-align').onclick=align;get('cinema-present').onclick=present;get('cinema-prev').onclick=()=>step(-1);get('cinema-next').onclick=()=>step(1);get('cinema-close').onclick=()=>get('cinema-player').close();get('cinema-player').addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();step(1)}if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}});
get('cinema-pro-export').onclick=()=>{const d=get('cinema-export-dialog');d.returnValue='cancel';d.showModal()};get('cinema-export-dialog').addEventListener('close',()=>proExport(get('cinema-export-dialog').returnValue));get('export-dialog').addEventListener('close',()=>{const v=get('export-dialog').returnValue;if(['pptx','carousel'].includes(v))proExport(v)});
showSwatches();assets();
// Fonts may still be loading on first paint; redraw the gallery once available.
document.fonts.ready.then(assets);
})();