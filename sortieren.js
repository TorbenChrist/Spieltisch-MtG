/* Handkarten sortieren: Knopf links in der Hand (Kosten, Art, Farbe, selbst), verschieben mit Maus oder im Kartenmenü. */
(()=>{
document.head.append(el('style',{textContent:`#sortier{position:sticky;left:0;z-index:5;flex:none;align-self:stretch;width:46px;min-width:46px;padding:2px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:20px;line-height:1}
#sortier small{font-size:10px;line-height:1.1}`}));
const MODI=['','kosten','art','farbe'],NAME={'':'selbst',kosten:'Kosten',art:'Art',farbe:'Farbe'};
let modus='';try{modus=localStorage.getItem('mtg-sortierung')||''}catch{}
if(!MODI.includes(modus))modus='';
const merken=m=>{modus=m;try{localStorage.setItem('mtg-sortierung',m)}catch{}};
const info1=c=>data(c)||{};
const art=c=>{const t=(info1(c).card_faces?.[0]?.type_line||info1(c).type_line||'');return /Land/.test(t)?0:/Creature/.test(t)?1:/Planeswalker/.test(t)?2:/Artifact/.test(t)?3:/Enchantment/.test(t)?4:/Sorcery/.test(t)?5:6};
const farbe=c=>{const i=info1(c),f=i.colors||i.card_faces?.[0]?.colors||[];return !f.length?6:f.length>1?5:'WUBRG'.indexOf(f[0])};
const kosten=c=>info1(c).cmc||0;
const name=c=>{try{return info(c).name}catch{return''}};
const SCHL={kosten:c=>[art(c)?1:0,kosten(c),art(c)],art:c=>[art(c),kosten(c)],farbe:c=>[art(c)?1:0,farbe(c),kosten(c)]};
function ordnen(){
  if(!modus)return;
  Z().hand.sort((a,b)=>{const x=SCHL[modus](a),y=SCHL[modus](b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]-y[i];return name(a).localeCompare(name(b),'de')});
}
function schieben(id,ziel){
  const h=Z().hand,von=h.findIndex(c=>c.id===id);if(von<0)return;
  ziel=Math.max(0,Math.min(h.length-1,ziel));if(ziel===von)return;
  merken('');h.splice(ziel,0,h.splice(von,1)[0]);changed();
}
const altRender=render;
render=function(){
  if(S&&S.code)ordnen();
  altRender();
  if(S&&S.code&&Z().hand.length>1)$('hand').prepend(el('button',{id:'sortier',title:'Handkarten sortieren',onclick:()=>{merken(MODI[(MODI.indexOf(modus)+1)%MODI.length]);render()}},'⇅',el('small',{textContent:NAME[modus]})));
};
/* mit der Maus eine Karte an eine andere Stelle ziehen */
const altDrag=drag;
drag=function(e,c,from){
  altDrag(e,c,from);if(from!=='hand')return;
  let start=null;
  e.addEventListener('pointerdown',ev=>start=ev.button?null:[ev.clientX,ev.clientY]);
  e.addEventListener('pointerup',ev=>{
    const s=start;start=null;if(!s||Math.hypot(ev.clientX-s[0],ev.clientY-s[1])<20)return;
    const r=$('hand').getBoundingClientRect();if(ev.clientY<r.top||ev.clientY>r.bottom||ev.clientX<r.left||ev.clientX>r.right)return;
    const andere=[...$('hand').querySelectorAll('.card')].filter(k=>k.dataset.id!==c.id);
    const zwei=document.body.classList.contains('handzwei');
    let i=0;for(const k of andere){const b=k.getBoundingClientRect();if(zwei?ev.clientX>b.right||ev.clientX>=b.left&&ev.clientY>b.top+b.height/2:ev.clientX>b.left+b.width/2)i++}
    schieben(c.id,i);
  });
};
/* am Finger: im Kartenmenü nach links oder rechts */
const altMenu=menu;
menu=function(c,zone,after){
  altMenu(c,zone,after);
  if(zone!=='hand'||Z().hand.length<2)return;
  const liste=$('box').querySelector('.menu')?.children[1];if(!liste)return;
  const i=()=>Z().hand.findIndex(x=>x.id===c.id);
  liste.append(el('button',{textContent:'◀ In der Hand nach links',onclick:()=>{close();schieben(c.id,i()-1)}}),
    el('button',{textContent:'In der Hand nach rechts ▶',onclick:()=>{close();schieben(c.id,i()+1)}}));
};
})();
