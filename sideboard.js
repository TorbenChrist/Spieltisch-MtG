'use strict';
/* Standard-Decks: Sideboard tauschen (vor dem Behalten der Starthand) und Deckbeschreibung lesen */
const tauschKey=d=>d.id+'|'+d.json.version;
const deckAlle=d=>[...d.json.karten,...(d.json.sideboard||[])];
/* Wie oft liegt jede Karte gerade im Deck? */
const deckZahl=(d,k)=>S.tausch?.[tauschKey(d)]?.[k.k]??(d.json.karten.includes(k)?k.n:0);
function deckKarten(d){return deckAlle(d).map(k=>({...k,n:deckZahl(d,k)})).filter(k=>k.n>0)}
(()=>{
const css=el('style',{textContent:`.tausch{text-align:left;max-width:460px;margin:auto}.tausch h3{margin:14px 0 4px}
.tzeile{display:flex;gap:8px;align-items:center;padding:3px 0;border-bottom:1px solid #8884}.tzeile span{flex:1;cursor:pointer}.tzeile button{min-width:44px;min-height:40px}
.beschreibung{white-space:pre-line;text-align:left;max-width:520px;margin:auto;line-height:1.5}`});document.head.append(css);
function tauschFenster(){
  const d=decks.get(S.deck);if(!d?.json.sideboard)return;
  const soll=d.json.karten.reduce((s,k)=>s+k.n,0),stand=Object.fromEntries(deckAlle(d).map(k=>[k.k,deckZahl(d,k)]));
  const gesamt=k=>(d.json.karten.includes(k)?k.n:0)||k.n;
  const zeigen=()=>{
    const im=Object.values(stand).reduce((s,n)=>s+n,0);
    const zeile=(k,n,zeichen,delta)=>el('div',{className:'tzeile'},
      el('span',{textContent:`${n}× ${k.name}`,onclick:()=>{const c={deck:d.id,k:k.k,id:''};show(el('div',{className:'menu'},bigCard(c),details(c)));}}),
      el('button',{textContent:zeichen,onclick:()=>{stand[k.k]+=delta;zeigen()}}));
    const drin=deckAlle(d).filter(k=>stand[k.k]>0),draussen=deckAlle(d).filter(k=>gesamt(k)-stand[k.k]>0);
    show(el('div',{className:'tausch'},
      el('h3',{textContent:`Im Deck: ${im} (mindestens ${soll})`}),...drin.map(k=>zeile(k,stand[k.k],'→ raus',-1)),
      el('h3',{textContent:'Sideboard'}),...draussen.map(k=>zeile(k,gesamt(k)-stand[k.k],'← rein',1)),
      el('p',{},
        el('button',{className:'main',textContent:'Übernehmen und neu ziehen',disabled:im<soll,onclick:()=>{
          (S.tausch||={})[tauschKey(d)]=stand;const m=S.mulls;close();newGame();S.mulls=m;say('hat mit dem Sideboard getauscht.');changed();}}),
        el('button',{textContent:'Ursprüngliches Deck',onclick:()=>{for(const k of deckAlle(d))stand[k.k]=d.json.karten.includes(k)?k.n:0;zeigen()}}))));
  };
  zeigen();
}
const altRender=render;
render=function(){
  altRender();
  const d=S&&S.start&&decks.get(S.deck),leiste=document.querySelector('#start .startklein');
  if(!d||!leiste||leiste.querySelector('.sb'))return;
  if(d.json.beschreibung)leiste.prepend(el('button',{className:'sb',textContent:'Über dein Deck',onclick:()=>show(el('h3',{textContent:d.json.name}),el('div',{className:'beschreibung',textContent:d.json.beschreibung}))}));
  if(d.json.sideboard&&!S.bereit)leiste.prepend(el('button',{className:'sb',textContent:'Sideboard',onclick:tauschFenster}));
};
})();
