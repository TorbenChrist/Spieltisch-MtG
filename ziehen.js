'use strict';
/* Ziehen am Finger und Abwerfen: eine Handkarte auf den Friedhof schieben. Bei „… abwerfen“ bleibt das Feld frei, statt ein Fenster zu öffnen. */
(()=>{
if(window.BOT)return;
document.head.append(el('style',{textContent:`.card{-webkit-user-drag:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
#grave.ziel,body.abwurf #grave{outline:3px dashed #ffd60a;outline-offset:3px}
#grave.ziel{outline-style:solid;box-shadow:0 0 22px 8px #ffd60acc!important}
body.abwurf.handfrei.handruhe #hand{display:flex!important}
#abwurf{position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));translate:-50% 0;z-index:32;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;width:max-content;max-width:94vw;padding:10px 14px;border-radius:16px;background:#000e;border:2px solid #ffd60a;color:#fff;text-align:center}
#abwurf b{flex:1 1 100%}
@media (max-height:500px){#abwurf{padding:4px 10px;gap:6px;font-size:12px;flex-wrap:nowrap}#abwurf b{flex:0 1 auto}#abwurf span{display:none}}`}));

let offen=null; // {titel,karten,fertig,min,max,knopftext}
const weg=()=>offen.karten.filter(c=>Z().grave.includes(c));
const zu=()=>{offen=null;$('abwurf')?.remove();document.body.classList.remove('abwurf')};
function pruefen(){
  if(!offen)return;
  if(!S||S.start)return zu();
  const w=weg();
  if(w.length>=offen.max){const f=offen.fertig;zu();return f(w)}
  const noch=offen.max-w.length;
  let feld=$('abwurf');if(!feld){feld=el('div',{id:'abwurf'});document.body.append(feld);document.body.classList.add('abwurf')}
  feld.replaceChildren(el('b',{textContent:offen.titel}),el('span',{textContent:`Zieh ${noch===1?'eine Karte':noch+' Karten'} aus der Hand auf den Friedhof.`}),
    ...(w.length>=offen.min?[knopf(w.length?'Fertig':'Nicht abwerfen',()=>{const f=offen.fertig,x=weg();zu();f(x)},{id:'abwurffertig'})]:[]),
    knopf('Lieber antippen',()=>{
      const o=offen,x=weg();zu();
      altWaehle(o.titel,o.karten.filter(c=>Z().hand.includes(c)),y=>o.fertig([...x,...y]),{max:o.max-x.length,min:Math.max(0,o.min-x.length),knopftext:o.knopftext});
    },{id:'abwurftippen'}));
}
const altWaehle=waehle;
waehle=function(titel,karten,fertig,opt={}){
  const {max=1,min=1,knopftext='Fertig'}=opt;
  if(/abwerfen/i.test(titel)&&max>0&&karten.length&&karten.every(c=>Z().hand.includes(c))){
    close();offen={titel,karten:[...karten],fertig,min:Math.min(min,karten.length),max:Math.min(max,karten.length),knopftext};pruefen();return;
  }
  return altWaehle(titel,karten,fertig,opt);
};

/* ---------- für das Ziehen in index.html ---------- */
const drin=(x,y,r,rand=0)=>r.width>0&&x>=r.left-rand&&x<=r.right+rand&&y>=r.top-rand&&y<=r.bottom+rand;
window.aufFriedhof=(x,y)=>{const g=$('grave');return!!g&&drin(x,y,g.getBoundingClientRect(),18)};
window.ziehZiel=(x,y)=>$('grave')?.classList.toggle('ziel',x!=null&&window.aufFriedhof(x,y));
window.abwerfenZiehen=c=>{
  const gehoert=offen?.karten.includes(c);
  if(!gehoert)snap();
  const name=karteName(c);move(c,'grave');
  if(!gehoert)say(`wirft ${name} ab.`);
  changed();pruefen();
};
window.abwurfOffen=c=>{if(!offen?.karten.includes(c))return false;note('Erst abwerfen: zieh die Karte auf den Friedhof.');return true};

const altRender=render;
render=function(...a){
  const r=altRender.apply(this,a);
  try{pruefen()}catch(e){console.warn('ziehen',e)}
  return r;
};
})();
