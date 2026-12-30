'use strict';
/* Paket 4: große Auftritte, Spielstart, Zugwechsel, Sieg und Niederlage, Lebenskugel, Töne, Schalter „Effekte“. Nur Optik und Ton. */
(()=>{
if(window.BOT)return;

/* ---------- Schalter Voll / Wenig / Aus ---------- */
const handy=matchMedia('(max-width:600px),(max-height:500px)').matches;
const STUFEN=['Aus','Wenig','Voll'];
let st=handy?1:2;try{const x=localStorage.getItem('mtg-effekte');if(x!=null&&STUFEN[+x])st=+x}catch{}
window.stufe=()=>st;
const knopf=el('button',{id:'effektknopf',onclick:()=>{st=(st+2)%3;try{localStorage.setItem('mtg-effekte',st)}catch{}zeigen();if(S&&S.code)render()}});
function zeigen(){knopf.textContent='✨ Effekte: '+STUFEN[st];document.body.dataset.effekte=st}
$('info').before(knopf);zeigen();
const still=()=>!st||document.body.classList.contains('ruhe')||document.hidden||!S||!S.code;

document.head.append(el('style',{textContent:`#bar:not(.offen) #effektknopf{display:none}
.auftrittbild{position:fixed;left:50%;top:44%;height:min(68vh,560px,125vw);aspect-ratio:63/88;translate:-50% -50%;z-index:45;border-radius:4.5%;background:center/cover;cursor:pointer;box-shadow:0 0 70px 24px var(--ton),0 30px 60px #000d}
.intro{position:fixed;inset:0;z-index:47;background:radial-gradient(circle,#1b1b2bf2,#000f);display:flex;align-items:center;justify-content:center;gap:clamp(10px,4vw,48px);flex-wrap:wrap;align-content:center;padding:12px;cursor:pointer}
.intro figure{margin:0;text-align:center;color:#fff;font-weight:800;font-size:clamp(14px,3vw,24px)}
.intro i{display:block;width:min(24vw,210px,34vh);aspect-ratio:63/88;border-radius:5%;background:#222 center/cover;box-shadow:0 0 34px 6px var(--ton),0 18px 30px #000c;margin-bottom:10px}
.intro figure small{display:block;font-weight:500;opacity:.75;font-size:.7em}
.intro>b{font-size:clamp(28px,7vw,64px);color:#ffd23f;text-shadow:0 0 24px #ff9d00}
.austeil{position:fixed;z-index:48;width:44px;aspect-ratio:63/88;border-radius:4px;pointer-events:none;background:linear-gradient(135deg,#3b3177,#191343);border:2px solid #d8b45a}
.lichtband{position:fixed;left:0;right:0;top:40%;z-index:44;pointer-events:none;text-align:center;padding:12px 8px;font-size:clamp(22px,5vw,44px);font-weight:900;color:#fff;text-shadow:0 0 18px #ffb300,0 2px 4px #000;background:linear-gradient(90deg,#0000,#ffb30088 25%,#ffd23fcc 50%,#ffb30088 75%,#0000)}
body:not([data-effekte="0"]):not(.ruhe) #dran{display:none}
body:not([data-effekte="0"]) .head .bild{box-shadow:0 0 0 2px var(--kugel,#ffd23f),0 0 12px 3px var(--kugel,#ffd23f)}
body:not([data-effekte="0"]) .head .bild.wenig{--kugel:#ff3b30;animation:puls .9s ease-in-out infinite}
body:not([data-effekte="0"]) .head .bild.wenig~.herz{color:#ff6b61}
@keyframes puls{50%{scale:1.18;box-shadow:0 0 0 3px #ff3b30,0 0 22px 9px #ff3b30}}
.scholle{position:fixed;z-index:47;pointer-events:none;background:linear-gradient(135deg,#2b2733,#050407);filter:drop-shadow(0 0 6px #7a1f1f)}
.glanz{position:fixed;inset:0;z-index:45;pointer-events:none;background:radial-gradient(circle,var(--ton),#0000 70%);mix-blend-mode:screen}`}));

/* ---------- Töne, selbst erzeugt ---------- */
let ac=null,rausch=null;
const tonAn=()=>{try{return st&&JSON.parse(localStorage.getItem('mtg-ton')??'true')}catch{return !!st}};
addEventListener('pointerdown',()=>{try{ac||=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{}},true);
function note_(hz,ab,lang,art='sine',laut=.07,bis){
  const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+ab;o.type=art;o.frequency.setValueAtTime(hz,t);if(bis)o.frequency.exponentialRampToValueAtTime(bis,t+lang);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(laut,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+lang);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+lang+.05);
}
function geraeusch(ab,lang,art,hz,laut=.12,bis){
  if(!rausch){rausch=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=rausch.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const q=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime+ab;q.buffer=rausch;q.loop=true;f.type=art;f.frequency.setValueAtTime(hz,t);if(bis)f.frequency.exponentialRampToValueAtTime(bis,t+lang);
  g.gain.setValueAtTime(laut,t);g.gain.exponentialRampToValueAtTime(.0001,t+lang);q.connect(f).connect(g).connect(ac.destination);q.start(t);q.stop(t+lang);
}
const KLANG={
  W:()=>[659,880,1319].forEach((h,i)=>note_(h,i*.09,.7,'sine',.06)),
  U:()=>{note_(300,0,.6,'sine',.09,900);geraeusch(0,.6,'bandpass',500,.08,1800)},
  B:()=>{note_(130,0,.9,'sawtooth',.06,55);note_(138,.05,.9,'sawtooth',.05,58)},
  R:()=>{geraeusch(0,.7,'lowpass',2400,.2,180);note_(150,0,.4,'square',.04,60)},
  G:()=>[196,247,294,392].forEach((h,i)=>note_(h,i*.07,.5,'triangle',.08)),
  C:()=>[0,.1,.2].forEach((a,i)=>note_(900+i*260,a,.14,'square',.035)),
  glas:()=>{geraeusch(.45,.4,'highpass',3000,.18);[2100,2900,3700].forEach((h,i)=>note_(h,.46+i*.03,.25,'triangle',.05))},
  trommel:()=>[0,.16].forEach(a=>{note_(110,a,.3,'sine',.2,48);geraeusch(a,.12,'lowpass',600,.1)}),
  treffer:()=>{note_(90,.4,.35,'sine',.2,40);geraeusch(.4,.2,'lowpass',1200,.16)},
  zug:()=>{note_(523,0,.3,'triangle',.08);note_(784,.12,.5,'triangle',.08)},
  auftritt:()=>{[131,196,262,392].forEach(h=>note_(h,0,1.1,'sawtooth',.025));geraeusch(0,.5,'bandpass',300,.08,3000)},
  sieg:()=>[523,659,784,1047,784,1047].forEach((h,i)=>note_(h,i*.14,.45,'triangle',.1)),
  aus:()=>[330,262,196,131].forEach((h,i)=>note_(h,i*.22,.6,'sawtooth',.05)),
};
window.klang=n=>{if(!ac||!tonAn()||document.hidden)return;try{KLANG[n]?.()}catch{}};

const TON={W:'#ffe9a3aa',U:'#5cc2ffaa',B:'#a26be0aa',R:'#ff6a2aaa',G:'#7fdc5aaa',C:'#9fdcffaa'};
const farbeVon=c=>{const f=c?(info(c).color_identity||data(c)?.color_identity||[]):[];return f[0]||'C'};

/* Zauber und Kampf hörbar */
const altStapel=window.stapelEmpfang;
window.stapelEmpfang=function(m){
  let it=null;try{if(m.t==='verrechnet'||m.t==='neutralisiert')it=itemIn(m.item)}catch{}
  const r=altStapel?.apply(this,arguments);
  if(it&&!still()){if(m.t==='neutralisiert')klang('glas');else if(it.art==='zauber'&&it.card)klang(farbeVon(it.card))}
  return r;
};
const kampfTon=m=>{if(m?.t==='kampf'&&!still()){if(m.a==='angriff')klang('trommel');else if(m.a==='ergebnis')klang('treffer')}};
const altKampf=window.onKampf;window.onKampf=m=>{try{kampfTon(m)}catch{}return altKampf?.(m)};
const altSend=send;send=function(m){try{kampfTon(m)}catch{}return altSend.apply(this,arguments)};

/* ---------- Auftritt: Kommandeur und die wichtigsten Karten ---------- */
const wichtig=new Map();
function schluessel(c){
  if(c.cmd)return true;
  const d=decks.get(c.deck);if(!d?.json.beschreibung)return false;
  if(!wichtig.has(c.deck))wichtig.set(c.deck,new Set([...d.json.beschreibung.matchAll(/\(([^)]+)\):/g)].map(m=>m[1])));
  return wichtig.get(c.deck).has(data(c)?.name);
}
function auftritt(c){
  const u=imgUrl(c);if(!u)return;
  document.querySelector('.auftrittbild')?.remove();
  const e=el('div',{className:'auftrittbild',onclick:()=>e.remove()});e.style.backgroundImage=`url("${u}")`;e.style.setProperty('--ton',TON[farbeVon(c)]);document.body.append(e);
  e.animate([{opacity:0,scale:.15,rotate:'-10deg'},{opacity:1,scale:1.06,rotate:'2deg',offset:.25},{opacity:1,scale:1,rotate:'0deg',offset:.8},{opacity:0,scale:1.25}],{duration:1200,fill:'forwards'});
  setTimeout(()=>e.remove(),1220);klang('auftritt');
  window.effekt?.(farbeVon(c),innerWidth/2,innerHeight*.44);
}

/* ---------- Spielstart ---------- */
function vorstellung(){
  const leute=players.filter(p=>!p.name.startsWith('👀'));if(leute.length<2)return;
  const figuren=leute.map(p=>{
    const deck=p.pid===S.pid?S.deck:p.deck,d=decks.get(deck),u=d?imgUrl({deck,k:'c001'}):'';
    const bild=el('i');if(u)bild.style.backgroundImage=`url("${u}")`;bild.style.setProperty('--ton',TON[farbeVon({deck,k:'c001'})]);
    return el('figure',{},bild,el('span',{textContent:p.name}),el('small',{textContent:d?.json.name||''}));
  });
  const alle=leute.length===2?[figuren[0],el('b',{textContent:'gegen'}),figuren[1]]:figuren;
  const e=el('div',{className:'intro'},...alle);document.body.append(e);
  figuren.forEach((f,i)=>f.animate([{opacity:0,translate:`${i%2?80:-80}px 0`,scale:.7},{opacity:1,translate:'0 0',scale:1}],{duration:500,delay:i*90,easing:'ease-out',fill:'backwards'}));
  klang('auftritt');
  let zu=false;
  const ende=()=>{if(zu)return;zu=true;
    /* die Starthände fliegen aus */
    for(const f of figuren){const r=f.getBoundingClientRect();for(let i=0;i<7;i++){
      const k=el('div',{className:'austeil'});k.style.left=innerWidth/2-22+'px';k.style.top=innerHeight/2-31+'px';document.body.append(k);
      k.animate([{translate:'0 0',opacity:1},{translate:`${r.left+r.width/2-innerWidth/2+(i-3)*16}px ${r.top+r.height*.6-innerHeight/2}px`,rotate:`${(i-3)*7}deg`,opacity:1,offset:.75},{translate:`${r.left+r.width/2-innerWidth/2+(i-3)*16}px ${r.top+r.height*.6-innerHeight/2}px`,rotate:`${(i-3)*7}deg`,opacity:0}],{duration:800,delay:i*55,easing:'ease-out',fill:'both'});
      setTimeout(()=>k.remove(),1250)}}
    e.animate([{opacity:1},{opacity:1,offset:.6},{opacity:0}],{duration:1150,fill:'forwards'});e.style.pointerEvents='none';setTimeout(()=>e.remove(),1170);
  };
  e.onclick=()=>e.remove();setTimeout(()=>{if(e.isConnected)ende()},1900);
}

/* ---------- Zugwechsel ---------- */
function band(){
  const T=tisch(),p=players.find(p=>p.pid===T.aktiv);if(!p||players.length<2)return;
  document.querySelector('.lichtband')?.remove();
  const b=el('div',{className:'lichtband',textContent:T.aktiv===S.pid?'Du bist dran!':`${p.name} ist am Zug`});document.body.append(b);
  b.animate([{opacity:0,clipPath:'inset(0 100% 0 0)'},{opacity:1,clipPath:'inset(0 0 0 0)',offset:.25},{opacity:1,clipPath:'inset(0 0 0 0)',offset:.75},{opacity:0,clipPath:'inset(0 0 0 100%)'}],{duration:1500,fill:'forwards'});
  setTimeout(()=>b.remove(),1520);klang('zug');
}

/* ---------- Sieg und Niederlage ---------- */
let ende='';
function siegOderNiederlage(){
  const feld=$('sieg'),da=feld&&feld.style.display==='flex';
  const art=da?(/Du hast gewonnen/.test(feld.textContent)?'sieg':'aus'):'';
  if(art===ende)return;ende=art;
  if(!art||still())return;
  klang(art);
  const f=farbeVon({deck:S.deck,k:'c001'});
  if(art==='sieg'){
    const g=el('div',{className:'glanz'});g.style.setProperty('--ton',TON[f]);document.body.append(g);
    g.animate([{opacity:0},{opacity:1,offset:.3},{opacity:0}],{duration:2600,fill:'forwards'});setTimeout(()=>g.remove(),2650);
    for(let i=0;i<(st>1?7:4);i++)setTimeout(()=>window.effekt?.(f,innerWidth*(.15+Math.random()*.7),innerHeight*(.15+Math.random()*.45)),i*320);
  }else{
    const sp=st>1?6:4,zl=4,w=innerWidth/sp,h=innerHeight/zl;
    for(let y=0;y<zl;y++)for(let x=0;x<sp;x++){
      const s=el('div',{className:'scholle'});Object.assign(s.style,{left:x*w+'px',top:y*h+'px',width:w-2+'px',height:h-2+'px',clipPath:`polygon(${Math.random()*25}% 0,100% ${Math.random()*25}%,${75+Math.random()*25}% 100%,0 ${75+Math.random()*25}%)`});document.body.append(s);
      s.animate([{opacity:0,translate:'0 0'},{opacity:.92,translate:'0 0',offset:.25},{opacity:.92,translate:'0 0',offset:.4},{opacity:0,translate:`${(Math.random()-.5)*90}px ${innerHeight*(.5+Math.random()*.5)}px`,rotate:`${(Math.random()-.5)*80}deg`}],{duration:2200,delay:x*40,easing:'ease-in',fill:'both'});
      setTimeout(()=>s.remove(),2600);
    }
  }
}

/* ---------- beim Zeichnen mitschauen ---------- */
const bekannt=new Set(),gezeigt=new Set();let zug='',raum='',imStart=false,bereit=false;
function beobachten(){
  for(const p of players){
    const sitz=p.pid===S.pid?$('mine'):document.querySelector(`#opps .seat[data-pid="${CSS.escape(p.pid)}"]`);
    const l=p.pid===S.pid?S.life:others[p.pid]?.life;
    sitz?.querySelector('.head .bild')?.classList.toggle('wenig',!S.start&&l!=null&&l>0&&l<6);
  }
  const neues=raum!==S.code;if(neues){raum=S.code;bekannt.clear();gezeigt.clear();zug='';imStart=false;bereit=false}
  if(S.start){
    bekannt.clear();gezeigt.clear();zug='';bereit=false;
    if(!imStart&&players.filter(p=>!p.name.startsWith('👀')).length>1){imStart=true;if(!still())vorstellung()}
    return;
  }
  imStart=false;
  let neu=null;
  for(const p of players)for(const c of (p.pid===S.pid?Z().field:others[p.pid]?.field||[])){
    const k=p.pid+':'+c.id;if(bekannt.has(k))continue;bekannt.add(k);
    if(bereit&&!c.down&&!c.token&&!gezeigt.has(k)&&decks.has(c.deck)&&schluessel(c)){gezeigt.add(k);neu=c}
  }
  const T=tisch();
  if(neu&&!still())auftritt(neu);
  if(T.aktiv&&T.aktiv!==zug){const erst=!zug;zug=T.aktiv;if(!erst&&!still())band()}
  siegOderNiederlage();bereit=true;
}
const altRender=render;
render=function(...a){
  const r=altRender.apply(this,a);
  try{if(S&&S.code)beobachten();else{raum='';ende=''}}catch(e){console.warn('klang',e)}
  return r;
};
setInterval(()=>{if(S&&S.code)try{siegOderNiederlage()}catch{}},600);
})();
