/* Aussehen und Aufteilung: viele Mitspieler als Kacheln mit einem großen Feld, ruhige Knopfleiste */
(()=>{
const HOCH='(max-width:600px)', QUER='(max-height:500px) and (min-width:601px)', KLEIN=`${HOCH},${QUER}`, GROSS=`(min-width:601px) and (min-height:501px)`;
document.head.append(el('style',{textContent:`
body{background:radial-gradient(ellipse at 50% 30%,#1d3a2c,#0c1611 75%)}
button{background:linear-gradient(#2a4a3b,#1e352a);border-color:#4d6b5c;border-radius:10px;transition:filter .12s,transform .05s}
button:hover:not(:disabled){filter:brightness(1.18)}button:active:not(:disabled){transform:translateY(1px)}
button.main,#bar #ende:not(:disabled){background:linear-gradient(#3a9a6a,#27714b);border-color:#7fd8a8;font-weight:700}
button.alarm{background:#a33}
#bar{background:#08110ddd;border-top:1px solid #c9a86a55;padding:5px 8px calc(5px + env(safe-area-inset-bottom)*0)}
#box{border:1px solid #c9a86a80;box-shadow:0 20px 60px #000c;border-radius:16px}
#hand{background:#08110d99;border-top:1px solid #ffffff14;justify-content:safe center}
#hand .card{box-shadow:0 3px 10px #000a;transition:transform .1s}
@media (hover:hover){#hand .card:hover{transform:translateY(-5px)}}
.board .card{box-shadow:0 2px 8px #0009}
#warn{display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
#info{min-width:120px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.seat.dran{border-color:#ffd23f;box-shadow:0 0 0 2px #ffd23f88,inset 0 0 30px #ffd23f22}
.eintrag:not(.oben) .klein:nth-of-type(n+2){display:none}.eintrag:not(.oben) .card{height:52px}
#stapel{backdrop-filter:blur(4px);border-radius:14px;width:260px}.mehrstapel{min-height:30px;font-size:12px;flex:none}
@media ${KLEIN}{body #stapel{top:54px;bottom:auto}#stapel{max-height:30vh;gap:4px;padding:5px}#stapel>b{display:none}#stapel .eintrag:not(.oben) .card,#stapel .eintrag .card{height:52px}#stapel .eintrag .klein{max-height:44px;overflow:auto}}

/* Kacheln */
#opps.kacheln{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));grid-auto-rows:min-content;gap:4px;align-content:start}
#opps.kacheln .seat:not(.big){grid-row:1;cursor:pointer;overflow:hidden}
#opps.kacheln .seat:not(.big):not(.fokus) .mat{display:none}
#opps.kacheln .seat:not(.big):not(.fokus) .head{display:flex;flex-direction:column;align-items:center;gap:1px;padding:3px 4px;text-align:center;flex:1;justify-content:center}
#opps.kacheln .seat:not(.big):not(.fokus) .head :is(button,.kmd){display:none}
#opps.kacheln .seat:not(.big):not(.fokus) .head>span:last-child{display:none}
#opps.kacheln .seat:not(.big):not(.fokus) .head b{font-size:15px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#opps.kacheln .seat:not(.big):not(.fokus) .manastand{background:none;padding:0;font-size:11px}
#opps.kacheln .seat:not(.big):not(.fokus) .manastand span{display:none}
@media ${GROSS}{
  #opps.kacheln.gross{grid-template-rows:auto minmax(0,1fr);height:40%}
  #opps.kacheln.gross .seat.fokus:not(.big){grid-row:2;grid-column:1/-1;cursor:default}
  #opps.kacheln.gross .seat.fokus .head{padding:1px 8px;flex-wrap:nowrap;overflow:hidden;white-space:nowrap}
  #opps.kacheln.gross .seat.fokus .head button{min-height:28px;padding:0 10px}
  #hand{height:19%}
  body.gegnerklein #opps.kacheln.gross{height:auto}body.gegnerklein #opps.kacheln.gross .seat.fokus:not(.big) .mat{display:none}
}
@media ${KLEIN}{
  #opps.kacheln{max-height:none;overflow:hidden;grid-template-rows:auto minmax(0,1fr)}
  #opps.kacheln .seat.fokus:not(.big){grid-row:2;grid-column:1/-1;cursor:default;display:flex;flex-direction:column}
  #opps.kacheln .seat.fokus .head{display:flex;flex:none;flex-direction:row;flex-wrap:nowrap;overflow:hidden;white-space:nowrap;gap:6px;padding:1px 5px;font-size:11px}
  #opps.kacheln .seat.fokus .head button{min-height:22px;padding:0 6px;font-size:11px}
  #opps.kacheln .seat.fokus .mat{display:flex;flex:1;min-height:0;width:100%}
  body.gegnerklein #opps.kacheln{height:auto!important}body.gegnerklein #opps.kacheln .seat.fokus:not(.big){display:none}
  #opps.kacheln .seat:not(.big):not(.fokus) .head>span{font-size:11px;line-height:1.2}
  #opps.kacheln .seat:not(.big):not(.fokus) .head b{font-size:12px}
  #opps.kacheln .seat:not(.big):not(.fokus) .manastand{display:none}
  #hand{justify-content:safe center}
}
@media ${HOCH}{#game>#opps.kacheln.gross{height:27dvh;max-height:27dvh}body.gegnerklein #game>#opps.kacheln.gross{height:auto}}
@media ${QUER}{body.nurich #game>#opps.kacheln.gross{height:auto}body.nurich #opps.kacheln .seat.fokus:not(.big){display:none}#game>#opps.kacheln.gross{height:35dvh;max-height:35dvh}#game[style*="flex"]{grid-template-rows:auto auto minmax(0,1fr) 21dvh!important}body.gegnerklein #game>#opps.kacheln.gross{height:auto}#opps.kacheln .seat.fokus .head{display:none}#opps.kacheln .seat:not(.big):not(.fokus) .head{min-height:22px}#opps.kacheln .seat:not(.big):not(.fokus) .head{flex-direction:row;gap:4px}#opps.kacheln .seat:not(.big):not(.fokus) .head b{flex:none;max-width:60px}}
/* Nebenknöpfe als Zeichen, solange das Menü zu ist */
@media (max-width:1800px){
  #bar:not(.offen) :is(#halten,#schleifeknopf,#wuerfel,#reden,#verlauf){font-size:0;min-width:44px}
  #bar:not(.offen) :is(#halten,#schleifeknopf,#wuerfel,#reden,#verlauf)::before{font-size:20px}
  #bar:not(.offen) #halten::before{content:"✋"}#bar:not(.offen) #schleifeknopf::before{content:"🔁"}#bar:not(.offen) #wuerfel::before{content:"🎲"}
  #bar:not(.offen) #reden::before{content:"💬"}#bar:not(.offen) #verlauf::before{content:"📜"}
}`}));

$('warn').onclick=e=>{e.stopPropagation();const t=$('warn').textContent;if(t)show(el('b',{textContent:'Hinweise'}),...t.split(/(?<=\.)\s+(?=Bei )/).map(z=>el('div',{textContent:z})))};

/* wessen Feld groß zu sehen ist: von Hand gewählt, sonst wer am Zug ist */
let wahl='',zuletzt='',aktivAlt='';
const gross=()=>matchMedia(GROSS).matches;
const altRender=render;
render=function(){
  if(S&&S.code){
    const g=players.filter(p=>p.pid!==S.pid).map(p=>p.pid),a=tisch().aktiv;
    if(a!==aktivAlt){aktivAlt=a;wahl=''}
    zuletzt=g.includes(wahl)?wahl:g.includes(a)?a:g.includes(zuletzt)?zuletzt:g[0]||'';
    const platzFuerAlle=innerHeight>=850&&innerWidth/g.length>=600;
    const kacheln=g.length>=2&&!platzFuerAlle,o=$('opps');
    document.body.classList.toggle('allegegner',g.length>=2&&platzFuerAlle);
    window.fokusPid=kacheln?zuletzt:'';
    o.classList.toggle('kacheln',kacheln);o.classList.toggle('gross',kacheln);
    document.body.classList.toggle('nurich',a===S.pid&&!wahl);
    o.style.setProperty('--n',Math.max(1,g.length-(window.fokusPid?1:0)));
  }
  altRender();
};
$('opps').addEventListener('click',e=>{
  const s=e.target.closest('.seat');
  if(!s||!$('opps').classList.contains('gross')||s.classList.contains('fokus')||s.classList.contains('big'))return;
  e.stopPropagation();wahl=s.dataset.pid;document.body.classList.remove('gegnerklein');render();
},true);

/* Stapel: nur das oberste Element groß, der Rest auf Wunsch */
let stapelAuf=false;
const altStapel=window.stapelZeigen;
window.stapelZeigen=function(){
  altStapel();
  const box=$('stapel'),e=[...box.querySelectorAll('.eintrag')];
  if(e.length<2){stapelAuf=false;return}
  if(!stapelAuf)e.slice(1).forEach(x=>x.style.display='none');
  e[0].after(el('button',{className:'mehrstapel',textContent:stapelAuf?'▲ weniger':`▼ ${e.length-1} weitere darunter`,onclick:ev=>{ev.stopPropagation();stapelAuf=!stapelAuf;render()}}));
};

/* Große Kartenansicht am Touchgerät nach unten wegziehen (nur Ansehen, keine Auswahlfenster) */
{
const box=$('box'),modal=$('modal');
const ansicht=()=>!box.classList.contains('mitquelle')&&!!box.querySelector(':scope>.menu .big');
let y0=null,x0=0,dy=0,zieht=false;
const zurueck=()=>{box.style.transition='';box.style.transform='';box.style.opacity='';y0=null;zieht=false;dy=0};
modal.addEventListener('touchstart',e=>{zurueck();if(e.touches.length!==1||!ansicht())return;y0=e.touches[0].clientY;x0=e.touches[0].clientX},{passive:true});
modal.addEventListener('touchmove',e=>{
  if(y0===null)return;
  if(e.touches.length!==1)return zurueck();
  const t=e.touches[0],d=t.clientY-y0;
  if(!zieht){
    // erst ziehen, wenn die Ansicht oben steht und die Bewegung klar nach unten geht
    const gescrollt=[...box.querySelectorAll('*'),box].some(k=>k.contains(e.target)&&k.scrollTop>0);
    if(Math.abs(d)<10&&Math.abs(t.clientX-x0)<10)return;
    if(gescrollt||d<=0||Math.abs(t.clientX-x0)>d)return zurueck();
    zieht=true;box.style.transition='none';
  }
  e.preventDefault();dy=Math.max(0,d);
  box.style.transform=`translateY(${dy}px)`;box.style.opacity=String(Math.max(.35,1-dy/400));
},{passive:false});
modal.addEventListener('touchend',e=>{if(!zieht)return zurueck();const weg=dy>90;e.preventDefault();zurueck();if(weg)close()},{passive:false});
modal.addEventListener('touchcancel',zurueck);
document.head.append(el('style',{textContent:`@media (hover:none){#box:not(.mitquelle):has(>.menu .big)::before{content:"";flex:none;align-self:center;width:44px;height:5px;border-radius:3px;background:#ffffff66}}
#box{overscroll-behavior:contain}`}));
}

/* Angreifer mit Haken wählen */
document.head.append(el('style',{textContent:`.angreifer{cursor:pointer;padding:4px;border:2px solid #ffffff22;border-radius:10px}.angreifer:has(:checked){border-color:#e8b84b;background:#e8b84b22}
.hakenzeile{display:flex;align-items:center;gap:8px;min-height:34px;font-size:16px}.hakenzeile input{width:28px;height:28px;accent-color:#e8b84b;cursor:pointer}
.angreifer small{max-width:110px;text-align:center}
#heim{position:fixed;right:10px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:8;width:54px;height:54px;border-radius:50%;font-size:24px;box-shadow:0 4px 14px #000a;border:2px solid #e8b84b;display:none}`}));
/* am Touchgerät legt sich keine Lupe über die Angreiferliste */
document.head.append(el('style',{textContent:`@media (hover:none){body:has(#modal .angreifer) #lupe{display:none!important}.angreiferliste .card{height:150px}}
.angreiferliste~div{position:sticky;bottom:-12px;background:#1b3027;padding:8px 0 4px;z-index:2;display:flex;gap:6px;justify-content:center;flex:none}.angreiferliste~div button{min-height:48px}
#box:has(.angreiferliste)>.angreiferliste{flex:none}`}));
/* Home: vom Gegner zurück zum eigenen Feld */
const heim=el('button',{id:'heim',textContent:'🏠',title:'Zurück zu meinem Feld',onclick:()=>{bigSeat='';wahl='';close();render();$('mine').scrollIntoView({block:'nearest'})}});
heim.setAttribute('aria-label','Zurück zu meinem Feld');document.body.append(heim);
const altHeim=render;
render=function(){altHeim();heim.style.display=S&&S.code&&!S.start&&(bigSeat||(wahl&&matchMedia(QUER).matches))?'block':'none'};
})();
