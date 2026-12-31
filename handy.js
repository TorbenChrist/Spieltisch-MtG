/* Ansicht für jede Bildschirmgröße: Handy hochkant und quer, iPad, Laptop */
(()=>{
const HOCH='(max-width:600px)', QUER='(max-height:500px) and (min-width:601px)', KLEIN=`${HOCH},${QUER}`;
const css=`
/* selten Gebrauchtes liegt überall im Menü ☰ */
#bar:not(.offen) :is(#tidy,#mana,#shuffle,#token,#reset,#leave){display:none}
#mehr{font-weight:800}
#opps:empty{height:auto}
#opps:empty::after{padding:4px;font-size:12px}
#bar button:disabled{opacity:.4}
/* Gegnerfelder eingeklappt: nur die Kopfzeile, antippen öffnet das Feld groß */
body.gegnerklein #opps{height:auto}
body.gegnerklein #opps .seat:not(.big) .mat{display:none}
@media ${KLEIN}{
  #opps{height:auto;max-height:24%;overflow:auto;padding:2px;gap:2px}
  #opps:empty{display:none}
  #opps .seat:not(.big){flex:1 1 45%;flex-direction:row}
  #opps .seat:not(.big) .mat,#opps .seat:not(.big) .head :is(button,.kmd,.manastand){display:none}
  .seat.big .mat{flex-direction:column}
  .head{gap:6px;padding:1px 6px;font-size:13px}
  .head button{min-height:28px;padding:0 10px}
  #phase{font-size:12px;margin:0 2px 2px;padding:1px 4px}
  #phase span:not(.jetzt):not(.wer){display:none}
  #phase .wer{font-size:12px;margin-right:4px}
  #phase span.jetzt{font-size:12px;padding:0 8px}
  #mine{margin:0 2px;min-height:0}
  .board::before,.board::after{font-size:11px;letter-spacing:.15em}
  .board,#mine .board,#opps .board,#opps .seat.big .board{--h:min(38cqh,26cqw)}
  .board .badge{font-size:12px;padding:0 4px}
  #bar{gap:4px;padding:3px 4px}
  #bar button{min-height:40px;padding:4px 10px;font-size:14px}
  #bar:not(.offen) :is(#untap,#halten,#auto,#autotapp,#undo,#schleifeknopf,#room,#draw:disabled,#ende:disabled){display:none}
  #bar:not(.offen) :is(#draw,#ende,#kampf){flex:1}
  #bar:not(.offen) #info{flex:1 0 100%;order:-1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px}
  #bar:not(.offen) #info>*{display:inline}
  .grid{justify-content:center}.grid .card{height:128px}
  #box{max-width:98vw;padding:8px}
  .menu{gap:8px}.menu .big{height:42dvh}
  .menu>div:not(.card){width:100%;max-width:420px}
  #preview{display:none!important}
  #stapel{top:auto;left:4px;right:4px;width:auto;bottom:calc(56px + env(safe-area-inset-bottom));max-height:34vh}
  .eintrag .card{height:64px}
  #zahlfeld{left:4px;right:4px;top:4px;padding:6px;gap:8px}
  #zahlfeld .zahlkarte{height:120px}
  .zahlseite{width:auto;flex:1;gap:4px}
  .kosten{font-size:24px}#wirken{min-height:44px;font-size:18px}
  #hinweis{flex-direction:column;top:4px;max-height:92dvh;overflow:auto}
  #hinweis>.card,#hinweis>img{height:24vh}
  #schleife{top:4px!important;right:4px!important;width:200px!important;font-size:12px!important}
  .starthand{gap:5px}.starthand .card{height:clamp(110px,30vw,160px)}
  .startknoepfe button{min-width:130px;min-height:48px}
}
@media ${HOCH}{
  .mat{flex-direction:column;gap:3px;padding:0 3px 3px}
  .rail{display:flex;width:auto;height:40px;gap:3px}
  .rail .zone{flex:1;min-height:0}
  .rail>.manastand{flex:1.4;font-size:12px;overflow:hidden;padding:1px 3px}
  .rail>.manastand .ms{font-size:11px}
  .rail>.manastand{font-size:11px;gap:1px 4px;align-content:center;line-height:1.1}
  .rail>.manastand b{width:100%;text-align:center}
  .rail>.manastand span{gap:1px}
  .zone span{font-size:10px;overflow:hidden}
  #hand{height:clamp(96px,17dvh,140px);padding:4px}
}
@media ${QUER}{
  #game[style*="flex"]{display:grid!important;grid-template:auto auto minmax(0,1fr) 25dvh/minmax(0,1fr) 112px}
  #game>#opps{grid-area:1/1;max-height:20dvh}
  #game>#phase{grid-area:2/1}
  #game>#mine{grid-area:3/1}
  #game>#hand{grid-area:4/1;height:auto;padding:3px;min-width:0}
  #game>#bar{grid-area:1/2/span 4;flex-direction:column;flex-wrap:nowrap;align-items:stretch;overflow:auto}
  #bar:not(.offen) :is(#draw,#ende,#kampf){flex:none}
  #bar:not(.offen) #info{order:10;flex:none;white-space:normal}
  .rail{width:96px;gap:3px}
  .menu{flex-wrap:nowrap;align-items:flex-start}.menu .big{height:70dvh}.menu>div:not(.card){width:auto}
}`;
document.head.append(el('style',{textContent:css}));

// „Zum Home-Bildschirm“ startet ohne Adressleiste
for(const [name,content] of [['apple-mobile-web-app-capable','yes'],['mobile-web-app-capable','yes'],['apple-mobile-web-app-status-bar-style','black'],['apple-mobile-web-app-title','Spieltisch']])
  document.head.append(el('meta',{name,content}));

const bar=$('bar');
/* Am Handy rücken die Handkarten so eng zusammen, dass möglichst alle zu sehen sind */
const HANDY=matchMedia('(max-width:699px), (max-height:599px)');
function faechern(){
  const h=$('hand'),k=[...h.querySelectorAll(':scope>.card')];
  for(const c of k)c.style.marginLeft='';
  if(!HANDY.matches||document.body.classList.contains('handfrei')||k.length<2||h.clientWidth<1)return;
  const zuviel=h.scrollWidth-h.clientWidth;if(zuviel<=0)return;
  const eng=Math.min(zuviel/(k.length-1),Math.max(0,k[0].offsetWidth-34));
  k.forEach((c,i)=>{if(i)c.style.marginLeft=-eng+'px'});
}
const altFaechern=render;
render=function(...a){const r=altFaechern.apply(this,a);faechern();requestAnimationFrame(faechern);return r};
addEventListener('resize',faechern);
let klein=false;try{klein=localStorage.getItem('mtg-gegnerklein')==='1'}catch(e){}
document.body.classList.toggle('gegnerklein',klein);
const zu=()=>{bar.classList.remove('offen');$('mehr').textContent='☰'};
const mehr=el('button',{id:'mehr',textContent:'☰',title:'Alle Knöpfe',onclick:()=>{const a=bar.classList.toggle('offen');mehr.textContent=a?'✕':'☰';render()}});
const gegner=el('button',{id:'gegnerklapp',onclick:()=>{klein=!klein;try{localStorage.setItem('mtg-gegnerklein',klein?'1':'0')}catch(e){}document.body.classList.toggle('gegnerklein',klein);benennen();zu();render()}});
const benennen=()=>gegner.textContent=klein?'Gegner zeigen':'Gegner einklappen';benennen();
$('info').before(gegner,mehr);
const s=el('style',{textContent:`#bar:not(.offen) #gegnerklapp{display:none}@media ${KLEIN}{#gegnerklapp{display:none}}`});document.head.append(s);
// nach der Wahl im Menü klappt es wieder zu
bar.addEventListener('click',e=>{const k=e.target.closest('button');if(k&&k!==mehr&&bar.classList.contains('offen')){zu();render()}});
addEventListener('resize',()=>render());

/* Gegnerfeld am Handy: vom großen Bildschirm übernommene Plätze lägen übereinander, deshalb in Reihen verteilen */
const verteilen=()=>{
  if(!matchMedia(KLEIN).matches)return;
  const b=document.querySelector('#opps .seat.big .board');if(!b)return;
  const alle=[...b.querySelectorAll('.card:not([data-an])')];
  const oben=alle.filter(e=>+e.style.getPropertyValue('--y')<.7).sort((a,c)=>a.style.getPropertyValue('--x')-c.style.getPropertyValue('--x'));
  if(!oben.length)return;
  const h=oben[0].offsetHeight||90,je=Math.max(1,Math.floor(b.clientWidth/(h*1.05))),reihen=Math.ceil(oben.length/je);
  oben.forEach((e,i)=>{
    const x=je>1?(i%je)/(je-1):.5,y=reihen>1?Math.floor(i/je)/(reihen-1)*.55:.1;
    for(const t of [e,...b.querySelectorAll(`.card[data-an="${CSS.escape(e.dataset.id)}"]`)]){t.style.setProperty('--x',x);t.style.setProperty('--y',y)}
  });
};
const altRender=render;render=function(){altRender();verteilen()};
})();
