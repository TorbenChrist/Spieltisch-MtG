'use strict';
/* Tablet und PC: die Hand ist ein eigenes Feld, das man verschieben, in der Größe ziehen und wieder
   unten andocken kann. Jedes Gerät merkt sich seine Einstellung. Das Handy bleibt, wie es ist. */
(()=>{
if(window.BOT)return;
const GROSS=matchMedia('(min-width:700px) and (min-height:600px)');
const KEY='mtg-handfeld',KOPF=30;
let e={frei:false,zu:false,zwei:false,x:.01,y:null,w:.62,h:.2};
try{Object.assign(e,JSON.parse(localStorage.getItem(KEY))||{})}catch{}
const merken=()=>{try{localStorage.setItem(KEY,JSON.stringify(e))}catch{}};
const grenze=(v,a,b)=>Math.max(a,Math.min(b,v));

const titel=el('span',{textContent:'✥ Hand – hier ziehen'});
const klein=el('button',{id:'handzu'}),dock=el('button',{id:'handdock',textContent:'⤓ Andocken'});
const reihen=el('button',{id:'handreihen'}),griff=el('div',{id:'handgriff'},titel,reihen,klein,dock),ecke=el('div',{id:'handecke',textContent:'◢',title:'Größe ziehen'});
const los=el('button',{id:'handlos',textContent:'⤢ Hand lösen'});
document.body.append(griff,ecke);$('verlauf').after(los);

const spielt=()=>getComputedStyle($('game')).display!=='none';
function legen(){
  const frei=GROSS.matches&&e.frei&&spielt(),hand=$('hand');
  const war=document.body.classList.contains('handfrei');
  document.body.classList.toggle('handfrei',frei);
  los.style.display=GROSS.matches&&!e.frei?'':'none';
  griff.style.display=frei?'flex':'none';ecke.style.display=frei&&!e.zu?'block':'none';
  document.body.classList.toggle('handzwei',frei&&e.zwei);
  if(!frei){if(war)for(const s of ['left','top','width','height','display'])hand.style[s]='';return war}
  const W=innerWidth,H=innerHeight;
  const w=grenze(e.w*W,260,W),zeile=grenze(e.h*H,90,H*(e.zwei?.36:.5)),h=e.zwei?zeile*2-10:zeile,seite=o=>document.body.classList.contains('leiste-'+o),x=grenze(e.x*W,seite('links')?170:0,W-w-(seite('rechts')?170:0)),unten=H-KOPF-(e.zu?0:h),
    y=grenze(e.y==null?unten-(seite('oben')||seite('links')||seite('rechts')||seite('frei')?0:$('bar').offsetHeight):e.y*H,0,unten); // zuerst direkt über der Leiste, da verdeckt es nur Länder
  Object.assign(griff.style,{left:x+'px',top:y+'px',width:w+'px'});
  Object.assign(hand.style,{left:x+'px',top:y+KOPF+'px',width:w+'px',height:h+'px',display:e.zu?'none':e.zwei?'grid':'flex'});
  Object.assign(ecke.style,{left:x+w-30+'px',top:y+KOPF+h-30+'px'});
  // Kartenhöhe bei zwei Reihen: Rand und Zwischenraum abziehen
  hand.style.setProperty('--hk',Math.floor((h-18)/2)+'px');
  reihen.textContent=e.zwei?'▭ 1 Reihe':'▤ 2 Reihen';
  klein.textContent=e.zu?'▲ Zeigen':'▼ Einklappen';
  titel.textContent=e.zu?`✥ Hand (${hand.querySelectorAll('.card').length})`:'✥ Hand – hier ziehen';
  return !war;
}
/* das Brett wird größer oder kleiner, also neu zeichnen */
const neu=()=>{legen();if(spielt())render()};

function ziehbar(teil,schritt){
  teil.addEventListener('pointerdown',ev=>{
    if(ev.target.closest('button'))return;
    ev.preventDefault();
    const r=griff.getBoundingClientRect(),h=$('hand').offsetHeight,
      start={mx:ev.clientX,my:ev.clientY,x:r.left,y:r.top,w:r.width,h};
    const lauf=m=>{if(m.pointerId!==ev.pointerId)return;schritt(start,m.clientX-start.mx,m.clientY-start.my);legen()};
    const ende=m=>{if(m.pointerId!==ev.pointerId)return;for(const [n,f] of [['pointermove',lauf],['pointerup',ende],['pointercancel',ende]])removeEventListener(n,f);merken();if(spielt())render()};
    addEventListener('pointermove',lauf);addEventListener('pointerup',ende);addEventListener('pointercancel',ende);
  });
}
ziehbar(griff,(s,dx,dy)=>{e.x=grenze(s.x+dx,0,innerWidth-s.w)/innerWidth;e.y=grenze(s.y+dy,0,innerHeight-KOPF)/innerHeight});
ziehbar(ecke,(s,dx,dy)=>{e.w=grenze(s.w+dx,260,innerWidth-s.x)/innerWidth;const r=e.zwei?2:1;e.h=grenze((s.h+dy+(r-1)*10)/r,90,innerHeight*(e.zwei?.36:.5))/innerHeight;e.x=s.x/innerWidth;e.y=s.y/innerHeight});
reihen.onclick=()=>{e.zwei=!e.zwei;e.zu=false;merken();neu()};
klein.onclick=()=>{e.zu=!e.zu;merken();legen()};
dock.onclick=()=>{e.frei=false;merken();neu()};
los.onclick=()=>{e.frei=true;e.zu=false;merken();neu()};

const altRender=render;
render=function(...a){const r=altRender.apply(this,a);if(legen())setTimeout(render,0);return r};
new MutationObserver(()=>{if(legen()&&spielt())render()}).observe($('game'),{attributes:true,attributeFilter:['style']});
addEventListener('resize',legen);GROSS.addEventListener('change',neu);

document.head.append(el('style',{textContent:`
#handgriff,#handecke{display:none;position:fixed;z-index:6;touch-action:none;user-select:none;-webkit-user-select:none}
#handgriff{height:${KOPF}px;box-sizing:border-box;align-items:center;gap:6px;padding:0 6px 0 10px;background:#1c2b24f2;border:1px solid #c9a86a88;border-radius:12px 12px 0 0;cursor:move;font-size:13px}
#handgriff span{flex:1;overflow:hidden;white-space:nowrap}
#handgriff button{padding:2px 9px;font-size:12px;margin:0}
#handecke{width:30px;height:30px;text-align:right;font-size:18px;line-height:34px;color:#e8b84b;cursor:nwse-resize;text-shadow:0 0 4px #000}
body.handfrei #hand{position:fixed;z-index:6;box-sizing:border-box;margin:0;border:1px solid #c9a86a88;border-top:0;border-radius:0 0 12px 12px;background:#08110ded;box-shadow:0 10px 30px #000a}
/* zwei Reihen: spaltenweise, weiterhin zur Seite schieben; nach oben ziehen spielt aus */
body.handfrei.handzwei #hand{display:grid;grid-auto-flow:column;grid-template-rows:repeat(2,var(--hk));grid-auto-columns:max-content;align-content:start;justify-content:safe center;gap:4px;padding:6px;overflow-y:hidden}
body.handfrei.handzwei #hand .card{height:var(--hk);width:calc(var(--hk)*63/88)}
body.handfrei.handzwei #hand #sortier{grid-row:1/-1}`}));
legen();
})();
