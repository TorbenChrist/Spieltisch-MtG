'use strict';
/* Paket 3: Zauber und Kampf. Nur Optik: hört mit, was ohnehin verschickt und angezeigt wird. Keine Regel, keine Nachricht geändert. */
(()=>{
if(window.BOT)return;
const ruhig=()=>window.stufe?.()===0||document.body.classList.contains('ruhe')||document.hidden||!S||!S.code||S.start;
const klein=()=>matchMedia('(max-width:600px),(max-height:500px)').matches;

document.head.append(el('style',{textContent:`
#effektbild{position:fixed;left:0;top:0;width:100vw;height:100dvh;z-index:34;pointer-events:none}
.zaubergross{position:fixed;right:3vw;top:24vh;height:min(46vh,400px,70vw);margin:0;z-index:33;pointer-events:none}
@media (max-width:600px){.zaubergross{height:34vh;right:6px;top:14vh}}
.splitter{position:fixed;z-index:35;pointer-events:none;margin:0;box-shadow:none;border:0}
.card.angreift{translate:0 -16px;box-shadow:0 0 0 3px #ff453a,0 0 22px 6px #ff453acc,0 12px 14px #000a!important;z-index:3}
#opps .card.angreift{translate:0 16px}
.schnitt{position:fixed;z-index:36;pointer-events:none;height:4px;border-radius:4px;background:linear-gradient(90deg,#0000,#fff,#0000);box-shadow:0 0 12px #fff}
#angriffschau{left:6px!important;right:auto!important;top:50%!important;bottom:auto!important;transform:translateY(-50%)!important;flex-direction:column!important;flex-wrap:nowrap!important;max-width:120px;max-height:80vh;overflow:hidden;padding:8px!important;gap:5px!important;font-size:12px;text-align:center}
#angriffschau .asbild{height:64px;width:46px;flex:none}
#angriffschau span{transform:rotate(90deg);font-size:18px}`}));

/* ---------- ein Zeichenblatt für alle Teilchen ---------- */
const blatt=el('canvas',{id:'effektbild'});document.body.append(blatt);
const stift=blatt.getContext('2d');
let teile=[],laeuft=false,hoechstens=klein()?120:250,zeit=0,langsam=0,gesamt=0;
function neu(t){
  if(teile.length>=(window.stufe?.()===1?hoechstens>>1:hoechstens))return;
  gesamt++;teile.push({vx:0,vy:0,g:0,alter:0,dauer:700,r:4,dreh:0,dv:0,art:'punkt',...t});
}
function starten(){
  if(laeuft)return;laeuft=true;
  const d=Math.min(2,devicePixelRatio||1);blatt.width=innerWidth*d;blatt.height=innerHeight*d;stift.setTransform(d,0,0,d,0,0);
  zeit=performance.now();requestAnimationFrame(bild);
}
function bild(t){
  const dt=Math.min(50,t-zeit);zeit=t;
  /* ruckelt es zwei Sekunden lang, halb so viele Teilchen */
  langsam=dt>25?langsam+dt:0;if(langsam>2000){hoechstens=Math.max(40,hoechstens>>1);teile.length=Math.min(teile.length,hoechstens);langsam=0}
  stift.clearRect(0,0,innerWidth,innerHeight);
  teile=teile.filter(p=>(p.alter+=dt)<p.dauer);
  for(const p of teile){
    if(p.alter<0)continue;
    const a=p.alter/p.dauer,s=dt/1000;
    p.vy+=p.g*s;p.x+=p.vx*s;p.y+=p.vy*s;p.dreh+=p.dv*s;
    stift.save();stift.globalAlpha=Math.max(0,1-a)*(p.deck??1);stift.fillStyle=stift.strokeStyle=p.farbe;
    if(p.art==='punkt'){stift.shadowColor=p.farbe;stift.shadowBlur=8;stift.beginPath();stift.arc(p.x,p.y,p.r*(1-a*.5),0,7);stift.fill()}
    else if(p.art==='rauch'){stift.beginPath();stift.arc(p.x,p.y,p.r*(1+a*1.6),0,7);stift.fill()}
    else if(p.art==='strahl'){stift.translate(p.x,p.y);stift.rotate(p.dreh);const l=p.r*(.3+Math.sin(a*3.14));stift.lineWidth=4;stift.shadowColor=p.farbe;stift.shadowBlur=12;stift.beginPath();stift.moveTo(20,0);stift.lineTo(20+l,0);stift.stroke()}
    else if(p.art==='wirbel'){const w=p.w0+a*p.um,r=p.r0*(1-a*.6);stift.beginPath();stift.arc(p.mx+Math.cos(w)*r,p.my+Math.sin(w)*r*.55,p.r,0,7);stift.fill()}
    else if(p.art==='blatt'){stift.translate(p.x,p.y);stift.rotate(p.dreh);stift.beginPath();stift.ellipse(0,0,p.r*1.8,p.r*.8,0,0,7);stift.fill()}
    else if(p.art==='zahnrad'){stift.translate(p.x,p.y);stift.rotate(p.dreh);stift.lineWidth=3;stift.beginPath();stift.arc(0,0,p.r,0,7);stift.stroke();for(let i=0;i<8;i++){stift.rotate(Math.PI/4);stift.fillRect(p.r,-2,5,4)}}
    else if(p.art==='ring'){stift.lineWidth=5*(1-a)+1;stift.shadowColor=p.farbe;stift.shadowBlur=14;stift.beginPath();stift.ellipse(p.x,p.y,p.r*(.2+a),p.r*(.2+a)*(p.flach??1),0,0,7);stift.stroke()}
    else if(p.art==='streif'){const u=Math.min(1,a*1.4),pkt=q=>[(1-q)*(1-q)*p.x0+2*(1-q)*q*p.cx+q*q*p.x1,(1-q)*(1-q)*p.y0+2*(1-q)*q*p.cy+q*q*p.y1];
      stift.lineCap='round';stift.shadowColor=p.farbe;stift.shadowBlur=18;stift.lineWidth=7;stift.beginPath();
      for(let i=0;i<=12;i++){const [x,y]=pkt(Math.max(0,u-.35+.35*i/12));i?stift.lineTo(x,y):stift.moveTo(x,y)}stift.stroke()}
    stift.restore();
  }
  if(teile.length)requestAnimationFrame(bild);else{laeuft=false;stift.clearRect(0,0,innerWidth,innerHeight)}
}
const zz=(a,b)=>a+Math.random()*(b-a);
const WIRKUNG={
  W:(x,y)=>{for(let i=0;i<14;i++)neu({art:'strahl',x,y,dreh:i*Math.PI/7,dv:.6,r:90,farbe:i%2?'#fff6c9':'#ffd873',dauer:800});for(let i=0;i<20;i++)neu({x:x+zz(-60,60),y:y+zz(-40,40),vy:-zz(20,90),r:zz(1,3),farbe:'#fff',dauer:900})},
  U:(x,y)=>{for(let i=0;i<60;i++)neu({art:'wirbel',mx:x,my:y,x,y,w0:i*.42,um:zz(4,7),r0:zz(30,130),r:zz(2,6),farbe:i%3?'#4db8ff':'#c4ecff',dauer:zz(700,1100)})},
  B:(x,y)=>{for(let i=0;i<26;i++)neu({art:'rauch',x:x+zz(-50,50),y:y+zz(-30,30),vx:zz(-40,40),vy:-zz(10,70),r:zz(12,26),deck:.55,farbe:i%3?'#2a1740':'#8a4fd0',dauer:zz(800,1300)})},
  R:(x,y)=>{for(let i=0;i<70;i++)neu({x:x+zz(-45,45),y:y+zz(-10,30),vx:zz(-50,50),vy:-zz(60,230),g:40,r:zz(2,8),farbe:['#ff4a1f','#ff8c1a','#ffd23f'][i%3],dauer:zz(450,900)})},
  G:(x,y)=>{for(let i=0;i<34;i++){const w=zz(0,7),v=zz(50,190);neu({art:'blatt',x,y,vx:Math.cos(w)*v,vy:Math.sin(w)*v-60,g:130,dreh:w,dv:zz(-6,6),r:zz(3,7),farbe:i%3?'#5fbf4a':'#c6f27a',dauer:zz(800,1200)})}},
  C:(x,y)=>{for(let i=0;i<5;i++)neu({art:'zahnrad',x:x+zz(-60,60),y:y+zz(-40,40),vy:-25,dv:i%2?3:-3,r:zz(9,20),farbe:'#b9c6cf',dauer:1000});for(let i=0;i<36;i++){const w=zz(0,7),v=zz(80,260);neu({x,y,vx:Math.cos(w)*v,vy:Math.sin(w)*v,r:zz(1,3),farbe:'#5fe0ff',dauer:zz(300,700)})}},
};
const funken=(x,y,n,farbe,v=220)=>{for(let i=0;i<n;i++){const w=zz(0,7),s=zz(.3,1)*v;neu({x,y,vx:Math.cos(w)*s,vy:Math.sin(w)*s,g:300,r:zz(1.5,3.5),farbe,dauer:zz(300,650)})}};
const ringe=(x,y,r,farbe,flach=1)=>neu({art:'ring',x,y,r,farbe,flach,dauer:520});
const streif=(a,b,farbe,dauer=520)=>neu({art:'streif',x:a.x,y:a.y,x0:a.x,y0:a.y,x1:b.x,y1:b.y,cx:(a.x+b.x)/2,cy:Math.min(a.y,b.y)-90,farbe,dauer});
const TON={W:'#ffe9a3',U:'#5cc2ff',B:'#a26be0',R:'#ff6a2a',G:'#7fdc5a',C:'#9fdcff'};
window.effekt=(f,x,y)=>{(WIRKUNG[f]||WIRKUNG.C)(x,y);starten()};

/* ---------- Orte ---------- */
const mitte=e=>{const r=e?.getBoundingClientRect();return r&&r.width?{x:r.left+r.width/2,y:r.top+r.height/2}:null};
const sitz=pid=>pid===S.pid?$('mine'):document.querySelector(`#opps .seat[data-pid="${CSS.escape(pid)}"]`);
const kopf=pid=>{const s=sitz(pid),e=s&&[...s.querySelectorAll('.head>b,.head>span')].find(e=>e.textContent.startsWith('♥')),r=e?.getBoundingClientRect();
  return r?.width?{x:r.left+14,y:r.top+r.height/2}:mitte(s)};
const karte=(pid,id)=>sitz(pid)?.querySelector(`.board>.card[data-id="${CSS.escape(id)}"]`);
const tischmitte=()=>mitte($('phase'))||{x:innerWidth/2,y:innerHeight/2};
function beben(stark){
  if(window.stufe?.()===1)return;
  for(const m of document.querySelectorAll('#game .mat')){const d=stark?11:5;
    m.animate([{translate:'0 0'},{translate:`${d}px ${-d/2}px`},{translate:`${-d}px ${d/2}px`},{translate:`${d/2}px 0`},{translate:'0 0'}],{duration:stark?480:300,iterations:stark?2:1})}
}

/* ---------- Zauber ---------- */
const farbeVon=c=>{const f=c?(info(c).color_identity||data(c)?.color_identity||[]):[];return f[0]||'C'};
function auftritt(it){
  if(!it.card||it.art!=='zauber')return;
  const u=imgUrl(it.card);if(!u)return;
  const f=farbeVon(it.card),e=el('div',{className:'card zaubergross'});e.style.backgroundImage=`url("${u}")`;e.style.boxShadow=`0 0 40px 10px ${TON[f]}aa,0 20px 40px #000c`;
  document.querySelector('.zaubergross')?.remove();document.body.append(e);
  e.animate([{opacity:0,translate:'60px 0',scale:.7,rotate:'8deg'},{opacity:1,translate:'0 0',scale:1,rotate:'-4deg',offset:.18},{opacity:1,translate:'0 0',scale:1,rotate:'-4deg',offset:.82},{opacity:0,translate:'0 -30px',scale:.9,rotate:'-4deg'}],{duration:1700,fill:'forwards'});
  setTimeout(()=>e.remove(),1750);
}
function verrechnet(it){
  if(!it||it.art!=='zauber'||!it.card)return;
  const f=farbeVon(it.card),von=kopf(it.von)||tischmitte(),m=tischmitte(),ziel={x:m.x+zz(-60,60),y:it.von===S.pid?m.y-70:m.y+70};
  streif(von,ziel,TON[f]);starten();
  setTimeout(()=>window.effekt(f,ziel.x,ziel.y),330);
}
/* neutralisiert: die Karte zerspringt wie Glas */
function zersplittern(it){
  const u=it?.card&&imgUrl(it.card),m=tischmitte(),h=Math.min(innerHeight*.34,300),w=h*63/88;
  if(!u){funken(m.x,m.y,40,'#cfefff');starten();return}
  const ecken=['0 0','50% 0','100% 0','100% 50%','100% 100%','50% 100%','0 100%','0 50%'];
  ecken.forEach((a,i)=>{
    const b=ecken[(i+1)%8],e=el('div',{className:'card splitter'});
    Object.assign(e.style,{left:m.x-w/2+'px',top:m.y-h/2+'px',width:w+'px',height:h+'px',backgroundImage:`url("${u}")`,clipPath:`polygon(50% 45%,${a},${b})`});document.body.append(e);
    const wi=(i-1)*Math.PI/4;
    e.animate([{translate:'0 0',rotate:'0deg',opacity:1},{translate:'0 0',rotate:'0deg',opacity:1,offset:.45},{translate:`${Math.cos(wi)*170}px ${Math.sin(wi)*170+80}px`,rotate:`${zz(-70,70)}deg`,opacity:0}],{duration:1100,easing:'ease-in',fill:'forwards'});
    setTimeout(()=>e.remove(),1150);
  });
  setTimeout(()=>{funken(m.x,m.y,40,'#cfefff',300);starten()},480);
}
const altStapel=window.stapelEmpfang;
window.stapelEmpfang=function(m){
  let it=null;try{if(m.t==='verrechnet'||m.t==='neutralisiert')it=itemIn(m.item)}catch{}
  const r=altStapel?.apply(this,arguments);
  try{if(it&&!ruhig())(m.t==='verrechnet'?verrechnet:zersplittern)(it)}catch(e){console.warn('effekte',e)}
  return r;
};

/* ---------- Angriff und Kampf ---------- */
let kampf=null; // {von,ziel,angreifer:[{id,kw,p}]}
function angriff(m){
  kampf={id:str(m.id,12),von:str(m.von,12),ziel:str(m.ziel,12),angreifer:(Array.isArray(m.angreifer)?m.angreifer:[]).slice(0,30).map(a=>({id:str(a.id,12),kw:(Array.isArray(a.kw)?a.kw:[]).map(String),p:num(a.p,-99,9999)}))};
  markieren();
}
function markieren(){
  const soll=new Set();
  if(kampf)for(const a of kampf.angreifer){const e=karte(kampf.von,a.id);if(e){e.classList.add('angreift');soll.add(e)}}
  for(const e of document.querySelectorAll('.card.angreift'))if(!soll.has(e))e.classList.remove('angreift');
}
function stoss(e,nach,{flug,dauer,warte}){
  const a=mitte(e);if(!a)return;
  const g=e.cloneNode(true),w=e.offsetWidth,h=e.offsetHeight;g.classList.remove('angreift','tapped');g.classList.add('flieger');
  Object.assign(g.style,{position:'fixed',left:a.x-w/2+'px',top:a.y-h/2+'px',width:w+'px',height:h+'px',transform:'none',translate:'0 0',zIndex:35,pointerEvents:'none',margin:0});
  document.body.append(g);
  const dx=(nach.x-a.x)*.82,dy=(nach.y-a.y)*.82;
  g.animate([{translate:'0 0',scale:1,opacity:1},{translate:`${-dx*.06}px ${-dy*.06}px`,scale:flug?1.45:1.12,offset:.3},{translate:`${dx}px ${dy}px`,scale:flug?1.15:1.05,offset:.68},{translate:'0 0',scale:1,opacity:0}],{duration:dauer,delay:warte,easing:'ease-in-out',fill:'both'});
  setTimeout(()=>g.remove(),warte+dauer+60);
}
function ergebnis(m){
  if(!kampf||str(m.id,12)!==kampf.id)return;
  const k=kampf;kampf=null;
  const durch=new Set((Array.isArray(m.durch)?m.durch:[]).map(String)),ziel=kopf(k.ziel)||tischmitte();
  let summe=0;
  k.angreifer.slice(0,20).forEach((a,i)=>{
    const e=karte(k.von,a.id);if(!e)return;
    if((m.block||[]).some(b=>String(b?.[0])===a.id)&&!durch.has(a.id))return; // geblockt: der Zusammenstoß läuft in paket2
    const hat=x=>a.kw.includes(x),flug=hat('Flying'),erst=hat('First strike')||hat('Double strike'),dauer=erst?420:620,warte=(erst?0:120)+Math.min(i,10)*55;
    const trifft={x:ziel.x+zz(-30,30),y:ziel.y+zz(-10,10)};
    stoss(e,trifft,{flug,dauer,warte});if(hat('Double strike'))stoss(e,trifft,{flug,dauer,warte:warte+dauer*.7});
    summe+=Math.max(0,a.p);
    setTimeout(()=>{
      funken(trifft.x,trifft.y,14,'#ffd28a');
      if(erst){const s=el('div',{className:'schnitt'});Object.assign(s.style,{left:trifft.x-60+'px',top:trifft.y+'px',width:'120px'});document.body.append(s);s.animate([{rotate:'-35deg',scale:'0 1'},{rotate:'-35deg',scale:'1.4 1',offset:.4},{rotate:'-35deg',scale:'1.4 0',opacity:0}],{duration:280});setTimeout(()=>s.remove(),300)}
      if(hat('Trample'))ringe(trifft.x,trifft.y,150,'#ffe2b0',.45);
      if(hat('Deathtouch'))for(let n=0;n<12;n++)neu({art:'rauch',x:trifft.x+zz(-30,30),y:trifft.y+zz(-15,15),vy:-zz(10,50),r:zz(8,16),deck:.6,farbe:'#4bd15a',dauer:900});
      if(hat('Lifelink')){const heim=kopf(k.von);if(heim)for(let n=0;n<4;n++)setTimeout(()=>{streif(trifft,heim,'#8dffb0',600);starten()},n*90)}
      starten();
    },warte+dauer*.68);
  });
}
const altKampf=window.onKampf;
window.onKampf=m=>{
  try{if(!ruhig()){if(m.a==='angriff')setTimeout(()=>angriff(m),60);else if(m.a==='ergebnis')ergebnis(m);else if(m.a==='abbruch'&&kampf?.id===str(m.id,12)){kampf=null;markieren()}}}catch(e){console.warn('effekte',e)}
  return altKampf?.(m);
};
const altSend=send;
send=function(m){
  try{if(m?.t==='kampf'&&!ruhig()){if(m.a==='angriff')setTimeout(()=>angriff(m),60);else if(m.a==='ergebnis')ergebnis(m);else if(m.a==='abbruch'){kampf=null;setTimeout(markieren,0)}}}catch(e){console.warn('effekte',e)}
  return altSend.apply(this,arguments);
};

/* ---------- Schaden, Lebensgewinn, Marken, neue Zauber auf dem Stapel ---------- */
const leben=new Map(),marken=new Map(),stapel=new Set();let zug='',bereit=false;
function beobachten(){
  const still=ruhig()||!bereit;
  for(const p of players){
    const l=p.pid===S.pid?S.life:others[p.pid]?.life;if(l==null)continue;
    const alt=leben.get(p.pid);leben.set(p.pid,l);
    if(still||alt==null||alt===l)continue;
    const o=kopf(p.pid);if(!o)continue;
    if(l<alt){const d=alt-l;funken(o.x,o.y,Math.min(60,8+d*5),'#ff5a4a');ringe(o.x,o.y,60+Math.min(d,10)*9,'#ff453a',.6);if(d>=5)beben(d>=10)}
    else for(let i=0;i<30;i++)neu({x:o.x+zz(-50,50),y:o.y+zz(-6,26),vy:-zz(30,110),r:zz(1.5,4),farbe:i%2?'#6dffa0':'#ffe27a',dauer:zz(700,1200),alter:-zz(0,250)});
    starten();
  }
  for(const p of players){
    const feld=p.pid===S.pid?Z().field:others[p.pid]?.field||[];
    for(const c of feld){
      const k=p.pid+':'+c.id,n=c.marken||0,alt=marken.get(k);marken.set(k,n);
      if(still||alt==null||n<=alt)continue;
      const o=mitte(karte(p.pid,c.id));if(o){ringe(o.x,o.y,55,'#ffd23f');funken(o.x,o.y,8,'#ffe79a',90);starten()}
    }
  }
  const liste=tisch().stapel,da=new Set(liste.map(x=>x.id));
  for(const it of liste)if(!stapel.has(it.id)){stapel.add(it.id);if(!still)auftritt(it)}
  for(const id of stapel)if(!da.has(id))stapel.delete(id);
  if(tisch().aktiv!==zug){zug=tisch().aktiv;kampf=null}
  markieren();bereit=!S.start;
}
const altRender=render;
render=function(...a){
  const r=altRender.apply(this,a);
  try{if(S&&S.code)beobachten();else{bereit=false;leben.clear();marken.clear()}}catch(e){console.warn('effekte',e)}
  return r;
};
window.effektStand=()=>({teile:teile.length,gesamt,angreifer:document.querySelectorAll('.card.angreift').length});
})();
