'use strict';
/* Optik: Hand verdeckt nichts, Karten passen ins Feld, Menü in Gruppen, Schalter, Startseite,
   Deckfarben, Commander-Bild, großer Lebenszähler, Ruhemodus */
(()=>{
if(window.BOT)return;
const breit=matchMedia('(min-width:700px) and (min-height:600px)');
const lies=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const schreib=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};

/* ---------- lose Hand: das Feld rückt nach oben ---------- */
function platz(){
  const brett=$('myboard'),hand=$('hand');if(!brett)return;
  let weg=0;
  /* ruht die lose Hand, liegt nur ihre Leiste unten am Rand des eigenen Feldes, nicht mitten darauf */
  const griff=$('handgriff');
  if(griff&&document.body.classList.contains('handfrei')&&document.body.classList.contains('handruhe'))
    griff.style.top=($('mine').getBoundingClientRect().bottom-griff.offsetHeight-4)+'px';
  if(document.body.classList.contains('handfrei')&&!document.body.classList.contains('handruhe')&&hand.offsetHeight){
    const griff=$('handgriff').getBoundingClientRect(),h=hand.getBoundingClientRect(),m=brett.parentNode.getBoundingClientRect();
    // nur wenn die Hand unten im Feld liegt; wer sie weiter nach oben schiebt, will sie dort haben
    if(h.bottom>m.bottom-60&&griff.top>m.top+m.height*.35&&h.left<m.right&&h.right>m.left)weg=Math.min(m.height*.48,m.bottom-griff.top+2);
  }
  const neu=weg>0?Math.round(weg)+'px':'';
  if(brett.style.marginBottom!==neu){brett.style.marginBottom=neu;return true}
}
/* ---------- Kartengröße so, dass eine volle Reihe nebeneinander passt ---------- */
function passend(){
  for(const b of document.querySelectorAll('#mine .board,#opps .board')){
    const W=b.clientWidth;if(!W||!b.clientHeight)continue;
    const mine=!!b.closest('#mine'),reihen=[new Set(),new Set()];
    for(const e of b.querySelectorAll(':scope>.card')){
      if(e.style.display==='none'||e.classList.contains('angelegt'))continue;
      reihen[+(parseFloat(e.style.getPropertyValue('--y'))>=.6)].add(Math.round(parseFloat(e.style.getPropertyValue('--x'))*40));
    }
    const n=Math.max(reihen[0].size,reihen[1].size,1);
    const max=mine?'min(44cqh,210px)':b.closest('.seat.big')?'min(40cqh,260px)':'min(47cqh,210px)';
    const eng=Math.max(64,Math.floor(W/(.72*(n-1)*1.04+1)));
    b.style.setProperty('--h',`min(${max},${eng}px)`);
    if((!mine||W<700)&&!b.querySelector('.angelegt'))verteilenReihen(b,W);
  }
}

/* beim Gegner drängen sich die Karten sonst, weil sein Schirm anders breit ist: gleichmäßig verteilen (nur die Anzeige) */
function verteilenReihen(b,W){
  const karten=[...b.querySelectorAll(':scope>.card')].filter(e=>e.style.display!=='none');
  for(const oben of [false,true]){
    const reihe=karten.filter(e=>(parseFloat(e.style.getPropertyValue('--y'))>=.6)===oben);
    const xs=[...new Set(reihe.map(e=>Math.round(parseFloat(e.style.getPropertyValue('--x'))*40)))].sort((a,c)=>a-c);
    if(xs.length<2)continue;
    const h=reihe[0].offsetHeight,w=reihe[0].offsetWidth,eng=xs.some((x,i)=>i&&(x-xs[i-1])/40*(W-h)<w*.9);
    if(eng)for(const e of reihe)e.style.setProperty('--x',xs.indexOf(Math.round(parseFloat(e.style.getPropertyValue('--x'))*40))/(xs.length-1));
  }
}

/* ---------- Menü in Gruppen ---------- */
const GRUPPEN=[
  ['Spiel',['draw','untap','halten','tidy','mana','shuffle','token','undo','schleifeknopf','reset']],
  ['Automatik',['auto','autotapp','autoblock']],
  ['Ansicht',['tischknopf','effektknopf','kachelknopf','mattenknopf','leistenort','gegnerklapp','handlos','ton','uhrknopf','ruheknopf']],
  ['Mitspieler',['reden','verlauf','einladen','robo','wuerfel','bestenknopf']],
  ['Hilfe und Raum',['hilfeknopf','fehlerknopf','leave']],
];
const NICHT=['mehr','kampf','ende','tipp'];
function menue(){
  const alle=[...$('bar').querySelectorAll(':scope>button')].filter(b=>b.id&&!NICHT.includes(b.id)&&b.style.display!=='none');
  const proxy=b=>el('button',{textContent:b.dataset.voll||b.textContent,disabled:b.disabled,onclick:()=>{close();b.click()}});
  const rest=alle.filter(b=>!GRUPPEN.some(g=>g[1].includes(b.id)));
  const EIN=['Automatik','Ansicht','Weiteres'];
  const seite=einst=>{
    const teile=[...GRUPPEN,['Weiteres',rest.map(b=>b.id)]].filter(g=>EIN.includes(g[0])===einst).map(([t,ids])=>{
      const k=ids.map(i=>alle.find(b=>b.id===i)).filter(Boolean);
      return k.length?el('div',{},el('h4',{textContent:t}),el('div',{className:'knopfgitter'},...k.map(proxy))):null}).filter(Boolean);
    const wechsel=el('button',{id:einst?'menuezurueck':'menueeinst',textContent:einst?'‹ Zurück':'⚙️ Einstellungen',onclick:()=>seite(!einst)});
    show(el('b',{textContent:(einst?'⚙️ Einstellungen':'☰ Menü · '+($('room').textContent||''))}),el('div',{className:'menue2'},...teile),wechsel);
  };
  seite(false);
}
$('mehr').onclick=menue;

/* ---------- Auto-Knöpfe als kleine Schalter ---------- */
for(const id of ['auto','autotapp','autoblock']){
  const b=$(id);if(!b)continue;
  const kurz=()=>{const m=b.textContent.match(/^(.*?Auto-?\s?)([\wäöü]+):\s*(an|aus)$/i);if(!m)return;
    b.dataset.voll=b.textContent;b.classList.add('schalter');b.classList.toggle('an',m[3]==='an');b.textContent=m[2];b.title=b.dataset.voll};
  new MutationObserver(kurz).observe(b,{childList:true,characterData:true,subtree:true});kurz();
}

/* ---------- Ruhemodus ---------- */
let ruhe=lies('mtg-ruhe',matchMedia('(prefers-reduced-motion:reduce)').matches);
const ruheText=()=>ruhe?'🌙 Ruhemodus: an':'🌙 Ruhemodus: aus';
const ruheKnopf=el('button',{id:'ruheknopf',textContent:ruheText(),onclick:()=>{ruhe=!ruhe;schreib('mtg-ruhe',ruhe);document.body.classList.toggle('ruhe',ruhe);ruheKnopf.textContent=ruheText()}});
$('info').before(ruheKnopf);document.body.classList.toggle('ruhe',ruhe);

/* ---------- Commander-Bild neben dem Namen, Lebenszähler beim Treffer ---------- */
const lebenAlt={};
function kopf(){
  if(!S||!S.code)return;
  for(const p of (players.length?players:[{pid:S.pid,deck:S.deck}])){
    const sitz=p.pid===S.pid?$('mine'):document.querySelector(`#opps .seat[data-pid="${CSS.escape(p.pid)}"]`);
    const h=sitz?.querySelector('.head');if(!h)continue;
    const deck=p.pid===S.pid?S.deck:p.deck,u=decks.has(deck)?imgUrl({deck,k:'c001'}):'';
    if(u&&!h.querySelector('.bild')){const b=el('span',{className:'bild'});b.style.backgroundImage=`url("${u}")`;h.prepend(b)}
    for(const e of h.querySelectorAll('b'))if(e.textContent.startsWith('♥'))e.classList.add('herz');
    const l=p.pid===S.pid?S.life:others[p.pid]?.life;
    if(l==null||S.start){delete lebenAlt[p.pid];continue}
    const alt=lebenAlt[p.pid];lebenAlt[p.pid]=l;
    if(alt!=null&&l<alt&&!ruhe)zaehlen(sitz,alt,l);
  }
}
function zaehlen(sitz,alt,neu){
  /* neben die Kopfzeile, damit weder Name noch Lebenszahl verdeckt werden */
  const kopf=sitz.querySelector('.head'),r=kopf.getBoundingClientRect(),ende=Math.max(r.left,...[...kopf.children].map(e=>e.getBoundingClientRect().right)),zahl=el('b',{textContent:alt}),d=el('div',{className:'schaden'},zahl,el('small',{textContent:'−'+(alt-neu)}));
  d.style.left=Math.min(innerWidth-36,ende+40)+'px';d.style.top=Math.max(34,r.top+r.height/2+8)+'px';document.body.append(d);
  const von=performance.now();
  const lauf=t=>{const a=Math.min(1,Math.max(0,(t-von-200)/700));zahl.textContent=Math.round(alt+(neu-alt)*a);if(a<1&&d.isConnected)requestAnimationFrame(lauf)};
  requestAnimationFrame(lauf);setTimeout(()=>d.remove(),1700);
}

/* ---------- Startseite: aufgeräumt, mit dem Commander des gewählten Decks ---------- */
const lobby=$('lobby'),deckwahl=$('deck');
const held=el('div',{className:'held'},el('i'),el('i'),el('i'));
$('name').before(held);
function heldbild(){
  const u=decks.has(deckwahl.value)?imgUrl({deck:deckwahl.value,k:'c001'}):'';
  held.style.display=u?'flex':'none';
  if(u)held.children[1].style.backgroundImage=`url("${u}")`;
}
deckwahl.addEventListener('change',heldbild);new MutationObserver(()=>setTimeout(heldbild,50)).observe(deckwahl,{childList:true});
setTimeout(heldbild,800);

/* selten Gebrauchtes kommt unten in die kleine Reihe */
const reihe=lobby.querySelector('.lobbyextra');
if(reihe)for(const b of [...lobby.querySelectorAll('button')])if(b.id==='zuschauen'||/Spielmatte/.test(b.textContent))reihe.prepend(b);

const altRender=render;
render=function(...a){
  const r=altRender.apply(this,a);
  try{if($('modal').style.display&&getComputedStyle($('modal')).display!=='none')$('pfeil')?.remove();kopf();if(platz()){altRender.apply(this,a);kopf()}passend()}catch(e){console.warn('optik',e)}
  return r;
};
addEventListener('resize',()=>setTimeout(()=>{if(S&&S.code)render()},80));
addEventListener('pointerup',()=>setTimeout(()=>{if(S&&S.code&&platz()){render()}},60));

document.head.append(el('style',{textContent:`
#mattenknopf{display:none!important}
.menue2{width:min(560px,86vw);text-align:left}.menue2 h4{margin:12px 0 6px;font-size:13px;opacity:.6;text-transform:uppercase;letter-spacing:.08em}
.knopfgitter{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}.knopfgitter button{min-height:44px;margin:0}
#bar button.schalter{display:inline-flex;align-items:center;gap:5px;font-size:12px;padding:4px 8px}
#bar button.schalter::before{content:"";width:9px;height:9px;border-radius:50%;background:#636366}
#bar button.schalter.an::before{background:#30d158;box-shadow:0 0 6px #30d158}
#bar:not(.offen) #ruheknopf{display:none}
body.ruhe *,body.ruhe *::before,body.ruhe *::after{animation:none!important;transition:none!important;backdrop-filter:none!important}
.head .bild{width:24px;height:24px;margin:-4px 0;flex:none;border-radius:50%;background-size:165%;background-position:50% 24%;border:2px solid #c9a86a}
.head .herz{font-size:1.45em;font-variant-numeric:tabular-nums}
.seat[data-farbe=R]{border-color:#e0583f}.seat[data-farbe=G]{border-color:#4caf6a}.seat[data-farbe=U]{border-color:#4a9be0}.seat[data-farbe=B]{border-color:#9a7fc0}.seat[data-farbe=W]{border-color:#e8d9a0}.seat[data-farbe=M]{border-color:#e8b84b}
.schaden{position:fixed;transform:translate(-50%,-50%);z-index:44;pointer-events:none;display:flex;flex-direction:column;align-items:center;text-shadow:0 2px 12px #000;animation:auftritt 1.7s both}
.schaden b{font-size:clamp(34px,5vw,52px);line-height:1;color:#fff;font-variant-numeric:tabular-nums}.schaden small{font-size:24px;font-weight:800;color:#ff453a}
#box>b:first-child{display:block;font-size:18px;margin:0 0 10px}#box h4{margin:12px 0 4px}
#box textarea{box-sizing:border-box;width:100%;min-width:min(440px,80vw);background:#2c2c2e;color:#fff;border:1px solid #ffffff2e;border-radius:12px;padding:10px 12px;font-family:inherit}
#box button{min-height:40px}
#anfang{background:#000f}
@media (min-width:700px) and (orientation:portrait){body.ablagen #mine,body.ablagen #opps .seat{--rb:170px!important}body.ablagen .seat .rail{--zb:74px!important;--zh:103px!important}body.ablagen .seat .rail .zone{font-size:10px}}
@media (max-width:600px){
  .kampfreihe{gap:8px;align-items:center}.kampfreihe .card{height:84px}.kampfreihe .pick{font-size:12px}.kampfreihe .pick small{display:block;max-width:150px;font-size:10px;line-height:1.2}
  .kampfreihe>.pick:first-child{display:grid;grid-template-columns:60px auto;column-gap:8px;align-items:center;justify-items:start;text-align:left}
  .kampfreihe>.pick:first-child .card{grid-row:1/4;height:84px}
  .werte button{min-height:28px!important;padding:1px 8px}
  .head .bild{width:22px;height:22px}
}
.held{display:none;justify-content:center;height:190px;flex:none;margin:0 0 6px;position:relative}
.held i{position:absolute;width:122px;height:170px;top:10px;border-radius:8px;box-shadow:0 10px 30px #000c;background:center/cover #1d1d3a;border:2px solid #c9a86a}
.held i:first-child{transform:translateX(-62px) rotate(-12deg);background:linear-gradient(135deg,#2a2560,#171334)}
.held i:last-child{transform:translateX(62px) rotate(12deg);background:linear-gradient(225deg,#2a2560,#171334)}
.held i:nth-child(2){z-index:1}
#lobby :is(h1,h2){text-align:center}
body.handfrei.handruhe #handgriff button{display:none!important}
.lobbyextra button{font-size:13px;min-height:40px;flex:1 1 30%!important;width:auto!important;margin:0!important}
@media (max-height:700px){.held{height:130px}.held i{width:82px;height:114px}}`}));
})();
