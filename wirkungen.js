'use strict';
/* Was die einzelnen Karten tun (Krenko-Deck). Zuordnung über den englischen Kartennamen. */
const en=c=>c&&!c.down&&!c.zeuge?(decks.get(c.deck)?.byK.get(c.k)?.info?.name||(c.token?String(c.name||'').replace(/\s*\d+\/\d+/,''):'')):'';
const habe=n=>meine().filter(c=>en(c)===n);
const istGoblin=c=>istKreatur(c)&&grundwerte(c).typen.includes('Goblin');
const gegnerListe=()=>players.filter(p=>p.pid!==S.pid&&!window.istRaus?.(p.pid));
const feldVon=pid=>pid===S.pid?Z().field:(others[pid]?.field||[]);
const art=(c,re)=>!c.down&&re.test(c.token?'Token Creature':typeOf(c));
const roteQuelle=c=>!!c&&grundwerte(c).farben.includes('R');
const kurzAuf=c=>c.kurz||(c.kurz={p:0,t:0,kw:[]});

/* ---------- Schaden und Wirkungen bei anderen ---------- */
/* Torbran und City on Fire */
function menge(n,rot,anPid){const r=schadenRegel(S.pid);return n>0?n*r.mal+(rot&&anPid!==S.pid?r.plusRot:0):0}
function sende(an,was,extra={}){
  const m={t:'effekt',von:S.pid,an,was,...extra};
  if(an===S.pid||an==='*')empfange(m);
  if(an!==S.pid)send(m);
}
const schadenSpieler=(pid,n,rot)=>sende(pid,'schaden',{n:menge(n,rot,pid)});
const schadenKarte=(pid,id,n,rot)=>sende(pid,'schaden',{id,n:menge(n,rot,pid),rot:!!rot});
const alleGegner=(n,rot)=>gegnerListe().forEach(p=>schadenSpieler(p.pid,n,rot));
/* Zerstören oder tödlicher Schaden an mehreren eigenen Kreaturen auf einmal */
function weg(liste){
  if(!liste.length)return;
  liste.forEach(sterben);rost();sende('*','tod');
}
function schadenAufKarte(c,n,rot){
  const w=werte(c,S.pid);if(rot&&w.schutz?.includes('R'))return false;c.schaden=(c.schaden||0)+n;
  return !w.kw.has('Indestructible')&&c.schaden>=w.t;
}
function leben(n){
  S.life-=n;say(`bekommt ${n} Schaden, jetzt ${S.life} Leben.`);
  if(S.life<=0)0;
}
function empfange(m){
  const n=num(m.n,0,99999),id=str(m.id,12),c=id&&meine().find(x=>x.id===id);
  if(window.fremdeKarten?.(m)){changed();return}
  if(m.was==='tod'){if(m.von!==S.pid){rost();publish();render()}return}
  if(m.was==='schaden'){
    if(!id)leben(n);
    else if(c){say(`: ${karteName(c)} bekommt ${n} Schaden.`);if(schadenAufKarte(c,n,m.rot))weg([c])}
  }
  if(m.was==='feuer'){ // Schaden an jede Kreatur, wahlweise auch an jeden Spieler
    if(m.spieler)leben(num(m.spieler,0,99999));
    weg(meine().filter(istKreatur).filter(q=>schadenAufKarte(q,n,true)));
  }
  if(m.was==='zerstoeren'){
    const ziele=meine().filter(q=>m.alle?art(q,/Artifact/):q.id===id).filter(q=>!werte(q,S.pid).kw.has('Indestructible'));
    ziele.forEach(q=>say(`: ${karteName(q)} wird zerstört.`));weg(ziele);
  }
  if(m.was==='mischen'&&c){
    say(`: ${karteName(c)} wird in die Bibliothek gemischt.`);move(c,'lib');shuffle();
    const o=Z().lib[0];
    if(o){say(`deckt ${info(o).name} auf.`);if(!/Instant|Sorcery/.test(typeOf(o)))move(o,'field')}
  }
  if(m.was==='oberste'){const o=Z().lib[0];if(o){move(o,'exile');say(`: ${info(o).name} geht durch Grenzo ins Exil (darf der Gegner von Hand wirken).`)}}
  if(m.was==='molten'){
    const item=str(m.item,12);
    if(confirm('Zusammengeschmolzener Einfluss: Willst du 4 Schaden nehmen, damit dein Zauber durchgeht? (Abbrechen = Zauber wird neutralisiert)'))leben(num(m.schaden,0,99));
    else anfragen({a:'entfernen',id:item});
  }
  if(m.was==='trickserei')trickserei(str(m.name,80));
  changed();
}
window.onEffekt=m=>{if(!S)return;const an=str(m.an,12);if(an===S.pid||an==='*')empfange({...m,von:str(m.von,12)})};

/* ---------- Auswahlfenster ---------- */
function waehle(titel,karten,fertig,{max=1,min=1,knopftext='Fertig'}={}){
  if(!karten.length){note(titel+' – nichts Passendes.');return fertig([])}
  const wahl=[],los=knopf(knopftext,()=>{close();fertig(wahl)},{className:'main',id:'wahlok'});
  const liste=el('div',{className:'grid'},...karten.map(c=>{
    const e=cardEl({...c,tapped:false}),zahl=el('b');
    e.onclick=()=>{const i=wahl.indexOf(c);
      if(i>=0)wahl.splice(i,1);else{if(wahl.length>=max){if(max!==1)return;wahl.pop()}wahl.push(c)}
      liste.querySelectorAll('.pick').forEach((p,k)=>{const n=wahl.indexOf(karten[k]);p.querySelector('.card').classList.toggle('gewaehlt',n>=0);p.querySelector('b').textContent=n>=0&&max>1?String(n+1):''});
      los.disabled=wahl.length<min};
    return el('div',{className:'pick'},e,zahl);
  }));
  los.disabled=min>0;
  show(el('b',{textContent:titel}),liste,el('div',{},los));
}
const frageZahl=(titel,max,fertig)=>show(el('b',{textContent:titel}),el('div',{},...Array.from({length:Math.min(max,30)+1},(_,i)=>knopf(String(i),()=>{close();fertig(i)}))));
/* Ziel: Spieler oder bleibende Karte, eigene oder fremde */
function zielWahl(titel,{spieler=true,filter=istKreatur}={},fertig){
  const teile=[el('b',{textContent:titel})];
  if(spieler)teile.push(el('div',{},...[...gegnerListe(),...players.filter(p=>p.pid===S.pid)].map(p=>knopf(p.pid===S.pid?'Ich selbst':p.name,()=>{close();fertig({pid:p.pid})}))));
  if(filter)for(const p of [...gegnerListe(),...players.filter(p=>p.pid===S.pid)]){
    const k=feldVon(p.pid).filter(o=>filter(o)&&!(istKreatur(o)&&grundwerte(o).schutz?.includes('R')));if(!k.length)continue;
    teile.push(el('b',{textContent:p.pid===S.pid?'Meine Karten':p.name}),el('div',{className:'grid'},...k.map(c=>{const e=cardEl({...c,tapped:false});e.onclick=()=>{close();const z={pid:p.pid,id:c.id,c};
      if(p.pid!==S.pid&&/(^|\n)Ward \{2\}/.test(texte(c))){note('Abwehr: {2} extra bezahlen.');return bezahlen(alsKosten('{2}'),()=>fertig(z))}
      fertig(z)};return e})));
  }
  show(...teile);
}
const schadenZiel=(titel,n,rot,filter=istKreatur)=>zielWahl(`${titel}: ${n} Schaden – Ziel wählen`,{filter},z=>{z.id?schadenKarte(z.pid,z.id,n,rot):schadenSpieler(z.pid,n,rot);changed()});
function suche(titel,filter,fertig,opt){
  const gesehen=new Set(),k=[...Z().lib].filter(filter).sort((a,b)=>info(a).name.localeCompare(info(b).name)).filter(c=>opt?.alle||!gesehen.has(c.k)&&gesehen.add(c.k));
  waehle(titel,k,fertig,{min:0,...opt});
}
const inDieHand=c=>{say(`sucht ${info(c).name} und nimmt die Karte auf die Hand.`);move(c,'hand')};
const goblinKarte=c=>/Goblin/.test(typeOf(c));
const mw=c=>data(c)?.cmc??0;

/* ---------- Auslöser beim Betreten ---------- */
let neueKarten=[],neuTimer=0;
function betritt(c){neueKarten.push(c);clearTimeout(neuTimer);neuTimer=setTimeout(ausloesen,0)}
function ausloeser(quelle,text,wirk){
  stapeln({id:uid(),art:'faehigkeit',name:karteName(quelle),text,card:{id:quelle.id,deck:quelle.deck,k:quelle.k,seite:0}},{quelle:quelle.id,...wirk});
}
function ausloesen(){
  const neu=neueKarten.filter(c=>meine().includes(c));neueKarten=[];if(!neu.length)return;
  S.goblinsZug=(S.goblinsZug||0)+neu.filter(istGoblin).length;
  const kreaturen=neu.filter(istKreatur);
  // „eine andere Kreatur kommt ins Spiel“: je Quelle ein gesammelter Auslöser
  for(const q of [...meine()]){
    const t=texte(q),andere=kreaturen.filter(c=>c!==q).length;
    const n=/Whenever another creature you control enters.*deals (\d+) damage to each opponent|Whenever a creature you control enters.*deals (\d+) damage to each opponent/.exec(t);
    const zahl=n?(n[2]?kreaturen.length:andere):0;
    if(n&&zahl){const s=+(n[1]||n[2]),k=zahl*mal(q);ausloeser(q,`${k}× ${s} Schaden an jeden Gegner`,{typ:'ping',n:s,mal:k,rot:roteQuelle(q)})}
    if(en(q)==='Mana Echoes'&&kreaturen.length){
      const mana=kreaturen.reduce((s,c)=>s+meine().filter(o=>istKreatur(o)&&grundwerte(o).typen.some(a=>grundwerte(c).typen.includes(a))).length,0);
      if(mana)ausloeser(q,`${mana} farbloses Mana`,{typ:'mana',farbe:'C',n:mana});
    }
    if(en(q)==='Valakut, the Molten Pinnacle'){
      for(const c of neu.filter(c=>c!==q&&art(c,/Mountain/)))if(meine().filter(o=>o!==c&&art(o,/Mountain/)).length>=5)ausloeser(q,'3 Schaden auf ein Ziel',{typ:'schaden',n:3,rot:false});
    }
  }
  // eigene Auslöser der neuen Karte
  for(const c of neu)mitQuelle(c,()=>{
    const n=en(c);
    const eigene={'Goblin Matron':['Goblin auf die Hand suchen','matrone'],'Goblin Recruiter':['Goblins oben auf die Bibliothek','anwerber'],
      'Imperial Recruiter':['Kreatur mit Stärke 2 oder weniger suchen','imperial'],'Muxus, Goblin Grandee':['Obere sechs Karten aufdecken','muxus'],
      'Goblin Dark-Dwellers':['Zauber aus dem Friedhof wirken','dunkel'],'Chainsaw':['3 Schaden auf eine Kreatur','kettensaege']}[n];
    if(eigene)for(let i=0;i<(istKreatur(c)?mal(c):1);i++)ausloeser(c,eigene[0],{typ:eigene[1]});
    if(c.nachwuchs){delete c.nachwuchs;ausloeser(c,'Nachwuchs: 1/1-Kopie erzeugen',{typ:'nachwuchs'})}
    if(n==='Valakut, the Molten Pinnacle'){c.tapped=true}
    if(n==='Scorched Ruins')mitQuelle(c,()=>waehle('Verbrannte Ruinen: zwei ungetappte Länder opfern',meine().filter(o=>o!==c&&art(o,/Land/)&&!o.tapped),w=>{
      if(w.length===2){w.forEach(o=>move(o,'grave'));hinweis(c,w.map(karteName).join(' und ')+' geopfert',`${karteName(c)} kommt nur ins Spiel, wenn dafür zwei ungetappte Länder geopfert werden.`)}
      else{move(c,'grave');hinweis(c,karteName(c)+' geht in den Friedhof',`Es wurden keine zwei ungetappten Länder geopfert.`)}changed()},{max:2,min:0,knopftext:'Opfern (ohne 2 geht die Karte in den Friedhof)'}));
    if(n==='Vesuva')waehle('Vesuva: welches Land kopieren? (kommt getappt)',felder().flatMap(x=>x.f).filter(o=>o!==c&&art(o,/Land/)),([o])=>{if(o){c.deck=o.deck;c.k=o.k;c.tapped=true;changed()}},{min:0});
    if(n==='Cursed Mirror')waehle('Verfluchter Spiegel: Kreatur kopieren (bis Zugende, mit Eile)?',felder().flatMap(x=>x.f).filter(o=>istKreatur(o)&&!o.token),([o])=>{
      if(o){c.spiegel={deck:c.deck,k:c.k};c.deck=o.deck;c.k=o.k;kurzAuf(c).kw.push('Haste');betritt(c);changed();zustandBald()}},{min:0,knopftext:'Kopieren / Nicht kopieren'});
  });
  changed();
}

/* Verschieben beobachten: betreten, sterben */
const altMove=move;
move=function(c,to,top){
  const vom=Z().field.includes(c),i=vom?Z().field.indexOf(c):-1;
  if(vom&&c.spiegel){Object.assign(c,c.spiegel);delete c.spiegel}
  // Rundvelt: stirbt ein eigener Goblin
  const hm=vom&&to==='grave'&&istGoblin(c)?habe('Rundvelt Hordemaster'):[];
  delete c.schaden;
  altMove(c,to,top);
  if(!vom&&to==='field')betritt(c);
  if(hm.length)for(const q of hm)for(let k=0;k<mal(q);k++)setTimeout(()=>ausloeser(q,'Oberste Karte ins Exil; Goblin darf gewirkt werden',{typ:'rundvelt'}),0);
};

/* „Immer wenn du einen Kreaturenzauber des gewählten Typs wirkst, ziehe eine Karte“ */
const altStapeln=stapeln;
stapeln=function(item,wirk){
  altStapeln(item,wirk);
  if(item.art!=='zauber'||!item.card)return;
  const c=Z().stapel.find(x=>x.id===item.card.id);if(!c||!/Creature/.test(typeOf(c)))return;
  for(const b of habe("Vanquisher's Banner"))if(b.wahl&&(grundwerte(c).typen.includes(b.wahl)||(data(c)?.keywords||[]).includes('Changeling')))
    ausloeser(b,'Eine Karte ziehen',{typ:'ziehen'});
};

/* ---------- Was beim Verrechnen passiert ---------- */
const WIRK={
  bonus:w=>{for(const q of meine().filter(istKreatur))if(w.alle||grundwerte(q).typen.includes('Goblin')){kurzAuf(q);q.kurz.p+=w.p;q.kurz.t+=w.t;if(w.eile)q.kurz.kw.push('Haste')}},
  goblins:()=>goblins(meine().filter(istGoblin).length),
  anlegen:w=>{const c=meine().find(x=>x.id===w.quelle),z=meine().find(x=>x.id===w.ziel);if(c&&z){c.an=z.id;c.tapped=false}},
  ping:w=>{for(let i=0;i<w.mal;i++)alleGegner(w.n,w.rot)},
  mana:w=>addMana(w.farbe,w.n),
  schaden:w=>schadenZiel('Schaden',w.n,w.rot),
  matrone:()=>suche('Goblin suchen',goblinKarte,([c])=>{if(c)inDieHand(c);shuffle();changed()}),
  imperial:()=>suche('Kreatur mit Stärke 2 oder weniger suchen',c=>/Creature/.test(typeOf(c))&&+face(c).power<=2,([c])=>{if(c)inDieHand(c);shuffle();changed()}),
  anwerber:()=>suche('Goblins wählen: 1 liegt ganz oben',goblinKarte,w=>{
    shuffle();for(const c of [...w].reverse())move(c,'lib',true);say(`legt ${w.length} Goblins oben auf die Bibliothek.`);changed()},{max:99,alle:true}),
  muxus:()=>{
    const oben=Z().lib.slice(0,6),ins=oben.filter(c=>/Creature/.test(typeOf(c))&&goblinKarte(c)&&mw(c)<=5),rest=oben.filter(c=>!ins.includes(c));
    say(`deckt auf: ${oben.map(c=>info(c).name).join(', ')}.`);
    ins.forEach(c=>move(c,'field'));
    for(let i=rest.length-1;i>0;i--){const j=rnd(i+1);[rest[i],rest[j]]=[rest[j],rest[i]]}
    rest.forEach(c=>move(c,'lib'));
  },
  dunkel:()=>waehle('Spontanzauber oder Hexerei (bis Manawert 3) kostenlos wirken',Z().grave.filter(c=>/Instant|Sorcery/.test(typeOf(c))&&mw(c)<=3),([c])=>{
    if(c)gratis(c,{exil:true})},{min:0}),
  kettensaege:w=>{const c=meine().find(x=>x.id===w.quelle);zielWahl('Kettensäge: 3 Schaden auf eine Kreatur',{spieler:false},z=>{schadenKarte(z.pid,z.id,3,roteQuelle(c));changed()})},
  nachwuchs:w=>{const c=meine().find(x=>x.id===w.quelle);if(!c)return;
    const t=decks.get(c.deck).json.spielsteine.find(s=>s.name.startsWith(info(c).name)||s.info?.name===en(c));
    move({id:uid(),token:true,deck:c.deck,...(t?{k:t.k,name:t.name}:{name:info(c).name+' 1/1'})},'field')},
  rundvelt:()=>{const o=Z().lib[0];if(!o)return;const ok=/Creature/.test(typeOf(o))&&goblinKarte(o);move(o,'exile');if(ok)o.darf=2;say(`legt ${info(o).name} ins Exil${ok?' und darf die Karte bis Ende des nächsten Zuges wirken':''}.`)},
  ziehen:()=>{draw(1);say('zieht eine Karte.')},
  fliegen:w=>{const c=meine().find(x=>x.id===w.ziel);if(c){kurzAuf(c).kw.push('Flying');c.kurz.opfern=true;note(`${karteName(c)}: wird nach Kampfschaden geopfert.`)}},
  marke:w=>{const c=meine().find(x=>x.id===w.quelle);if(c)c.marken=(c.marken||0)+1},
  zerstoere:w=>sende(w.an,'zerstoeren',{id:w.ziel}),
  treffer:w=>w.id?schadenKarte(w.an,w.id,w.n,w.rot):schadenSpieler(w.an,w.n,w.rot),
  feuersturm:w=>{
    // Schaden an alle Kreaturen und Spieler (Skirk-Feuermarschall, rote Quelle)
    for(const p of players){const n=menge(w.n,true,p.pid);sende(p.pid,'feuer',{n,spieler:n})}
  },
  angriffsmana:()=>{meine().filter(istKreatur).forEach(c=>c.tapped=c.float=false);note('Anhaltender Ansturm: Kreaturen enttappt, ihr dürft noch einmal angreifen.')},
  enttappe:w=>{const c=meine().find(x=>x.id===w.ziel);if(c)c.tapped=c.float=false},
  devotion:()=>addMana('R',meine().reduce((s,o)=>s+(o.down?0:((face(o)?.mana_cost||'').match(/\{R\}/g)||[]).length),0)),
  stamm:w=>{const q=meine().find(x=>x.id===w.quelle);addMana('R',meine().filter(o=>istKreatur(o)&&grundwerte(o).typen.includes(q?.wahl||'Goblin')).length)},
};

/* ---------- Aktivierte Fähigkeiten: Kosten und Ziel beim Aktivieren ---------- */
window.faehigkeit=(c,f,los)=>{
  const name=f.vonName||en(c);
  const opfere=(titel,filter,weiter,n=1)=>{const k=meine().filter(filter);
    if(k.length<n)return show(el('b',{textContent:'Dafür fehlt etwas zum Opfern.'}));
    waehle(titel,k,w=>{const tod=w.filter(istKreatur);w.forEach(o=>move(o,'grave'));if(tod.length){rost();sende('*','tod')}weiter()},{max:n,min:n})};
  const ziel=(titel,n,rot)=>zielWahl(`${titel}: ${n} Schaden – Ziel wählen`,{},z=>los({typ:'treffer',an:z.pid,id:z.id,n,rot}));
  const rot=roteQuelle(c),staerke=werte(c,S.pid).p;
  switch(name){
    case'Goblin Trashmaster':return zielWahl('Verschrotter: welches Artefakt zerstören?',{spieler:false,filter:o=>art(o,/Artifact/)},z=>opfere('Einen Goblin opfern',istGoblin,()=>los({typ:'zerstoere',an:z.pid,ziel:z.id})));
    case'Goblin Bombardment':return opfere('Eine Kreatur opfern',istKreatur,()=>ziel('Bombardierung',1,true));
    case'Siege-Gang Lieutenant':return opfere('Einen Goblin opfern',istGoblin,()=>ziel('Belagerungstrupp',1,rot));
    case'Goblin Razerunners':return opfere('Ein Land opfern',o=>art(o,/Land/),()=>los({typ:'marke',quelle:c.id}));
    case'Hobgoblin Bandit Lord':return ziel('Banditenfürst',S.goblinsZug||0,rot);
    case'Spikeshot Goblin':return ziel('Stachelschuss',staerke,rot);
    case'Skirk Fire Marshal':{const k=meine().filter(o=>istGoblin(o)&&!o.tapped);
      if(k.length<5)return show(el('b',{textContent:'Es braucht fünf ungetappte Goblins.'}));
      return waehle('Fünf Goblins tappen',k,w=>{w.forEach(o=>o.tapped=true);los({typ:'feuersturm',n:10})},{max:5,min:5})}
    case'Aggravated Assault':return los({typ:'angriffsmana'});
    case'Dropkick Bomber':return waehle('Welcher Goblin bekommt Flugfähigkeit?',meine().filter(o=>o!==c&&istGoblin(o)),([o])=>o&&los({typ:'fliegen',ziel:o.id}));
    case"Magewright's Stone":return waehle('Welche Kreatur enttappen?',meine().filter(o=>istKreatur(o)&&/\{T\}/.test(texte(o))),([o])=>o&&los({typ:'enttappe',ziel:o.id}));
    case"Patriar's Seal":return waehle('Welche legendäre Kreatur enttappen?',meine().filter(o=>istKreatur(o)&&art(o,/Legendary/)),([o])=>o&&los({typ:'enttappe',ziel:o.id}));
    case'Nykthos, Shrine to Nyx':return los({typ:'devotion'});
    case'Three Tree City':return los({typ:'stamm',quelle:c.id});
  }
  const b=f.wirkt?.match(/^(Goblins|Creatures) you control get \+(\d+)\/\+(\d+)( and gain haste)? until end of turn/);
  los(b?{typ:'bonus',alle:b[1]==='Creatures',p:+b[2],t:+b[3],eile:!!b[4]}:/^Create X 1\/1 red Goblin/.test(f.wirkt||'')?{typ:'goblins'}:null);
};
/* Marvin hat die Fähigkeiten aller anders benannten Kreaturen */
const altFaehigkeiten=faehigkeiten;
faehigkeiten=function(c){
  const eigene=altFaehigkeiten(c);
  if(en(c)!=='Marvin, Murderous Mimic'||!meine().includes(c))return eigene;
  return[...eigene,...meine().filter(q=>q!==c&&istKreatur(q)&&en(q)!==en(c)).flatMap(q=>altFaehigkeiten(q).filter(f=>!f.anlegen).map(f=>({...f,vonName:en(q)})))];
};

/* ---------- Zauber ---------- */
/* Zusatzkosten vor dem Bezahlen: X, Nachwuchs, Überlast */
window.vorZauber=(c,cost,weiter)=>{
  const n=en(c),plus=(k,extra)=>({generic:cost.generic+k,pips:[...cost.pips,...(extra||[])],total:cost.total+k+(extra?.length||0)});
  if(n==='Goblin Offensive')return frageZahl('Großoffensive: wie groß ist X?',Math.max(0,sources().length-cost.total),x=>{c.x_=x;weiter(plus(x))});
  if(n==='Agate Instigator')return show(el('b',{textContent:'Nachwuchs für {1}{R} extra bezahlen?'}),el('div',{},knopf('Ja',()=>{close();c.nachwuchs=true;weiter(plus(1,[['R']]))}),knopf('Nein',()=>{close();weiter(cost)})));
  if(n==='Vandalblast')return show(el('b',{textContent:'Vandalenrandale'}),el('div',{},knopf('Ein Artefakt ({R})',()=>{close();weiter(cost)}),knopf('Überlast ({4}{R})',()=>{close();c.ueber=true;weiter({generic:4,pips:[['R']],total:5})})));
  weiter(cost);
};
window.kostenRegel=(c,cost)=>en(c)==='Deflecting Swat'&&meine().some(q=>q.cmd)?{generic:0,pips:[],total:0}:cost;
/* ohne Manakosten wirken (Dunkelbewohner, Rundvelt, Jeska) */
function gratis(c,extra={}){
  const card={id:c.id,deck:c.deck,k:c.k,seite:0};
  if(/\bLand\b/.test(typeOf(c))){move(c,'field');return changed()}
  zaubern(c,ziel=>{snap();const name=info(c).name;move(c,'stapel');if(extra.exil)c.exil=true;say(`wirkt ${name}.`);stapeln({id:uid(),art:'zauber',name,card:{...card,id:c.id},ziel});changed()});
}
function abwerfen(n){waehle(`${n} Karten abwerfen`,[...Z().hand],w=>{w.forEach(c=>move(c,'grave'));changed()},{max:n,min:Math.min(n,Z().hand.length)})}
function trickserei(verboten){
  const lib=Z().lib;let n=1+rnd(3);const gemahlen=lib.slice(0,n);gemahlen.forEach(c=>move(c,'grave'));
  const exil=[];let treffer=null;
  while(Z().lib.length){const c=Z().lib[0];move(c,'exile');exil.push(c);if(!/\bLand\b/.test(typeOf(c))&&en(c)!==verboten){treffer=c;break}}
  say(`: Trickserei – ${n} Karten in den Friedhof, gefunden: ${treffer?info(treffer).name:'nichts'}.`);
  if(treffer&&confirm(`${info(treffer).name} kostenlos wirken?`))move(treffer,/Instant|Sorcery/.test(typeOf(treffer))?'grave':'field');
  exil.filter(c=>Z().exile.includes(c)).forEach(c=>move(c,'lib'));
}
const eigeneKreaturen=()=>meine().filter(istKreatur).length;
const ZAUBER={
  'Battle Hymn':()=>addMana('R',eigeneKreaturen()),
  'Brightstone Ritual':()=>addMana('R',felder().flatMap(x=>x.f).filter(istGoblin).length),
  'Goblin Offensive':c=>goblins(c.x_||0),
  'Massive Raid':c=>schadenZiel('Großer Raubzug',eigeneKreaturen(),roteQuelle(c)),
  'Goblin War Strike':c=>schadenZiel('Anschlag der Goblins',meine().filter(istGoblin).length,true,null),
  'Blasphemous Act':()=>{for(const p of players)sende(p.pid,'feuer',{n:menge(13,true,p.pid)})},
  'Faithless Looting':()=>{draw(2);abwerfen(2)},
  'Chaos Warp':()=>zielWahl('Chaosschleife: welche Karte?',{spieler:false,filter:o=>!o.down},z=>{sende(z.pid,'mischen',{id:z.id});changed()}),
  'Vandalblast':c=>c.ueber?gegnerListe().forEach(p=>sende(p.pid,'zerstoeren',{alle:true})):
    zielWahl('Vandalenrandale: welches Artefakt?',{spieler:false,filter:o=>art(o,/Artifact/)&&!meine().includes(o)},z=>{sende(z.pid,'zerstoeren',{id:z.id});changed()}),
  'Deflecting Swat':()=>note('Abwehrender Schlag: neues Ziel bitte absprechen.'),
  "Jeska's Will":()=>{
    const mana=()=>{const g=gegnerListe();if(g.length)show(el('b',{textContent:'Mana für die Handkarten welches Gegners?'}),el('div',{},...g.map(p=>knopf(`${p.name} (${others[p.pid]?.hand||0})`,()=>{close();addMana('R',others[p.pid]?.hand||0);changed()}))))};
    const exil=()=>{Z().lib.slice(0,3).forEach(c=>{move(c,'exile');c.darf=1});say('legt drei Karten ins Exil und darf sie diesen Zug spielen.')};
    if(meine().some(q=>q.cmd)){exil();return mana()}
    show(el('b',{textContent:'Jeskas Wille'}),el('div',{},knopf('Mana',()=>{close();mana()}),knopf('Drei Karten ins Exil',()=>{close();exil();changed()})));
  },
};
window.zauberWirkt=(c,it)=>{
  const n=en(c);
  if(n==="Tibalt's Trickery"||n==='Molten Influence')return;
  S.quelle={deck:c.deck,k:c.k};
  ZAUBER[n]?.(c,it);delete c.x_;delete c.ueber;
};
/* Neutralisierzauber: nach dem Verrechnen beim Besitzer des Ziels */
window.gegenzauber=(c,ziel)=>{
  if(!ziel)return;
  if(en(c)==="Tibalt's Trickery"){neutralisiereFern(ziel.id);sende(ziel.von,'trickserei',{name:ziel.card?en(ziel.card):''})}
  if(en(c)==='Molten Influence')sende(ziel.von,'molten',{item:ziel.id,schaden:menge(4,true,ziel.von)});
};
const neutralisiereFern=id=>anfragen({a:'neutralisieren',id});

/* ---------- Karten in Friedhof und Exil ---------- */
/* Länder: nur im eigenen Zug bei leerem Stapel, und nur so viele wie erlaubt */
window.landRegel=(c,weiter)=>{
  if(!window.FREIE_LAENDER&&!(amZug()&&!tisch().stapel.length))return show(el('b',{textContent:`${karteName(c)} geht gerade nicht`}),
    el('div',{textContent:amZug()?'Erst muss der Stapel leer sein.':'Länder spielt man nur im eigenen Zug.'}));
  window.landErlaubt(c,weiter);
};
window.ablageAktionen=(c,von)=>{
  const out=[],ak=(t,f)=>out.push(knopf(t,()=>{close();f()}));
  if(von==='grave'&&en(c)==='Faithless Looting')ak('Rückblende wirken ({2}{R})',()=>nurWennErlaubt(c,false,()=>bezahlen(alsKosten('{2}{R}'),()=>{c.exil=true;const card={id:c.id,deck:c.deck,k:c.k};move(c,'stapel');c.exil=true;stapeln({id:uid(),art:'zauber',name:info(c).name,card});})));
  if(von==='exile'&&c.darf)ak('Aus dem Exil wirken',()=>{const go=()=>gratis(c);
    if(/\bLand\b/.test(typeOf(c)))return landRegel(c,()=>{S.land=true;go()});const k=costOf(c,'exile');delete c.darf;bezahlen(k,go)});
  return out;
};

/* ---------- Zugbeginn und Zugende ---------- */
/* die eine Karte zu Beginn des eigenen Zuges */
window.ziehSegment=()=>{
  S.zieht=false;
  if(!Z().lib.length){S.deckleer=true;say('kann nicht mehr ziehen.');return show(el('b',{textContent:'Deine Bibliothek ist leer: ausgeschieden.'}))}
  const c=Z().lib[0];draw(1);return c;
};
window.neuerZug=ich=>{
  meine().forEach(c=>{delete c.nachgekommen;delete c.schaden;if(c.spiegel){Object.assign(c,c.spiegel);delete c.spiegel}});
  S.goblinsZug=0;
  if(ich){
    S.raeumer=false;S.land=false;
    meine().forEach(c=>{c.neu=false});
    // mit Auto-Passen laufen Enttappen und Ziehen von selbst, sonst macht man beides selbst
    if(S.auto===false){S.zieht=true;note('Du bist am Zug: bitte enttappen und eine Karte ziehen.')}
    else{meine().forEach(c=>{if(!c.lock)c.tapped=c.float=false});ziehSegment()}
    // ausgeliehene Artefakte gehen nach dem nächsten eigenen Zug zurück
    for(const q of habe('Eldrazi Monument'))mitQuelle(q,()=>waehle('Eldrazi-Monument: eine Kreatur opfern',meine().filter(istKreatur),([o])=>{
      if(o){const n=karteName(o);move(o,'grave');rost();sende('*','tod');hinweis(q,n+' geopfert',`${karteName(q)} verlangt am Anfang jedes eigenen Versorgungssegments eine geopferte Kreatur.`)}
      else{move(q,'grave');hinweis(q,karteName(q)+' geopfert',`Keine Kreatur zum Opfern da, deshalb wird ${karteName(q)} selbst geopfert.`)}changed()}));
  }else{
    for(const c of Z().exile)if(c.darf&&!--c.darf)delete c.darf;
    for(const c of [...meine()])if(c.eigner&&!--c.leihe)zurueck(c,'field');
  }
};
/* Auslöser „zu Beginn deines Endsegments“; true = erst abarbeiten */
window.endSegment=()=>{
  if(S.raeumer)return false;
  const k=habe('Goblin Razerunners').filter(c=>c.marken>0);if(!k.length)return false;
  S.raeumer=true;
  for(const c of k)ausloeser(c,`${c.marken} Schaden auf einen Spieler`,{typ:'raeumer',n:c.marken});
  return true;
};
WIRK.raeumer=w=>zielWahl(`Tempotilger: ${w.n} Schaden`,{filter:null},z=>{schadenSpieler(z.pid,w.n,true);changed()});

/* ---------- Kampf ---------- */
/* Kampfschaden an einen Spieler ist angekommen */
window.nachSchaden=(ids,pid)=>{
  // viele Treffer auf einmal ergeben bei Grenzo einen gesammelten Auslöser
  const treffer=meine().filter(q=>ids.includes(q.id));
  for(const g of habe('Grenzo, Havoc Raiser'))if(treffer.length){const n=treffer.length*mal(g);ausloeser(g,`Grenzo, ${n}×: aufstacheln oder oberste Karte ins Exil`,{typ:'grenzo',an:pid,n})}
  for(const c of [...treffer])if(c.kurz?.opfern){const n=karteName(c);move(c,'grave');rost();sende('*','tod');hinweis(c,n+' geopfert','Die Kreatur hat durch Dropkick-Bomber Flugfähigkeit bekommen und Kampfschaden verursacht.')}
  for(const c of treffer){
    const hinein={'Goblin Lackey':/Goblin/,'Warren Instigator':/Goblin/}[en(c)];
    if(hinein)for(let i=0;i<mal(c);i++)ausloeser(c,'Goblin aus der Hand ins Spiel',{typ:'hinein',nurKreatur:en(c)==='Warren Instigator'});
  }
};
WIRK.hinein=w=>waehle('Welcher Goblin kommt aus der Hand ins Spiel?',Z().hand.filter(c=>goblinKarte(c)&&!/Instant|Sorcery/.test(typeOf(c))&&(!w.nurKreatur||/Creature/.test(typeOf(c)))),([c])=>{if(c){say(`bringt ${info(c).name} ins Spiel.`);move(c,'field');changed()}},{min:0});
WIRK.grenzo=w=>show(el('b',{textContent:'Grenzo: was soll passieren?'}),el('div',{},
  knopf(`${w.n||1}× oberste Karte ins Exil`,()=>{close();for(let i=0;i<(w.n||1);i++)sende(w.an,'oberste')}),
  knopf('Kreatur aufstacheln',()=>{close();say(`stachelt eine Kreatur von ${spielerName(w.an)} auf (sie muss beim nächsten Mal angreifen).`)})));

/* ---------- Mana ---------- */
const altYields=yields;
yields=function(c){
  const y=altYields(c);
  if(y&&art(c,/Mountain/)&&meine().some(q=>en(q)==='Gauntlet of Might'))return{...y,n:y.n+1};
  return y;
};

window.WIRK=WIRK;

/* Auffälliger Schnüffler: oberste Karte liegt offen, Goblins dürfen von dort gewirkt werden */
const altAktionen=window.kartenAktionen;
window.kartenAktionen=c=>{
  const out=altAktionen(c);
  if(en(c)==='Conspicuous Snoop'&&Z().lib.length)out.push(knopf('Oberste Karte der Bibliothek',()=>{
    close();const o=Z().lib[0];say(`deckt die oberste Karte auf: ${info(o).name}.`);
    show(el('b',{textContent:'Oberste Karte'}),el('div',{className:'menu'},bigCard(o),...(/Goblin/.test(typeOf(o))&&!/\bLand\b/.test(typeOf(o))?[knopf('Von oben wirken',()=>{close();const k=costOf(o,'lib'),spontan_=spontan(o);
      nurWennErlaubt(o,spontan_,()=>bezahlen(k,()=>gratis(o)))})]:[])));
  }));
  return out;
};

/* ---------- Grundregeln ---------- */
window.landErlaubt=(c,weiter)=>{
  // Magic-Regel: ein Land pro Zug, mehr nur durch einen Karteneffekt (window.FREIE_LAENDER nur für Tests)
  if(!S.land||window.FREIE_LAENDER)return weiter();
  show(el('b',{textContent:'Du hast in diesem Zug schon ein Land gespielt.'}),el('div',{textContent:'Erlaubt ist ein Land pro Zug, außer eine Karte erlaubt ein weiteres.'}));
};
/* Aufräumsegment: höchstens 7 Handkarten */
window.handGrenze=()=>{
  const n=Z().hand.length-7;if(n<=0||window.OHNE_HANDLIMIT)return false; // OHNE_HANDLIMIT nur für Tests
  waehle(`Am Zugende auf 7 Karten: ${n} abwerfen`,[...Z().hand],w=>{w.forEach(c=>move(c,'grave'));say(`wirft ${n} Karte(n) ab.`);changed();$('ende').click()},{max:n,min:n});
  return true;
};
/* Legendenregel und tödlicher Schaden nach Wegfall eines Bonus */
function pruefeZustand(){
  const tot=meine().filter(c=>istKreatur(c)&&(werte(c,S.pid).t<=0||(c.schaden&&schadenAufKarte(c,0))));
  if(tot.length)weg(tot);
  const legenden=new Map();
  for(const c of meine())if(!c.down&&/Legendary/.test(typeOf(c))){const n=en(c);legenden.set(n,[...(legenden.get(n)||[]),c])}
  for(const l of legenden.values())if(l.length>1){
    waehle(`Legendenregel: welche Karte ${karteName(l[0])} bleibt?`,l,([b])=>{l.filter(x=>x!==b).forEach(x=>move(x,x.spiegel?'grave':'grave'));changed()});break}
}
let zustandTimer=0;
const zustandBald=()=>{clearTimeout(zustandTimer);zustandTimer=setTimeout(()=>{if(S)pruefeZustand()},30)};

/* ---------- Schatzmopser und Sardischer Rächer: Karten der Mitspieler ---------- */
const altPay=pay;
pay=function(cost){
  const offen=meine().filter(c=>!c.tapped&&art(c,/Artifact/)&&!c.eigner);
  const ok=altPay(cost);
  if(ok)mopsen(offen.filter(c=>c.tapped));
  return ok;
};
const altTap=tap;
tap=function(c){const vorher=c.tapped;altTap(c);if(!vorher&&c.tapped&&!c.eigner&&art(c,/Artifact/)&&yields(c))mopsen([c])};
function mopsen(liste){
  const dieb=gegnerListe().find(p=>feldVon(p.pid).some(q=>en(q)==='Treasure Nabber'));
  if(!dieb||!liste.length)return;
  for(const c of liste)setTimeout(()=>{
    if(!meine().includes(c))return;
    say(`: ${karteName(c)} geht durch den Schatzmopser an ${dieb.name}.`);
    Z().field.splice(Z().field.indexOf(c),1);
    send({t:'effekt',von:S.pid,an:dieb.pid,was:'leihen',card:view(c)});changed();
  },0);
}
function zurueck(c,zone){
  Z().field.includes(c)&&Z().field.splice(Z().field.indexOf(c),1);
  send({t:'effekt',von:S.pid,an:c.eigner,was:'zurueck',zone,card:{deck:c.deck,k:c.k,id:c.id}});changed();
}
/* Nachricht an die betroffenen Spieler */
window.fremdeKarten=m=>{
  if(m.was==='leihen'){const k=cardIn(m.card),c={id:k.id,deck:k.deck,k:k.k,eigner:m.von,leihe:2};ablegen(c,meine());meine().push(c);say(`übernimmt ${info(c).name}.`)}
  else if(m.was==='zurueck'){const k=cardIn(m.card),c={id:uid(),deck:k.deck,k:k.k,cmd:false};const zone=['field','grave','exile','hand','lib'].includes(m.zone)?m.zone:'field';
    if(zone==='field')ablegen(c,meine());Z()[zone].push(c);say(`bekommt ${info(c).name} zurück.`);if(zone==='grave'&&art(c,/Artifact/))sende('*','artefakt')}
  else if(m.was==='artefakt'){if(m.von!==S.pid)for(const q of habe('Sardian Avenger'))ausloeser(q,'1 Schaden an den Besitzer des Artefakts',{typ:'treffer',an:m.von,n:1,rot:true})}
  else return false;
  return true;
};
/* geliehene Karten kehren beim Verlassen zum Besitzer zurück; Artefakte im Friedhof melden */
const bewegen=move;
move=function(c,to,top){
  const vom=meine().includes(c);
  if(vom&&c.eigner&&to!=='field')return zurueck(c,to);
  const artefakt=vom&&to==='grave'&&art(c,/Artifact/);
  bewegen(c,to,top);
  if(artefakt)send({t:'effekt',von:S.pid,an:'*',was:'artefakt'});
  if(vom||to==='field')zustandBald();
};

/* ---------- Einberufen (Brennende Stadt) ---------- */
const altVorZauber=window.vorZauber;
window.vorZauber=(c,cost,weiter)=>{
  const helfer=meine().filter(o=>istKreatur(o)&&!o.tapped);
  if(!/(^|\n)Convoke/.test(texte(c))||!helfer.length)return altVorZauber(c,cost,weiter);
  waehle('Einberufen: welche Kreaturen helfen mit?',helfer,w=>{
    const pips=[...cost.pips];let generic=cost.generic;
    for(const o of w){o.tapped=true;const i=pips.findIndex(p=>p.some(f=>grundwerte(o).farben.includes(f)));if(i>=0)pips.splice(i,1);else if(generic>0)generic--}
    weiter({generic,pips,total:generic+pips.length});
  },{max:Math.min(helfer.length,cost.total),min:0});
};
