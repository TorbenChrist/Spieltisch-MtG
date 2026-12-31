/* Ausscheiden und Sieg: Wer verloren hat, kommt nicht mehr dran. Der letzte Übrige gewinnt. */
(()=>{
const grund=()=>S.life<=0?'0 Leben':(S.poison||0)>=10?'10 Giftmarken':Object.values(S.cdmg||{}).some(x=>x.n>=21)?'21 Kommandeurschaden':S.deckleer?'leere Bibliothek':'';
window.istRaus=pid=>!!S&&(pid===S.pid?!!S.raus:!!others[pid]?.raus);
let gemeldet='',weggeklickt=false;
const feld=el('div',{id:'sieg'});feld.style.display='none';document.body.append(feld);
document.head.append(el('style',{textContent:`#sieg{position:fixed;inset:0;z-index:46;background:#000c;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px;text-align:center}
#sieg h1{margin:0;font-size:clamp(28px,7vw,56px);color:#ffd23f}#sieg button{min-height:48px;min-width:220px}
.seat.raus{opacity:.4;filter:grayscale(1)}.seat.raus .head b::before{content:"☠ "}`}));

/* eigene Niederlage feststellen; die bleibenden Karten verlassen das Spiel (bei einer Korrektur kommen sie zurück) */
function pruefen(){
  if(!S||!S.code||S.start||players.length<2)return;
  const g=grund(),z=Z();
  if(g&&!S.raus){
    S.raus=g;S.rausKarten=[...z.field].map(c=>c.id);
    for(const c of [...z.field])move(c,'exile');
    S.angriff=S.verteidigung=null;S.zieht=false;
    say(`ist ausgeschieden (${g}).`);publish();
  }else if(!g&&S.raus){
    S.raus='';for(const c of [...z.exile])if(S.rausKarten?.includes(c.id))move(c,'field');
    say('ist wieder im Spiel.');publish();
  }
}
function neueRunde(neu){
  undo=[];weggeklickt=false;gemeldet='';window.naechstesSpiel?.(neu);newGame();
  if(S.isHost){const T=tisch();T.stapel=[];T.passt=0;T.prio='';T.aktiv=S.zuschauer?'':S.pid;verteilen()}
  changed();
}
function sieger(){
  if(!S||!S.code||S.start||players.filter(p=>!p.name.startsWith('👀')).length<2){feld.style.display='none';gemeldet='';weggeklickt=false;return}
  const uebrig=players.filter(p=>!istRaus(p.pid));
  if(uebrig.length!==1){feld.style.display='none';gemeldet='';weggeklickt=false;return}
  const w=uebrig[0],ich=w.pid===S.pid,text=ich?'Du hast gewonnen!':`${w.name} hat gewonnen!`;
  if(gemeldet!==w.pid){
    gemeldet=w.pid;note('🏆 '+(ich?S.name:w.name)+' hat gewonnen!');close();
    const match=window.matchModus?.();if(match)punktZaehlen(w.pid);
    const fertig=match&&matchFertig();
    const start=neu=>{const m={t:'extra',a:'neurunde',von:S.pid,neu};send(m);neueRunde(neu)};
    feld.replaceChildren(el('h1',{textContent:'🏆 '+text}),
      ...(match?[el('h2',{id:'punkte',textContent:(fertig?'Match entschieden: ':'Stand: ')+punktStand()})]:[]),
      ...(!S.isHost?[el('div',{textContent:'Wer den Raum eröffnet hat, startet das nächste Spiel.'})]
        :!match?[el('button',{id:'neuerunde',className:'main',textContent:'Neue Runde',onclick:()=>start(true)})]
        :[...(fertig?[]:[el('button',{id:'neuerunde',className:'main',textContent:'Nächstes Spiel (mit Sideboard)',onclick:()=>start(false)})]),
          el('button',{id:'neuesmatch',className:fertig?'main':'',textContent:'Neues Match (Originaldecks)',onclick:()=>start(true)})]),
      el('button',{textContent:'Spielfeld ansehen',onclick:()=>{weggeklickt=true;feld.style.display='none'}}));
  }
  feld.style.display=weggeklickt?'none':'flex';
}
const altExtra=window.onExtra;
window.onExtra=m=>{
  if(m.a!=='neurunde')return altExtra?.(m);
  if(!S.isHost&&str(m.von,12)===players[0]?.pid)neueRunde(!!m.neu);
};
const altNeu=newGame;
newGame=function(){altNeu();S.gezaehlt=false;S.raus='';S.deckleer=false;S.rausKarten=[]};
const altRender=render;
render=function(){
  pruefen();altRender();sieger();
  for(const s of document.querySelectorAll('#opps .seat'))s.classList.toggle('raus',istRaus(s.dataset.pid));
};
/* der Gastgeber gibt den Zug weiter, wenn der Spieler am Zug ausscheidet */
setInterval(()=>{
  if(!S||!S.isHost||!S.code||S.start)return;
  const T=tisch();if(players.filter(p=>!istRaus(p.pid)).length<2)return;
  const rest=T.stapel.filter(x=>!istRaus(x.von));
  if(rest.length!==T.stapel.length){T.stapel=rest;T.passt=0;T.prio=rest.length?nach(T.prio):'';verteilen()}
  if(T.aktiv&&istRaus(T.aktiv)){T.stapel=[];T.passt=0;T.prio='';T.aktiv=nach(T.aktiv);rundruf({t:'neuerzug',aktiv:T.aktiv});verteilen();render()}
},800);
})();
