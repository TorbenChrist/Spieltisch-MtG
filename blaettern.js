'use strict';
/* iPhone: in der großen Kartenansicht mit Pfeilen (oder Wischen) durch Handkarten und Kreaturen blättern */
(()=>{
if(window.BOT)return;
const klein=matchMedia('(max-width:600px),(max-height:500px)');
document.head.append(el('style',{textContent:`
.blatt{position:fixed;z-index:12;width:48px;height:72px;padding:0;font-size:34px;line-height:1;border-radius:14px;background:#000c;border:1px solid #fff7;color:#fff;transform:translateY(-50%)}
#box .blatt.links{left:6px}#box .blatt.rechts{right:6px}
.blattzahl{text-align:center;font-size:13px;opacity:.7}`}));

function pfeile(liste,i,oeffnen){
  if(!klein.matches||liste.length<2||$('modal').style.display!=='flex')return;
  const gross=$('box').querySelector('.big');if(!gross)return;
  const geh=d=>oeffnen(liste[(i+d+liste.length)%liste.length]);
  const r=gross.getBoundingClientRect(),mitte=r.top+r.height/2+'px';
  for(const [seite,zeichen,d,name] of [['links','‹',-1,'Vorherige Karte'],['rechts','›',1,'Nächste Karte']]){
    const b=el('button',{className:'blatt '+seite,textContent:zeichen,title:name,onclick:ev=>{ev.stopPropagation();geh(d)}});
    b.style.top=mitte;$('box').append(b);
  }
  $('box').prepend(el('div',{className:'blattzahl',textContent:`${i+1} von ${liste.length}`}));
  /* wischen über die große Karte */
  let x0=null;gross.style.touchAction='pan-y';
  gross.addEventListener('pointerdown',ev=>x0=ev.clientX);
  gross.addEventListener('pointerup',ev=>{if(x0!=null&&Math.abs(ev.clientX-x0)>40)geh(ev.clientX<x0?1:-1);x0=null});
}

/* eigene Karten: Handkarten in der angezeigten Reihenfolge, Kreaturen von links nach rechts */
const handListe=()=>[...$('hand').querySelectorAll('.card')].map(e=>Z().hand.find(c=>c.id===e.dataset.id)).filter(Boolean);
const kreaturen=feld=>feld.filter(c=>!c.down&&istKreatur(c)).sort((a,b)=>(a.x||0)-(b.x||0)||(a.y||0)-(b.y||0));
const altMenu=menu;
menu=function(c,zone,after){
  const r=altMenu.apply(this,arguments);
  try{
    const liste=zone==='hand'?handListe():zone==='field'?kreaturen(Z().field):[],i=liste.findIndex(x=>x.id===c.id);
    if(i>=0)pfeile(liste,i,n=>menu(n,zone,after));
  }catch(e){console.warn('blaettern',e)}
  return r;
};

/* Kreaturen der Mitspieler */
function ansehen(pid,c){
  show(el('div',{className:'menu'},bigCard(c),details(c)));
  const liste=kreaturen(others[pid]?.field||[]),i=liste.findIndex(x=>x.id===c.id);
  if(i>=0)pfeile(liste,i,n=>ansehen(pid,n));
}
const altRender=render;
render=function(...a){
  const r=altRender.apply(this,a);
  try{
    for(const sitz of document.querySelectorAll('#opps .seat'))for(const e of sitz.querySelectorAll('.board>.card')){
      const c=others[sitz.dataset.pid]?.field.find(x=>x.id===e.dataset.id);
      if(c&&!c.down&&istKreatur(c))e.onclick=()=>ansehen(sitz.dataset.pid,c);
    }
  }catch(e){console.warn('blaettern',e)}
  return r;
};
})();
