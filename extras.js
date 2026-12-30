/* Würfel und Münze, Spielverlauf, „Du bist dran“, Schnellreaktionen, Rückgängig mit Zustimmung */
(()=>{
const lies=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const schreib=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const mitspieler=()=>players.filter(p=>p.online&&p.pid!==S.pid);
const nameVon=pid=>pid===S.pid?S.name:(players.find(p=>p.pid===pid)?.name||'Spieler');
document.head.append(el('style',{textContent:`
#blasen{position:fixed;left:50%;top:34px;transform:translateX(-50%);z-index:45;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;width:max-content;max-width:94vw}
.blase{background:#fffdf5;color:#14100c;border:2px solid #e8b84b;border-radius:18px;padding:8px 16px;font-size:19px;font-weight:700;box-shadow:0 6px 18px #000a}
#dran{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:44;background:#ffd23f;color:#14100c;font-size:clamp(28px,7vw,54px);font-weight:900;border-radius:20px;padding:18px 34px;box-shadow:0 0 0 6px #ffd23f55,0 10px 40px #000c;pointer-events:none;white-space:nowrap;animation:dran .45s 4 alternate}
@keyframes dran{to{transform:translate(-50%,-50%) scale(1.08)}}
body.ichdran #mine{box-shadow:0 0 0 3px #ffd23f,0 0 18px #ffd23f88}
#frage{position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:43;background:#0e1914fa;border:2px solid #ffb02e;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;align-items:center;width:max-content;max-width:94vw;box-shadow:0 10px 30px #000d;text-align:center}
.reihe{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:560px}
.reihe button{min-width:72px;font-size:17px}
.verlauf{max-height:56vh;overflow:auto;width:min(620px,88vw);font-size:14px}.verlauf div{padding:1px 0}.verlauf .zugzeile{color:#ffd23f;font-weight:800;margin-top:6px}
@media (max-width:600px),(max-height:500px) and (min-width:601px){#bar:not(.offen) :is(#wuerfel,#reden,#verlauf){display:none}}
#bar:not(.offen) #ton{display:none}`}));

/* ---------- Ton ---------- */
let ac=null,tonAn=lies('mtg-ton',true);
const wecken=()=>{try{ac||=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}};
addEventListener('pointerdown',wecken,true);
function klang(toene){
  if(!tonAn||!ac)return;
  toene.forEach(([hz,ab])=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+ab;o.frequency.value=hz;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.25,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.4)});
  window.TON=(window.TON||0)+1;
}
const blasen=el('div',{id:'blasen'});document.body.append(blasen);
function blase(t){const b=el('div',{className:'blase',textContent:t});blasen.append(b);setTimeout(()=>b.remove(),4000);while(blasen.children.length>4)blasen.firstChild.remove()}

/* ---------- Spielverlauf ---------- */
let buch=[],buchCode='';
const laden=()=>{if(S&&buchCode!==S.code){buchCode=S.code;buch=lies('mtg-verlauf',{}).code===S.code?lies('mtg-verlauf',{}).zeilen:[]}};
function eintragen(text,zug){
  if(!S)return;laden();
  buch.push({z:new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}),t:text,zug:!!zug});
  if(buch.length>3000)buch.shift();
  schreib('mtg-verlauf',{code:S.code,zeilen:buch});
}
const altSay=say;say=function(t){altSay(t);eintragen(S.name+' '+t)};
const altCommon=common;common=function(m){altCommon(m);if(m.t==='log')eintragen(str(m.text,200))};
const alsText=()=>`Spielverlauf, Raum ${S.code}, ${new Date().toLocaleDateString('de-DE')}\n`+
  `Spieler: ${(players.length?players:[{name:S.name}]).map(p=>p.name).join(', ')}\n\n`+
  buch.map(e=>e.zug?`\n=== ${e.z}  ${e.t} ===`:`${e.z}  ${e.t}`).join('\n')+'\n';
async function speichern(){
  const name=`Magic Verlauf ${new Date().toLocaleDateString('sv-SE')} Raum ${S.code}.txt`,datei=new File(['\ufeff'+alsText().replace(/\n/g,'\r\n')],name,{type:'text/plain'});
  // am iPhone und iPad über „Teilen“, sonst als Download
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[datei]})){try{await navigator.share({files:[datei]});return}catch(e){if(e.name==='AbortError')return}}
  const a=el('a',{href:URL.createObjectURL(datei),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function verlauf(){
  laden();
  const liste=el('div',{className:'verlauf'},...buch.map(e=>el('div',{className:e.zug?'zugzeile':'',textContent:e.z+'  '+e.t})));
  show(el('b',{textContent:'Spielverlauf'}),buch.length?liste:el('div',{textContent:'Noch nichts passiert.'}),
    el('div',{className:'reihe'},el('button',{id:'vspeichern',textContent:'💾 Als Datei speichern',onclick:speichern}),
      el('button',{textContent:'📋 Kopieren',onclick:e=>{navigator.clipboard?.writeText(alsText()).then(()=>e.target.textContent='✔ Kopiert')}})));
  liste.scrollTop=liste.scrollHeight;
}
$('log').onclick=verlauf;

/* ---------- Würfel, Münze, Reaktionen ---------- */
const rundruf=m=>{const x={t:'extra',von:S.pid,...m};send(x);window.onExtra(x)};
const zufall=n=>{const a=new Uint32Array(1),grenze=4294967296-4294967296%n;do crypto.getRandomValues(a);while(a[0]>=grenze);return a[0]%n+1};
function wuerfeln(){
  const w=n=>el('button',{textContent:'W'+n,onclick:()=>{close();rundruf({a:'wurf',seiten:n,erg:zufall(n)})}});
  show(el('b',{textContent:'Würfeln oder Münze werfen (alle sehen das Ergebnis)'}),
    el('div',{className:'reihe'},...[4,6,8,10,12,20].map(w),el('button',{id:'muenze',textContent:'🪙 Münze',onclick:()=>{close();rundruf({a:'wurf',seiten:2,erg:zufall(2)})}})));
}
const SPRUECHE=['✋ Moment!','👍 Gut gespielt','😂 Haha','😱 Oh nein!','🤔 Ich überlege …','✅ Bin fertig','🙈 Ups, mein Fehler','⏸ Kurze Pause','👋 Du bist dran'];
let zuletzt=0;
function reden(){show(el('b',{textContent:'Schnellreaktion an alle'}),el('div',{className:'reihe'},...SPRUECHE.map((t,i)=>el('button',{textContent:t,onclick:()=>{close();if(Date.now()-zuletzt<1500)return;zuletzt=Date.now();rundruf({a:'spruch',nr:i})}}))))}

/* ---------- Rückgängig mit Zustimmung ---------- */
let offen=null;   // meine laufende Anfrage
const fragen=new Map();   // Anfragen anderer an mich
const feld=el('div',{id:'frage'});feld.style.display='none';document.body.append(feld);
function zeigeFrage(){
  const teile=[];
  if(offen)teile.push(el('b',{textContent:`Warte auf Zustimmung zum Rückgängigmachen (${offen.ja.size}/${offen.wen.length})`}),el('button',{textContent:'Abbrechen',onclick:()=>{rundruf({a:'erledigt',id:offen.id});offen=null;zeigeFrage()}}));
  for(const [id,f] of fragen)teile.push(el('b',{textContent:`${nameVon(f.von)} möchte den letzten Schritt zurücknehmen.`}),
    el('div',{className:'reihe'},el('button',{className:'main',textContent:'✔ Erlauben',onclick:()=>antworten(id,true)}),el('button',{textContent:'✘ Ablehnen',onclick:()=>antworten(id,false)})));
  feld.replaceChildren(...teile);feld.style.display=teile.length?'flex':'none';
}
function antworten(id,ok){const f=fragen.get(id);if(!f)return;fragen.delete(id);rundruf({a:'antwort',id,an:f.von,ok});zeigeFrage()}
const altUndo=$('undo').onclick;
$('undo').onclick=()=>{
  if(!undo.length||offen)return;
  const wen=mitspieler().map(p=>p.pid);
  if(!wen.length)return altUndo();
  offen={id:uid(),wen,ja:new Set(),stand:undo.at(-1),tiefe:undo.length};
  rundruf({a:'ruecknahme',id:offen.id});zeigeFrage();
};
function pruefen(){
  if(!offen)return;
  offen.wen=offen.wen.filter(pid=>mitspieler().some(p=>p.pid===pid));
  if(!offen.wen.every(pid=>offen.ja.has(pid)))return zeigeFrage();
  const o=offen;offen=null;zeigeFrage();
  // nur zurücknehmen, wenn inzwischen nichts Neues passiert ist
  if(undo.length===o.tiefe&&undo.at(-1)===o.stand)altUndo();
  else blase('Nicht zurückgenommen: Inzwischen ist etwas Neues passiert.');
}

window.onExtra=m=>{
  const von=str(m.von,12),id=str(m.id,12),wer=nameVon(von);
  if(m.a==='wurf'){
    const n=num(m.seiten,2,20),e=num(m.erg,1,n),t=n===2?`${wer} wirft eine Münze: ${e===1?'Kopf':'Zahl'}`:`${wer} würfelt W${n}: ${e}`;
    blase((n===2?'🪙 ':'🎲 ')+t);note(t);eintragen(t);klang([[520,0],[660,.08]]);
  }
  if(m.a==='spruch'){const t=SPRUECHE[num(m.nr,0,SPRUECHE.length-1)]??'';blase(`${wer}: ${t}`);eintragen(`${wer}: ${t}`);if(von!==S.pid)klang([[700,0]])}
  if(von===S.pid)return;
  if(m.a==='ruecknahme'){fragen.set(id,{von});klang([[440,0],[440,.18]]);zeigeFrage()}
  if(m.a==='erledigt'){fragen.delete(id);zeigeFrage()}
  if(m.a==='antwort'&&offen&&id===offen.id&&m.an===S.pid){
    if(m.ok){offen.ja.add(von);pruefen()}
    else{rundruf({a:'erledigt',id});offen=null;zeigeFrage();blase(`${wer} hat das Zurücknehmen abgelehnt.`)}
  }
};

/* ---------- Du bist dran ---------- */
let aktivAlt=null,zug=0,prioAlt='',warteton=0,titelTakt=0;
const titel=document.title;
function dran(){
  klang([[660,0],[880,.16],[1175,.32]]);navigator.vibrate?.([120,80,120]);
  $('dran')?.remove();const d=el('div',{id:'dran',textContent:'Du bist dran!'});document.body.append(d);setTimeout(()=>d.remove(),2600);
  if(document.hidden){clearInterval(titelTakt);let an=false;titelTakt=setInterval(()=>document.title=(an=!an)?'⚔ DU BIST DRAN':titel,800)}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){clearInterval(titelTakt);document.title=titel;wecken()}});
function schauen(){
  if(!S||!S.code)return;
  const T=tisch(),ich=T.aktiv===S.pid&&mitspieler().length>0;
  document.body.classList.toggle('ichdran',ich);
  if(T.aktiv&&T.aktiv!==aktivAlt){
    aktivAlt=T.aktiv;zug=T.zug||zug+1;
    eintragen(`Zug ${zug}: ${nameVon(T.aktiv)} ist am Zug`,true);if(ich)dran();
  }
  // eine Antwort ist gefragt: nur melden, wenn es nicht gleich automatisch weitergeht
  const top=T.stapel.at(-1),frage=top&&T.prio===S.pid&&top.von!==S.pid&&T.aktiv!==S.pid?top.id:'';
  if(frage!==prioAlt){prioAlt=frage;clearTimeout(warteton);if(frage)warteton=setTimeout(()=>{if(tisch().prio===S.pid&&tisch().stapel.at(-1)?.id===frage)klang([[880,0],[660,.14]])},900)}
  if(offen)pruefen();
}
setInterval(schauen,300);

/* ---------- Knöpfe ---------- */
const tonText=()=>tonAn?'🔔 Ton: an':'🔕 Ton: aus';
$('gegnerklapp').before(
  el('button',{id:'wuerfel',textContent:'🎲 Würfel',onclick:wuerfeln}),
  el('button',{id:'reden',textContent:'💬 Reaktion',onclick:reden}),
  el('button',{id:'verlauf',textContent:'📜 Verlauf',onclick:verlauf}),
  el('button',{id:'ton',textContent:tonText(),onclick:e=>{tonAn=!tonAn;schreib('mtg-ton',tonAn);e.target.textContent=tonText();if(tonAn){wecken();klang([[660,0],[880,.16]])}}}));
})();
