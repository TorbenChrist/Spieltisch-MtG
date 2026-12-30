'use strict';
/* Der Tisch in 3D: gekippte Spielfläche, Kulisse je Deckfarbe, Karten mit Dicke und Schatten, Ablagen als Stapel.
   Nur Optik. Ohne die Klasse body.d3 sieht alles aus wie zuvor. */
(()=>{
if(window.BOT)return;
let an=true;try{an=localStorage.getItem('mtg-3d')!=='0'}catch{}

/* ---------- Kulissen: selbst gezeichnet ---------- */
const bild=(inhalt,w=600,h=400)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inhalt}</svg>`)}")`;
const linie=(d,farbe,dick,deck=1)=>`<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${dick}" stroke-opacity="${deck}" stroke-linecap="round"/>`;
const punkte=(n,farbe,r,deck)=>{let s='',z=7;const w=()=>(z=(z*16807)%2147483647)/2147483647;for(let i=0;i<n;i++)s+=`<circle cx="${(w()*600).toFixed(0)}" cy="${(w()*400).toFixed(0)}" r="${(w()*r+.6).toFixed(1)}" fill="${farbe}" fill-opacity="${deck}"/>`;return s};
const KULISSE={
  /* Marmor mit Goldadern */
  W:['#6d6451',bild(linie('M-20 90C90 60 150 150 260 120S420 30 620 80','#f4ead0',2,.35)+linie('M-20 300C80 330 190 230 300 270S500 360 620 300','#e6c36a',2.5,.45)+linie('M180 -20C200 90 120 160 170 260S150 370 180 420','#fff8e4',1.2,.3)+linie('M430 -20C400 80 480 170 440 260S470 370 450 420','#e6c36a',1.2,.35))],
  /* Wasser und Nebel */
  U:['#12344f',bild([40,110,180,250,320,390].map((y,i)=>linie(`M-20 ${y}Q60 ${y-22} 140 ${y}T300 ${y}T460 ${y}T620 ${y}`,'#8fd4ff',i%2?1.5:2.5,i%2?.14:.22)).join('')+punkte(40,'#cdeeff',2,.25))],
  /* dunkler Stein mit violettem Schein */
  B:['#221c2b',bild(linie('M60 -10L90 70L60 130L130 210L100 300L140 410','#8a5cc2',1.6,.4)+linie('M430 -10L400 90L470 160L440 250L520 330L500 410','#8a5cc2',1.6,.35)+linie('M90 70L180 95L230 60M470 160L390 190L330 170M130 210L60 250','#000',2,.55)+punkte(90,'#000',5,.35)+punkte(25,'#c9a3ff',1.4,.4))],
  /* Lavarisse */
  R:['#3a1712',bild(linie('M-10 320L80 290L140 320L230 260L300 280L380 210L470 230L610 160','#ff6a1f',7,.18)+linie('M-10 320L80 290L140 320L230 260L300 280L380 210L470 230L610 160','#ffb347',2,.55)+linie('M230 260L250 180L210 120L240 20M380 210L430 130L420 -10M140 320L170 410','#ff7a2a',1.8,.4)+punkte(40,'#ffcf6b',1.8,.45)+punkte(60,'#000',6,.25))],
  /* Moos und Wurzeln */
  G:['#1b3d24',bild(linie('M-20 60C90 100 140 40 240 90S360 200 470 170S590 220 620 210','#6b4a2a',9,.45)+linie('M240 90C250 160 190 210 210 300S180 380 190 420M470 170C450 250 520 290 500 420','#6b4a2a',5,.4)+punkte(160,'#8fd16a',4,.18)+punkte(50,'#d8ff9a',1.5,.3))],
  /* Metallplatten mit leuchtenden Fugen */
  C:['#2b3238',bild(linie('M0 100H600M0 300H600M150 0V100M450 100V300M250 300V400','#0b0f12',5,.8)+linie('M0 103H600M0 303H600M153 0V100M453 100V300M253 300V400','#5fe0ff',1.2,.4)+[[20,20],[130,80],[170,120],[430,280],[470,320],[580,380],[20,280],[580,120]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4" fill="#9aa8b2" fill-opacity=".55"/>`).join(''))],
  /* Holz mit Messing */
  M:['#4a3018',bild([30,95,150,230,290,360].map(y=>linie(`M-20 ${y}C120 ${y-14} 240 ${y+16} 380 ${y}S540 ${y-10} 620 ${y+4}`,'#1c0f05',3,.4)).join('')+linie('M0 200H600','#c9a14a',2,.35))],
  '':['#173226',bild(punkte(220,'#fff',1.2,.07))],
};
const kulissen=Object.entries(KULISSE).map(([f,[grund,b]])=>`body.d3 .seat[data-farbe="${f}"] .mat{background:radial-gradient(ellipse at 50% 35%,#ffffff1f,#0000 60%),radial-gradient(ellipse at 50% 50%,#0000 45%,#0009 100%),${b} center/600px 400px,${grund}}`).join('\n');

document.head.append(el('style',{textContent:`
body.d3{--kipp:15deg;background:radial-gradient(90% 70% at 50% 35%,#2a2b3a,#08080d 75%) fixed #08080d}
body.d3.d3viele{--kipp:7deg}
@media (max-width:600px),(max-height:500px){body.d3{--kipp:7deg}}
/* der Raum: Sitze werden durchsichtig, die Tischfläche ist .mat */
body.d3 .seat{background:none;border-color:transparent;box-shadow:none;perspective:1300px;perspective-origin:50% 30%}
body.d3 .seat.big{background:#101016ee;perspective:none}
body.d3 .seat .head{position:relative;z-index:2;text-shadow:0 1px 4px #000}
body.d3 .seat.dran .head{background:linear-gradient(90deg,#0000,#ffd60a40,#0000);border-radius:12px}
body.d3 .mat{transform:rotateX(var(--kipp));transform-origin:50% 100%;margin:0 8px 9px;padding:6px;border-radius:14px;
  border:1px solid #ffffff30;box-shadow:inset 0 1px 0 #ffffff55,inset 0 0 0 2px #0007,0 7px 0 #1a120b,0 8px 0 #c9a86a55,0 22px 30px #000c}
body.d3 #mine .mat{transform:rotateX(var(--kipp)) scaleY(1.05)}
body.d3 .seat.big .mat{transform:none}
/* Ablagen liegen mit auf dem Tisch */
body.d3.ablagen #mine,body.d3.ablagen #opps .seat.mitablage{padding-right:0}
body.d3.ablagen #mine .rail,body.d3.ablagen #opps .seat.mitablage .rail{position:static;box-sizing:content-box;width:calc(var(--zb,90px)*2 + 8px);min-height:0;contain:size;align-self:stretch}
body.d3 .seat.dran .mat{border-color:#ffd60a;box-shadow:inset 0 0 0 2px #0007,0 0 18px #ffd60a66,0 7px 0 #1a120b,0 22px 30px #000c}
body.d3 .board{background:linear-gradient(#0000 calc(50% - 1px),#ffffff24 50%,#0000 calc(50% + 1px))}
${kulissen}
/* eigene Spielmatte hat Vorrang */
body.d3.hatmatte #mine{background:none!important}
body.d3.hatmatte #mine .mat{background:linear-gradient(#0004,#0004),var(--matte) center/cover no-repeat!important}
/* Karten mit Dicke und Schatten; nach dem Drehen zeigt die Kante der Karte nach +x, deshalb getappt anders */
body.d3 .board .card{box-shadow:0 2px 0 #cfc6b0,0 4px 0 #141414,0 9px 10px #000a;transition:transform .16s,translate .12s,box-shadow .12s,filter .16s}
body.d3 .board .card.tapped{box-shadow:2px 0 0 #cfc6b0,4px 0 0 #141414,9px 0 10px #000a;filter:brightness(.8)}
body.d3 .board .card.angelegt{box-shadow:0 2px 0 #cfc6b0,0 5px 6px #0008}
body.d3 .board .card.zahlt{box-shadow:0 0 12px 3px #ffd23fcc,0 4px 0 #141414}
body.d3 #hand .card{box-shadow:0 3px 0 #141414,0 6px 10px #000a}
body.d3 #hand .card.spielbar{box-shadow:0 0 12px 2px #30d158cc,0 3px 0 #141414}
@media (hover:hover) and (pointer:fine){
  body.d3 .board .card:not(.angelegt):hover{translate:0 -7px;z-index:4}
  body.d3 .board .card:not(.tapped):not(.angelegt):hover{box-shadow:0 2px 0 #cfc6b0,0 5px 0 #141414,0 18px 18px #0009}
  body.d3 #hand .card{transition:translate .12s}body.d3 #hand .card:hover{translate:0 -5px}
}
/* Ablagen als Stapel: --hoch wächst mit der Kartenzahl */
body.d3 .zone{box-shadow:0 var(--hoch,0px) 0 #141414,0 calc(var(--hoch,0px)*.5) 0 #cfc6b0,0 calc(var(--hoch,0px) + 6px) 10px #000a!important;translate:0 calc(var(--hoch,0px)*-1)}
@media (max-width:600px){body.d3 .mat{margin:0 4px 7px;padding:3px}}
`}));

/* ---------- Bildschirmpunkt -> Punkt auf dem gekippten eigenen Feld (zum Ziehen) ---------- */
function loese(A,b){
  const n=b.length;
  for(let i=0;i<n;i++){
    let p=i;for(let j=i+1;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;
    [A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];
    if(Math.abs(A[i][i])<1e-12)return null;
    for(let j=i+1;j<n;j++){const f=A[j][i]/A[i][i];for(let k=i;k<n;k++)A[j][k]-=f*A[i][k];b[j]-=f*b[i]}
  }
  const x=Array(n);for(let i=n-1;i>=0;i--){let s=b[i];for(let k=i+1;k<n;k++)s-=A[i][k]*x[k];x[i]=s/A[i][i]}
  return x;
}
/* liefert eine Umrechnung oder null, wenn der Tisch flach liegt (dann rechnet das Spiel wie bisher) */
window.tischRechner=()=>{
  if(!an)return null;
  const b=$('myboard'),W=b.clientWidth,H=b.clientHeight;if(!W||!H)return null;
  const ziel=[[0,0],[W,0],[W,H],[0,H]];
  const marken=ziel.map(([x,y])=>{const m=el('i');m.style.cssText=`position:absolute;left:${x}px;top:${y}px;width:0;height:0`;b.append(m);return m});
  const von=marken.map(m=>{const r=m.getBoundingClientRect();return[r.left,r.top]});
  marken.forEach(m=>m.remove());
  const A=[],v=[];
  von.forEach(([x,y],i)=>{const [u,w]=ziel[i];A.push([x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-w*x,-w*y]);v.push(u,w)});
  const h=loese(A,v);if(!h)return null;
  return(x,y)=>{const n=h[6]*x+h[7]*y+1;return{x:(h[0]*x+h[1]*y+h[2])/n,y:(h[3]*x+h[4]*y+h[5])/n,W,H}};
};

/* ---------- Schalter, Stapelhöhen ---------- */
const knopf=el('button',{id:'tischknopf',onclick:()=>{an=!an;try{localStorage.setItem('mtg-3d',an?'1':'0')}catch{}zeigen();if(S&&S.code)render()}});
function zeigen(){document.body.classList.toggle('d3',an);knopf.textContent=an?'🎲 Tisch: 3D':'🎲 Tisch: flach'}
$('info').before(knopf);zeigen();
document.head.append(el('style',{textContent:'#bar:not(.offen) #tischknopf{display:none}'}));

function stapelhoehen(){
  for(const z of document.querySelectorAll('.rail .zone')){
    const n=+(z.textContent.match(/(\d+)\s*$/)?.[1]||0);
    z.style.setProperty('--hoch',n?Math.min(9,1+Math.ceil(n/12))+'px':'0px');
  }
}
const altRender=render;
render=function(...a){
  const r=altRender.apply(this,a);
  try{document.body.classList.toggle('d3viele',players.length>2);stapelhoehen()}catch(e){console.warn('tisch3d',e)}
  return r;
};
})();
