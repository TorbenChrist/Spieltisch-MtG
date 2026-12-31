'use strict';
/* Einladen per Link und QR-Code, Fehler melden, Angriffspfeile für alle, Rückblick seit dem eigenen Zug */
(()=>{
const nameVon=pid=>pid===S.pid?S.name:spielerName(pid);
/* ---------- Einladen ---------- */
const link=()=>location.origin+location.pathname+'?raum='+S.code;
function einladen(){
  const bild=el('div',{className:'qr'});
  try{const q=qrcode(0,'M');q.addData(link());q.make();bild.innerHTML=q.createSvgTag({cellSize:5,margin:4,scalable:true})}catch{}
  const kopieren=el('button',{className:'main',textContent:'📋 Link kopieren',onclick:()=>navigator.clipboard?.writeText(link()).then(()=>kopieren.textContent='✔ Kopiert')});
  show(el('b',{textContent:'Mitspieler einladen · Raum '+S.code}),bild,el('div',{className:'klein',textContent:link()}),
    el('div',{},kopieren,...(navigator.share?[el('button',{textContent:'📤 Teilen',onclick:()=>navigator.share({title:'Spieltisch',url:link()}).catch(()=>{})})]:[])));
}
const code=(new URLSearchParams(location.search).get('raum')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
if(code&&!window.BOT){
  const feld=$('code');
  if(feld){feld.value=code;feld.parentNode.before(el('div',{className:'einladung',textContent:`Du bist in den Raum ${code} eingeladen: Name und Deck wählen, dann „Beitreten“.`}))}
}

/* ---------- Fehler melden ---------- */
const fehler=[];
const merke=t=>{fehler.push(new Date().toLocaleTimeString('de-DE')+' '+String(t).slice(0,400));if(fehler.length>50)fehler.shift()};
addEventListener('error',e=>merke(e.message+' @ '+(e.filename||'').split('/').pop()+':'+e.lineno));
addEventListener('unhandledrejection',e=>merke(e.reason?.stack||e.reason));
function melden(){
  const text=el('textarea',{rows:4,placeholder:'Was ist passiert? Was hättest du erwartet?'});
  const speichern=async()=>{
    const stand={zeit:new Date().toISOString(),geraet:navigator.userAgent,fenster:[innerWidth,innerHeight],beschreibung:text.value,fehler,verlauf:(()=>{try{return JSON.parse(localStorage.getItem('mtg-verlauf')).zeilen.slice(-200)}catch{return[]}})(),
      ich:S.pid,spieler:players,leben:S.life,meine:Z(),andere:others,tisch:tisch(),verteidigung:S.verteidigung||null};
    const name=`Magic Fehler ${new Date().toLocaleDateString('sv-SE')} ${S.code}.json`,datei=new File([JSON.stringify(stand)],name,{type:'application/json'});
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[datei]})){try{await navigator.share({files:[datei]});close();return}catch(e){if(e.name==='AbortError')return}}
    const a=el('a',{href:URL.createObjectURL(datei),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);close();
  };
  show(el('b',{textContent:'🐞 Fehler melden'}),text,el('div',{className:'klein',textContent:'Speichert den Spielstand als Datei (auch deine Handkarten). Schick sie Torben oder häng sie im Chat mit Claude an.'}),
    el('button',{className:'main',id:'fehlerspeichern',textContent:'💾 Datei speichern',onclick:speichern}));
}

/* ---------- Angriffspfeile: alle sehen, wer wen angreift ---------- */
function angriffZeigen(m){
  const von=str(m.von,12),ziel=str(m.ziel,12),karten=(Array.isArray(m.angreifer)?m.angreifer:[]).slice(0,12);
  if(von===S.pid||ziel===S.pid||!karten.length)return;
  $('angriffschau')?.remove();
  const bilder=karten.map(a=>{const c=cardIn(a),d=el('div',{className:'asbild'});const u=imgUrl(c);if(u)d.style.backgroundImage=`url("${u}")`;else d.textContent=karteName(c);return d});
  const d=el('div',{id:'angriffschau',onclick:()=>d.remove()},el('b',{textContent:nameVon(von)}),...bilder,el('span',{textContent:'➜'}),el('b',{textContent:nameVon(ziel)}));
  document.body.append(d);setTimeout(()=>d.remove(),6000);
}
const altCommon=common;
common=function(m){
  // vor dem Verrechnen beim Angreifer: danach ist eine gestorbene Kreatur schon vom Feld
  if(m.t==='kampf'&&m.a==='ergebnis'&&str(m.von,12)!==S.pid)try{blockZeigen(str(m.ziel,12),str(m.von,12),(Array.isArray(m.block)?m.block:[]).slice(0,40).map(b=>[str(b?.[0],12),str(b?.[1],12)]))}catch(e){merke(e)}
  altCommon.apply(this,arguments);
  if(m.t==='kampf'&&m.a==='angriff')try{angriffZeigen(m);setTimeout(()=>pfeile(str(m.von,12),str(m.ziel,12),(m.angreifer||[]).map(x=>str(x.id,12))),50)}catch(e){merke(e)}
  if(m.t==='log')sammle(str(m.text,200));
};
const altSend=send;
send=function(m){
  if(m?.t==='kampf'&&m.a==='angriff'&&S?.pid&&m.von===S.pid){const ids=(m.angreifer||[]).map(x=>x.id);setTimeout(()=>pfeile(S.pid,m.ziel,ids),50)}
  return altSend.apply(this,arguments);
};
/* ein Pfeil von jeder angreifenden Karte zum Verteidiger */
const sitz=pid=>pid===S.pid?$('mine'):document.querySelector(`#opps .seat[data-pid="${CSS.escape(pid)}"]`);
function pfeile(von,ziel,ids){
  const vom=sitz(von),feld=sitz(ziel);
  if(!vom||!feld||!ids.length)return;
  // Ziel ist der Name des angegriffenen Spielers; ist er nicht zu sehen, das Feld
  const name=feld.querySelector('.head>b'),nr=name?.getBoundingClientRect(),nach=nr?.width?nr:feld.getBoundingClientRect();
  if(!nach.width)return;
  const x2=nach.left+Math.min(nach.width/2,70);
  const wege=ids.slice(0,20).map(id=>(vom.querySelector(`.card[data-id="${CSS.escape(id)}"]`)||vom).getBoundingClientRect()).map((r,i)=>{
    const x1=r.left+r.width/2,y1=r.top+r.height/2,
      y2=y1<nach.top+nach.height/2?nach.top-2:nach.bottom+2, // die Spitze berührt den Namen, verdeckt ihn aber nicht
      ex=x2+Math.max(-40,Math.min(40,(i-(ids.length-1)/2)*12)),d=`M${x1} ${y1} Q${x1} ${(y1+y2)/2} ${ex} ${y2}`;
    return`<path d="${d}" fill="none" stroke="#ff453a" stroke-opacity=".35" stroke-width="13" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ff6a4a" stroke-width="4" stroke-linecap="round" stroke-dasharray="14 8" marker-end="url(#spitze)"><animate attributeName="stroke-dashoffset" from="44" to="0" dur=".7s" repeatCount="indefinite"/></path>`});
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.id='pfeil';
  s.innerHTML=`<defs><marker id="spitze" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ff8a6a"/></marker></defs>${wege.join('')}`;
  $('pfeil')?.remove();document.body.append(s);setTimeout(()=>s.remove(),3000);
  if(nr?.width)stoss(vom,von,ids,nach);
  if(nr?.width){name.classList.add('angegriffen');setTimeout(()=>name.classList.remove('angegriffen'),3000)}
}

/* die angreifende Karte springt kurz zum Namen und wieder zurück (als Abbild, damit kein Feldrand sie abschneidet) */
function stoss(vom,von,ids,nach){
  const feld=von===S.pid?Z().field:others[von]?.field||[];
  ids.slice(0,12).forEach((id,i)=>{
    const e=vom.querySelector(`.card[data-id="${CSS.escape(id)}"]`),c=feld.find(c=>c.id===id);if(!e||!c)return;
    const r=e.getBoundingClientRect(),u=imgUrl(c);if(!r.width)return;
    const w=Math.min(r.width,r.height*.72),h=w/.72,x=r.left+(r.width-w)/2,y=r.top+(r.height-h)/2;
    const g=el('div',{className:'stoss'});if(u)g.style.backgroundImage=`url("${u}")`;else g.textContent=karteName(c);
    g.style.cssText+=`;left:${x}px;top:${y}px;width:${w}px;height:${h}px`;document.body.append(g);
    const dx=nach.left+Math.min(nach.width/2,70)-x-w/2,dy=nach.top+nach.height/2-y-h/2;
    const a=g.animate([{transform:'none'},{transform:`translate(${dx*.85}px,${dy*.85}px) scale(1.12)`,offset:.5},{transform:'none'}],
      {duration:1100,delay:i*140,easing:'cubic-bezier(.45,0,.35,1)',fill:'both'});
    a.onfinish=a.oncancel=()=>g.remove();setTimeout(()=>g.remove(),1500+i*140);
  });
}

/* beim Block stellt sich die blockende Kreatur vor den Angreifer: beide treffen sich kurz und gehen zurück */
function blockZeigen(angreifer,verteidiger,paare){
  if(!paare.length||!sitz(angreifer)||!sitz(verteidiger))return;
  $('pfeil')?.remove();
  const suche=(pid,id)=>{
    let r=sitz(pid).querySelector(`.card[data-id="${CSS.escape(id)}"]`)?.getBoundingClientRect();
    if(!r?.width){ // Feld gerade eingeklappt: die Karte kommt aus der Kopfzeile des Spielers
      const k=sitz(pid).querySelector('.head')?.getBoundingClientRect();
      if(k?.width)r={left:k.left+k.width/2-45,top:k.top,width:90,height:125};
    }
    const c=(pid===S.pid?[...Z().field,...Z().grave]:others[pid]?.field||[]).find(c=>c.id===id);
    return r?.width&&c?{r,c}:null;
  };
  const flieg=({r,c},zx,zy,z)=>{
    const w=Math.min(r.width,r.height*.72),h=w/.72,x=r.left+(r.width-w)/2,y=r.top+(r.height-h)/2,u=imgUrl(c);
    const g=el('div',{className:'stoss'});if(u)g.style.backgroundImage=`url("${u}")`;else g.textContent=karteName(c);
    g.style.cssText+=`;left:${x}px;top:${y}px;width:${w}px;height:${h}px;z-index:${z}`;document.body.append(g);
    const hin=`translate(${zx-x-w/2}px,${zy-y-h/2}px) scale(1.1)`;
    const a=g.animate([{transform:'none'},{transform:hin,offset:.3},{transform:hin,offset:.72},{transform:'none'}],{duration:1700,easing:'ease-in-out',fill:'both'});
    a.onfinish=a.oncancel=()=>g.remove();setTimeout(()=>g.remove(),2000);
  };
  for(const aid of new Set(paare.map(p=>p[0]))){
    const a=suche(angreifer,aid),bs=paare.filter(p=>p[0]===aid).map(p=>suche(verteidiger,p[1])).filter(Boolean);
    if(!a||!bs.length)continue;
    const mitte=r=>[r.left+r.width/2,r.top+r.height/2],[ax,ay]=mitte(a.r),[bx,by]=mitte(bs[0].r);
    const mx=ax+(bx-ax)/2,my=ay+(by-ay)/2,l=Math.hypot(bx-ax,by-ay)||1,ux=(bx-ax)/l,uy=(by-ay)/l,h=Math.min(a.r.height,110);
    flieg(a,mx-ux*h*.35,my-uy*h*.35,44);
    bs.forEach((b,i)=>flieg(b,mx+ux*h*.35+(i-(bs.length-1)/2)*Math.min(b.r.width,70)*.7,my+uy*h*.35,45));
  }
}
window.blockZeigen=blockZeigen;

/* ---------- Rückblick ---------- */
let seit=[],war=false;
function sammle(t){if(t&&S&&!S.start){seit.push(t);if(seit.length>60)seit.shift()}}
function bilderZu(t){
  for(const d of decks.values())for(const [k,v] of d.byK){const n=v.info?.name;if(!n||/^(Wald|Gebirge|Insel|Sumpf|Ebene|Forest|Mountain|Island|Swamp|Plains)$/.test(n)||!t.includes(n))continue;
    const u=imgUrl({deck:[...decks].find(x=>x[1]===d)[0],k});if(u)return u}
  return'';
}
function rueckblick(){
  show(el('b',{textContent:'🕘 Seit deinem letzten Zug'}),el('div',{className:'rueck'},...seit.map(t=>{const u=bilderZu(t),d=el('div',{},el('span',{className:'rbild'}),el('span',{textContent:t}));
    if(u)d.firstChild.style.backgroundImage=`url("${u}")`;return d})));
}
const chip=el('button',{id:'rueckchip',onclick:()=>{chip.style.display='none';rueckblick()}});chip.style.display='none';document.body.append(chip);
function zugpruefen(){
  if(!S||!S.code||S.start||window.BOT)return;
  const T=tisch(),ich=!!T.aktiv&&T.aktiv===S.pid&&players.length>1;
  if(ich&&!war&&seit.length){chip.textContent=`🕘 Was ist passiert? (${seit.length})`;chip.style.display='';setTimeout(()=>chip.style.display='none',15000)}
  if(!ich&&war){seit=[];chip.style.display='none'}
  war=ich;
}
setInterval(zugpruefen,400);
const altLeave=leave;leave=function(...a){seit=[];chip.style.display='none';return altLeave.apply(this,a)};

/* ---------- Knöpfe ---------- */
const knopfEin=el('button',{id:'einladen',textContent:'📨 Einladen',onclick:einladen}),knopfFehler=el('button',{id:'fehlerknopf',textContent:'🐞 Fehler melden',onclick:melden});
$('info').before(knopfEin,knopfFehler);
const altRender=render;
render=function(...a){
  const r=altRender.apply(this,a);
  const s=$('start')?.querySelector('.startklein');
  if(s&&!s.querySelector('.startein')&&S?.code)s.prepend(el('button',{className:'startein',textContent:'📨 Einladen (Link/QR)',onclick:einladen}));
  return r;
};
document.head.append(el('style',{textContent:`
.stoss{position:fixed;z-index:44;pointer-events:none;border-radius:7px;background:#333 center/cover;box-shadow:0 8px 22px #000c,0 0 0 2px #ff6a4a;font-size:11px}
.head>b.angegriffen{outline:3px solid #ff6a4a;outline-offset:1px;border-radius:6px}
#bar:not(.offen) :is(#einladen,#fehlerknopf){display:none}
.qr{width:220px;margin:10px auto;background:#fff;border-radius:12px;padding:6px}.qr svg{width:100%;height:auto;display:block}
.einladung{font-weight:700;color:#ffd60a;margin:6px 0}
#box textarea{width:min(440px,80vw);font-size:16px;margin:8px 0;display:block}
#angriffschau{position:fixed;left:50%;top:44%;transform:translate(-50%,-50%);z-index:41;display:flex;align-items:center;gap:8px;background:#1c1c1ef2;border:2px solid #ff453a;border-radius:16px;padding:10px 16px;max-width:92vw;overflow:hidden}
#angriffschau>span{font-size:40px;color:#ff453a}
.asbild{width:54px;height:76px;flex:0 1 54px;border-radius:4px;background:#333 center/cover;font-size:9px}
#pfeil{position:fixed;inset:0;width:100vw;height:100vh;z-index:8;pointer-events:none;opacity:.85}
#rueckchip{position:fixed;left:8px;top:8px;z-index:41;border-radius:20px;background:#ffd60a;color:#111;font-weight:700}
.rueck{max-height:56vh;overflow:auto;width:min(520px,86vw);text-align:left}.rueck div{display:flex;gap:8px;align-items:center;padding:3px 0;font-size:14px}
.rbild{width:30px;height:42px;flex:none;border-radius:3px;background:center/cover #ffffff14}`}));
})();
