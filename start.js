'use strict';
/* Startrunde: Starthand ziehen, Mulligan oder behalten. Gespielt wird erst, wenn alle behalten haben. */
const startFeld=el('div',{id:'start'});document.body.append(startFeld);
const mitspieler=()=>players.filter(p=>p.online&&p.pid!==S.pid&&!p.name.startsWith('👀'));
const istBereit=p=>!!others[p.pid]&&(others[p.pid].bereit||!others[p.pid].start);
let startStand='';

function losgehts(){
  S.start=false;startStand='';startFeld.style.display='none';
  const aktiv=tisch().aktiv;
  note('Das Spiel beginnt. '+(!aktiv||aktiv===S.pid?'Du bist am Zug.':spielerName(aktiv)+' ist am Zug.'));
  publish();
}
function startMulligan(){
  undo=[];const z=Z();z.lib.push(...z.hand);z.hand=[];shuffle();draw(7);
  S.mulls=(S.mulls||0)+1;S.bereit=false;say(`nimmt Mulligan Nr. ${S.mulls}.`);changed();
}
/* Wie viele Karten nach dem Behalten unter die Bibliothek gehen (der erste Mulligan ist immer frei) */
const unterZahl=()=>Math.min(7,Math.max(0,(S.mulls||0)-1));
function handHalten(){
  const fertig=()=>{S.bereit=true;say('behält die Starthand.');changed()};
  const n=unterZahl();if(!n)return fertig();
  waehle(`Wegen Mulligan: ${n} Karte(n) wählen, die unter die Bibliothek gehen`,[...Z().hand],w=>{
    if(w.length!==n)return;w.forEach(c=>move(c,'lib'));fertig()},{max:n,min:n,knopftext:'Unter die Bibliothek'});
}
function startZeigen(){
  if(!S||!S.code||!S.start){startFeld.style.display='none';startStand='';return}
  const andere=mitspieler();
  if(S.bereit&&andere.length&&andere.every(istBereit))return losgehts();
  const stand=JSON.stringify([S.code,S.bereit,S.mulls,Z().hand.map(c=>c.id),andere.map(p=>[p.name,istBereit(p)])]);
  startFeld.style.display='flex';
  if(stand===startStand)return;startStand=stand;
  const n=unterZahl();
  startFeld.replaceChildren(
    el('h2',{textContent:'Deine Starthand'}),
    el('div',{textContent:'Raum '+S.code+(S.mulls?` · Mulligan Nr. ${S.mulls}`:'')}),
    el('div',{className:'starthand'},...Z().hand.map(c=>{const e=cardEl(c);
      e.onclick=()=>show(el('div',{className:'menu'},bigCard(c),details(c)));return e})),
    el('div',{className:'klein',textContent:!S.bereit&&n?`Wenn du behältst, legst du ${n} Karte(n) unter die Bibliothek.`:'Karte antippen zum Lesen.'}),
    el('div',{className:'startknoepfe'},
      el('button',{textContent:'Mulligan',id:'start-mull',onclick:startMulligan}),
      el('button',{textContent:S.bereit?'✔ Hand behalten':'Hand halten',id:'start-halten',className:'main',disabled:!!S.bereit,onclick:handHalten})),
    el('div',{className:'startliste'},
      el('div',{textContent:(S.bereit?'✔ ':'… ')+S.name+(S.bereit?' ist bereit':' wählt noch')}),
      ...andere.map(p=>el('div',{textContent:(istBereit(p)?'✔ ':'… ')+p.name+(istBereit(p)?' ist bereit':' wählt noch')})),
      ...(andere.length?[]:[el('div',{textContent:'Noch keine Mitspieler. Das Spiel startet, sobald alle im Raum ihre Hand behalten.'})])),
    el('div',{className:'startklein'},
      ...(S.bereit&&!andere.length&&S.isHost?[el('button',{textContent:'Allein starten (zum Testen)',id:'start-allein',onclick:losgehts})]:[]),
      el('button',{textContent:'Raum verlassen',onclick:()=>$('leave').click()})));
}
const altNewGame=newGame;
newGame=function(){altNewGame();S.start=!window.OHNE_START;S.bereit=false;startStand=''};
const altRender=render;
render=function(){altRender();startZeigen()};
const altLeave=leave;
leave=function(...a){altLeave(...a);startFeld.style.display='none';startStand=''};
