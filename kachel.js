'use strict';
/* Paket 5: Karten auf dem Feld wahlweise nur als Bildausschnitt. Antippen und Vorschau zeigen weiter die ganze Karte. */
(()=>{
if(window.BOT)return;
let an=false;try{an=localStorage.getItem('mtg-kachel')==='1'}catch{}
const knopf=el('button',{id:'kachelknopf',onclick:()=>{an=!an;try{localStorage.setItem('mtg-kachel',an?'1':'0')}catch{}zeigen();if(S&&S.code)render()}});
function zeigen(){knopf.textContent=an?'🖼 Feld: nur Bild':'🖼 Feld: ganze Karte'}
$('info').before(knopf);zeigen();
document.head.append(el('style',{textContent:`#bar:not(.offen) #kachelknopf{display:none}
.board>.card.kachel{background-size:auto 200%!important;background-position:50% 12%!important;border:2px solid var(--rahmen);box-sizing:border-box;container-type:inline-size}
.kachel>.kname{position:absolute;left:0;right:0;top:0;padding:1px 3px;background:#000c;color:#fff;font:600 clamp(7px,13cqw,13px)/1.25 -apple-system,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;text-align:center}
.board>.card.kachel.kland{scale:.86}`}));
const FARBE={W:'#e9dfb8',U:'#3f8fd4',B:'#5b4a6b',R:'#cf4a32',G:'#3f8a4a'};
/* Sonderrahmen, bei denen der Ausschnitt nicht passt: dann die ganze Karte zeigen */
window.kachelPasst=(i,rueck)=>{
  if(!i)return false;
  const typ=i.type_line||'';
  if(/Saga|Class|Case|Planeswalker|Battle|Room/.test(typ))return false;
  if(['split','flip','saga','class','case','leveler','prototype','battle','aftermath'].includes(i.layout))return false;
  if(i.full_art&&!/Basic Land/.test(typ))return false;
  if((i.frame_effects||[]).some(x=>x==='showcase'))return false;
  return true;
};
function kacheln(){
  const sitze=[[S.pid,$('myboard'),Z().field],...[...document.querySelectorAll('#opps .seat')].map(s=>[s.dataset.pid,s.querySelector('.board'),others[s.dataset.pid]?.field||[]])];
  for(const [,brett,feld] of sitze){
    if(!brett)continue;
    for(const c of feld){
      if(c.down||c.token||!c.deck)continue;
      const e=brett.querySelector(`:scope>.card[data-id="${CSS.escape(c.id)}"]`);if(!e||!e.style.backgroundImage)continue;
      const i=data(c);if(!window.kachelPasst(i,c.seite))continue;
      const f=i.colors||i.card_faces?.[c.seite?1:0]?.colors||[],typ=typeOf(c);
      e.classList.add('kachel');if(/Land/.test(typ)&&!/Creature/.test(typ))e.classList.add('kland');
      e.style.setProperty('--rahmen',f.length>1?'#d8b45a':FARBE[f[0]]||'#9aa4ad');
      e.append(el('span',{className:'kname',textContent:info(c).name}));
    }
  }
}
const altRender=render;
render=function(...a){
  const r=altRender.apply(this,a);
  try{if(an&&S&&S.code)kacheln()}catch(e){console.warn('kachel',e)}
  return r;
};
})();
