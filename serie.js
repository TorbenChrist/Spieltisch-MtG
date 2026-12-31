'use strict';
/* Deck-Vergleich: viele Roboter-Spiele hintereinander im Zuschauerraum, am Ende eine Tabelle */
(()=>{
if(window.BOT)return;
let s=null,uhr=0,wach=null;
const feld=el('div',{id:'serie'});feld.hidden=true;document.body.append(feld);
const mit=()=>players.filter(p=>!p.name.startsWith('👀'));
const name=p=>{const n=decks.get(p.deck)?.json.name||p.name;return mit().filter(q=>q.deck===p.deck).length>1?`${n} (${p.name})`:n};
const neuesSpiel=()=>{s.seit=Date.now();s.zug=0;s.anfang='';s.gezaehlt=false};
function weiter(){
  const k=$('neuesmatch')||$('neuerunde');
  if(k&&$('sieg').style.display!=='none')return k.click();
  // Spiel hängt: ohne Sieger neu beginnen
  const m={t:'extra',a:'neurunde',von:S.pid,neu:true};send(m);window.naechstesSpiel?.(true);newGame();
  const T=tisch();T.stapel=[];T.passt=0;T.prio='';T.aktiv='';verteilen();changed();
}
function pruefen(){
  if(!s||s.ende)return;
  if(!S||!S.zuschauer)return ende(true);
  const leute=mit(),T=tisch(),jetzt=Date.now();
  if(s.gezaehlt){ // auf den Start des nächsten Spiels warten
    if(leute.every(p=>!istRaus(p.pid))&&$('sieg').style.display==='none'){T.zug=1;neuesSpiel();malen()}
    else if(jetzt-s.seit>8000){s.seit=jetzt;weiter()}
    return;
  }
  if(T.aktiv&&!s.anfang&&S.gewuerfelt)s.anfang=T.aktiv;
  if((T.zug||1)!==s.zug){s.zug=T.zug||1;s.seit=jetzt;malen()}
  const uebrig=leute.filter(p=>!istRaus(p.pid));
  const haengt=jetzt-s.seit>60000||s.zug>200||(!uebrig.length&&leute.length>=s.spieler); // alle ausgeschieden: unentschieden
  if(leute.length<s.spieler||(!haengt&&(uebrig.length!==1||!s.anfang)))return;
  if(haengt)s.offen++;
  else{
    const w=uebrig[0];s.siege[name(w)]=(s.siege[name(w)]||0)+1;s.zuege+=s.zug;s.fertig++;
    if(w.pid===s.anfang)s.beginner++;
  }
  for(const p of leute)s.siege[name(p)]||=0;
  s.gezaehlt=true;s.seit=jetzt;
  if(s.fertig+s.offen>=s.anzahl)return ende(false);
  malen();setTimeout(()=>{if(s&&!s.ende)weiter()},200);
}
function malen(){
  if(!s)return;
  const n=s.fertig+s.offen,reihen=Object.entries(s.siege).sort((a,b)=>b[1]-a[1]);
  feld.replaceChildren(
    el('h2',{textContent:s.ende?'📊 Ergebnis':`📊 Deck-Vergleich läuft: Spiel ${Math.min(n+1,s.anzahl)} von ${s.anzahl}`}),
    el('progress',{max:s.anzahl,value:n}),
    ...(s.ende?[]:[el('div',{className:'klein',textContent:`Zug ${s.zug||1} · Lass den Bildschirm an und die Seite offen.`})]),
    el('table',{id:'serietab'},el('tr',{},...['Deck','Siege','Anteil'].map(t=>el('th',{textContent:t}))),
      ...reihen.map(([d,w])=>el('tr',{},el('td',{textContent:d}),el('td',{textContent:w}),el('td',{textContent:s.fertig?Math.round(w/s.fertig*100)+' %':'–'})))),
    ...(s.fertig?[el('div',{id:'seriedaten',textContent:`Ø ${Math.round(s.zuege/s.fertig)} Züge je Spiel · Wer anfing, gewann ${s.beginner} von ${s.fertig}`})]:[]),
    ...(s.offen?[el('div',{textContent:`${s.offen} Spiel(e) ohne Sieger (unentschieden)`})]:[]),
    ...(s.ende&&s.anzahl<50?[el('div',{className:'klein',textContent:'Bei so wenigen Spielen spielt Glück noch eine große Rolle.'})]:[]),
    el('button',{id:'serieende',className:'main',textContent:s.ende?'Fertig – zurück zur Startseite':'Abbrechen',onclick:()=>{
      if(!s.ende)return ende(false);
      s=null;feld.hidden=true;leave();
    }}),
    ...(s.ende?[el('button',{id:'seriezu',textContent:'Spielfeld ansehen',onclick:()=>{s=null;feld.hidden=true}})]:[]));
}
function ende(weg){
  clearInterval(uhr);window.BOT_TAKT=s?.takt;wach?.release?.().catch(()=>{});wach=null;
  if(!s)return;
  if(weg){s=null;feld.hidden=true;return}
  s.ende=true;window.BOT_PAUSE=true;malen();
}
window.serieStart=(anzahl,spieler)=>{
  s={anzahl,spieler,fertig:0,offen:0,zuege:0,beginner:0,siege:{},takt:window.BOT_TAKT,ende:false};neuesSpiel();
  window.BOT_PAUSE=false;window.BOT_TAKT=60;feld.hidden=false;malen();
  navigator.wakeLock?.request('screen').then(w=>wach=w).catch(()=>{});
  clearInterval(uhr);uhr=setInterval(pruefen,200);
};
const altLeave=leave;
leave=function(...a){if(s)ende(true);window.BOT_PAUSE=false;return altLeave.apply(this,a)};

document.head.append(el('style',{textContent:`
#serie{position:fixed;inset:0;z-index:55;background:#0d0e12;display:flex;flex-direction:column;align-items:center;gap:12px;overflow:auto;padding:calc(20px + env(safe-area-inset-top)) 16px 20px;text-align:center}
#serie[hidden]{display:none}#serie h2{margin:0;font-size:20px}#serie>*{flex:none}
#serie progress{width:min(420px,90vw)}#serietab{border-collapse:collapse;min-width:min(420px,92vw)}
#serietab td,#serietab th{padding:8px 10px;border-bottom:1px solid #ffffff22;text-align:right}#serietab td:first-child,#serietab th:first-child{text-align:left}
#serie button{min-height:46px;min-width:220px}
`}));
})();
