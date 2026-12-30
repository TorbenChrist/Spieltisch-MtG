'use strict';
/* Paket 2: Karten bewegen sich. Nur Optik: verglichen wird, was vor und nach dem Zeichnen zu sehen ist.
   Geflogen wird mit einer Kopie (.flieger) über dem Spiel; nichts hält das Spiel an. */
(()=>{
if(window.BOT)return;
const ruhig=()=>window.stufe?.()===0||document.body.classList.contains('ruhe')||document.hidden||!S||!S.code||S.start;
const HOECHSTENS=12;
document.head.append(el('style',{textContent:`
.flieger{position:fixed;left:0;top:0;margin:0;z-index:35;pointer-events:none;box-shadow:0 18px 26px #000a;will-change:transform,opacity}
.card.imflug{opacity:0!important}
.staubring{position:fixed;z-index:34;pointer-events:none;border-radius:50%;border:3px solid #f3dfa8;box-shadow:0 0 16px #f3dfa8aa}
.funke{position:fixed;z-index:36;pointer-events:none;width:6px;height:6px;border-radius:50%}
body.d3 #hand .card{rotate:var(--fr,0deg);translate:0 var(--fy,0px)}
@media (hover:hover) and (pointer:fine){body.d3 #hand .card:hover{translate:0 calc(var(--fy,0px) - 9px);scale:1.07;rotate:0deg;z-index:2}}`}));

/* ---------- was liegt wo? ---------- */
const mitte=e=>{const r=e.getBoundingClientRect();return r.width?{x:r.left+r.width/2,y:r.top+r.height/2,w:e.offsetWidth||r.width,h:e.offsetHeight||r.height}:null};
const kopf=pid=>{const e=pid===S.pid?$('myhead'):document.querySelector(`#opps .seat[data-pid="${CSS.escape(pid)}"] .head`);const m=e&&mitte(e);return m&&{x:m.x,y:m.y,w:36,h:50}};
function lage(){
  const l=new Map();
  if(!S||!S.code)return l;
  const nimm=(e,pid,zone)=>{const id=e.dataset.id;if(!id)return;l.set(pid+':'+id,{pid,id,zone,e,m:mitte(e)||kopf(pid),tapped:e.classList.contains('tapped'),bild:e.style.backgroundImage,hinten:e.classList.contains('back')})};
  for(const e of $('myboard').querySelectorAll(':scope>.card'))nimm(e,S.pid,'feld');
  for(const e of $('hand').querySelectorAll('.card'))nimm(e,S.pid,'hand');
  for(const s of document.querySelectorAll('#opps .seat'))for(const e of s.querySelectorAll('.board>.card'))nimm(e,s.dataset.pid,'feld');
  return l;
}
const zaehler=()=>new Map(players.filter(p=>p.pid!==S?.pid).map(p=>[p.pid,{hand:others[p.pid]?.hand??0,lib:others[p.pid]?.lib??0}]));

/* ---------- Bewegungen ---------- */
const unterwegs=new Map(); // Karte -> Kopie im Flug
let losgelassen=null;
addEventListener('pointerup',ev=>losgelassen={x:ev.clientX,y:ev.clientY,t:performance.now()},true);
function kopie(a,hinten=a.hinten){
  const e=el('div',{className:'card flieger'+(hinten?' back':'')});
  if(!hinten&&a.bild)e.style.backgroundImage=a.bild;
  document.body.append(e);return e;
}
const stelle=(m,drehung=0,groesse=1)=>`translate(${m.x-m.w/2}px,${m.y-m.h/2}px) rotate(${drehung}deg) scale(${groesse})`;
function flug(g,von,nach,{dauer=450,bogen=60,dreh=0,zuDreh=0,ende,aus=1,kipp=0}={}){
  const w=nach.w,h=nach.h,s=von.w/w,v={...von,w,h},n=nach;
  Object.assign(g.style,{width:w+'px',height:h+'px'});
  const m={x:(v.x+n.x)/2,y:(v.y+n.y)/2-bogen,w,h};
  const a=g.animate([{transform:stelle(v,dreh,s),opacity:1},
    {transform:stelle(m,(dreh+zuDreh)/2+kipp,Math.max(s,1)*1.18),opacity:1,offset:.55},
    {transform:stelle(n,zuDreh,1),opacity:aus}],{duration:dauer,easing:'cubic-bezier(.3,.7,.3,1)',fill:'forwards'});
  const fertig=()=>{g.remove();ende?.()};
  a.onfinish=fertig;a.oncancel=fertig;
  setTimeout(()=>{if(g.isConnected)fertig()},dauer+400); // Sicherung gegen Geister
  return a;
}
function ring(n){
  const d=Math.max(n.w,n.h),r=el('div',{className:'staubring'});
  Object.assign(r.style,{left:n.x-d/2+'px',top:n.y-d/2+'px',width:d+'px',height:d+'px'});document.body.append(r);
  r.animate([{transform:'scale(.4,.25)',opacity:.9},{transform:'scale(1.5,1)',opacity:0}],{duration:380,easing:'ease-out'}).onfinish=()=>r.remove();
  setTimeout(()=>r.remove(),900);
}
function funken(m,farbe,steigen){
  for(let i=0;i<10;i++){
    const f=el('i',{className:'funke'});const x=m.x+(Math.random()-.5)*m.w,y=m.y+(Math.random()-.5)*m.h;
    Object.assign(f.style,{left:x+'px',top:y+'px',background:farbe,boxShadow:`0 0 8px ${farbe}`});document.body.append(f);
    f.animate([{transform:'translate(0,0)',opacity:1},{transform:`translate(${(Math.random()-.5)*60}px,${-steigen-Math.random()*50}px)`,opacity:0}],{duration:500+Math.random()*300,easing:'ease-out'}).onfinish=()=>f.remove();
    setTimeout(()=>f.remove(),1200);
  }
}
function ankommen(schluessel,neu,von,opt){
  unterwegs.get(schluessel)?.g.remove();
  const g=kopie(neu,opt.verdeckt??neu.hinten),eintrag={g};unterwegs.set(schluessel,eintrag);neu.e.classList.add('imflug');
  flug(g,von,neu.m,{...opt,zuDreh:neu.tapped?90:0,ende:()=>{
    if(unterwegs.get(schluessel)!==eintrag)return;unterwegs.delete(schluessel);
    const e=lage().get(schluessel)?.e;e?.classList.remove('imflug');
    opt.danach?.(neu.m);
  }});
  return g;
}
function ziehen(schluessel,neu,von){
  /* erst die Rückseite, auf halbem Weg dreht sich die Karte um */
  const g=ankommen(schluessel,neu,von,{dauer:460,bogen:50,verdeckt:true});
  g.animate([{scale:'1 1'},{scale:'.05 1',offset:.5},{scale:'1 1'}],{duration:460});
  setTimeout(()=>{if(!g.isConnected)return;g.classList.remove('back');g.style.backgroundImage=neu.bild},230);
}
function weg(a,wohin){
  const g=kopie(a),seat=a.pid===S.pid?$('mine'):document.querySelector(`#opps .seat[data-pid="${CSS.escape(a.pid)}"]`);
  const s=a.pid===S.pid?Z():others[a.pid]||{};
  const ziel=(sel)=>{const e=a.pid===S.pid?$(sel):null;return(e&&mitte(e))||kopf(a.pid)||a.m};
  const dreh=a.tapped?90:0;
  if(wohin==='grave'){funken(a.m,'#b9b2a6',40);g.animate([{filter:'none'},{filter:'grayscale(1) brightness(.5)'}],{duration:250,fill:'forwards'});flug(g,a.m,{...ziel('grave'),w:a.m.w*.6,h:a.m.h*.6},{dauer:520,bogen:30,dreh,zuDreh:dreh+40,aus:0})}
  else if(wohin==='exile'){funken(a.m,'#dff4ff',90);g.animate([{filter:'none'},{filter:'brightness(3) blur(3px)'}],{duration:500,fill:'forwards'});flug(g,a.m,{...a.m,y:a.m.y-50},{dauer:520,bogen:0,dreh,zuDreh:dreh,aus:0})}
  else if(wohin==='hand'){const m=kopf(a.pid)||a.m;flug(g,a.m,{...m},{dauer:500,bogen:50,dreh,aus:.2})}
  else g.remove();
}

/* ---------- Tappen mit Schwung ---------- */
const schwung=new Map();
function drehen(e,d,seit){
  const a=e.animate([{rotate:d+'deg'},{rotate:'0deg'}],{duration:180,delay:seit.warte,easing:'cubic-bezier(.2,.9,.3,1.3)',fill:'backwards'});
  a.currentTime=performance.now()-seit.start;
}

/* ---------- Hand als Fächer ---------- */
function faecher(){
  const karten=[...$('hand').querySelectorAll('.card')],zwei=document.body.classList.contains('handzwei'),n=karten.length;
  karten.forEach((e,i)=>{
    const x=zwei||n<2?0:i-(n-1)/2,halb=Math.max(1,(n-1)/2);
    e.style.setProperty('--fr',(x*Math.min(1.6,9/halb)).toFixed(2)+'deg');
    e.style.setProperty('--fy',(Math.pow(x/halb,2)*5).toFixed(1)+'px');
  });
}

let alt=new Map(),altZahl=new Map(),warAktiv=false;
function vergleichen(){
  const neu=lage(),zahl=zaehler(),jetzt=performance.now();
  if(!ruhig()&&warAktiv){
    let n=0,welle=0;
    for(const [k,b] of neu){
      const a=alt.get(k);
      if(!b.m)continue;
      if(a&&a.zone===b.zone){
        if(b.zone==='feld'&&a.tapped!==b.tapped){const s={start:jetzt,warte:b.tapped?0:Math.min(welle++,20)*25,d:b.tapped?-90:90};schwung.set(k,s);drehen(b.e,s.d,s)}
        continue;
      }
      if(++n>HOECHSTENS)continue;
      if(b.zone==='feld'){
        const finger=b.pid===S.pid&&losgelassen&&jetzt-losgelassen.t<700?{x:losgelassen.x,y:losgelassen.y,w:b.m.w*1.25,h:b.m.h*1.25}:null;
        const von=finger||a?.m||kopf(b.pid);
        if(von)ankommen(k,b,von,{dauer:450,bogen:finger?20:70,kipp:-6,danach:ring});
      }else{
        const von=a?.m||mitte($('lib'));
        if(von)a?ankommen(k,b,von,{dauer:500}):ziehen(k,b,von);
      }
    }
    n=0;
    for(const [k,a] of alt){
      if(neu.has(k)||!a.m||a.zone!=='feld'||++n>HOECHSTENS)continue;
      const s=a.pid===S.pid?Z():others[a.pid]||{},in_=z=>Array.isArray(s[z])&&s[z].some(c=>c.id===a.id);
      const handMehr=a.pid!==S.pid&&(zahl.get(a.pid)?.hand??0)>(altZahl.get(a.pid)?.hand??0);
      /* verschwundene Spielsteine zerfallen ebenfalls; was auf den Stapel oder in die Bibliothek geht, verschwindet still */
      weg(a,in_('grave')?'grave':in_('exile')?'exile':handMehr?'hand':!in_('lib')?'grave':'');
    }
    /* Mitspieler ziehen: nur eine Rückseite, nie ein Bild */
    for(const [pid,z] of zahl){
      const a=altZahl.get(pid);if(!a||z.hand<=a.hand||z.lib>=a.lib)continue;
      const m=kopf(pid);if(!m)continue;
      const g=kopie({hinten:true});flug(g,{x:m.x+90,y:m.y,w:m.w,h:m.h},m,{dauer:420,bogen:30,aus:0});
    }
  }
  /* Karten, die noch fliegen oder sich drehen, überstehen das Neuzeichnen */
  for(const [k,u] of unterwegs){const b=neu.get(k);if(b)b.e.classList.add('imflug');else{unterwegs.delete(k);u.g.remove()}}
  for(const [k,s] of schwung){const b=neu.get(k);if(!b||jetzt-s.start>s.warte+200){schwung.delete(k);continue}if(s.start!==jetzt)drehen(b.e,s.d,s)}
  alt=neu;altZahl=zahl;warAktiv=!!(S&&S.code&&!S.start);
}
const altRender=render;
render=function(...a){
  const r=altRender.apply(this,a);
  try{if(S&&S.code){faecher();vergleichen()}}catch(e){console.warn('flug',e)}
  return r;
};
window.flugStand=()=>({kopien:document.querySelectorAll('.flieger').length,versteckt:document.querySelectorAll('.card.imflug').length});
})();
