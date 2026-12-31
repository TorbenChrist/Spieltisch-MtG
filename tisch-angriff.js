'use strict';
/* Angreifer direkt auf dem Tisch wählen (Kreaturen antippen, dann den Gegnernamen) und Blocks schon beim Zuteilen zeigen */
(()=>{
if(window.BOT)return;

/* ---------- 7: Angriff auf dem Tisch ---------- */
let modus=false;const wahl=new Set();
const gegner=()=>players.filter(p=>p.pid!==S.pid&&!p.name.startsWith('👀')&&!window.istRaus?.(p.pid));
const angreifbar=c=>istKreatur(c)&&!c.tapped&&!werte(c,S.pid).kw.has('Defender')&&(!c.neu||werte(c,S.pid).kw.has('Haste'));
const leiste=el('div',{id:'angriffleiste'});leiste.hidden=true;document.body.append(leiste);
function ende(){modus=false;wahl.clear();leiste.hidden=true;document.body.classList.remove('zielen');markieren()}
function markieren(){
  for(const e of $('myboard').querySelectorAll('.card'))e.classList.toggle('angewaehlt',modus&&wahl.has(e.dataset.id));
}
function zeigen(){
  const g=gegner();
  leiste.replaceChildren(
    el('span',{textContent:wahl.size?`${wahl.size} gewählt – jetzt den Gegnernamen antippen`:'Deine Kreaturen antippen, dann den Gegnernamen'}),
    el('button',{id:'az-alle',textContent:'Alle',onclick:()=>{Z().field.filter(angreifbar).forEach(c=>wahl.add(c.id));zeigen()}}),
    ...(g.length===1?[el('button',{id:'az-los',className:'main',disabled:!wahl.size,textContent:'⚔ Angreifen',onclick:()=>los(g[0].pid)})]:[]),
    el('button',{id:'az-liste',textContent:'Liste',onclick:()=>{ende();angriffWaehlen()}}),
    el('button',{id:'az-zu',textContent:'✕',title:'Abbrechen',onclick:ende}));
  leiste.hidden=false;markieren();
}
/* das gewohnte Angriffsfenster unsichtbar bedienen: so gelten alle Regeln und Auslöser wie bisher */
function los(pid){
  if(!wahl.size)return;
  const ids=new Set(wahl);ende();
  angriffWaehlen(pid);
  const offen=()=>[...$('box').querySelectorAll('.angreiferliste .angreifer')];
  if(!offen().length)return;
  for(let i=0;i<offen().length;i++){
    const p=offen()[i];
    if(ids.has(p.querySelector('.card')?.dataset.id)&&!p.querySelector('input').checked)p.click();
  }
  [...$('box').querySelectorAll('button.main')].find(b=>/angreifen/.test(b.textContent))?.click();
}
const knopf=$('kampf'),altKlick=knopf.onclick;
knopf.onclick=function(ev){
  if(modus)return ende();
  if(!S||S.verteidigung||S.angriff||!amZug()||!gegner().length||!Z().field.some(angreifbar))return altKlick.call(this,ev);
  kampfbeginn();modus=true;wahl.clear();document.body.classList.add('zielen');zeigen();
};
/* solange gewählt wird: Antippen wählt statt zu ziehen oder ein Menü zu öffnen */
const fangen=ev=>{
  if(!modus)return;
  const karte=ev.target.closest?.('#myboard .card'),sitz=ev.target.closest?.('#opps .seat');
  if(!karte&&!sitz)return;
  ev.preventDefault();ev.stopPropagation();
  if(ev.type!=='click')return;
  if(karte){
    const c=Z().field.find(c=>c.id===karte.dataset.id);
    if(!c||!angreifbar(c))return note('Diese Karte kann gerade nicht angreifen.');
    wahl.has(c.id)?wahl.delete(c.id):wahl.add(c.id);zeigen();
  }else{
    if(!wahl.size)return note('Erst deine Angreifer antippen.');
    if(gegner().some(p=>p.pid===sitz.dataset.pid))los(sitz.dataset.pid);
  }
};
for(const art of ['pointerdown','pointerup','click','dblclick','contextmenu'])addEventListener(art,fangen,true);

/* ---------- 6: Blocks sofort zeigen ---------- */
let gesendet='';
const altAbwehr=abwehr;
abwehr=function(...a){
  const r=altAbwehr.apply(this,a),v=S.verteidigung;
  if(v){
    const block=Object.entries(v.block||{}).map(([b,an])=>[an,b]),stand=v.id+JSON.stringify(block);
    if(stand!==gesendet&&(block.length||gesendet.startsWith(v.id))){gesendet=stand;send({t:'kampf',a:'zuteilung',id:v.id,von:S.pid,ziel:v.von,block})}
  }
  return r;
};
let zuteilung=null; // {id,verteidiger,angreifer,block,seit}
const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.id='blocklinien';document.body.append(svg);
const sitz=pid=>pid===S.pid?$('mine'):document.querySelector(`#opps .seat[data-pid="${CSS.escape(pid)}"]`);
function ort(pid,id){
  const s=sitz(pid);if(!s)return null;
  let r=s.querySelector(`.card[data-id="${CSS.escape(id)}"]`)?.getBoundingClientRect();
  if(!r?.width)r=s.querySelector('.head>b')?.getBoundingClientRect();
  return r?.width?[r.left+r.width/2,r.top+r.height/2]:null;
}
function linien(){
  const z=zuteilung;
  if(!z||!S||!S.code||Date.now()-z.seit>120000){zuteilung=null;if(svg.childNodes.length)svg.replaceChildren();return}
  const offen=getComputedStyle($('modal')).display!=='none';
  svg.innerHTML=offen?'':z.block.map(([a,b])=>{
    const p=ort(z.verteidiger,b),q=ort(z.angreifer,a);
    return p&&q?`<path d="M${p[0]} ${p[1]}L${q[0]} ${q[1]}" stroke="#4aa8ff" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 8" fill="none"/><circle cx="${q[0]}" cy="${q[1]}" r="9" fill="#4aa8ff"/>`:'';
  }).join('');
}
setInterval(linien,300);
function merken(m){
  if(m?.t!=='kampf')return;
  if(m.a==='zuteilung'){
    // beim Weiterleiten steht in „von“ der Verteidiger, in „ziel“ der Angreifer
    const block=(Array.isArray(m.block)?m.block:[]).slice(0,40).map(b=>[str(b?.[0],12),str(b?.[1],12)]);
    zuteilung=block.length?{id:str(m.id,12),verteidiger:str(m.von,12),angreifer:str(m.ziel,12),block,seit:Date.now()}:null;
    linien();
  }else if((m.a==='ergebnis'||m.a==='abbruch'||m.a==='angriff')){zuteilung=null;svg.replaceChildren()}
}
const altCommon=common;common=function(m){try{if(m?.a==='zuteilung'&&str(m.von,12)!==S.pid)merken(m);else if(m?.a!=='zuteilung')merken(m)}catch(e){console.warn(e)}return altCommon.apply(this,arguments)};
const altSend=send;send=function(m){try{if(m?.a!=='zuteilung')merken(m)}catch{}return altSend.apply(this,arguments)};
const altRender=render;
render=function(...a){const r=altRender.apply(this,a);if(modus){if(!amZug()||S.angriff||S.start)ende();else markieren()}return r};

document.head.append(el('style',{textContent:`
#angriffleiste{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(8px + env(safe-area-inset-bottom));z-index:42;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;width:max-content;max-width:96vw;background:#1c1c1ef2;border:2px solid #ff453a;border-radius:14px;padding:6px 10px;font-size:14px}
#angriffleiste[hidden]{display:none}#angriffleiste button{min-height:40px;min-width:44px}
body.zielen #myboard .card.angewaehlt{outline:4px solid #ff453a;outline-offset:1px;box-shadow:0 0 16px #ff453a;translate:0 -10px}
body.zielen #opps .head>b{outline:3px dashed #ff6a4a;outline-offset:2px;border-radius:6px}
#blocklinien{position:fixed;inset:0;width:100vw;height:100vh;z-index:8;pointer-events:none;opacity:.85}
`}));
})();
