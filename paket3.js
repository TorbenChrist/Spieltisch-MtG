'use strict';
/* Gefahrenanzeige, gestapelte Spielsteine, Blocktipp, Zusammenspiele, Zuguhr, Animationen, Töne, Siegerbild */
(()=>{
if(window.BOT)return;
const feldVon=pid=>pid===S.pid?Z().field:others[pid]?.field||[];
const leben=pid=>pid===S.pid?S.life:others[pid]?.life;
const kw=(c,pid)=>{try{return werte(c,pid)}catch{return{p:0,t:0,kw:new Set()}}};
const imSpiel=()=>S&&S.code&&!S.start;
const brett=pid=>pid===S.pid?$('mine'):document.querySelector(`#opps .seat[data-pid="${CSS.escape(pid)}"]`);

/* ---------- Gefahr: wie viel Schaden kann der stärkste Gegner nächste Runde machen? ---------- */
function gefahr(){
  let max=0,wer='';
  for(const p of players){
    if(p.pid===S.pid||window.istRaus?.(p.pid))continue;
    const s=feldVon(p.pid).filter(c=>!c.down&&istKreatur(c)).reduce((n,c)=>{const w=kw(c,p.pid);return n+(w.kw.has('Defender')?0:Math.max(0,w.p)*(w.kw.has('Double strike')?2:1))},0);
    if(s>max){max=s;wer=p.name}
  }
  return{max,wer};
}
const warn=el('button',{id:'gefahr'});warn.style.display='none';
function gefahrZeigen(){
  const g=imSpiel()&&players.length>1?gefahr():{max:0};
  if(warn.parentNode!==$('myhead'))$('myhead').append(warn);
  if(g.max<Math.max(5,S?.life*.4)){warn.style.display='none';return}
  const tod=g.max>=S.life;
  warn.textContent=`⚠ ${g.max}`;warn.title=`${g.max} Schaden möglich`;warn.classList.toggle('tod',tod);
  warn.onclick=()=>note(`${g.wer} hat ${g.max} Stärke auf dem Feld. Du hast ${S.life} Leben.${tod?' Lass genug Blocker stehen!':''}`);
  warn.style.display='';
}

/* ---------- gleiche Spielsteine auf einen Haufen ---------- */
function stapeln(){
  for(const p of (players.length?players:[{pid:S.pid}])){
    const b=brett(p.pid);if(!b)continue;
    const feld=feldVon(p.pid),an=new Set(feld.map(c=>c.an).filter(Boolean)),gruppen=new Map();
    for(const c of feld){
      if(!c.token||c.an||an.has(c.id))continue;
      const e=b.querySelector(`.card[data-id="${CSS.escape(c.id)}"]`);if(!e)continue;
      const w=kw(c,p.pid),key=[karteName(c),!!c.tapped,!!c.lock,!!c.neu,w.p,w.t,JSON.stringify(c.marken||0),[...w.kw].join()].join('|');
      if(!gruppen.has(key))gruppen.set(key,[]);gruppen.get(key).push(e);
    }
    for(const g of gruppen.values()){
      if(g.length<4)continue;
      g.slice(1).forEach(e=>e.style.display='none');
      if(!g[0].querySelector('.anzahl'))g[0].append(el('span',{className:'anzahl',textContent:'×'+g.length}));
      g[0].classList.add('haufen');
    }
  }
}

/* ---------- Animationen und Töne ---------- */
let ac=null;
const tonAn=()=>{try{return JSON.parse(localStorage.getItem('mtg-ton')??'true')}catch{return true}};
addEventListener('pointerdown',()=>{try{ac||=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{}},true);
function ton(toene,art='sine',laut=.12){
  if(!ac||!tonAn())return;
  for(const [hz,ab,lang=.18] of toene){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+ab;o.type=art;o.frequency.value=hz;g.gain.setValueAtTime(laut,t);g.gain.exponentialRampToValueAtTime(.001,t+lang);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+lang)}
}
const gesehen=new Map();let ersteRunde=true,lebenAlt={},zahlen=null;
const neueZahlen=()=>({schaden:{},groesste:null,laengster:null,zuege:0,aktiv:'',seit:Date.now()});
function banner(t){const b=el('div',{className:'auftritt',textContent:t});document.body.append(b);setTimeout(()=>b.remove(),1800)}
function beobachten(){
  if(!imSpiel()){ersteRunde=true;gesehen.clear();lebenAlt={};zahlen=null;return}
  zahlen||=neueZahlen();
  const T=tisch(),jetzt=Date.now();
  if(T.aktiv!==zahlen.aktiv){
    const d=jetzt-zahlen.seit;
    if(zahlen.aktiv&&(!zahlen.laengster||d>zahlen.laengster.ms))zahlen.laengster={pid:zahlen.aktiv,ms:d};
    zahlen.aktiv=T.aktiv;zahlen.seit=jetzt;zahlen.zuege++;
  }
  let neu=0;
  for(const p of players){
    const l=leben(p.pid);if(l==null)continue;
    if(l<lebenAlt[p.pid]){
      const d=lebenAlt[p.pid]-l;if(T.aktiv&&T.aktiv!==p.pid)zahlen.schaden[T.aktiv]=(zahlen.schaden[T.aktiv]||0)+d;
      const e=brett(p.pid);if(e){e.classList.remove('treffer');void e.offsetWidth;e.classList.add('treffer');setTimeout(()=>e.classList.remove('treffer'),700)}
      if(p.pid===S.pid)ton([[160,0,.3],[110,.08,.35]],'sawtooth',.14);
    }
    lebenAlt[p.pid]=l;
    for(const c of feldVon(p.pid)){
      const k=p.pid+':'+c.id;
      if(!gesehen.has(k)){
        gesehen.set(k,ersteRunde?0:jetzt);
        if(!ersteRunde){neu++;if(c.cmd){banner('👑 '+karteName(c));ton([[392,0],[523,.12],[659,.24,.5]],'triangle')}}
      }
      if(!c.down&&istKreatur(c)){const w=kw(c,p.pid);if(!zahlen.groesste||w.p>zahlen.groesste.p)zahlen.groesste={p:w.p,t:w.t,name:karteName(c),pid:p.pid}}
      const seit=jetzt-gesehen.get(k);
      if(seit<450){const e=brett(p.pid)?.querySelector(`.card[data-id="${CSS.escape(c.id)}"]`);if(e){e.classList.add('neuda');e.style.animationDelay=-seit+'ms'}}
    }
  }
  if(neu)ton([[520,0,.06],[300,.03,.07]],'triangle',.1);
  ersteRunde=false;
}

/* ---------- Siegerbild mit Zahlen der Partie ---------- */
const name=pid=>pid===S.pid?S.name:spielerName(pid);
function siegbild(){
  const s=$('sieg');
  if(!s||s.style.display==='none'||!zahlen||s.querySelector('.statistik'))return;
  const z=[],top=Object.entries(zahlen.schaden).sort((a,b)=>b[1]-a[1])[0];
  if(top)z.push(['⚔ Meisten Schaden gemacht',`${name(top[0])}: ${top[1]}`]);
  if(zahlen.groesste)z.push(['🐘 Größte Kreatur',`${zahlen.groesste.name} ${zahlen.groesste.p}/${zahlen.groesste.t} (${name(zahlen.groesste.pid)})`]);
  if(zahlen.laengster){const m=Math.round(zahlen.laengster.ms/1000);z.push(['🐢 Längster Zug',`${name(zahlen.laengster.pid)}: ${Math.floor(m/60)}:${String(m%60).padStart(2,'0')} min`])}
  z.push(['🔁 Züge',String(zahlen.zuege)]);
  s.querySelector('h1').after(el('div',{className:'statistik'},...z.map(([a,b])=>el('div',{},el('span',{textContent:a}),el('b',{textContent:b})))));
  s.classList.add('feiern');ton([[523,0],[659,.15],[784,.3],[1047,.45,.8]],'triangle',.18);
}

/* ---------- Zuguhr ---------- */
let limit=0,uhrZug='',uhrSeit=Date.now(),gepiept=false;
const uhr=el('div',{id:'zuguhr'});uhr.style.display='none';document.body.append(uhr);
const uhrText=()=>'⏱ Zuguhr: '+(limit?limit+' min':'aus');
const uhrKnopf=el('button',{id:'uhrknopf',textContent:uhrText(),onclick:()=>{const x={t:'extra',a:'uhr',von:S.pid,min:(limit+1)%6};send(x);window.onExtra(x)}});
$('info').before(uhrKnopf);
const altExtra=window.onExtra;
window.onExtra=function(m){
  if(m.a!=='uhr')return altExtra?.apply(this,arguments);
  limit=num(m.min,0,5);uhrKnopf.textContent=uhrText();
};
function ticken(){
  const T=imSpiel()?tisch():null;
  if(!limit||!T?.aktiv){uhr.style.display='none';return}
  if(T.aktiv!==uhrZug){uhrZug=T.aktiv;uhrSeit=Date.now();gepiept=false}
  const rest=limit*60-Math.floor((Date.now()-uhrSeit)/1000),a=Math.abs(rest);
  uhr.textContent=`⏱ ${rest<0?'+':''}${Math.floor(a/60)}:${String(a%60).padStart(2,'0')}`;uhr.classList.toggle('um',rest<=0);uhr.style.display='';
  if(rest<=0&&!gepiept){gepiept=true;if(T.aktiv===S.pid)ton([[880,0],[880,.25],[880,.5]],'square',.08)}
}

/* ---------- Tipp: Blocken, nächste Karte, Zusammenspiele ---------- */
const COMBOS=[
  [['Krenko, Mob Boss','Impact Tremors'],'Jeder neue Goblin macht jedem Gegner 1 Schaden.'],
  [['Krenko, Mob Boss','Purphoros, God of the Forge'],'Jeder neue Goblin macht jedem Gegner 2 Schaden.'],
  [['Krenko, Mob Boss','Goblin Bombardment'],'Jeden Goblin kannst du jederzeit als 1 Schaden verschießen.'],
  [['Krenko, Mob Boss',"Magewright's Stone"],'Krenko enttappen und gleich noch einmal Goblins machen.'],
  [['Goblin Recruiter','Conspicuous Snoop'],'Goblins oben auf die Bibliothek legen und von dort ausspielen.'],
  [['Muxus, Goblin Grandee','Goblin Recruiter'],'Muxus deckt lauter Goblins auf und bringt sie ins Spiel.'],
  [['Skullclamp','Shroofus Sproutsire'],'Saprolinge ausrüsten: Sie sterben und du ziehst 2 Karten.'],
  [['Parallel Lives','Doubling Season'],'Viermal so viele Spielsteine.'],
  [['Cryptolith Rite','Tendershoot Dryad'],'Jeder neue Saproling gibt auch Mana.'],
  [['Craterhoof Behemoth','Tendershoot Dryad'],'Viele Saprolinge plus Craterhoof beendet die Partie.'],
  [['Coat of Arms','Sporecrown Thallid'],'Die Saprolinge werden riesig.'],
  [['Elvish Archdruid','Wirewood Lodge'],'Archdruid enttappen und sein Mana zweimal nutzen.'],
  [['Priest of Titania','Wirewood Lodge'],'Priest enttappen und sein Mana zweimal nutzen.'],
  [['Craterhoof Behemoth','Elvish Warmaster'],'Viele Elfen plus Craterhoof beendet die Partie.'],
  [['Moonshaker Cavalry','Rally the Galadhrim'],'Ein großes Elfenheer bekommt Flugfähigkeit und wird riesig.'],
];
const enName=c=>{try{return data(c)?.info?.name||info(c).name}catch{return''}};
function combos(){
  const d=[...decks.entries()].find(([id])=>Z().field.concat(Z().hand,Z().lib,Z().cz,Z().grave).some(c=>c.deck===id))?.[1];
  if(!d)return[];
  const imDeck=new Map([...d.byK.values()].map(v=>[String(v.info?.name||'').split(' // ')[0],v]));
  const habe=new Set([...Z().field,...Z().hand,...Z().cz].map(c=>String(data(c)?.info?.name||'').split(' // ')[0]));
  const id=[...decks.entries()].find(x=>x[1]===d)[0],key=v=>[...d.byK.entries()].find(x=>x[1]===v)[0];
  return COMBOS.filter(([k])=>k.every(n=>imDeck.has(n))).map(([k,t])=>({k:k.map(n=>({n:imDeck.get(n).name||n,da:habe.has(n),u:imgUrl({deck:id,k:key(imDeck.get(n))})})),t,n:k.filter(x=>habe.has(x)).length}))
    .sort((a,b)=>b.n-a.n);
}
const bildchen=u=>{const i=el('i');if(u)i.style.backgroundImage=`url("${u}")`;return i};
function naechste(){
  const h=Z().hand.filter(c=>data(c)),land=h.find(c=>/\bLand\b/.test(typeOf(c))&&!/Creature/.test(typeOf(c)));
  const geht=h.filter(c=>!/\bLand\b/.test(typeOf(c))&&reicht(costOf(c,'hand'))).sort((a,b)=>(data(b).info?.cmc||0)-(data(a).info?.cmc||0));
  return[land&&tisch().aktiv===S.pid&&!S.land?[land,'Zuerst dein Land: '+karteName(land)]:0,geht[0]?[geht[0],'Stärkste Karte, die du bezahlen kannst: '+karteName(geht[0])]:0].filter(Boolean);
}
const altTipp=window.tipp;
function tippMehr(){
  altTipp();
  const f=document.querySelector('#box .tippfenster');if(!f)return;
  const titel=t=>el('h4',{textContent:t});
  const v=S.verteidigung;
  if(v&&window.VORAUS){
    const alt=v.block;window.blockVorschlag(v);const plan=v.block;v.block=alt;
    const zeilen=Object.entries(plan).map(([q,x])=>{const a=Z().field.find(c=>c.id===q),g=v.angreifer.find(c=>c.id===x);return a&&g?`${karteName(a)} blockt ${karteName(cardIn(g))}`:''}).filter(Boolean);
    f.children[0].after(titel('🛡 So würde ich blocken'),...(zeilen.length?zeilen:['Gar nicht blocken, das Leben ist gerade billiger.']).map(t=>el('p',{textContent:t})));
  }else{const n=naechste();if(n.length)f.children[0].after(titel('▶ Als Nächstes'),...n.map(([c,t])=>el('div',{className:'naechste'},bildchen(imgUrl(c)),el('span',{textContent:t}))))}
  const c=combos().slice(0,4);
  if(c.length)f.append(titel('🔗 Starke Zusammenspiele in deinem Deck'),...c.map(x=>el('div',{className:'combo'},
    el('div',{className:'combobilder'},...x.k.map(k=>el('figure',{className:k.da?'da':'fehlt'},bildchen(k.u),el('figcaption',{textContent:(k.da?'✔ ':'○ ')+k.n})))),el('p',{textContent:x.t}))));
}
window.tipp=tippMehr;$('tipp').onclick=tippMehr;

const altRender=render;
render=function(...a){
  const r=altRender.apply(this,a);
  if(S&&S.code)try{stapeln();beobachten();gefahrZeigen();siegbild()}catch(e){console.warn('paket3',e)}
  return r;
};
setInterval(()=>{if(!S||!S.code)return void(warn.style.display=uhr.style.display='none');try{ticken();beobachten();gefahrZeigen();siegbild()}catch(e){console.warn('paket3',e)}},500);
document.head.append(el('style',{textContent:`
#bar:not(.offen) #uhrknopf{display:none}
#gefahr{margin:0;font-size:12px;min-height:0;padding:3px 10px;border-radius:12px;background:#7a5200;color:#fff;white-space:nowrap}
#gefahr.tod{background:#c0261c;animation:puls 1s infinite alternate}
@keyframes puls{to{box-shadow:0 0 0 5px #ff453a66}}
.card.neuda{animation:einflug .45s ease-out both}
@keyframes einflug{from{opacity:0;scale:1.6;translate:0 -30px}to{opacity:1;scale:1;translate:0 0}}
.treffer{animation:treffer .7s ease-out}
@keyframes treffer{0%,40%{box-shadow:inset 0 0 0 4px #ff453a,inset 0 0 90px #ff453acc}}
.auftritt{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:44;pointer-events:none;font-size:clamp(22px,5vw,44px);font-weight:800;color:#ffd60a;background:#000c;border-radius:18px;padding:14px 28px;white-space:nowrap;animation:auftritt 1.8s both}
@keyframes auftritt{0%{opacity:0;scale:.5}15%,80%{opacity:1;scale:1}100%{opacity:0}}
#zuguhr{position:fixed;right:8px;top:8px;z-index:30;pointer-events:none;background:#000b;color:#fff;border-radius:14px;padding:4px 12px;font-weight:700;font-variant-numeric:tabular-nums}
#zuguhr.um{background:#c0261c}
.statistik{display:flex;flex-direction:column;gap:6px;width:min(460px,90vw)}.statistik div{display:flex;justify-content:space-between;gap:12px;background:#ffffff14;border-radius:10px;padding:8px 12px;text-align:right}
#sieg.feiern h1{animation:einflug .6s ease-out}
.combo{margin:8px 0;text-align:left}.combobilder{display:flex;gap:8px}.combo figure{margin:0;width:76px}.combo figure i,.naechste i{display:block;aspect-ratio:63/88;border-radius:5px;background:#333 center/cover}.combo figcaption{font-size:11px;line-height:1.2}.combo .da i{outline:2px solid #30d158}.combo .da figcaption{color:#30d158}.combo .fehlt i{opacity:.45}.combo p{margin:2px 0;font-size:13px}.naechste{display:flex;gap:10px;align-items:center;margin:4px 0;text-align:left}.naechste i{width:56px;flex:none}`}));
})();
