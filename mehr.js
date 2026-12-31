'use strict';
/* Falsche Decks erkennen und löschen, Gegner-Streifen am Handy, Rückblick-Knopf und Stapel aus dem Weg, Offline-Hinweis, App fürs Home-Bildschirm */
(()=>{
if(window.BOT)return;

/* ---------- Decks prüfen und löschen ---------- */
const falsch=d=>{
  if(!d||d.json.modus==='standard')return'';
  const k=d.json.commander||[],alle=d.json.karten.reduce((s,c)=>s+c.n,0),cmd=d.json.karten.filter(c=>k.includes(c.k)).reduce((s,c)=>s+c.n,0);
  if(cmd>2)return`${cmd} Karten liegen als Commander fest (höchstens 2)`;
  if(alle!==100)return`${alle} Karten statt 100`;
  return'';
};
const weg=el('button',{id:'deckweg',type:'button',textContent:'🗑 Dieses Deck löschen'});
const hinweis=el('div',{id:'deckfehler'});
($('deckinfo')||$('deck').closest('label')).after(hinweis,weg);
function pruefen(){
  for(const o of $('deck').options){const d=decks.get(o.value);if(d&&falsch(d)&&!o.textContent.startsWith('⚠'))o.textContent='⚠ '+o.textContent}
  const d=decks.get($('deck').value),f=falsch(d);
  weg.hidden=!d;
  hinweis.textContent=f?`⚠ Falsch erstellt: ${f}. Am besten löschen und neu erstellen.`:'';
}
weg.onclick=async()=>{
  const d=decks.get($('deck').value);if(!d)return;
  if(!confirm(`„${d.json.name}“ von diesem Gerät löschen?`))return;
  try{await idb('readwrite',s=>s.delete(d.id))}catch(e){return $('msg').textContent='Löschen hat nicht geklappt.'}
  decks.delete(d.id);store.del('spieltisch-eigen-'+d.id);
  if(store.get('spieltisch-deck')===d.id)store.del('spieltisch-deck');
  deckList();$('msg').textContent=`„${d.json.name}“ ist gelöscht.`;
};
const altListe=deckList;
deckList=function(...a){const r=altListe.apply(this,a);pruefen();return r};
$('deck').addEventListener('change',pruefen);
$('format')?.addEventListener('change',pruefen);
pruefen();

/* ---------- Gegner-Kreaturen klein in der Kopfzeile, wenn sein Feld nicht zu sehen ist ---------- */
const handy=matchMedia('(max-width:600px),(max-height:500px)');
function streifen(){
  for(const seat of $('opps').querySelectorAll('.seat')){
    const kopf=seat.querySelector('.head'),brett=seat.querySelector('.board'),s=others[seat.dataset.pid];
    kopf?.querySelector('.mini')?.remove();
    if(!kopf||!s||!handy.matches||(brett&&brett.getClientRects().length&&brett.offsetHeight>50))continue;
    const kr=s.field.filter(c=>!c.down&&(c.token||/Creature/.test(typeOf(c))));
    if(!kr.length)continue;
    const box=el('span',{className:'mini'},...kr.map(c=>{
      const f=face(c)||{},m=c.marken||0,u=imgUrl(c);
      const i=el('span',{className:'mk'+(c.tapped?' quer':'')});if(u)i.style.backgroundImage=`url("${u}")`;
      if(/^\d+$/.test(f.power)&&/^\d+$/.test(f.toughness))i.append(el('b',{textContent:`${+f.power+m}/${+f.toughness+m}`}));
      return i;
    }));
    kopf.append(box);
  }
}

/* ---------- Rückblick-Knopf in die Leiste statt über Namen und Leben ---------- */
function chipUmziehen(){const c=$('rueckchip');if(c&&c.parentNode!==$('bar'))$('bar').prepend(c)}

const altRender=render;
render=function(...a){const r=altRender.apply(this,a);try{if(S&&S.code){chipUmziehen();streifen()}}catch(e){console.warn('mehr',e)}return r};

/* ---------- Offline verständlich sagen ---------- */
const altNet=net;
net=function(t){
  const s=String(t);
  if(S&&(s.startsWith('Keine Verbindung')||s.startsWith('Verbindungsfehler')))
    t=S.isHost?(navigator.onLine?'Vermittlung nicht erreichbar – Spiel gegen Roboter geht':'Offline – Spiel gegen Roboter geht')
      :(navigator.onLine?s:'Offline – warte auf Internet …');
  altNet(t);
};

/* ---------- App auf dem Home-Bildschirm ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

document.head.append(el('style',{textContent:`
#deckfehler{color:#ffd27a;font-size:13px}#deckfehler:empty{display:none}
#deckweg{min-height:36px;background:#4a2323}
.mini{display:flex;gap:3px;flex:1 1 60px;min-height:34px;min-width:0;overflow:hidden;justify-content:flex-end;align-items:center}
.mk{position:relative;flex:none;width:26px;height:34px;border-radius:4px;background:#333 center 25%/cover;box-shadow:0 0 0 1px #fff6}
.mk.quer{transform:rotate(12deg);opacity:.65}
.mk b{position:absolute;left:0;right:0;bottom:0;font-size:9px;line-height:11px;text-align:center;background:#000c;color:#fff;border-radius:0 0 4px 4px}
#bar>#rueckchip{order:-1;position:static;flex:none;min-height:36px;padding:2px 10px;font-size:13px}
@media (max-width:600px),(max-height:500px){
  .card .zaehler b[data-kurz]{font-size:0;display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 3px;border-radius:999px}
  .card .zaehler b[data-kurz]::after{content:attr(data-kurz);font-size:12px}
  .card .zaehler{top:4px;left:auto;right:2px;align-items:flex-end}
}
#box .autohaken{display:flex;align-items:center;justify-content:center;gap:8px;margin:8px 0;min-height:36px}
#box .autohaken input{width:22px;height:22px;min-height:0;margin:0;flex:none}
#myhead>button{min-width:34px;min-height:32px}
@media (max-height:500px){
  #start{gap:4px!important;padding:6px 8px!important}#start h2{font-size:20px!important}
  #start .starthand{flex-wrap:nowrap;gap:4px}
  #start .starthand .card{height:min(42dvh,calc((100vw - 60px) * .19))!important}
  #start>.klein{display:none}
  #start .startknoepfe button{min-height:42px!important;font-size:16px}
  #start #deckanpassen{min-height:36px}
  #start .startliste{font-size:13px}
}
@media (max-height:500px) and (orientation:landscape){
  html body.nurich #game #opps.kacheln .seat.fokus:not(.big){display:flex}
  html body.nurich #game #opps.kacheln .seat.fokus:not(.big) .head{display:flex}
  html body.nurich #game #opps.kacheln .seat.fokus:not(.big) .mat{display:none}
  html body.nurich #game #opps.kacheln .seat:not(.fokus):not(.big) .head{width:100%}
  html body #stapel#stapel{left:auto;right:calc(120px + env(safe-area-inset-right));top:6px;bottom:auto;width:215px;max-height:calc(100dvh - 12px)}
}`}));
})();
