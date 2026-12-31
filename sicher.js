'use strict';
/* Bildschirm wach halten, Zug eines Abwesenden überspringen, Sicherungsdatei */
(()=>{
if(window.BOT)return;

/* ---------- Bildschirm bleibt an, solange man im Raum ist ---------- */
let wach=null,holt=false;
async function halten(){
  const soll=!!(S&&S.code)&&!document.hidden;
  if(soll&&(!wach||wach.released)&&!holt&&navigator.wakeLock){holt=true;try{wach=await navigator.wakeLock.request('screen')}catch(e){}holt=false}
  else if(!soll&&wach&&!document.hidden){wach.release().catch(()=>{});wach=null}
}
setInterval(halten,4000);
document.addEventListener('visibilitychange',halten);
document.addEventListener('pointerdown',halten);

/* ---------- Spieler weg: die anderen stimmen ab ---------- */
const mensch=p=>!/^(👀|🤖)/.test(p.name);
const feld=el('button',{id:'ueberspringen'});feld.style.display='none';document.body.append(feld);
let stimmen=new Set(),fuer='',anzahl=[0,1],gestimmt='';
/* wer ist am Zug und nicht mehr da? */
function weg(){
  if(!S||!S.code||S.start||S.warte)return null;
  const T=tisch(),p=players.find(p=>p.pid===T.aktiv);
  return p&&p.pid!==S.pid&&!p.online&&!window.istRaus?.(p.pid)?p:null;
}
const waehler=()=>players.filter(p=>p.online&&mensch(p));
function zaehlen(pid,wen){
  const p=weg();if(!S.isHost||!p||p.pid!==wen)return;
  if(fuer!==wen){fuer=wen;stimmen=new Set()}
  stimmen.add(pid);
  const da=waehler(),n=da.filter(x=>stimmen.has(x.pid)).length,soll=Math.floor(da.length/2)+1;
  const m={t:'extra',von:S.pid,a:'stimmen',wen,n,soll};send(m);anzahl=[n,soll];
  if(n<soll)return zeigen();
  stimmen=new Set();fuer='';
  const T=tisch();T.stapel=[];T.prio='';T.passt=0;T.aktiv=nach(wen);
  say(`Der Zug von ${p.name} wurde übersprungen.`);
  rundruf({t:'neuerzug',aktiv:T.aktiv});verteilen();changed();
}
feld.onclick=()=>{
  const p=weg();if(!p)return;gestimmt=p.pid;
  if(S.isHost)zaehlen(S.pid,p.pid);else tx(host,{t:'extra',a:'ueberspringen',wen:p.pid});
  zeigen();
};
const altExtra=window.onExtra;
window.onExtra=function(m){
  if(m.a==='ueberspringen'){if(S.isHost)zaehlen(str(m.von,12),str(m.wen,12));return}
  if(m.a==='stimmen'){fuer=str(m.wen,12);anzahl=[num(m.n,0,9),num(m.soll,1,9)];return zeigen()}
  return altExtra?.apply(this,arguments);
};
function zeigen(){
  const p=weg();
  if(!p){feld.style.display='none';gestimmt='';if(!S||tisch().aktiv!==fuer){fuer='';stimmen=new Set()}return}
  const n=fuer===p.pid?anzahl[0]:0,soll=fuer===p.pid?anzahl[1]:Math.floor(waehler().length/2)+1;
  feld.style.display='';
  feld.textContent=`${p.name} ist weg – Zug überspringen (${n}/${soll})`+(gestimmt===p.pid?' ✔':'');
}
setInterval(()=>{if(S&&S.code)zeigen();else feld.style.display='none'},1500);

/* ---------- Sicherungsdatei: eigene Decks und Einstellungen ---------- */
const DAZU=k=>(/^(spieltisch-|mtg-)/.test(k))&&!['spieltisch-stand','mtg-bots','mtg-wesen'].includes(k);
function speichern(){
  const daten={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(DAZU(k))daten[k]=localStorage.getItem(k)}
  const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify({spieltisch:1,daten})],{type:'application/json'})),download:'spieltisch-sicherung.json'});
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  $('msg').textContent='Sicherungsdatei gespeichert. Deckdateien mit Bildern sind nicht darin.';
}
async function laden(datei){
  try{
    const j=JSON.parse(await datei.text());if(j.spieltisch!==1||!j.daten)throw 0;
    for(const [k,v] of Object.entries(j.daten)){
      if(!DAZU(k)||typeof v!=='string')continue;
      if(k!=='spieltisch-eigenedecks'){localStorage.setItem(k,v);continue}
      /* eigene Decks zusammenführen, der neuere Stand gewinnt */
      let alt=[];try{alt=JSON.parse(localStorage.getItem(k))||[]}catch(e){}
      const m=new Map(alt.map(d=>[d.id,d]));
      for(const d of JSON.parse(v))if(d?.id&&(!m.has(d.id)||(d.stand||0)>=(m.get(d.id).stand||0)))m.set(d.id,d);
      localStorage.setItem(k,JSON.stringify([...m.values()]));
    }
    location.reload();
  }catch(e){$('msg').textContent='Das ist keine Sicherungsdatei vom Spieltisch.'}
}
const auswahl=el('input',{type:'file',id:'sicherdatei',accept:'.json,application/json',hidden:true,onchange:e=>{if(e.target.files[0])laden(e.target.files[0]);e.target.value=''}});
const ort=$('lverwalten');
if(ort)ort.append(el('div',{className:'sicherung'},
  el('button',{type:'button',id:'sichern',textContent:'💾 Sicherung speichern',onclick:speichern}),
  el('button',{type:'button',id:'sicherladen',textContent:'📂 Sicherung laden',onclick:()=>auswahl.click()}),auswahl));

document.head.append(el('style',{textContent:`
#ueberspringen{position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);z-index:30;background:#ffd60a;color:#111;font-weight:700;border-radius:20px;min-height:44px;max-width:94vw;padding:6px 16px}
.sicherung{display:flex;gap:8px;flex-wrap:wrap}.sicherung button{flex:1;font-size:14px!important}
/* Bilder der Gegner nicht oben abschneiden */
#opps .seat .head .bild{margin-top:0;margin-bottom:0}
#opps.kacheln .seat:not(.big):not(.fokus) .head{padding-top:5px}
`}));
})();
