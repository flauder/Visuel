/* Shared, deterministic checks. No browser APIs required. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.StudioQuality=factory()})(globalThis,function(){
 'use strict';
 const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
 function luminance(c){if(!hex(c))return null;const a=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]}
 function contrast(a,b){const x=luminance(a),y=luminance(b);return x===null||y===null?null:(Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
 function bounds(o){const r=(Number(o.rotation)||0)*Math.PI/180,c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r)),w=o.w*c+o.h*s,h=o.w*s+o.h*c;return{x:o.x+(o.w-w)/2,y:o.y+(o.h-h)/2,w,h}}
 function inspect(pages,measure){
  const issues=[];
  if(!Array.isArray(pages))return issues;
  pages.forEach((p,index)=>{
   const add=(code,severity,o,message,fix)=>issues.push({page:index,id:o?.id||null,code,severity,message,fix:fix||null});
   const objects=(p.objects||[]).filter(o=>!o.hidden);
   if(!objects.length)add('empty','warning',null,'Page vide.');
   for(const o of objects){
    const b=bounds(o);
    if(b.x<-.5||b.y<-.5||b.x+b.w>p.w+.5||b.y+b.h>p.h+.5)add('bounds','error',o,'Élément en dehors de la page.');
    if(o.type!=='text')continue;
    if(!String(o.text||'').trim())add('blank','warning',o,'Bloc de texte vide.');
    const ratio=contrast(o.fill,p.bg),large=o.size>=24||(o.weight>=700&&o.size>=19);
    // Backgrounds and photos behind text may differ from the page background.
    const onShape=objects.slice(0,objects.indexOf(o)).some(q=>['rect','ellipse','image'].includes(q.type)&&q.x<o.x+o.w&&q.x+q.w>o.x&&q.y<o.y+o.h&&q.y+q.h>o.y);
    if(ratio!==null&&!onShape&&ratio<(large?3:4.5))add('contrast','error',o,'Contraste faible sur le fond ('+ratio.toFixed(1)+':1).','contrast');
    if(onShape)add('background','info',o,'Vérifier le contraste sur les éléments sous le texte.');
    if(o.size<Math.min(p.w,p.h)*.018)add('small','warning',o,'Texte potentiellement trop petit à la lecture mobile.');
    if(measure){const m=measure(o);if(m.height>o.h+1||m.width>o.w+1)add('overflow','error',o,'Texte trop grand pour son cadre.','fit')}
   }
  });return issues;
 }
 function safeFix(pages,issues,measure){
  const next=JSON.parse(JSON.stringify(pages));let count=0;
  for(const i of issues){if(!i.fix)continue;const p=next[i.page],o=p?.objects?.find(x=>x.id===i.id);if(!o||o.locked||o.type!=='text')continue;
   if(i.fix==='contrast'){const a=contrast('#000000',p.bg),b=contrast('#ffffff',p.bg);if(a!==null&&b!==null){o.fill=a>=b?'#000000':'#ffffff';count++}}
   if(i.fix==='fit'&&measure){const before=o.size;while(o.size>13){const m=measure(o);if(m.height<=o.h+1&&m.width<=o.w+1)break;o.size=Math.max(13,o.size-1)}if(o.size!==before)count++}
  }return{pages:next,count};
 }
 function command(text){
  const s=String(text||'').toLowerCase().trim(),h=s.match(/#[0-9a-f]{6}\b/);
  if(h&&/fond/.test(s))return{type:'background',value:h[0]};
  if(h&&/couleur/.test(s))return{type:'color',value:h[0]};
  if(/titre/.test(s)&&/grand|agrand/.test(s))return{type:'titleSize',value:1.15};
  if(/titre/.test(s)&&/petit|rédu|redu/.test(s))return{type:'titleSize',value:.87};
  if(/centr/.test(s))return{type:'center'};
  return null;
 }
 return{contrast,inspect,safeFix,command,bounds};
});
