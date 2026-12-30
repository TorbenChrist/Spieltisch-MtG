'use strict';
/* Gastgeber übernehmen, Zuschauen, Bestenliste, Deck-Check mit Regeltest, Einführung */
(()=>{
if(window.BOT)return;
const zuschauerName=p=>p.name.startsWith('👀');

/* ---------- Gastgeber weg: ein Mitspieler übernimmt den Raum ---------- */
const retter=el('button',{id:'retter'});retter.style.display='none';document.body.append(retter);
let wegSeit=0,belegt=0;
/* jeder vergebliche Versuch zählt (das Nachsehen alle paar Sekunden hat die kurzen Wechsel nicht mitbekommen) */
const altNet=net;
net=function(t){if(String(t).startsWith('Raumcode noch belegt'))belegt++;else if(String(t).includes('Raum offen'))belegt=0;altNet(t)};
function uebernehmen(){
  clearTimeout(retryTimer);
  const alt=players[0]?.pid,T=tisch();
  S.isHost=true;
  for(const p of players)if(p.pid!==S.pid){p.online=false;if(p.name.startsWith('🤖'))delete others[p.pid]}
  players=players.filter(p=>!p.name.startsWith('🤖'));
  if(T.aktiv&&!players.some(p=>p.pid===T.aktiv&&p.pid!==alt))T.aktiv=S.pid;
  T.stapel=[];T.prio='';T.passt=0;
  save();startHost();say('hat den Raum übernommen.');retter.style.display='none';
}
function alsGast(){clearTimeout(retryTimer);S.isHost=false;save();belegt=0;retter.style.display='none';startGuest()}
setInterval(()=>{
  if(!S||!S.code){retter.style.display='none';wegSeit=belegt=0;return}
  if(S.isHost){
    wegSeit=0;
    if(belegt>=3){retter.textContent='↩ Der Raum ist schon offen: als Mitspieler beitreten';retter.onclick=alsGast;retter.style.display=''}else retter.style.display='none';
    return;
  }
  if(connected&&$('net').textContent.includes('Verbunden')){wegSeit=0;retter.style.display='none';return}
  wegSeit||=Date.now();
  if(Date.now()-wegSeit>25000&&players.length>1&&!S.zuschauer){
    retter.textContent='👑 Gastgeber weg? Raum übernehmen';retter.style.display='';
    retter.onclick=()=>show(el('b',{textContent:'Raum übernehmen?'}),el('p',{textContent:'Nur drücken, wenn der Gastgeber wirklich nicht wiederkommt und nur einer von euch das macht. Roboter und der Stapel gehen dabei verloren.'}),
      el('button',{id:'uebernehmen',className:'main',textContent:'Ja, übernehmen',onclick:()=>{close();uebernehmen()}}));
  }
},1000);

/* ---------- Zuschauen ---------- */
function zuschauen(){
  if(!S?.zuschauer)return;
  const z=Z();for(const k of ['lib','hand','field','grave','exile','cz','stapel'])if(z[k])z[k].length=0;
  S.start=false;S.bereit=true;S.life=0;S.raus='schaut zu';
}
const altNeu=newGame;newGame=function(...a){const r=altNeu.apply(this,a);zuschauen();return r};
$('join').parentNode.after(el('button',{id:'zuschauen',textContent:'👀 Nur zuschauen',onclick:()=>{
  const n=$('name'),alt=n.value.trim()||'Spieler';n.value=('👀 '+alt.replace(/^👀 /,'')).slice(0,20);
  $('join').click();n.value=alt;
  if(S){S.zuschauer=true;zuschauen();save();render()}
}}));

/* ---------- Bestenliste (auf jedem Gerät) ---------- */
const lies=()=>{try{return JSON.parse(localStorage.getItem('mtg-bestenliste'))||{}}catch{return{}}};
let gezaehlt=false;
setInterval(()=>{
  if(!S||!S.code||S.start){gezaehlt=false;return}
  const s=$('sieg');if(gezaehlt||!s||s.style.display==='none')return;
  const dabei=players.filter(p=>!zuschauerName(p)),uebrig=dabei.filter(p=>!window.istRaus(p.pid));
  if(uebrig.length!==1||dabei.length<2)return;
  gezaehlt=true;const l=lies();
  for(const p of dabei){
    const k=p.name+' · '+(decks.get(p.deck)?.json.name||'?'),e=l[k]||={s:0,g:0};e.s++;if(p===uebrig[0])e.g++;
  }
  try{localStorage.setItem('mtg-bestenliste',JSON.stringify(l))}catch{}
},700);
function bestenliste(){
  const z=Object.entries(lies()).sort((a,b)=>b[1].g-a[1].g||a[1].s-b[1].s);
  show(el('b',{textContent:'🏆 Bestenliste'}),el('div',{className:'liste'},...(z.length?z.map(([k,e])=>el('div',{},el('span',{textContent:k}),el('b',{textContent:`${e.g} von ${e.s} gewonnen`}))):[el('p',{textContent:'Noch keine beendete Partie auf diesem Gerät.'})])),
    ...(z.length?[el('button',{textContent:'Liste leeren',onclick:()=>{if(confirm('Bestenliste wirklich löschen?')){localStorage.removeItem('mtg-bestenliste');close()}}})]:[]));
}

/* ---------- Deck-Check und Regeltest ---------- */
let quelle=null;
async function programmtext(){
  if(quelle!==null)return quelle;
  const dateien=[...document.scripts].map(s=>s.getAttribute('src')).filter(s=>s&&!/peerjs|qrcode|experte|tipp|paket|bot/.test(s));
  quelle=(await Promise.all(dateien.map(d=>fetch(d).then(r=>r.text()).catch(()=>'')))).join('\n');return quelle;
}
const SCHLUESSEL=/^(flying|reach|trample|haste|vigilance|deathtouch|lifelink|first strike|double strike|menace|defender|hexproof|indestructible|flash|shroud|intimidate|fear|ward[^,]*|[,; ]|protection from [^,]*|mountainwalk|forestwalk)*$/i;
const text=i=>i.oracle_text||(i.card_faces||[]).map(f=>f.oracle_text||'').join('\n');
async function deckCheck(){
  const d=decks.get($('deck').value);
  if(!d)return alert('Bitte zuerst eine Deckdatei hinzufügen und auswählen.');
  const q=await programmtext(),alle=[];
  for(const v of d.byK.values())for(let i=0;i<(v.n||1);i++)alle.push(v);
  const land=v=>/\bLand\b/.test((v.info?.type_line||'').split(' // ')[0]);
  const laender=alle.filter(land).length,rest=alle.filter(v=>!land(v));
  const kurve=Array(8).fill(0);rest.forEach(v=>kurve[Math.min(7,Math.round(v.info?.cmc||0))]++);
  const farben={};rest.forEach(v=>(v.info?.mana_cost||'').replace(/\{([WUBRG])\}/g,(m,f)=>farben[f]=(farben[f]||0)+1));
  const offen=[...d.byK.values()].filter(v=>{
    const i=v.info||{},n=String(i.name||''),t=text(i).replace(/\([^)]*\)/g,'').trim();
    if(!n||/Basic/.test(i.type_line||'')||!t||/Each creature gets \+1\/\+1 for each other creature/.test(t))return false;
    if(t.split('\n').every(z=>SCHLUESSEL.test(z.trim())||/^\{T\}: Add/.test(z.trim())))return false;
    return![n,n.split(' // ')[0]].some(x=>q.includes("'"+x.replace(/'/g,"\\'")+"'")||q.includes('"'+x+'"')||q.includes(x+':'));
  }).map(v=>v.name||v.info.name);
  const hoch=Math.max(1,...kurve);
  const hand=el('div',{className:'probe'});
  const ziehen=()=>{const s=[...alle];for(let i=s.length-1;i>0;i--){const j=rnd(i+1);[s[i],s[j]]=[s[j],s[i]]}
    hand.replaceChildren(...s.slice(0,7).map(v=>{const u=imgUrl({deck:$('deck').value,k:[...d.byK].find(x=>x[1]===v)[0]}),e=el('div',{title:v.name||''});if(u)e.style.backgroundImage=`url("${u}")`;else e.textContent=v.name;return e}))};
  ziehen();
  const F={W:'Weiß',U:'Blau',B:'Schwarz',R:'Rot',G:'Grün'};
  show(el('b',{textContent:'🔍 '+d.json.name}),el('p',{textContent:`${alle.length} Karten · ${laender} Länder · Farben: ${Object.entries(farben).map(([f,n])=>F[f]+' '+n).join(', ')||'keine'}`}),
    el('h4',{textContent:'Manakurve (Karten ohne Länder)'}),el('div',{className:'kurve'},...kurve.map((n,i)=>{const b=el('i');b.style.height=Math.round(n/hoch*70)+'px';return el('div',{},el('span',{textContent:n}),b,el('small',{textContent:i===7?'7+':String(i)}))})),
    el('h4',{textContent:'Probe-Starthand'}),hand,el('button',{textContent:'🔄 Neue Probehand',onclick:ziehen}),
    el('h4',{textContent:'Regeltest'}),el('p',{id:'regeltest',textContent:offen.length?`Für diese ${offen.length} Karten ist vermutlich keine Regel hinterlegt, achtet beim Spielen selbst darauf: ${offen.join(', ')}`:'Für alle Karten mit besonderem Text ist eine Regel hinterlegt.'}));
}

/* ---------- Einführung in 5 Schritten ---------- */
const SCHRITTE=[
  ['1 · Ziel','Jeder startet mit seinem Leben. Wer auf 0 fällt, ist raus. Der Letzte gewinnt.'],
  ['2 · Länder und Mana','Pro Zug darfst du ein Land legen. Länder geben Mana, damit bezahlst du Karten. Was du dir leisten kannst, leuchtet grün.'],
  ['3 · Karten spielen','Tippe eine Karte in deiner Hand an und wähle, was du tun willst. Kreaturen dürfen meist erst im nächsten Zug angreifen.'],
  ['4 · Kampf','Mit „⚔ Angriff“ suchst du Angreifer aus. Der Verteidiger stellt Blocker davor. Wer nicht geblockt wird, trifft das Leben.'],
  ['5 · Hilfe','„💡 Tipp“ sagt dir, was gerade geht. Mit „Zug beenden“ ist der Nächste dran.'],
];
function einfuehrung(i=0){
  const [t,x]=SCHRITTE[i];
  show(el('b',{textContent:t}),el('p',{textContent:x,className:'schritt'}),el('div',{},...(i?[el('button',{textContent:'◀ Zurück',onclick:()=>einfuehrung(i-1)})]:[]),
    el('button',{className:'main',textContent:i<4?'Weiter ▶':'Los geht’s',onclick:()=>i<4?einfuehrung(i+1):close()})));
}

/* ---------- Knöpfe ---------- */
$('join').parentNode.parentNode.append(el('div',{className:'lobbyextra'},
  el('button',{id:'einfuehrung',textContent:'❓ So geht’s',onclick:()=>einfuehrung()}),
  el('button',{id:'deckcheck',textContent:'🔍 Deck ansehen',onclick:deckCheck}),
  el('button',{id:'bestenlobby',textContent:'🏆 Bestenliste',onclick:bestenliste})));
$('info').before(el('button',{id:'bestenknopf',textContent:'🏆 Bestenliste',onclick:bestenliste}),el('button',{id:'hilfeknopf',textContent:'❓ So geht’s',onclick:()=>einfuehrung()}));
document.head.append(el('style',{textContent:`
#bar:not(.offen) :is(#bestenknopf,#hilfeknopf){display:none}
.lobbyextra{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.lobbyextra button{flex:1}
#retter{position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:42;background:#ffd60a;color:#111;font-weight:700;border-radius:20px;white-space:nowrap}
.liste{width:min(480px,88vw);max-height:50vh;overflow:auto}.liste div{display:flex;justify-content:space-between;gap:12px;padding:6px 0;text-align:left}
.kurve{display:flex;gap:8px;align-items:flex-end;justify-content:center}.kurve div{display:flex;flex-direction:column;align-items:center;gap:2px;width:28px;justify-content:flex-end}.kurve i{width:100%;background:#0a84ff;border-radius:4px 4px 0 0;min-height:2px}
.probe{display:flex;gap:4px;justify-content:center;width:min(560px,90vw);margin:6px auto}.probe div{flex:1;min-width:0;aspect-ratio:5/7;border-radius:4px;background:#333 center/cover;font-size:9px;overflow:hidden}
.schritt{max-width:440px;font-size:17px;line-height:1.4}
#box p{max-width:min(560px,88vw)}`}));
})();
