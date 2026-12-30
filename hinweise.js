/* Hinweis an alle, wenn eine Karte verlangt, dass etwas geopfert wird. Jeder klickt ihn für sich weg. */
(()=>{
let reihe=[],raum='';
function zeig(){
  let f=$('hinweis');
  if(!reihe.length){f?.remove();return}
  const h=reihe[0];
  if(!f){f=el('div',{id:'hinweis'});document.body.append(f)}
  const text=el('div',{className:'hinweistext'},
    el('div',{className:'kopf',textContent:'⚠ Geopfert'}),
    el('b',{textContent:`${h.von}: ${h.was}`}),
    el('div',{textContent:'Warum? '+h.warum}),
    el('button',{id:'gelesen',textContent:'✔ Gelesen',onclick:()=>{reihe.shift();zeig()}}));
  if(reihe.length>1)text.append(el('div',{className:'klein',textContent:`danach noch ${reihe.length-1} Hinweis(e)`}));
  f.replaceChildren(...(h.card?[bigCard(h.card)]:[]),text);
}
const neu=h=>{if(window.OHNE_HINWEIS)return;reihe.push(h);zeig()}; // OHNE_HINWEIS nur für Tests
/* karte: die betroffene Karte, was: was passiert ist, warum: der Grund */
window.hinweis=(karte,was,warum)=>{
  const card=karte&&karte.k?{id:uid(),deck:karte.deck,k:karte.k}:null;
  send({t:'hinweis',von:S.name,was,warum,card});
  neu({von:S.name,was,warum,card});
};
window.onHinweis=m=>neu({von:str(m.von,20),was:str(m.was,200),warum:str(m.warum,300),card:m.card?cardIn(m.card):null});
/* neuer Raum oder verlassen: alte Hinweise verwerfen */
const altRender=render;
render=function(){const c=S&&S.code||'';if(c!==raum){raum=c;reihe=[];zeig()}altRender()};
})();
