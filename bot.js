/* Roboter-Gegner: eigene Mitspieler in unsichtbaren Fenstern auf dem Gerät, das den Raum eröffnet hat. */
(()=>{
const lies=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const schreib=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const STUFEN={klug:'Normal',experte:'Experte'};
const WESEN={'':'ausgeglichen',wild:'angriffslustig',vorsicht:'vorsichtig',rache:'rachsüchtig'};
WESEN['']='';
/* Kämpfe mit jemandem, der nicht mehr am Tisch sitzt, verfallen */
const altZeigen=render;
render=function(){
  if(S&&S.code&&players.length){const da=pid=>players.some(p=>p.pid===pid);
    if(S.angriff&&!da(S.angriff.ziel))S.angriff=null;
    if(S.verteidigung&&!da(S.verteidigung.von)){S.verteidigung=null;close()}}
  altZeigen();
};
if(window.BOT){direktLeitung();return gehirn()}
window.deckHolen=()=>[...decks.values()];
window.botListe=()=>liste();window.botWeg=n=>weg(n);
window.arenaBots=l=>l.forEach(([deck,stufe])=>hinzu(deck,stufe));
window.arenaSoll=()=>S?.zuschauer?liste().length:0;

/* ---------- Leitung zum Gastgeber ohne Netz ----------
   Der Roboter läuft auf demselben Gerät. Über WebRTC findet sich ein Gerät im Mobilfunk oft selbst nicht,
   deshalb bekommt das Roboter-Fenster statt PeerJS eine direkte Leitung in das Gastgeber-Fenster. */
function direktLeitung(){
  const seite=win=>({win,open:true,h:{},
    on(art,f){(this.h[art]||=[]).push(f)},
    send(m){const text=JSON.stringify(m),o=this.gegen;o.win.setTimeout(()=>{if(o.open)o.h.data?.forEach(f=>f(o.win.JSON.parse(text)))},0)},
    close(){if(!this.open)return;for(const s of [this,this.gegen]){s.open=false;s.win.setTimeout(()=>s.h.close?.forEach(f=>f()),0)}}});
  window.Peer=class{
    constructor(){this.h={};setTimeout(()=>this.h.open?.(),0)}
    on(art,f){this.h[art]=f}
    connect(){const hier=seite(window),dort=seite(window.parent);hier.gegen=dort;dort.gegen=hier;this.leitung=hier;
      window.parent.welcome(dort);setTimeout(()=>hier.h.open?.forEach(f=>f()),0);return hier}
    reconnect(){}
    destroy(){this.destroyed=true;this.leitung?.close()}
  };
}

/* ---------- beim Gastgeber: Roboter hinzufügen und entfernen ---------- */
const fenster=new Map();
const liste=()=>{const l=lies('mtg-bots',{});return S&&l.code===S.code?l.bots:[]};
const merken=bots=>schreib('mtg-bots',{code:S.code,bots});
function starten(b){
  if(fenster.has(b.name))return;
  const f=el('iframe',{title:b.name,tabIndex:-1,src:location.pathname+'?'+new URLSearchParams({bot:b.name,stufe:b.stufe,code:S.code,deck:b.deck,wesen:b.wesen||''})});
  f.setAttribute('aria-hidden','true');f.style.cssText='position:fixed;left:-10000px;top:0;width:1200px;height:800px;border:0;opacity:0;pointer-events:none';
  document.body.append(f);fenster.set(b.name,f);
}
function hinzu(deck,stufe){
  const bots=liste();if(players.length>=MAX||bots.length>=5)return;
  let n=1;while(bots.some(b=>b.name.startsWith(`🤖 Robo ${n} `))||players.some(p=>p.name.startsWith(`🤖 Robo ${n} `)))n++;
  const wesen=localStorage.getItem('mtg-wesen')||'',b={name:`🤖 Robo ${n} (${STUFEN[stufe]}${WESEN[wesen]?', '+WESEN[wesen]:''})`,stufe,deck,wesen};
  merken([...bots,b]);starten(b);
}
function weg(name){
  const f=fenster.get(name);
  try{f?.contentWindow.eval('botAus()')}catch(e){}
  fenster.delete(name);merken(liste().filter(b=>b.name!==name));f?.remove();
  // der Gastgeber räumt den Platz selbst, auch wenn sich das Fenster nicht mehr abmeldet
  const p=players.find(q=>q.name===name&&q.pid!==S.pid);if(!p)return;
  const T=tisch(),dran=T.aktiv===p.pid,neu=dran?nach(p.pid):'';
  const c=conns.get(p.pid);conns.delete(p.pid);try{c?.conn.close()}catch(e){}
  delete others[p.pid];players=players.filter(q=>q.pid!==p.pid);send({t:'weg',pid:p.pid});
  if(S.verteidigung?.von===p.pid)S.verteidigung=null;
  if(S.angriff?.ziel===p.pid)S.angriff=null;
  T.stapel=T.stapel.filter(x=>x.von!==p.pid);T.passt=0;
  if(dran){T.stapel=[];T.aktiv=neu;T.prio='';rundruf({t:'neuerzug',aktiv:neu})}
  else if(T.stapel.length&&T.prio===p.pid)T.prio=T.aktiv;
  roster();verteilen();
}
function roboterFenster(wahl){
  if(!S?.isHost)return show(el('div',{textContent:'Roboter kann nur hinzufügen, wer den Raum eröffnet hat.'}));
  const bots=liste(),voll=players.length>=MAX||bots.length>=5;
  const deck=el('select',{id:'botdeck'},...[...decks.values()].filter(d=>!window.passtFormat||passtFormat(d)).map(d=>el('option',{value:d.id,textContent:d.json.name})));deck.value=wahl&&decks.has(wahl)?wahl:S.deck;
  const dazu=(stufe,text)=>el('button',{id:'bot-'+stufe,className:'main',disabled:voll,textContent:text,onclick:()=>{hinzu(deck.value,stufe);roboterFenster(deck.value)}});
  show(el('b',{textContent:'🤖 Roboter-Gegner'}),
    ...bots.map(b=>el('div',{className:'botzeile'},el('span',{textContent:`${b.name} · ${decks.get(b.deck)?.json.name||'Deck fehlt'}`}),el('button',{textContent:'Entfernen',onclick:()=>{weg(b.name);roboterFenster(deck.value)}}))),
    el('label',{},'Deck für den nächsten Roboter: ',deck),
    el('select',{id:'botwesen',onchange:e=>localStorage.setItem('mtg-wesen',e.target.value)},...Object.entries(WESEN).map(([v,t])=>el('option',{value:v,textContent:'Art: '+(t||'ausgeglichen'),selected:(localStorage.getItem('mtg-wesen')||'')===v}))),
    el('div',{className:'botknoepfe'},dazu('klug','+ Normal'),dazu('experte','+ Experte')),
    el('div',{className:'klein',textContent:voll?'Der Raum ist voll.':'Ein Roboter braucht ein paar Sekunden, bis er am Tisch sitzt. Dieses Gerät muss das Spiel offen lassen.'}));
}
document.head.append(el('style',{textContent:`.botzeile{display:flex;gap:10px;align-items:center;justify-content:space-between}.botknoepfe{display:flex;gap:8px}.botknoepfe button{flex:1;min-height:44px}
#botdeck{min-height:40px;max-width:100%}@media (max-width:1800px){#bar:not(.offen) #robo{font-size:0;min-width:44px}#bar:not(.offen) #robo::before{content:"🤖";font-size:20px}}`}));
const knopf=el('button',{id:'robo',textContent:'🤖 Roboter',onclick:()=>roboterFenster()});$('verlauf').after(knopf);
const altRender=render;
render=function(){
  altRender();
  knopf.style.display=S?.isHost?'':'none';
  const k=document.querySelector('#start .startklein');
  if(k&&S?.isHost&&!$('robostart'))k.prepend(el('button',{id:'robostart',textContent:'🤖 Roboter hinzufügen',onclick:()=>roboterFenster()}));
};
const altEnter=enter;
enter=function(){altEnter();if(S.isHost)liste().forEach(starten)};
const altLeave=leave;
leave=function(...a){if(S?.isHost){liste().forEach(b=>{try{fenster.get(b.name)?.contentWindow.eval('botAus()')}catch(e){}fenster.get(b.name)?.remove()});fenster.clear();schreib('mtg-bots',{})}return altLeave(...a)};

/* ---------- im Roboter-Fenster: entscheiden und handeln ---------- */
function gehirn(){
  const voraus=BOT.stufe==='experte',klug=true,TAKT=window.parent.BOT_TAKT||(klug?900:1100);
  window.botAus=()=>{clearTimeout(uhr);if(!S)return;tx(host,{t:'tschuess'});for(const k of Object.keys(localStorage))if(k.startsWith('bot:'+BOT.code+':'+BOT.name+':'))Storage.prototype.removeItem.call(localStorage,k.slice(('bot:'+BOT.code+':'+BOT.name+':').length));S=null};
  let zug='',racheAn='',versucht=new Set(),angegriffen=false,warte=0,fensterAlt='',gleich=0,prioAlt='',dran=false;
  const zahl=a=>a[Math.random()*a.length|0];
  const txt=c=>{try{return data(c)?texte(c):''}catch(e){return''}};
  const typ=c=>data(c)?typeOf(c):'';
  const land=c=>/\bLand\b/.test(typ(c));
  const wert=c=>data(c)?.cmc??0;
  const lebt=pid=>(others[pid]?.life??0)>0;
  const feinde=()=>players.filter(p=>p.pid!==S.pid&&p.online&&lebt(p.pid)&&!window.istRaus?.(p.pid));
  const kraft=(c,pid)=>{try{return werte(c,pid)}catch(e){return{p:0,t:0,kw:new Set()}}};
  const kreaturen=(pid)=>(pid===S.pid?Z().field:others[pid]?.field||[]).filter(c=>!c.down&&istKreatur(c));
  const gegenzauberText=c=>/counter target/i.test(txt(c));
  const entfernung=c=>/(destroy|exile) target [^.]*(creature|permanent|artifact|enchantment)|deals? \w+ damage to (any target|target creature)/i.test(txt(c))&&/Instant|Sorcery/.test(typ(c));
  const feger=c=>/(destroy|exile) all [^.]*creatures|damage to each creature/i.test(txt(c))&&/Instant|Sorcery/.test(typ(c));
  const rampe=c=>(/Artifact|Creature/.test(typ(c))&&/\{T\}[^.]*: Add/i.test(txt(c))&&wert(c)<=3)||/search your library for [^.]*land/i.test(txt(c));
  let X=null;
  const braucht=c=>{
    const eigen=X?.braucht(c);if(eigen!=null)return eigen;
    if(gegenzauberText(c))return false;                       // nur als Antwort
    if(entfernung(c))return feinde().some(p=>kreaturen(p.pid).some(k=>!klug||kraft(k,p.pid).p>=2));
    if(feger(c)){const sie=Math.max(0,...feinde().map(p=>kreaturen(p.pid).length));return klug?sie>=kreaturen(S.pid).length+2:sie>0}
    if(/Aura|Equipment/.test(typ(c))&&/Aura/.test(typ(c)))return /can't|gets -|loses all/i.test(txt(c))?feinde().some(p=>kreaturen(p.pid).length):kreaturen(S.pid).length>0;
    if(/Instant/.test(typ(c))&&/target creature( you control)? gets \+|creatures you control (get|gain)/i.test(txt(c)))return kreaturen(S.pid).length>(klug?2:0);
    return true;
  };
  const bezahlbar=(c,von)=>{try{return reicht(costOf(c,von))}catch(e){return false}};
  X=window.experte({kreaturen,kraft,feinde,typ,txt,wert,land,rampe,bezahlbar});
  function wirkbar(){
    return [...Z().hand.map(c=>[c,'hand']),...Z().cz.map(c=>[c,'cz'])].filter(([c,von])=>data(c)&&!land(c)&&!versucht.has(c.id)&&braucht(c)&&bezahlbar(c,von));
  }
  function spielen(){
    const z=Z();
    if(!S.land){
      const l=z.hand.filter(c=>land(c)&&!versucht.has(c.id));
      if(l.length){
        let c=l[0];
        if(klug){const habe=new Set(sources().flatMap(u=>u.colors));
          c=[...l].sort((a,b)=>(yields(b)?.filter?.(x=>!habe.has(x)).length||0)-(yields(a)?.filter?.(x=>!habe.has(x)).length||0))[0]}
        versucht.add(c.id);play(c,'hand');return true;
      }
    }
    const k=wirkbar().filter(([c])=>!X?.zurueckhalten(c));
    if(!k.length)return !!X?.faehigkeit(versucht);
    const rang=([c,von])=>(rampe(c)&&sources().length<6?100:0)+(von==='cz'?50:0)+(/Creature/.test(typ(c))?20:0)+wert(c);
    if(voraus){ // erst planen, welche Karten zusammen das Mana am besten nutzen
      const plan=VORAUS.mana(k.map(([c,von])=>({kosten:wert(c)+(von==='cz'?2*(c.tax||0):0),nutzen:X.wichtig(c)*0.5+wert(c)*12})),sources().length).map(i=>k[i]);
      if(plan.length){const [c,von]=plan.sort((a,b)=>X.wichtig(b[0])-X.wichtig(a[0]))[0];versucht.add(c.id);play(c,von);return true}
    }
    const [c,von]=X?k.sort((a,b)=>X.wichtig(b[0])-X.wichtig(a[0]))[0]:klug?k.sort((a,b)=>rang(b)-rang(a))[0]:zahl(k);
    versucht.add(c.id);play(c,von);return true;
  }
  const sim=(c,pid)=>{const w=kraft(c,pid),t=txt(c);return{id:c.id,c,p:w.p,t:w.t,kw:w.kw,wert:w.p+w.t+w.kw.size+X.wichtig(c)/12,nichtBlockbar:/can't be blocked(?! by)/i.test(t)}};
  /* Commander: angegriffen wird vor allem, wer am Tisch gerade am stärksten ist. Liegen die Vorderen nah
     beieinander, trifft es das Deck, das diesem Roboter am ehesten gefährlich wird. */
  const amTisch=()=>window.deckModus?.(decks.get(S.deck))!=='standard'&&feinde().length>1;
  function macht(p){
    const o=others[p.pid];let w=(o.hand||0)*.7+(o.life||0)/10;
    for(const c of o.field||[]){
      if(c.down){w+=1.5;continue}
      if(istKreatur(c)){const k=kraft(c,p.pid);w+=Math.max(0,k.p)+Math.max(0,k.t)*.3+(k.kw.has('Flying')||k.kw.has('Trample')||k.kw.has('Double strike')?1.5:0)}
      else if(land(c))w+=.8;
      else w+=1+wert(c)*.7;
    }
    return w;
  }
  function gefaehrlich(p){
    const karten=d=>(decks.get(d)?.json.karten||[]).map(x=>[decks.get(d).byK.get(x.k)?.info||{},x.n]);
    const flug=i=>/\b(Flying|Reach)\b/.test((i.keywords||[]).join(' '));
    const meine=karten(S.deck),luft=meine.filter(([i])=>flug(i)).reduce((s,[,n])=>s+n,0);
    let w=p.pid===racheAn?6:0; // hat diesen Roboter zuletzt angegriffen
    for(const [i,n] of karten(p.deck)){
      const t=i.oracle_text||i.card_faces?.map(f=>f.oracle_text).join(' ')||'';
      if(/(destroy|exile) all [^.]*creatures|damage to each creature/i.test(t))w+=3*n;
      else if(/(destroy|exile) target [^.]*(creature|permanent)|damage to (any target|target creature)/i.test(t))w+=n;
      if(/counter target/i.test(t))w+=n;
      if(luft<8&&/\bFlying\b/.test((i.keywords||[]).join(' ')))w+=.6*n;
    }
    return w;
  }
  /* ---------- Politik: reden, Waffenstillstände anbieten und einhalten ---------- */
  const pakte=new Map(),angeboten=new Map();let absprache='',meineRunde=0,geredet=0,letzteAntwort=0;
  const runde=()=>tisch().zug||1;
  const dauer=()=>runde()+feinde().length+1;
  const schont=pid=>amTisch()&&((pakte.get(pid)||0)>runde()||angeboten.get(pid)===meineRunde);
  const nameVonPid=pid=>(players.find(p=>p.pid===pid)?.name||'jemand').replace(/ \((Normal|Experte)[^)]*\)/,'');
  const sag=text=>{const x={t:'extra',von:S.pid,a:'chat',text};send(x)};
  const deal=(art,an)=>send({t:'extra',von:S.pid,a:'deal',art,an,bis:dauer()});
  const stark=()=>feinde().map(p=>({p,m:macht(p)})).sort((a,b)=>b.m-a.m);
  function annehmen(von){
    if(!amTisch())return[false,'Kein Deal. Gleich sind wir nur noch zu zweit.'];
    if((pakte.get(von)||0)>runde())return[true,'Unsere Abmachung steht noch.'];
    const l=stark(),x=l.find(x=>x.p.pid===von);if(!x)return[false,'Nein.'];
    const knapp=S.life<=12,dritter=l.find(y=>y.p.pid!==von);
    if(l[0]===x&&x.m>(dritter?.m||0)+Math.max(3,x.m*.15)&&!knapp)return[false,zahl(['Nein. Du bist gerade die größte Gefahr am Tisch.','Mit dem Stärksten paktiere ich nicht.','Netter Versuch. Du liegst vorn.'])];
    if(p_rache(von))return[false,'Erst angreifen und dann verhandeln? Nein.'];
    pakte.set(von,dauer());
    return[true,zahl(['Abgemacht: eine Runde keine Angriffe zwischen uns.','Einverstanden. Eine Runde Ruhe.'])+(dritter?` ${nameVonPid(l.find(y=>y.p.pid!==von).p.pid)} ist mir wichtiger.`:'')];
  }
  let gebrochen='';
  const p_rache=pid=>pid===gebrochen||(BOT.wesen==='rache'&&pid===racheAn);
  function antworte(von){
    setTimeout(()=>{if(!S?.code||S.life<=0||S.raus)return;const [ja,text]=annehmen(von);
      sag(`${nameVonPid(von)}: ${text}`);deal(ja?'ja':'nein',von);if(ja)angeboten.delete(von)},1200+Math.random()*1500);
  }
  function politik(){
    meineRunde++;
    if(!amTisch()||meineRunde<2||meineRunde-geredet<3||Math.random()<.3)return; // nicht dauernd reden
    const l=stark();if(l.length<2)return;
    const chef=l[0],partner=l.slice(1).find(x=>(pakte.get(x.p.pid)||0)<=runde()&&x.p.pid!==gebrochen);
    const klar=chef.m>l[1].m+Math.max(3,chef.m*.15);
    if(partner&&(klar||S.life<=15)){
      geredet=meineRunde;angeboten.set(partner.p.pid,meineRunde);
      sag(`${nameVonPid(partner.p.pid)}, Waffenstillstand für eine Runde? ${klar?nameVonPid(chef.p.pid)+' wird zu stark.':'Ich brauche kurz Luft.'}`);
      deal('angebot',partner.p.pid);
    }else if(klar&&Math.random()<.6){
      geredet=meineRunde;
      sag(zahl([`Schaut euch mal das Brett von ${nameVonPid(chef.p.pid)} an. Wir sollten da draufgehen.`,`${nameVonPid(chef.p.pid)} liegt vorn. Wer greift mit mir an?`,`Wenn wir ${nameVonPid(chef.p.pid)} jetzt lassen, ist es vorbei.`]));
    }
  }
  /* Was am Tisch gesagt und angeboten wird */
  const altPolitik=window.onExtra;
  window.onExtra=function(m){
    const von=str(m.von,12);
    if(m.a==='deal'){
      if(!S||str(m.an,12)!==S.pid)return;
      if(m.art==='angebot'){letzteAntwort=Date.now();antworte(von)}
      else if(m.art==='ja'&&angeboten.has(von)){pakte.set(von,dauer());angeboten.delete(von)}
      return;
    }
    if(m.a==='chat'&&S&&von!==S.pid){
      const t=str(m.text,200).toLowerCase(),ich=(S.name.match(/robo \d+/i)?.[0]||S.name).toLowerCase();
      const roboter=/^🤖/.test(players.find(p=>p.pid===von)?.name||'');
      if(!roboter&&Date.now()-letzteAntwort>4000){
        if(t.includes(ich)&&/deal|waffenstillstand|frieden|pakt|nicht an/.test(t)){letzteAntwort=Date.now();antworte(von)}
        else if(/greif|angriff|alle auf|auf ihn|auf sie/.test(t)&&amTisch()){
          const wen=feinde().find(p=>p.pid!==von&&t.includes(nameVonPid(p.pid).replace('🤖 ','').toLowerCase()));
          if(wen){letzteAntwort=Date.now();const vorn=stark().slice(0,2).some(x=>x.p===wen)&&!schont(wen.pid);
            if(vorn)absprache=wen.pid;
            setTimeout(()=>sag(vorn?`Bin dabei, ${nameVonPid(wen.pid)} hat es verdient.`:`Nein, ${nameVonPid(wen.pid)} ist gerade nicht mein Problem.`),900+Math.random()*2000)}
        }
      }
      return;
    }
    return altPolitik?.apply(this,arguments);
  };
  /* Wer die Abmachung bricht, merkt sich der Roboter */
  setInterval(()=>{const v=S?.verteidigung;if(v?.von&&(pakte.get(v.von)||0)>runde()){pakte.delete(v.von);gebrochen=v.von;sag(`${nameVonPid(v.von)}, das war gegen die Abmachung!`)}},600);

  /* Gegner in der Reihenfolge, in der dieser Roboter sie angreifen will */
  function zielfolge(){
    let l=feinde().map(p=>({p,m:macht(p)})).sort((a,b)=>b.m-a.m);
    const frei=l.filter(x=>!schont(x.p.pid));if(frei.length)l=frei;
    const nah=l.filter(x=>l[0].m-x.m<=Math.max(3,l[0].m*.15));
    // jemand aus der Runde hat zum gemeinsamen Angriff aufgerufen
    if(absprache&&nah.length<2){const x=l.find(x=>x.p.pid===absprache);if(x)return [x.p,...l.filter(y=>y!==x).map(y=>y.p)]}
    if(nah.length>1)nah.forEach(x=>x.g=gefaehrlich(x.p)),nah.sort((a,b)=>b.g-a.g||b.m-a.m);
    return [...nah,...l.slice(nah.length)].map(x=>x.p);
  }
  function angriffVoraus(darf){
    const meine=kreaturen(S.pid).map(c=>sim(c,S.pid));
    const offen=feinde().filter(p=>!schont(p.pid));
    const gegner=(offen.length?offen:feinde()).map(p=>({pid:p.pid,kreaturen:kreaturen(p.pid).map(c=>sim(c,p.pid))}));
    const a=meine.filter(x=>darf.includes(x.c));
    let best=null;const plaene=new Map();
    for(const g of gegner){
      const r=VORAUS.angriff(a,{blocker:g.kreaturen.filter(x=>!x.c.tapped),leben:others[g.pid].life,meine,meinLeben:S.life,gegner});
      const nichts=VORAUS.bewerte([],{blocker:[],leben:others[g.pid].life,meine,meinLeben:S.life,gegner});
      const s=r.s-nichts+Math.max(0,X.drohung(g.pid))/200+(BOT.wesen==='rache'&&g.pid===racheAn?1000:0);
      if(BOT.wesen==='vorsicht')r.wahl=r.wahl.slice(0,Math.ceil(a.length/2));
      if(r.wahl.length&&r.s>nichts){const plan={s,ziel:g.pid,wahl:r.wahl.map(x=>x.c)};plaene.set(g.pid,plan);if(!best||s>best.s)best=plan}
    }
    if(amTisch()){
      const tod=p=>{const b=kreaturen(p.pid).filter(c=>!c.tapped).length;return darf.map(c=>kraft(c,S.pid).p).sort((x,y)=>y-x).slice(b).reduce((s,v)=>s+v,0)>=others[p.pid].life};
      const folge=zielfolge(),erst=folge.find(p=>plaene.has(p.pid)&&tod(p))||(BOT.wesen==='rache'&&folge.find(p=>p.pid===racheAn&&plaene.has(p.pid)))||folge.find(p=>plaene.has(p.pid));
      if(erst)best=plaene.get(erst.pid);
    }
    const muss=darf.filter(c=>window.mussAngreifen?.(c));
    const haupt=amTisch()?zielfolge()[0].pid:gegner[0].pid;
    if(!best&&BOT.wesen==='wild'&&a.length)best={ziel:haupt,wahl:a.map(x=>x.c)};
    if(!best&&muss.length)best={ziel:haupt,wahl:[]};
    if(!best)return false;
    muss.forEach(c=>{if(!best.wahl.includes(c))best.wahl.push(c)});
    angreifen(best.ziel,best.wahl);return true;
  }
  function blockenVoraus(v){
    const a=v.angreifer.map(x=>({id:x.id,p:x.p,t:x.t,kw:new Set(x.kw),minP:x.minP,wert:x.p+x.t+x.kw.length+2,
      nichtBlockbar:['Intimidate','Fear','Shadow'].some(k=>x.kw.includes(k))||!!x.berg}));
    const plan=VORAUS.bloecke(a,kreaturen(S.pid).filter(c=>!c.tapped).map(c=>sim(c,S.pid)),S.life);
    for(const [x,bl] of plan)for(const b of bl)v.block[b.id]=x.id;
  }
  function angriff(){
    angegriffen=true;politik();
    const darf=kreaturen(S.pid).filter(c=>{const w=kraft(c,S.pid);return !c.tapped&&!w.kw.has('Defender')&&(!c.neu||w.kw.has('Haste'))&&w.p>0});
    const ziele=feinde();if(!darf.length||!ziele.length)return false;
    if(voraus)return angriffVoraus(darf);
    const blocker=p=>kreaturen(p.pid).filter(c=>!c.tapped).map(c=>kraft(c,p.pid));
    const schaden=darf.reduce((s,c)=>s+kraft(c,S.pid).p,0);
    let ziel,wahl;
    const toedlich=ziele.find(p=>{const b=blocker(p).length,st=darf.map(c=>kraft(c,S.pid).p).sort((x,y)=>y-x);return st.slice(b).reduce((s,v)=>s+v,0)>=others[p.pid].life});
    if(toedlich){ziel=toedlich;wahl=darf}
    else{
      const staerke=p=>blocker(p).reduce((s,w)=>s+w.p+w.t,0)+others[p.pid].life/2;
      ziel=X?[...ziele].sort((a,b)=>X.drohung(b.pid)-X.drohung(a.pid))[0]:klug?[...ziele].sort((a,b)=>staerke(a)-staerke(b))[0]:zahl(ziele);
      const lohnt=z=>{const b=blocker(z);return darf.filter(c=>{const w=kraft(c,S.pid),flieg=w.kw.has('Flying');
        const gegen=b.filter(x=>!flieg||x.kw.has('Flying')||x.kw.has('Reach'));
        const verliert=gegen.some(x=>x.p>=w.t&&(x.t>w.p||!klug));
        return BOT.wesen==='wild'||!verliert||darf.length>b.length*2+1})};
      // am Tisch: der Stärkste zuerst; lohnt sich dort kein Angriff, der Nächste
      if(amTisch()){const f=zielfolge();ziel=f.find(p=>lohnt(p).length)||f[0]}
      if(BOT.wesen==='rache')ziel=ziele.find(p=>p.pid===racheAn)||ziel;
      wahl=lohnt(ziel);
      if(BOT.wesen==='vorsicht')wahl=wahl.slice(0,Math.ceil(darf.length/2));
      if(klug){ // Verteidiger zurückhalten, wenn man selbst knapp wird
        const drohung=Math.max(0,...ziele.map(p=>kreaturen(p.pid).reduce((s,c)=>s+kraft(c,p.pid).p,0)));
        if(drohung>=S.life)wahl=wahl.sort((a,b)=>kraft(b,S.pid).p-kraft(a,S.pid).p).slice(0,Math.ceil(wahl.length/2));
      }
    }
    darf.filter(c=>window.mussAngreifen?.(c)&&!wahl.includes(c)).forEach(c=>wahl.push(c));
    if(!wahl.length)return false;
    angreifen(ziel.pid,wahl);return true;
  }
  function blocken(){
    const v=S.verteidigung;v.block={};racheAn=v.von||racheAn;
    if(voraus){blockenVoraus(v);return blockenFertig()}
    const frei=kreaturen(S.pid).filter(c=>!c.tapped).map(c=>({c,w:kraft(c,S.pid)})).sort((a,b)=>a.w.p+a.w.t-b.w.p-b.w.t);
    const angr=[...v.angreifer].sort((a,b)=>b.p-a.p);
    let offen=angr.reduce((s,a)=>s+a.p,0);
    for(const a of angr){
      const kann=frei.filter(x=>!v.block[x.c.id]&&(!a.kw.includes('Flying')||x.w.kw.has('Flying')||x.w.kw.has('Reach'))&&!a.kw.includes('Menace')&&!(a.minP>x.w.p)&&!(a.kw.includes('Intimidate')||a.kw.includes('Fear')||a.kw.includes('Shadow')||a.berg));
      const gut=kann.find(x=>x.w.t>a.p&&x.w.p>=a.t)||kann.find(x=>x.w.t>a.p);
      const tausch=kann.find(x=>x.w.p>=a.t);
      const not=offen>=S.life;
      const x=gut||(klug&&tausch&&(a.p>=3||not)?tausch:null)||(not?kann[0]:null);
      if(x){v.block[x.c.id]=a.id;offen-=a.p}
    }
    blockenFertig();
  }
  function blockenFertig(){
    const v=S.verteidigung;
    abwehr();
    const k=document.getElementById('verrechnen');
    if(k&&k.disabled){v.block={};abwehr()}
    document.getElementById('verrechnen')?.click();
  }
  /* Auswahlfenster beantworten */
  function fensterAntworten(){
    const box=$('box'),stand=box.textContent;
    gleich=stand===fensterAlt?gleich+1:0;fensterAlt=stand;
    if(gleich>4){gleich=0;return close()}
    const titel=box.querySelector('b')?.textContent||'';
    const quelle=box.querySelector('.quelltext')?.textContent||'';
    const ok=document.getElementById('wahlok');
    if(ok){
      const k=[...box.querySelectorAll('.grid .pick .card')];
      const schlecht=/abwerfen|unter die Bibliothek|opfer|Abwurf/i.test(titel);
      const min=+(box.querySelector('.auftrag')?.textContent.match(/genau (\d+)|mindestens (\d+)/)?.slice(1).find(x=>x)||(ok.disabled?1:0));
      const max=+(box.querySelector('.auftrag')?.textContent.match(/genau (\d+)|bis zu (\d+)|höchstens (\d+)/)?.slice(1).find(x=>x)||1);
      let n=schlecht?min:Math.max(min,Math.min(max,k.length));
      // die hinteren zuerst: beim Abwerfen sind das meist die zuletzt gezogenen
      for(const c of (X?X.sortiere(k,schlecht):schlecht?[...k].reverse():k)){if(n<=0)break;c.click();n--}
      if(!ok.disabled)return ok.click();
      for(const c of k){c.click();if(!ok.disabled)return ok.click()}
      return close();
    }
    if(/geht gerade nicht|Nicht genug Mana|schon ein Land|ausgeschieden|fehlt|es braucht|Du hast nur|Keine /i.test(titel))return close();
    const schaedlich=/Schaden|zerst|ins Exil|neutralis|opfer|-\d|verschwinden/i.test(titel)||/can't|destroy|damage|-\d/i.test(quelle);
    const ich=[...box.querySelectorAll('button')].filter(b=>!b.closest('.quellfeld')&&!/^(Schließen|Abbrechen|Trotzdem|Entfernen|Zurück)/.test(b.textContent)&&!b.disabled);
    const karten=[...box.querySelectorAll('.grid .card')].filter(c=>!c.closest('.quellfeld')&&c.onclick);
    if(karten.length){
      const meine=c=>{let g=c.closest('.grid');while(g&&g.previousElementSibling&&g.previousElementSibling.tagName!=='B')g=g.previousElementSibling;return /^Meine/.test(g?.previousElementSibling?.textContent||'')};
      const passend=karten.filter(c=>meine(c)!==schaedlich);
      return ((X&&schaedlich&&X.ziel(passend))||passend[0]||karten[0]).click();
    }
    if(ich.length){
      const selbst=ich.find(b=>/^(Ich selbst|Meine)$/.test(b.textContent)),gegner=ich.filter(b=>feinde().some(p=>b.textContent.startsWith(p.name)));
      if(gegner.length)return (schaedlich||!selbst?zahl(gegner):selbst).click();
      if(/^\d+$/.test(ich[0].textContent))return ich.at(-1).click();
      return ich[0].click();
    }
    close();
  }
  function antworten(top){
    const r=X?.antwort(top,versucht);if(r){versucht.add(r.id);play(r,'hand');return}
    if(klug&&top.von!==S.pid&&top.art==='zauber'){
      const c=Z().hand.find(c=>data(c)&&!versucht.has(c.id)&&spontan(c)&&bezahlbar(c,'hand')&&(gegenzauberText(c)&&(data(top.card)?.cmc??0)>=3));
      if(c){versucht.add(c.id);play(c,'hand');return}
    }
    passen(top.id);
  }
  function tick(){
    if(!S||!S.code||!connected||window.warteOffen?.())return;
    window.autoTappen=true;S.halten=false;
    document.getElementById('gelesen')?.click();
    const frage=document.querySelector('#frage');
    if(frage&&frage.style.display!=='none'){const b=[...frage.querySelectorAll('button')].find(b=>/Ja|Erlauben|Zustimmen|OK/i.test(b.textContent));b?.click()}
    const offen=getComputedStyle($('modal')).display!=='none';
    if(S.tauschen)return render();
    if(S.start){
      if(offen)return fensterAntworten();
      const soll=window.parent.arenaSoll?.()||0;if(players.filter(p=>!p.name.startsWith('👀')).length<soll)return;
      if(!S.bereit&&Z().hand.length){const l=Z().hand.filter(land).length;(X?!X.behalten():(S.mulls||0)<2&&(l<2||l>5))?startMulligan():handHalten()}
      return;
    }
    if(S.verteidigung){if(warte++<1)return;warte=0;return blocken()}
    if(offen)return fensterAntworten();
    fensterAlt='';gleich=0;
    const T=tisch(),top=T.stapel.at(-1);
    if(T.aktiv!==zug){zug=T.aktiv;versucht=new Set();angegriffen=false;warte=0}
    if(top){
      if(T.prio!==S.pid){prioAlt='';return}
      if(prioAlt!==top.id){prioAlt=top.id;return}
      return antworten(top);
    }
    if(T.aktiv!==S.pid)return;
    if(S.angriff){if(!players.some(p=>p.pid===S.angriff.ziel&&p.online))S.angriff=null;return}
    if(S.raus)return;
    if(S.zieht){$('untap').click();$('draw').click();return}
    if(spielen())return;
    if(!angegriffen&&angriff())return;
    $('ende').click();
  }
  let uhr=0;
  (async()=>{
    while(!window.READY||!window.parent.deckHolen)await new Promise(r=>setTimeout(r,100));
    for(const rec of window.parent.deckHolen())if(!decks.has(rec.id))addDeck({id:rec.id,json:rec.json,blobs:rec.blobs});
    deckList(BOT.deck);$('name').value=BOT.name;$('code').value=BOT.code;
    begin(false);
    const lauf=()=>{uhr=setTimeout(()=>{if(!S)return;try{if(!window.parent.BOT_PAUSE)tick()}catch(e){console.error('Roboter',e);(window.parent.BOT_FEHLER||=[]).push(BOT.name+': '+e.message);try{close()}catch(x){}}lauf()},window.parent.BOT_TAKT||TAKT)};lauf();
  })();
}
})();
