'use strict';
/* Kampf: Angreifen, Blocken, Schaden nach Regelwerk. Jedes Gerät ändert nur die eigenen Karten. */
const KW={'Flying':'Flugfähigkeit','Reach':'Reichweite','Menace':'Bedrohlich','Trample':'Trampelschaden','First strike':'Erstschlag','Double strike':'Doppelschlag',
  'Deathtouch':'Todesberührung','Lifelink':'Lebensverknüpfung','Indestructible':'Unzerstörbar','Vigilance':'Wachsamkeit','Haste':'Eile','Defender':'Verteidiger','Hexproof':'Fluchsicher','Intimidate':'Einschüchtern','Infect':'Infizieren','Protection':'Schutz vor Farben','Forestwalk':'Waldtarnung'};
const FARBE={White:'W',Blue:'U',Black:'B',Red:'R',Green:'G'};

/* ---------- Werte einer Kreatur samt Boni der Karten auf dem Feld ---------- */
const felder=()=>[{pid:S.pid,f:Z().field},...Object.values(others).map(s=>({pid:s.pid,f:s.field}))];
const texte=c=>c.down||c.zeuge||c.wahl==='__wald'?'':c.kopie?(decks.get(c.deck)?.byK.get(c.k)?.info?.oracle_text||''):(face(c)?.oracle_text||data(c)?.oracle_text||'');
function typZeile(c){return c.down?'Creature':typeOf(c)||(c.token?'Token Creature':'')}
/* Purphoros ist erst ab Hingabe 5 eine Kreatur; eine angelegte Echsenklinge ist keine */
function istKreatur(c){
  if(c.down)return true;
  if(c.an&&/Reconfigure/.test(texte(c)))return false;
  if(/devotion to red is less than five/.test(texte(c))){
    const feld=felder().find(x=>x.f.some(o=>o.id===c.id))?.f||[];
    if(feld.reduce((s,o)=>s+(o.down?0:((face(o)?.mana_cost||'').match(/R/g)||[]).length),0)<5)return false;
  }
  return/Creature/.test(typZeile(c))||(c.token&&!data(c));
}
function grundwerte(c){
  if(c.down)return{p:2,t:2,kw:new Set(),typen:[],farben:[]};
  const k=decks.get(c.deck)?.byK.get(c.k),i=k?.info||{},f=(i.card_faces?.[c.seite||0])||i,m=/(\d+)\/(\d+)/.exec(c.name||'');
  const zahl=(v,w)=>/^\d+$/.test(v)?+v:w;
  const typen=((f.type_line||'').split('—')[1]||(c.token?(c.name||'').replace(/\s*\d+\/\d+/,''):'')).trim().split(/\s+/).filter(Boolean);
  if(c.wahl&&/This creature is the chosen type/.test(f.oracle_text||''))typen.push(c.wahl);
  const schutz=[...(f.oracle_text||'').matchAll(/(?:^|\n)Protection from (white|blue|black|red|green)/g)].map(x=>FARBE[x[1][0].toUpperCase()+x[1].slice(1)]);
  return{p:zahl(f.power,m?+m[1]:0),t:zahl(f.toughness,m?+m[2]:(c.token?1:0)),kw:new Set((i.keywords||[]).filter(x=>KW[x])),typen,farben:f.colors||i.colors||[],schutz};
}
const einzahl=w=>w.replace(/ves$/,'f').replace(/s$/,'');
/* „Other Goblins you control get +1/+1 and have haste.“ */
function bonusZeile(zeile,quelle,qpid,ziel,zpid,g,angreift){
  zeile=zeile.replace(/\s*\([^)]*\)/g,'');
  if(/until end of turn|chosen|As long as|Whenever|:|for each/i.test(zeile))return;
  const m=zeile.match(/^(.*?)( you control)? (get|gets|have|has) (.*?)\.?$/);if(!m)return;
  let [,wer,mein,verb,was]=m;
  if(mein&&qpid!==zpid)return;
  if(/^Other /.test(wer)){if(quelle===ziel||quelle.id===ziel.id)return;wer=wer.slice(6)}
  if(/^Attacking /i.test(wer)){if(!angreift)return;wer=wer.slice(10)}
  const nicht=wer.match(/^non-(\w+) /);if(nicht){if(g.typen.includes(nicht[1]))return;wer=wer.slice(nicht[0].length)}
  const farbe=wer.match(/^(White|Blue|Black|Red|Green) /);if(farbe){if(!g.farben.includes(FARBE[farbe[1]]))return;wer=wer.slice(farbe[0].length)}
  if(!/^creatures$/i.test(wer)){
    const arten=wer.replace(/ creatures$/,'').split(/ and |, /).map(einzahl);
    if(!arten.every(a=>/^[A-Z][a-z]+$/.test(a))||!arten.some(a=>g.typen.includes(a)))return;
  }
  const plus=was.match(/^\+(\d+)\/\+(\d+)/);if(plus&&/^get/.test(verb)){g.p+=+plus[1];g.t+=+plus[2]}
  const kann=/^(have|has)/.test(verb)?was:(was.split(/ and (?:have|has) /)[1]||'');
  for(const k in KW)if(new RegExp('\\b'+k+'\\b','i').test(kann))g.kw.add(k);
}
function werte(c,pid,angreifer=[]){
  const g=grundwerte(c),angreift=angreifer.some(a=>a.id===c.id),alle=felder();
  for(const {pid:qpid,f} of alle)for(const q of f){
    if(q.down)continue;const t=texte(q);
    for(const z of t.split('\n'))bonusZeile(z.trim(),q,qpid,c,pid,g,angreift);
    if(qpid===pid){
      // Banner mit gewähltem Typ oder gewählter Farbe
      const w=t.match(/Creatures you control of the chosen (type|color) get \+(\d+)\/\+(\d+)/);
      if(w&&q.wahl&&(w[1]==='type'?g.typen:g.farben).includes(q.wahl)){g.p+=+w[2];g.t+=+w[3]}
      if(/five or more quest counters/.test(t)&&(q.marken||0)>=5)g.p+=2;
      // nur wer selbst als Angreifer erklärt wurde, löst aus
      if(angreift&&!c.nachgekommen&&/for each other attacking creature that shares a creature type/.test(t))
        g.p+=angreifer.filter(o=>o.id!==c.id&&grundwerte(o).typen.some(a=>g.typen.includes(a))).length;
    }
    // Ausrüstung an dieser Kreatur
    if(q.an===c.id){
      const e=t.match(/Equipped creature gets \+(\d+|X)\/\+(\d+)/);
      if(e){g.p+=e[1]==='X'?(q.marken||0):+e[1];g.t+=+e[2]}
      if(/Equipped creature (?:gets [^\n]*and )?has haste/.test(t))g.kw.add('Haste');
      if(/Equipped creature has double strike/.test(t))g.kw.add('Double strike');
      if(/has first strike as long as it's blocking or blocked by a Goblin or Orc/.test(t))g.stich=true;
    }
    if(/Each creature gets \+1\/\+1 for each other creature/.test(t)){
      const n=alle.flatMap(x=>x.f).filter(o=>o.id!==c.id&&istKreatur(o)&&grundwerte(o).typen.some(a=>g.typen.includes(a))).length;g.p+=n;g.t+=n}
  }
  // eigene Angriffsfähigkeiten
  if(angreift){
    const t=texte(c),feld=alle.find(x=>x.pid===pid)?.f||[],goblin=o=>grundwerte(o).typen.includes('Goblin');
    const m=t.match(/attacks, it gets \+(\d+)\/\+(\d+) until end of turn for each other (attacking Goblin|Goblin you control|attacking creature)/);
    if(m){const liste=m[3]==='Goblin you control'?feld.filter(o=>istKreatur(o)&&goblin(o)):m[3]==='attacking Goblin'?angreifer.filter(goblin):angreifer;
      const n=liste.filter(o=>o.id!==c.id).length;g.p+=n*+m[1];g.t+=n*+m[2]}
    if(/where X is the number of artifacts your opponents control/.test(t))g.p+=alle.filter(x=>x.pid!==pid).flatMap(x=>x.f).filter(o=>!o.down&&/Artifact/.test(typZeile(o))).length;
  }
  g.p+=c.marken||0;g.t+=c.marken||0;
  if(c.kurz){g.p+=c.kurz.p;g.t+=c.kurz.t;c.kurz.kw.forEach(k=>g.kw.add(k))}
  if(angreift&&/it gets \+X\/\+0[^\n]*greatest power among creatures you control/.test(texte(c)))
    g.p+=Math.max(0,g.p,...(alle.find(x=>x.pid===pid)?.f||[]).filter(o=>o.id!==c.id&&istKreatur(o)).map(o=>werte(o,pid).p));
  return g;
}
/* Karten, die Schaden verändern (Torbran, City on Fire) */
function schadenRegel(pid){
  const t=(felder().find(x=>x.pid===pid)?.f||[]).map(texte);
  return{plusRot:t.some(x=>/red source you control would deal damage.*plus 2/s.test(x))?2:0,mal:t.some(x=>/deals triple that damage/.test(x))?3:1};
}

/* ---------- Schaden verrechnen ---------- */
/* an: [{id,p,t,kw,farben,cmd,regel,blocker:[{id,p,t,kw,farben,regel}]}] */
function rechne(an){
  const tot=new Set(),wunden=new Map(),gift=new Set(),minus=new Map();let toxisch=0;const durch=new Set();let spieler=0,lebenAn=0,lebenAb=0;const kmd=new Map();
  const menge=(x,n)=>n>0?n*x.regel.mal+(x.farben.includes('R')?x.regel.plusRot:0):0;
  const alle=an.flatMap(a=>[a,...a.blocker]);
  // Stich: Erstschlag gegen Goblins und Orks
  for(const a of an){const jagd=(x,y)=>{if(x.stich&&y.typen?.some(t=>t==='Goblin'||t==='Orc'))x.kw.add('First strike')};for(const b of a.blocker){jagd(a,b);jagd(b,a)}}
  const erst=x=>x.kw.has('First strike')||x.kw.has('Double strike');
  const sterben=()=>{for(const x of alle)if(!tot.has(x.id)&&(x.t<=0||(!x.kw.has('Indestructible')&&((wunden.get(x.id)||0)>=x.t||gift.has(x.id)))))tot.add(x.id)};
  sterben();
  for(const schritt of [1,2]){
    const dran=x=>!tot.has(x.id)&&x.p>0&&(schritt===1?erst(x):!x.kw.has('First strike')||x.kw.has('Double strike'));
    if(schritt===1&&!alle.some(erst))continue;
    const treffer=[];
    for(const a of an){
      const lebend=a.blocker.filter(b=>!tot.has(b.id));
      if(dran(a)){
        let rest=a.p;
        const toedlich=b=>a.kw.has('Deathtouch')?1:Math.max(0,b.t-(wunden.get(b.id)||0));
        const noetig=b=>{let n=0;while(n<rest&&menge(a,n)<toedlich(b))n++;return n};
        const zuSpieler=n=>treffer.push({von:a,an:null,n:menge(a,n),seite:'an'});
        if(!a.blocker.length)zuSpieler(rest);
        else{
          const reihe=[...lebend].sort((x,y)=>toedlich(x)-toedlich(y)),teil=new Map();
          for(const b of reihe){const n=Math.min(rest,noetig(b));teil.set(b,n);rest-=n}
          if(rest>0){if(a.kw.has('Trample'))zuSpieler(rest);else if(reihe.length)teil.set(reihe.at(-1),teil.get(reihe.at(-1))+rest)}
          for(const [b,n] of teil)if(n>0)treffer.push({von:a,an:b,n:menge(a,n),seite:'an'});
        }
      }
      for(const b of lebend)if(dran(b))treffer.push({von:b,an:a,n:menge(b,b.p),seite:'ab'});
    }
    for(const h of treffer){
      if(h.an?.schutz?.some(f=>h.von.farben.includes(f)))h.n=0;
      if(window.verhindert?.(h))h.n=0;
      if(h.an){wunden.set(h.an.id,(wunden.get(h.an.id)||0)+h.n);if(h.von.kw.has('Deathtouch')&&h.n>0)gift.add(h.an.id);if(h.von.kw.has('Infect')&&h.n>0)minus.set(h.an.id,(minus.get(h.an.id)||0)+h.n)}
      else{if(S.schutz)h.n=0;if(h.von.kw.has('Infect'))toxisch+=h.n;else spieler+=h.n;if(h.n>0)durch.add(h.von.id);if(h.von.cmd)kmd.set(h.von.k,{name:h.von.name,n:(kmd.get(h.von.k)?.n||0)+h.n})}
      if(h.von.kw.has('Lifelink'))h.seite==='an'?lebenAn+=h.n:lebenAb+=h.n;
    }
    sterben();
  }
  return{spieler,tot,lebenAn,lebenAb,kmd,durch,toxisch,minus};
}
/* Darf so geblockt werden? */
function blockFehler(a){
  if(a.kw.has('Forestwalk')&&a.blocker.length&&Z().field.some(c=>/\bLand\b/.test(typeOf(c))&&(/Forest/.test(typeOf(c))||[Z().field,...Object.values(others).map(s=>s.field)].flat().some(q=>en(q).startsWith('Yavimaya')))))return `${a.name} hat Waldtarnung: du hast einen Wald und kannst nicht blocken.`;
  if(a.minP&&a.blocker.some(b=>b.p<a.minP))return `${a.name}: Kreaturen mit Stärke unter ${a.minP} können nicht blocken.`;
  if(a.kw.has('Intimidate')&&a.blocker.some(b=>!b.artefakt&&!b.farben.some(f=>a.farben.includes(f))))return `${a.name} schüchtert ein: nur Artefaktkreaturen oder gleiche Farbe können blocken.`;
  if(a.berg&&a.blocker.length&&Z().field.some(c=>/Mountain/.test(typeOf(c))))return `${a.name} hat Gebirgstarnung und kann nicht geblockt werden.`;
  if(a.blocker.some(b=>b.farben.some(f=>a.schutz?.includes(f))))return `${a.name} hat Schutz vor dieser Farbe und kann so nicht geblockt werden.`;
  if(a.ohneSteine&&a.blocker.some(b=>b.token))return `${a.name} kann nicht von Spielsteinen geblockt werden.`;
  if(a.kw.has('Flying')&&a.blocker.some(b=>!b.kw.has('Flying')&&!b.kw.has('Reach')))return `${a.name} fliegt: Blocken können nur Flieger oder Kreaturen mit Reichweite.`;
  if(a.kw.has('Menace')&&a.blocker.length===1)return `${a.name} ist bedrohlich: mindestens zwei Blocker oder keiner.`;
  return '';
}

/* ---------- Ablauf ---------- */
const karteName=c=>c.down?'verdeckte Karte':info(c).name;
const spielerName=pid=>players.find(p=>p.pid===pid)?.name||'Spieler';
const kwText=kw=>[...kw].map(k=>KW[k]).join(', ');
const knopf=(t,f,extra={})=>el('button',{textContent:t,onclick:f,...extra});

function angriffWaehlen(ziel,trotzdem){
  const gegner=players.filter(p=>p.pid!==S.pid&&!window.istRaus?.(p.pid));
  if(!gegner.length)return show(el('div',{textContent:'Noch kein Mitspieler da.'}));
  ziel=ziel||gegner[0].pid;
  if(!amZug()&&!trotzdem)return show(el('b',{textContent:'Du bist nicht am Zug.'}),knopf('Trotzdem angreifen',()=>{close();angriffWaehlen(ziel,true)}));
  kampfbeginn();
  // zur Wahl steht nur, wer wirklich angreifen darf
  const kreaturen=Z().field.filter(istKreatur),wahl=new Set();
  const grund=c=>c.tapped?'getappt':werte(c,S.pid).kw.has('Defender')?'Verteidiger':c.neu&&!werte(c,S.pid).kw.has('Haste')?'neu im Spiel':'';
  const meine=kreaturen.filter(c=>!grund(c));
  const liste=el('div',{className:'grid angreiferliste'}),los=knopf('Angreifen',()=>{close();angreifen(ziel,[...wahl])},{className:'main'});
  const zeichnen=()=>{
    const angr=[...wahl];
    liste.replaceChildren(...meine.map(c=>{
      const w=werte(c,S.pid,wahl.has(c)?angr:[...angr,c]),e=cardEl({...c,tapped:false});
      e.querySelector('.badge')?.remove();if(wahl.has(c))e.classList.add('gewaehlt');
      const haken=el('input',{type:'checkbox',checked:wahl.has(c),tabIndex:0});
      const um=()=>{wahl.has(c)?wahl.delete(c):wahl.add(c);zeichnen()};
      haken.onclick=ev=>{ev.stopPropagation();um()};
      return el('div',{className:'pick angreifer',onclick:um},e,el('div',{className:'hakenzeile'},haken,el('b',{textContent:`${w.p}/${w.t}`})),el('small',{textContent:kwText(w.kw)}));
    }));
    los.disabled=!wahl.size;los.textContent=wahl.size?`Mit ${wahl.size} angreifen (Stärke ${angr.reduce((s,c)=>s+werte(c,S.pid,angr).p,0)})`:'Angreifen';
  };
  if(Z().field.some(c=>/Other Goblin creatures you control attack each combat/.test(texte(c))))
    meine.filter(c=>grundwerte(c).typen.includes('Goblin')&&!/attack each combat/.test(texte(c))).forEach(c=>wahl.add(c));
  meine.filter(c=>window.mussAngreifen?.(c)).forEach(c=>wahl.add(c));
  zeichnen();
  show(el('b',{textContent:'Angreifer antippen'}),
    ...(gegner.length>1?[el('div',{},'Ziel: ',...gegner.map(p=>knopf(p.name,()=>angriffWaehlen(p.pid),{className:p.pid===ziel?'main':''})))]:[]),
    meine.length?liste:el('div',{textContent:kreaturen.length?'Gerade kann keine deiner Kreaturen angreifen.':'Du hast keine Kreaturen auf dem Feld.'}),
    el('div',{},los,' ',knopf('Alle auswählen',()=>{meine.forEach(c=>wahl.add(c));zeichnen()})));
}
function angreifen(ziel,karten){
  snap();const stand=undo.pop();
  karten.forEach(c=>delete c.nachgekommen);const erklaert=[...karten];
  const {alle,ohneSteine}=angriffsAusloeser(karten);karten=alle;karten.forEach(c=>{if(!erklaert.includes(c))c.nachgekommen=true});
  const angreifer=karten.map(c=>{const w=werte(c,S.pid,karten);
    return{...view(c),kp:c.kurz?.p||0,kt:c.kurz?.t||0,mk:c.marken||0,p:w.p,t:w.t,kw:[...w.kw],farben:w.farben,typen:w.typen,schutz:w.schutz,stich:!!w.stich,ohneSteine,minP:window.minBlocker?.()||0,dolmen:!!window.dolmen?.(),berg:w.typen.includes('Goblin')&&felder().some(x=>x.f.some(q=>q!==c&&/Other Goblins get .* have mountainwalk/.test(texte(q)))),cmd:!!c.cmd,regel:schadenRegel(S.pid)}});
  karten.forEach((c,i)=>{if(!angreifer[i].kw.includes('Vigilance')){c.tapped=true;c.float=false}});
  undo.push(stand);
  S.angriff={id:uid(),ziel};undo=[];
  send({t:'kampf',a:'angriff',id:S.angriff.id,von:S.pid,ziel,angreifer});
  say(`greift ${spielerName(ziel)} mit ${karten.length} Kreatur${karten.length>1?'en':''} an.`);changed();
}
/* im Kampffenster zählen die Regler, nicht die Zahl auf dem Bild */
const bildOhneWert=c=>{const e=cardEl(c);e.querySelector('.badge')?.remove();return e};
function abwehr(){
  const v=S.verteidigung;if(!v)return;
  const meine=Z().field.filter(c=>istKreatur(c)&&!c.tapped);
  v.block||={};v.plus||={};
  const jetzt=a=>others[v.von]?.field.find(x=>x.id===a.id);
  const stand=()=>v.angreifer.filter(a=>!others[v.von]||jetzt(a)).map(a=>{const o=jetzt(a),dm=o?(o.marken||0)-(a.mk||0):0;return{...a,kw:new Set([...a.kw,...(o?.kurz?.kw||[])]),p:a.p+dm+(o?(o.kurz?.p||0)-(a.kp||0):0)+(v.plus[a.id]?.p||0),t:a.t+dm+(o?(o.kurz?.t||0)-(a.kt||0):0)+(v.plus[a.id]?.t||0),name:karteName(a),
    blocker:meine.filter(c=>v.block[c.id]===a.id).map(c=>{const w=werte(c,S.pid);return{id:c.id,p:w.p+(v.plus[c.id]?.p||0),t:w.t+(v.plus[c.id]?.t||0),kw:new Set(w.kw),farben:w.farben,typen:w.typen,schutz:w.schutz,stich:w.stich,token:!!c.token,artefakt:/Artifact/.test(typeOf(c)),regel:schadenRegel(S.pid)}})}});
  const aendern=(id,k,d)=>{v.plus[id]||={p:0,t:0};v.plus[id][k]+=d;save();abwehr()};
  const regler=(id,x)=>el('div',{className:'werte'},...['p','t'].map(k=>el('span',{},knopf('−',()=>aendern(id,k,-1)),el('b',{textContent:x[k]}),knopf('+',()=>aendern(id,k,1)))));
  const an=stand(),fehler=an.map(blockFehler).find(x=>x),r=rechne(an);
  const reihen=an.map((a,nr)=>el('div',{className:'kampfreihe'},el('div',{className:'pick'},bildOhneWert({...a,tapped:false,marken:0,kurz:null}),el('b',{textContent:`${nr+1}. ${a.name}`}),regler(a.id,a),el('small',{textContent:kwText(a.kw)})),
    el('div',{className:'grid'},...(a.blocker.length?a.blocker.map(b=>{const c=meine.find(x=>x.id===b.id);
      return el('div',{className:'pick'},bildOhneWert({...c,marken:0}),el('small',{textContent:'blockt '+(nr+1)}),regler(b.id,b),knopf('Zurück',()=>{delete v.block[b.id];save();abwehr()}))}):[el('i',{textContent:'nicht geblockt'})]))));
  const frei=meine.filter(c=>!v.block[c.id]).map(c=>{const w=werte(c,S.pid);
    return el('div',{className:'pick'},bildOhneWert(c),el('small',{textContent:`${w.p}/${w.t} ${kwText(w.kw)}`}),el('div',{},...an.map((a,nr)=>knopf('Blockt '+(nr+1),()=>{v.block[c.id]=a.id;save();abwehr()}))))});
  const tote=[...an.flatMap(a=>[a,...a.blocker])].filter(x=>r.tot.has(x.id)).map(x=>x.name||karteName(meine.find(c=>c.id===x.id)));
  const kmd=[...r.kmd.values()].map(k=>`${k.name}: ${k.n} Kommandeurschaden`).join(', ');
  show(el('b',{textContent:spielerName(v.von)+' greift dich an'}),...reihen,
    ...(frei.length?[el('b',{textContent:'Deine freien Kreaturen'}),el('div',{className:'grid'},...frei)]:[]),
    el('div',{className:'vorschau',textContent:fehler||`Vorschau: Du verlierst ${r.spieler} Leben. ${kmd?kmd+'. ':''}${tote.length?'Es sterben: '+tote.join(', ')+'.':'Keine Kreatur stirbt.'}`}),
    knopf('Verrechnen',()=>{close();verrechnen(an,r)},{className:'main',disabled:!!fehler,id:'verrechnen'}),' ',knopf('Erst etwas spielen',()=>{close();note('Spiel deinen Zauber, danach auf „⚔ Blocken!“.')}));
}
// Ist der eigene Kommandeur gestorben, darf er zurück in die Kommandozone
function sterben(c){
  const name=karteName(c);
  move(c,c.cmd&&confirm(`${name} stirbt. Zurück in die Kommandozone? (Abbrechen = Friedhof)`)?'cz':'grave');
}
const rost=()=>Z().field.forEach(c=>{if(/put a rev counter/.test(texte(c)))c.marken=(c.marken||0)+1});
function verrechnen(an,r){
  const v=S.verteidigung;if(!v)return;
  S.verteidigung=null;
  S.life+=r.lebenAb-r.spieler;S.cdmg||={};
  for(const [k,x] of r.kmd){const key=v.von+'|'+k;S.cdmg[key]={name:x.name,n:(S.cdmg[key]?.n||0)+x.n}}
  if(r.toxisch){S.poison=(S.poison||0)+r.toxisch;say(`hat ${S.poison} Giftmarken.`)}
  for(const b of an.flatMap(a=>a.blocker))if(r.minus.has(b.id)&&!r.tot.has(b.id)){const c=Z().field.find(x=>x.id===b.id);if(c)c.marken=(c.marken||0)-r.minus.get(b.id)}
  const block=an.flatMap(a=>a.blocker.map(b=>[a.id,b.id]));
  try{window.blockZeigen?.(v.von,S.pid,block)}catch(e){console.warn('block',e)} // vor dem Sterben, solange die Karten noch liegen
  const tote=an.flatMap(a=>a.blocker).filter(b=>r.tot.has(b.id));
  for(const b of tote){const c=Z().field.find(x=>x.id===b.id);if(c)sterben(c)}
  if(r.tot.size)rost();
  undo=[];
  send({t:'kampf',a:'ergebnis',block,gestorben:r.tot.size>0,id:v.id,von:S.pid,ziel:v.von,tot:an.filter(a=>r.tot.has(a.id)).map(a=>a.id),durch:[...r.durch],leben:r.lebenAn,minus:an.filter(a=>r.minus.has(a.id)&&!r.tot.has(a.id)).map(a=>({id:a.id,n:r.minus.get(a.id)}))});
  say(`rechnet den Kampf ab: ${r.spieler} Schaden, jetzt ${S.life} Leben.`);
  const aus=(S.poison||0)>=10||S.life<=0||Object.values(S.cdmg).some(x=>x.n>=21);
  
  changed();
  if(aus)show(el('b',{textContent:'Du bist ausgeschieden.'}));
}
window.onKampf=m=>{
  if(!S||str(m.ziel,12)!==S.pid)return;
  const id=str(m.id,12),von=str(m.von,12);
  if(m.a==='angriff'){
    S.verteidigung={id,von,angreifer:list(m.angreifer,a=>({...cardIn(a),p:num(a&&a.p,-99,9999),kp:num(a&&a.kp,-999,9999),kt:num(a&&a.kt,-999,9999),mk:num(a&&a.mk,-999,9999),t:num(a&&a.t,-99,9999),kw:list(a&&a.kw,k=>str(k,20),20),
      farben:list(a&&a.farben,k=>str(k,1),5),cmd:!!(a&&a.cmd),typen:list(a&&a.typen,k=>str(k,30),10),schutz:list(a&&a.schutz,k=>str(k,1),5),stich:!!(a&&a.stich),minP:num(a&&a.minP,0,999),dolmen:!!(a&&a.dolmen),ohneSteine:!!(a&&a.ohneSteine),berg:!!(a&&a.berg),regel:{plusRot:num(a&&a.regel&&a.regel.plusRot,0,9),mal:num(a&&a.regel&&a.regel.mal,1,9)}}),60)};
    save();render();abwehr();
  }
  if(m.a==='abbruch'&&S.verteidigung?.id===id){S.verteidigung=null;close();save();render()}
  if(m.a==='ergebnis'&&S.angriff?.id===id){
    S.angriff=null;S.life+=num(m.leben,0,9999);
    for(const t of list(m.tot,x=>str(x,12),60)){const c=Z().field.find(x=>x.id===t);if(c)sterben(c)}
    if(m.gestorben)rost();
    for(const x of list(m.minus,x=>({id:str(x&&x.id,12),n:num(x&&x.n,0,999)}),60)){const c=Z().field.find(o=>o.id===x.id);if(c)c.marken=(c.marken||0)-x.n}
    window.nachSchaden?.(list(m.durch,x=>str(x,12),60),von);
    undo=[];changed();
  }
};
/* Stärke auf dem Feld samt Boni anzeigen */
window.boni=()=>{for(const {pid,f} of felder())for(const c of f){
  if(c.down||!istKreatur(c))continue;
  const e=document.querySelector(`${pid===S.pid?'#myboard':'#opps'} .card[data-id="${CSS.escape(c.id)}"]`);if(!e)continue;
  const w=werte(c,pid);let b=e.querySelector('.badge');if(!b){b=el('span',{className:'badge'});e.append(b)}
  b.textContent=`${w.p}/${w.t}`;
  window.faehigkeitsZeichen?.(e,w.kw);
  const f=face(c),gp=+(f?.power??w.p),gt=+(f?.toughness??w.t);
  b.classList.toggle('mehr',w.p>=gp&&w.t>=gt&&(w.p>gp||w.t>gt));b.classList.toggle('weniger',w.p<gp||w.t<gt);
}};
function kampfKnopf(){
  $('kampf').textContent=S.verteidigung?'⚔ Blocken!':S.angriff?'⚔ Warten …':'⚔ Angriff';
  $('kampf').classList.toggle('alarm',!!S.verteidigung);
}
$('kampf').onclick=()=>{
  if(S.verteidigung)return abwehr();
  if(S.angriff)return show(el('div',{textContent:spielerName(S.angriff.ziel)+' teilt gerade Blocker zu.'}),
    knopf('Angriff abbrechen',()=>{send({t:'kampf',a:'abbruch',id:S.angriff.id,von:S.pid,ziel:S.angriff.ziel});S.angriff=null;close();say('bricht den Angriff ab. Angreifer bei Bedarf enttappen.');changed()}));
  angriffWaehlen();
};
