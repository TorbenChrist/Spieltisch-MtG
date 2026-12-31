'use strict';
/* Startseite aufgeräumt: Spielen oben, Decks und Sonstiges zum Aufklappen, quer in zwei Spalten */
(()=>{
if(window.BOT)return;
const lobby=$('lobby'),kind=x=>{while(x&&x.parentNode!==lobby)x=x.parentNode;return x};
const teil=(id,titel,...inhalt)=>el('details',{id},el('summary',{textContent:titel}),...inhalt.filter(Boolean));
const h2=lobby.querySelector('h2'),held=lobby.querySelector('.held'),deck=kind($('deck')),datei=kind($('file')),small=lobby.querySelector(':scope>small'),extra=lobby.querySelector('.lobbyextra');
const bauen=el('button',{id:'deckbaubutton',type:'button',textContent:'🛠 Eigenes Deck bauen',onclick:()=>window.deckBauenFenster()});
const reihe=el('div',{className:'lreihe'},$('deckinfo'),bauen);
const holen=el('button',{id:'deckholenknopf',type:'button',textContent:'📥 Geteiltes Deck übernehmen',onclick:()=>window.deckEinfuegen()});
const verwalten=teil('lverwalten','📁 Decks verwalten',datei,holen,$('deckfehler'),$('deckweg'),$('deckcheck'));
const sonst=teil('lsonst','⚙️ Mehr',extra,small);
/* Entwürfe (und Decks, denen eine Datei fehlt) mit Grund, antippen öffnet sie */
const entwuerfe=el('div',{id:'entwuerfe'});
const links=el('div',{className:'lspalte'},...[$('resume'),$('name'),$('formatfeld'),deck,reihe,entwuerfe].filter(Boolean));
const zeigeEntwuerfe=()=>entwuerfe.replaceChildren(...(window.eigeneEntwuerfe?.()||[]).map(x=>el('button',{type:'button',className:'entwurf',onclick:()=>window.deckBauenFenster(x.id)},el('b',{textContent:'📝 '+x.name}),el('small',{textContent:x.grund}))));
const rechts=el('div',{className:'lspalte'},...[$('create'),$('arena'),kind($('code')),$('msg'),verwalten,sonst].filter(Boolean));
for(const x of [...lobby.children])if(![h2,held,$('resume'),$('name'),$('formatfeld'),deck,datei,small,extra].includes(x)&&!links.contains(x)&&!rechts.contains(x))rechts.prepend(x);
lobby.append(h2,...(held?[held]:[]),links,rechts);
const auf=()=>{if(!decks.size||[...decks.values()].every(d=>d.eigen))verwalten.open=true};
const altListe=deckList;
deckList=function(...a){const r=altListe.apply(this,a);auf();bauen.hidden=![...decks.values()].some(d=>!d.eigen);knopftext();zeigeEntwuerfe();return r};
const knopftext=()=>bauen.textContent=decks.get($('deck').value)?.eigen?'✏️ Deck bearbeiten':'🛠 Eigenes Deck bauen';
$('deck').addEventListener('change',knopftext);$('format')?.addEventListener('change',()=>{knopftext();zeigeEntwuerfe()});
const warte=setInterval(()=>{if(!window.READY)return;clearInterval(warte);auf();bauen.hidden=!decks.size;zeigeEntwuerfe();if($('deckfehler').textContent)verwalten.open=true},200);
document.head.append(el('style',{textContent:`
.dbgross#dbimport .dbtitel{flex-basis:auto}#dbimport textarea{background:#1c1c1e;color:#fff;border:1px solid #ffffff30;border-radius:10px;padding:8px}
.lspalte #entwuerfe{display:flex;flex-direction:column;gap:6px}#entwuerfe:empty{display:none}
html body #lobby #entwuerfe>button{display:flex;flex-direction:column;align-items:flex-start;gap:1px;text-align:left;font-size:14px;padding:6px 12px;margin:0}#entwuerfe small{color:#ffd60a;font-size:12px}
.lspalte{display:flex;flex-direction:column;gap:10px;min-width:0;flex:none}
#lobby>*{flex-shrink:0}
.lreihe{display:flex;gap:8px}.lreihe>button{flex:1;font-size:14px!important;margin:0!important}
#lobby .lreihe>#deckbaubutton[hidden]{display:none}
#lobby details{border:1px solid #ffffff22;border-radius:14px;padding:0 12px}
#lobby summary{min-height:46px;display:flex;align-items:center;cursor:pointer;font-weight:600}
#lobby details[open]{padding-bottom:12px}#lobby details>*+*:not(summary){margin-top:8px}
#lobby .held{margin-bottom:8px}
@media (orientation:landscape) and (min-width:700px){
  html body #lobby{max-width:900px;display:grid;grid-template-columns:1fr 1fr;column-gap:20px;row-gap:8px;align-content:start}
  #lobby>h2,#lobby>.held{grid-column:1/-1}
}
@media (max-height:500px){#lobby .held{display:none!important}html body #lobby h2{font-size:22px;margin:0}
  html body #lobby input,html body #lobby select,html body #lobby button{min-height:40px}html body #lobby label{font-size:12px}.lspalte{gap:6px}#lobby summary{min-height:38px}}
`}));
})();
