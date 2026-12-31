'use strict';
/* Tablet und PC: Kommandozone, Bibliothek, Friedhof und Exil als richtige Kartenfelder, auch beim Gegner.
   Die Befehlsleiste kann unten, oben, links, rechts oder frei stehen. Das Handy bleibt, wie es ist. */
(()=>{
if(window.BOT)return;
const GROSS=matchMedia('(min-width:700px) and (min-height:600px)');

/* ---------- Ablagefelder ---------- */
/* immer zwei mal zwei: oben Kommandozone und Bibliothek, darunter Friedhof und Exil */
function masse(rail,seat,mana){
  const kopf=seat.id==='mine'?22:Math.max(22,seat.querySelector('.head')?.offsetHeight||0);
  const H=seat.clientHeight-kopf-(mana?34:0),W=seat.clientWidth*.4,g=8;
  const h=Math.round(Math.max(48,Math.min(170,(H-g)/2,(W-g)/2*88/63)));
  rail.style.setProperty('--zh',h+'px');rail.style.setProperty('--zb',Math.round(h*63/88)+'px');
  seat.style.setProperty('--rb',2*Math.round(h*63/88)+g+22+'px');
}
window.meineAblage=()=>{
  const rail=$('mine').querySelector('.rail');
  document.body.classList.toggle('ablagen',GROSS.matches);
  if(GROSS.matches&&rail&&$('mine').clientHeight){masse(rail,$('mine'),true);document.body.style.setProperty('--st',parseInt($('mine').style.getPropertyValue('--rb'))+14+'px')}
};
window.gegnerAblagen=()=>{
  if(!GROSS.matches)return;
  for(const seat of $('opps').querySelectorAll('.seat')){
    const p=players.find(x=>x.pid===seat.dataset.pid),s=others[seat.dataset.pid],mat=seat.querySelector('.mat');
    if(!p||!s||!mat||!mat.clientHeight)continue; // kleine Kacheln zeigen nur die Kopfzeile
    const feld=(titel,liste,bild,anzahl,zusatz='')=>{
      const b=el('button',{className:'zone',title:`${p.name}: ${titel}`,onclick:ev=>{ev.stopPropagation();
        if(liste)showList(p.name+': '+titel,liste,c=>show(el('div',{className:'menu'},bigCard(c),details(c))))}},el('span',{textContent:`${titel} ${anzahl}`}));
      const u=bild&&!bild.down?imgUrl(bild):'';if(u)b.style.backgroundImage=`url("${u}")`;
      if(zusatz)b.prepend(el('b',{className:'steuer',textContent:zusatz}));
      return b;
    };
    const lib=feld('Bibliothek',null,null,s.lib);lib.classList.toggle('stapel',s.lib>0);
    const rail=el('div',{className:'rail'},
      ...(s.cz.length||!document.body.classList.contains('standard')?[feld('Komm.',s.cz,s.cz[0],s.cz.length,s.cz[0]?.steuer?`+${s.cz[0].steuer} Mana`:'')]:[]),lib,
      feld('Friedhof',s.grave,s.grave.at(-1),s.grave.length),feld('Exil',s.exile,s.exile.at(-1),s.exile.length));
    mat.append(rail);seat.classList.add('mitablage');masse(rail,seat,false);
  }
};

/* ---------- Befehlsleiste ---------- */
const KEY='mtg-leiste',ORTE={unten:'Unten',oben:'Oben',links:'Links',rechts:'Rechts',frei:'Frei verschiebbar'};
let e={ort:'unten',x:.3,y:.5};
try{Object.assign(e,JSON.parse(localStorage.getItem(KEY))||{})}catch{}
if(!ORTE[e.ort])e.ort='unten';
const merken=()=>{try{localStorage.setItem(KEY,JSON.stringify(e))}catch{}};
const bar=$('bar'),griff=el('span',{id:'leistengriff',textContent:'✥ hier ziehen'});
const knopfOrt=el('button',{id:'leistenort',textContent:'📌 Leiste',title:'Wo soll die Befehlsleiste stehen?'});
bar.prepend(griff);$('verlauf').after(knopfOrt);
const grenze=(v,a,b)=>Math.max(a,Math.min(b,v));
function leiste(){
  const ort=GROSS.matches?e.ort:'unten';
  for(const o of Object.keys(ORTE))document.body.classList.toggle('leiste-'+o,GROSS.matches&&o===ort);
  knopfOrt.style.display=GROSS.matches?'':'none';
  if(ort==='frei'){bar.style.left=grenze(e.x*innerWidth,0,innerWidth-bar.offsetWidth)+'px';bar.style.top=grenze(e.y*innerHeight,0,innerHeight-bar.offsetHeight)+'px'}
  else bar.style.left=bar.style.top='';
}
const neu=()=>{leiste();render()};
knopfOrt.onclick=()=>show(el('b',{textContent:'Wo soll die Befehlsleiste stehen?'}),
  el('div',{},...Object.entries(ORTE).map(([o,t])=>knopf((o===e.ort?'✔ ':'')+t,()=>{close();e.ort=o;merken();neu()},{id:'ort-'+o}))),
  el('p',{textContent:'Knöpfe kannst du mit der Maus an eine andere Stelle ziehen (Tablet: kurz halten).'}),
  knopf('Reihenfolge der Knöpfe zurücksetzen',()=>{close();window.reihenfolgeZurueck()},{id:'folge-zurueck'}));
griff.addEventListener('pointerdown',ev=>{
  ev.preventDefault();const r=bar.getBoundingClientRect(),dx=ev.clientX-r.left,dy=ev.clientY-r.top;
  const lauf=m=>{if(m.pointerId!==ev.pointerId)return;e.x=grenze(m.clientX-dx,0,innerWidth-r.width)/innerWidth;e.y=grenze(m.clientY-dy,0,innerHeight-r.height)/innerHeight;leiste()};
  const ende=m=>{if(m.pointerId!==ev.pointerId)return;for(const [n,f] of [['pointermove',lauf],['pointerup',ende],['pointercancel',ende]])removeEventListener(n,f);merken()};
  addEventListener('pointermove',lauf);addEventListener('pointerup',ende);addEventListener('pointercancel',ende);
});
/* den Stapel kann man wegschieben, falls er etwas verdeckt */
const stapelFeld=$('stapel');
stapelFeld?.addEventListener('pointerdown',ev=>{
  if(!GROSS.matches||ev.target.closest('button,.card'))return;
  const r=stapelFeld.getBoundingClientRect(),dx=ev.clientX-r.left,dy=ev.clientY-r.top;
  const lauf=m=>{if(m.pointerId!==ev.pointerId)return;Object.assign(stapelFeld.style,{right:'auto',left:grenze(m.clientX-dx,0,innerWidth-r.width)+'px',top:grenze(m.clientY-dy,0,innerHeight-60)+'px'})};
  const ende=m=>{if(m.pointerId!==ev.pointerId)return;for(const [n,f] of [['pointermove',lauf],['pointerup',ende],['pointercancel',ende]])removeEventListener(n,f)};
  addEventListener('pointermove',lauf);addEventListener('pointerup',ende);addEventListener('pointercancel',ende);
});
addEventListener('resize',leiste);GROSS.addEventListener('change',neu);
const altRender=render;
render=function(...a){leiste();return altRender.apply(this,a)};

document.head.append(el('style',{textContent:`
#leistengriff{display:none;touch-action:none;user-select:none;-webkit-user-select:none;cursor:move;order:-2;flex:1 0 100%;text-align:center;font-size:12px;opacity:.8}
body.leiste-oben #bar{order:-1;border-top:0;border-bottom:1px solid #ffffff22}
body.leiste-links #game,body.leiste-rechts #game{position:relative;box-sizing:border-box}
body.leiste-links #game{padding-left:164px}body.leiste-rechts #game{padding-right:164px}
body.leiste-links #bar,body.leiste-rechts #bar{position:absolute;z-index:7;top:0;bottom:0;width:164px;box-sizing:border-box;flex-direction:column;flex-wrap:nowrap;align-items:stretch;overflow-y:auto}
body.leiste-links #bar{left:0}body.leiste-rechts #bar{right:0}
body.leiste-links #bar>*,body.leiste-rechts #bar>*{flex:none}
body.leiste-links #info,body.leiste-rechts #info{white-space:normal;font-size:12px}
body.leiste-frei #bar{position:fixed;z-index:7;width:min(430px,90vw);border:1px solid #c9a86a88;border-radius:14px;box-shadow:0 10px 30px #000a;background:#0e1914f2}
body.leiste-frei #leistengriff{display:block}
body.leiste-frei #info{flex:1 0 100%}
body.ablagen #stapel{cursor:move;touch-action:none;right:var(--st,8px)}
/* Ablagefelder in Kartenform */
body.ablagen #mine .mat,body.ablagen #opps .mat{gap:10px}
body.ablagen #mine .rail,body.ablagen #opps .rail{display:grid;grid-template-columns:repeat(2,var(--zb,90px));grid-template-rows:none;grid-auto-rows:var(--zh,126px);width:auto;gap:8px;align-content:center;justify-content:center;padding:4px 6px;flex:none;box-sizing:content-box}
body.ablagen .rail .zone{width:var(--zb);height:var(--zh);min-height:0;margin:0;padding:0;border-radius:8px;box-shadow:0 2px 8px #0008}
body.ablagen .rail .zone span{font-size:11px;overflow:hidden}
body.ablagen .rail>.manastand{grid-column:1/-1;height:auto;align-self:start;justify-self:center}
body.ablagen .seat.mitablage .head>button{display:none}
body.ablagen .seat:not(.big){position:relative}
body.ablagen #mine,body.ablagen #opps .seat.mitablage{padding-right:var(--rb,0px)}
body.ablagen #mine .rail,body.ablagen #opps .seat.mitablage .rail{position:absolute;right:4px;top:4px;bottom:4px;z-index:2}
body.ablagen #opps .mat .board{flex:1;min-width:0}
body.allegegner #opps{height:38%;flex-wrap:nowrap}body.allegegner #opps .seat{flex:1 1 0}`}));
leiste();
})();
