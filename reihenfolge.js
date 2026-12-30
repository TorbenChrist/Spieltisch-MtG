'use strict';
/* Die Knöpfe der Befehlsleiste lassen sich an eine andere Stelle ziehen (PC: mit der Maus, Tablet: kurz gedrückt halten).
   Die Reihenfolge wird je Gerät gemerkt. Das Handy bleibt, wie es ist. */
(()=>{
const KEY='mtg-reihenfolge',bar=$('bar'),GROSS=matchMedia('(min-width:700px) and (min-height:600px)');
let folge=[];try{folge=JSON.parse(localStorage.getItem(KEY))||[]}catch{}
const merken=()=>{try{localStorage.setItem(KEY,JSON.stringify(folge))}catch{}};
const knoepfe=()=>[...bar.children].filter(k=>k.tagName==='BUTTON'&&k.id);
function ordnen(){
  const da=knoepfe(),info=$('info');
  if(!GROSS.matches||!folge.length){for(const k of [...da,info])k.style.order='';return}
  const ids=da.map(k=>k.id),liste=folge.filter(i=>ids.includes(i));
  ids.forEach((id,n)=>{if(!liste.includes(id))liste.splice(n?liste.indexOf(ids[n-1])+1:0,0,id)});
  for(const k of da)k.style.order=liste.indexOf(k.id)+1;
  info.style.order=1000;
}
const sichtbar=()=>knoepfe().filter(k=>k.offsetWidth);
const unter=(x,y)=>sichtbar().find(k=>{const r=k.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom});
let zieht=null,schlucken=false;
bar.addEventListener('pointerdown',ev=>{
  if(!GROSS.matches||ev.button||zieht)return;
  const k=unter(ev.clientX,ev.clientY);if(!k)return;
  const x0=ev.clientX,y0=ev.clientY,finger=ev.pointerType!=='mouse';let warte=0;
  const los=()=>{zieht=k;k.classList.add('zieht');document.body.classList.add('knopfzug')};
  const lauf=m=>{
    if(m.pointerId!==ev.pointerId)return;
    if(!zieht){
      if(Math.hypot(m.clientX-x0,m.clientY-y0)<8)return;
      if(finger)return ende(m); // der Finger will rollen
      los();
    }
    const ziel=unter(m.clientX,m.clientY);if(!ziel||ziel===zieht)return;
    const liste=knoepfe().sort((a,b)=>(+a.style.order||0)-(+b.style.order||0)).map(q=>q.id);
    const von=liste.indexOf(zieht.id),nach=liste.indexOf(ziel.id);
    liste.splice(von,1);liste.splice(nach,0,zieht.id);
    folge=liste;ordnen();
  };
  const ende=m=>{
    if(m.pointerId!==ev.pointerId)return;
    clearTimeout(warte);
    for(const [n,f] of [['pointermove',lauf],['pointerup',ende],['pointercancel',ende]])removeEventListener(n,f);
    if(!zieht)return;
    zieht.classList.remove('zieht');zieht=null;document.body.classList.remove('knopfzug');merken();
    schlucken=true;setTimeout(()=>schlucken=false,60); // das Loslassen ist kein Klick
  };
  if(finger)warte=setTimeout(los,400);
  addEventListener('pointermove',lauf);addEventListener('pointerup',ende);addEventListener('pointercancel',ende);
});
document.addEventListener('click',e=>{if(schlucken&&bar.contains(e.target)){schlucken=false;e.stopPropagation();e.preventDefault()}},true);
bar.addEventListener('touchmove',e=>{if(zieht)e.preventDefault()},{passive:false});
bar.addEventListener('contextmenu',e=>{if(GROSS.matches&&e.target.closest('button'))e.preventDefault()});
window.reihenfolgeZurueck=()=>{folge=[];merken();ordnen()};
const altRender=render;
render=function(...a){const r=altRender.apply(this,a);ordnen();return r};
GROSS.addEventListener('change',ordnen);
document.head.append(el('style',{textContent:`
#bar button{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#bar button:disabled{pointer-events:none}
#bar button.zieht{outline:2px dashed #0a84ff;opacity:.6}
body.knopfzug,body.knopfzug #bar button{cursor:grabbing}`}));
ordnen();
})();
