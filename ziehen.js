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

let offen=null;const warte=[]; // {titel,ids,fertig,min,max,knopftext}; über die Kennung, denn Rückgängig erzeugt neue Objekte
const aus=(zone,a=offen)=>Z()[zone].filter(c=>a.ids.has(c.id));
const zu=()=>{offen=null;$('abwurf')?.remove();document.body.classList.remove('abwurf')};
function naechste(){
  if(offen||!warte.length||$('modal').style.display==='flex')return;
  const a=warte.shift();
  a.ids=new Set(aus('hand',a).map(c=>c.id)); // was der vorige Auftrag schon genommen hat, zählt nicht noch einmal
  if(!a.ids.size)return a.fertig([]),naechste();
  offen=a;pruefen();
}
function erledigt(w){const f=offen.fertig;zu();f(w);naechste()}
function pruefen(){
  if(!offen)return;
  if(!S||S.start){warte.length=0;return zu()}
  const w=aus('grave'),da=w.length+aus('hand').length,max=Math.min(offen.max,da),min=Math.min(offen.min,max);
  if(w.length>=max)return erledigt(w);
  const noch=max-w.length;
  let feld=$('abwurf');if(!feld){feld=el('div',{id:'abwurf'});document.body.append(feld);document.body.classList.add('abwurf')}
  feld.replaceChildren(el('b',{textContent:offen.titel}),el('span',{textContent:`Zieh ${noch===1?'eine Karte':noch+' Karten'} aus der Hand auf den Friedhof.`}),
    ...(w.length>=min?[knopf(w.length?'Fertig':'Nicht abwerfen',()=>erledigt(aus('grave')),{id:'abwurffertig'})]:[]),
    knopf('Lieber antippen',()=>{
      const o=offen,x=aus('grave');zu();
      altWaehle(o.titel,aus('hand',o),y=>{o.fertig([...x,...y]);setTimeout(naechste,0)},{max:max-x.length,min:Math.max(0,min-x.length),knopftext:o.knopftext});
    },{id:'abwurftippen'}));
}
const altWaehle=waehle;
waehle=function(titel,karten,fertig,opt={}){
  const {max=1,min=1,knopftext='Fertig'}=opt;
  if(/abwerfen/i.test(titel)&&max>0&&karten.length&&karten.every(c=>Z().hand.includes(c))){
    const a={titel,ids:new Set(karten.map(c=>c.id)),fertig,min:Math.min(min,karten.length),max:Math.min(max,karten.length),knopftext};
    if(offen){warte.push(a);return}
    close();offen=a;pruefen();return;
  }
  return altWaehle(titel,karten,fertig,opt);
};
/* auch „Ausspielen“ im Antippmenü ist gesperrt, solange die Karte zur Auswahl steht */
const altPlay=play;
play=function(c,zone,spot){if(zone==='hand'&&window.abwurfOffen?.(c))return;return altPlay.apply(this,arguments)};

/* ---------- für das Ziehen in index.html ---------- */
const drin=(x,y,r,rand=0)=>r.width>0&&x>=r.left-rand&&x<=r.right+rand&&y>=r.top-rand&&y<=r.bottom+rand;
window.aufFriedhof=(x,y)=>{const g=$('grave');return!!g&&drin(x,y,g.getBoundingClientRect(),18)};
window.ziehZiel=(x,y)=>$('grave')?.classList.toggle('ziel',x!=null&&window.aufFriedhof(x,y));
window.abwerfenZiehen=c=>{
  const gehoert=offen?.ids.has(c.id);
  if(!gehoert)snap();
  const name=karteName(c);move(c,'grave');
  if(!gehoert)say(`wirft ${name} ab.`);
  changed();pruefen();
};
window.abwurfOffen=c=>{if(!offen?.ids.has(c.id))return false;note('Erst abwerfen: zieh die Karte auf den Friedhof.');return true};

const altRender=render;
render=function(...a){
  const r=altRender.apply(this,a);
  try{pruefen();naechste()}catch(e){console.warn('ziehen',e)}
  return r;
};
})();
