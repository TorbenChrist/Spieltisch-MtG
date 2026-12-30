'use strict';
/* Karten der Decks „Sprossvater Hallimasch“ und „Galadriel“. Zuordnung über den englischen Kartennamen. */
const istName=(c,n)=>en(c).split(' // ')[0]===n;
const mein=n=>meine().filter(c=>istName(c,n));
const alleKarten=()=>felder().flatMap(x=>x.f);
const meineKreaturen=()=>meine().filter(istKreatur);
const istArt=(c,a)=>istKreatur(c)&&grundwerte(c).typen.includes(a);
const istGruen=c=>grundwerte(c).farben.includes('G');
const istLand=c=>!c.down&&/\bLand\b/.test(typeOf(c));
const istWald=c=>istLand(c)&&(/Forest/.test(typeOf(c))||alleKarten().some(q=>istName(q,'Yavimaya, Cradle of Growth')));
const istKarteKreatur=c=>/Creature/.test(typeOf(c));
const staerke=c=>werte(c,S.pid).p;
const kommandeur=c=>!!decks.get(c.deck)?.json.commander.includes(c.k)&&!c.token;

/* ---------- Spielsteine und Marken (mit Verdopplern) ---------- */
const steinFaktor=()=>2**(mein('Parallel Lives').length+mein('Doubling Season').length+alleKarten().filter(q=>istName(q,'Primal Vigor')).length);
function marke(c,n=1){
  if(n>0){n*=2**mein('Doubling Season').length;if(istKreatur(c))n*=2**alleKarten().filter(q=>istName(q,'Primal Vigor')).length}
  c.marken=(c.marken||0)+n;
}
function erzeuge(art,n=1,extra={},deck=S.deck){
  const t=decks.get(deck)?.json.spielsteine.find(s=>s.name.startsWith(art)),neu=[];
  n*=steinFaktor();
  for(let i=0;i<n;i++){const c={id:uid(),token:true,deck,...(t?{k:t.k,name:t.name}:{name:art}),...structuredClone(extra)};move(c,'field');neu.push(c)}
  if(n)say(`erzeugt ${n}× ${art}.`);
  return neu;
}
const sproesslinge=(n=1)=>erzeuge('Saproling',n);
function segenPruefen(){if(!S.segen&&mein('Tendershoot Dryad').length&&meine().length>=10){S.segen=true;say('hat den Segen der Stadt.')}}
const opferKreatur=(titel,filter,weiter,n=1,min=n)=>{
  const k=meine().filter(filter);
  if(k.length<min)return show(el('b',{textContent:'Dafür fehlt etwas zum Opfern.'}));
  waehle(titel,k,w=>{const tod=w.filter(istKreatur);w.forEach(o=>move(o,'grave'));if(tod.length){rost();sende('*','tod')}weiter(w);changed()},{max:n,min});
};

/* ---------- Kreaturtypen, Sonderformen und Werte ---------- */
const TYPEN=['Saproling','Fungus','Elf','Warrior','Human','Druid','Wurm','Beast','Snake','Goat','Squirrel','Dryad','Golem','Construct','Shapeshifter','Cat','Elephant','Dinosaur'];
const altGrundwerte=grundwerte;
grundwerte=function(c){
  const g=altGrundwerte(c);if(c.down)return g;
  if((data(c)?.keywords||decks.get(c.deck)?.byK.get(c.k)?.info?.keywords||[]).includes('Changeling'))g.typen=[...new Set([...g.typen,...TYPEN])];
  if(c.xx){g.p=c.xx;g.t=c.xx}
  return g;
};
const altIstKreatur=istKreatur;
istKreatur=function(c){
  if(c.wahl==='__wald'||c.verzaubert)return false;
  if(!c.down&&istName(c,'Nylea, God of the Hunt')){
    const f=felder().find(x=>x.f.some(o=>o.id===c.id))?.f||[];
    if(f.reduce((s,o)=>s+(o.down?0:((face(o)?.mana_cost||'').match(/G/g)||[]).length),0)<5)return false;
  }
  return altIstKreatur(c);
};
const altWerte=werte;
werte=function(c,pid,angreifer=[]){
  const g=altWerte(c,pid,angreifer);
  if(c.down||!istKreatur(c))return g;
  const f=felder().find(x=>x.pid===pid)?.f||[],n=en(c);
  const artefakt=o=>!o.down&&(/Artifact/.test(typeOf(o))||(o.token&&istName(o,'Construct')));
  for(const q of f){
    if(q.down)continue;const anderer=q.id!==c.id,name=en(q).split(' // ')[0];
    if(name==='Adaptive Automaton'&&anderer&&q.wahl&&g.typen.includes(q.wahl)){g.p++;g.t++}
    if(name==='Sporecrown Thallid'&&anderer&&(g.typen.includes('Fungus')||g.typen.includes('Saproling'))){g.p++;g.t++}
    if(name==='Tendershoot Dryad'&&g.typen.includes('Saproling')&&(f.length>=10||(pid===S.pid&&S.segen))){g.p+=2;g.t+=2}
    if(name==='Thunderfoot Baloth'&&f.some(kommandeur)){g.p+=2;g.t+=2;if(anderer)g.kw.add('Trample')}
    if(name==='Beastmaster Ascension'&&(q.marken||0)>=7){g.p+=5;g.t+=5}
    if(name==='Saryth, the Viper\'s Fang'&&anderer)g.kw.add(c.tapped?'Deathtouch':'Hexproof');
    if(name==='Asceticism')g.kw.add('Hexproof');
    if(name==='Bellowing Tanglewurm'&&anderer&&g.farben.includes('G'))g.kw.add('Intimidate');
    if(q.an===c.id){
      if(name==='Skullclamp'){g.p++;g.t--}
      if(name==='Swiftfoot Boots'){g.kw.add('Haste');g.kw.add('Hexproof')}
      if(name==='Stoneforge Masterwork'){
        const m=f.filter(o=>o.id!==c.id&&istKreatur(o)&&grundwerte(o).typen.some(a=>g.typen.includes(a))).length;g.p+=m-1;g.t+=m-1}
      if(name==="Commander's Plate"){
        const d=decks.get(q.deck),id=d?.json.commander.flatMap(k=>d.byK.get(k)?.info?.color_identity||[])||[];
        g.schutz=[...new Set([...(g.schutz||[]),...'WUBRG'.split('').filter(x=>!id.includes(x))])]}
    }
  }
  if(g.typen.includes('Elf')&&alleKarten().some(q=>q.id!==c.id&&istName(q,'Elvish Champion')))g.kw.add('Forestwalk');
  if(c.token&&n==='Construct'){const m=f.filter(artefakt).length;g.p+=m;g.t+=m}
  return g;
};

/* ---------- Mana ---------- */
const altYields2=yields;
yields=function(c){
  if(c.down)return null;
  if(c.wahl==='__wald')return{n:1,colors:['G']};
  const meins=meine().includes(c);
  if(istName(c,'Growing Rites of Itlimoc')&&c.seite)return{n:Math.max(1,meineKreaturen().length),colors:['G']};
  if(istKreatur(c)){
    const darf=meins&&(mein('Cryptolith Rite').length||mein('Enduring Vitality').length||(c.token&&mein('Springleaf Parade').length));
    return darf&&(!c.neu||werte(c,S.pid).kw.has('Haste'))?{n:1,colors:['W','U','B','R','G']}:null;
  }
  const y=altYields2(c);
  if(istLand(c)&&alleKarten().some(q=>istName(q,'Yavimaya, Cradle of Growth')))return y?{...y,colors:[...new Set([...y.colors,'G'])]}:{n:1,colors:['G']};
  return y;
};
const altSources=sources;
sources=function(){
  const out=altSources();
  for(const a of meine()){
    if(!a.an||!(istName(a,'Wild Growth')||istName(a,'Utopia Sprawl')))continue;
    const land=meine().find(c=>c.id===a.an);
    if(land&&(!land.tapped||land.float)&&yields(land))out.push({colors:[istName(a,'Wild Growth')?'G':a.wahl||'G'],card:land});
  }
  return out;
};
const altTap2=tap;
tap=function(c){
  const vorher=c.tapped;altTap2(c);
  // Zusatzmana von Verzauberungen, wenn das Land von Hand getappt wird
  if(!vorher&&c.tapped&&yields(c))for(const a of meine())if(a.an===c.id&&(istName(a,'Wild Growth')||istName(a,'Utopia Sprawl')))note(`${karteName(a)}: zusätzliches Mana wird beim Bezahlen mitgezählt.`);
};

/* ---------- Schutz und Leben ---------- */
const altLeben=leben;
leben=function(n){if(S.schutz){note('Schutz vor allem: dein Lebensstand ändert sich nicht.');return}altLeben(n)};
const lebenPlus=n=>{if(S.schutz||!n)return;S.life+=n;say(`erhält ${n} Leben, jetzt ${S.life}.`)};

/* ---------- Ziele: fremde fluchsichere Karten sind kein Ziel ---------- */
const altZielWahl=zielWahl;
zielWahl=function(titel,opt={},fertig){
  const filter=opt.filter===undefined?istKreatur:opt.filter;
  return altZielWahl(titel,{...opt,filter:filter&&(o=>{if(!filter(o))return false;
    const x=felder().find(x=>x.f.some(q=>q.id===o.id));
    if(!x||x.pid===S.pid||o.down)return true;
    return !(istKreatur(o)?werte(o,x.pid).kw:new Set(o.kurz?.kw||[])).has('Hexproof')})},fertig);
};
const bleibend=(titel,filter,fertig)=>zielWahl(titel,{spieler:false,filter:o=>!o.down&&filter(o)},z=>{fertig(z);changed()});

/* ---------- Betreten und Verlassen ---------- */
const altBetritt=betritt;
betritt=function(c){
  altBetritt(c);
  // „kommt mit einer zusätzlichen Marke“ gilt sofort
  if(istKreatur(c))for(const q of mein('Metallic Mimic'))if(q!==c&&q.wahl&&grundwerte(c).typen.includes(q.wahl))marke(c,1);
  setTimeout(()=>{if(S&&meine().includes(c)){kamIns(c);changed()}},0);
};
function anHaengen(a,titel,filter){
  const k=meine().filter(o=>o!==a&&filter(o));
  if(!k.length){note('Kein passendes Ziel: die Verzauberung geht in den Friedhof.');return move(a,'grave')}
  waehle(titel,k,([z])=>{if(z){a.an=z.id;a.x=z.x;a.y=Math.max(0,(z.y||0)-.18)}else move(a,'grave');changed()});
}
function kamIns(c){
  const n=en(c).split(' // ')[0],tun=(q,text,w)=>{for(let i=0;i<(istKreatur(q)?mal(q):1);i++)ausloeser(q,text,w)};
  if(istKreatur(c)){
    for(const q of [...meine()]){
      const name=en(q).split(' // ')[0],andere=q!==c;
      if(name==='Champion of Lambholt'&&andere)tun(q,'+1/+1-Marke auf Champion von Lammholt',{typ:'markeauf',ziel:q.id,n:1});
      if(name==='Galadriel, Light of Valinor'&&andere)tun(q,'Allianz: eine Möglichkeit wählen',{typ:'allianz',quelle:q.id});
      if(name==='Tribute to the World Tree')tun(q,`${karteName(c)}: Karte ziehen oder zwei Marken`,{typ:'tribut',ziel:c.id});
      if(name==='Sylvan Anthem'&&istGruen(c))tun(q,'Hellsicht 1',{typ:'hellsicht',n:1});
    }
  }
  if(n==='Craterhoof Behemoth')tun(c,'Trampelschaden und +X/+X',{typ:'kraterhuf'});
  if(n==='Springleaf Parade'){const x=c.x_||0;delete c.x_;if(x)tun(c,`${x} Gestaltwandler erzeugen`,{typ:'steine',art:'Shapeshifter',n:x})}
  if(n==='Growing Rites of Itlimoc'&&!c.seite)tun(c,'Obere vier Karten ansehen',{typ:'riten'});
  if(n==='Mycoloth'){
    const k=meineKreaturen().filter(o=>o!==c);
    if(k.length)waehle('Verschlingen 2: welche Kreaturen opfern?',k,w=>{w.forEach(o=>move(o,'grave'));if(w.length){rost();sende('*','tod');marke(c,2*w.length)}changed()},{max:k.length,min:0,knopftext:'Fertig (auch keine)'});
  }
  if(n==='Wild Growth')anHaengen(c,'Wildwuchs an welches Land?',istLand);
  if(n==='Utopia Sprawl')anHaengen(c,'Utopia-Ausbreitung an welchen Wald?',istWald);
  if(n==='Song of the Dryads'){
    const liste=felder().flatMap(x=>x.f.map(o=>({o,pid:x.pid}))).filter(x=>x.o!==c&&!x.o.down);
    waehle('Lied der Dryaden: welche Karte wird ein Wald?',liste.map(x=>x.o),([z])=>{
      if(!z)return move(c,'grave');const x=liste.find(x=>x.o===z);c.an=z.id;c.ziel={pid:x.pid,id:z.id};sende(x.pid,'wald',{id:z.id});changed()});
  }
  if(n==='The One Ring'&&c.gewirkt){S.schutz=true;say('hat bis zum nächsten eigenen Zug Schutz vor allem.')}
  delete c.gewirkt;
  if(n==="Urza's Saga")marke(c,1);
  if(istLand(c)){
    for(const q of mein('City of Traitors'))if(q!==c){say('opfert die Stadt der Verräter.');move(q,'grave');hinweis(q,karteName(q)+' geopfert',`Es wurde ein weiteres Land gespielt (${karteName(c)}). Dann muss ${karteName(q)} geopfert werden.`)}
    if(n==='Oran-Rief, the Vastwood')c.tapped=true;
    if(n==='Castle Garenbrig'&&!meine().some(o=>o!==c&&istWald(o)))c.tapped=true;
  }
  segenPruefen();
}
const altMove2=move;
move=function(c,to,top){
  const vom=meine().includes(c),tod=vom&&to==='grave';
  const klemmen=tod&&istKreatur(c)?mein('Skullclamp').filter(q=>q.an===c.id):[];
  const lebt=tod&&istName(c,'Enduring Vitality')&&!c.verzaubert&&istKreatur(c);
  const lied=vom&&istName(c,'Song of the Dryads')&&c.ziel;
  if(vom){delete c.verzaubert;if(c.wahl==='__wald')delete c.wahl;delete c.sporen;delete c.ziel}
  altMove2(c,to,top);
  if(lied)sende(lied.pid,'waldweg',{id:lied.id});
  for(const q of klemmen)setTimeout(()=>ausloeser(q,'Zwei Karten ziehen',{typ:'zieh',n:2}),0);
  if(lebt)setTimeout(()=>{if(Z().grave.includes(c)){c.verzaubert=true;move(c,'field');say('Andauernde Vitalität kehrt als Verzauberung zurück.');changed()}},0);
  // Verzauberungen ohne ihr Ziel gehen in den Friedhof
  if(vom)setTimeout(()=>{for(const a of [...meine()])if((istName(a,'Wild Growth')||istName(a,'Utopia Sprawl'))&&!a.an){move(a,'grave');hinweis(a,karteName(a)+' geht in den Friedhof','Das verzauberte Land hat das Spielfeld verlassen.');changed()}},0);
};

/* ---------- Auslöser und Wirkungen ---------- */
const hellsicht=(n,danach)=>{const o=Z().lib.slice(0,n);if(!o.length)return danach?.();say(`wendet Hellsicht ${o.length} an.`);
  // erst wenn das Fenster zu ist, geht es weiter (egal über welchen Knopf)
  setTimeout(()=>{topCards(o);const uhr=setInterval(()=>{if($('modal').style.display!=='none')return;clearInterval(uhr);elrond(o.length);danach?.();changed()},300)},0)};
/* Elrond: nach jeder Hellsicht Marken auf bis zu X Kreaturen */
function elrond(x){for(const q of mein('Elrond, Master of Healing'))for(let i=0;i<mal(q);i++)ausloeser(q,`Marken auf bis zu ${x} Kreaturen`,{typ:'elrond',n:x})}
const pumpen=(c,p,t,kw=[],von)=>{kurzAuf(c);if(von?.k)(c.kurz.von||=[]).push(von);c.kurz.p+=p;c.kurz.t+=t;c.kurz.kw.push(...kw)};
const insSpiel=(c,getappt)=>{say(`bringt ${info(c).name} ins Spiel.`);move(c,'field');if(getappt)c.tapped=true};
function sucheAufsFeld(titel,filter,{getappt=false,max=1}={}){
  suche(titel,filter,w=>{w.forEach(c=>insSpiel(c,getappt));shuffle();changed()},{max,alle:max>1});
}
const basisland=c=>/Basic.*Land/.test(typeOf(c));
Object.assign(WIRK,{
  markeauf:w=>{const c=meine().find(x=>x.id===w.ziel);if(c)marke(c,w.n)},
  steine:w=>erzeuge(w.art,w.n),
  zieh:w=>{draw(w.n);say(`zieht ${w.n} Karte(n).`)},
  hellsicht:w=>hellsicht(w.n),
  tribut:w=>{const c=meine().find(x=>x.id===w.ziel);if(!c)return;if(staerke(c)>=3){draw(1);say('zieht eine Karte.')}else marke(c,2)},
  allianz:w=>{
    const zug=S.allianz||(S.allianz=[]),wahl=[['mana','{G}{G}{G} erzeugen',()=>addMana('G',3)],['marken','+1/+1-Marke auf jede Kreatur',()=>meineKreaturen().forEach(c=>marke(c,1))],
      ['karte','Hellsicht 2, dann ziehen',()=>hellsicht(2,()=>{draw(1);say('zieht eine Karte.')})]].filter(x=>!zug.includes(x[0]));
    if(!wahl.length)return note('Allianz: alle Möglichkeiten sind in diesem Zug schon gewählt.');
    show(el('b',{textContent:'Galadriel: was soll passieren?'}),el('div',{},...wahl.map(([k,t,f])=>knopf(t,()=>{close();zug.push(k);f();changed()}))));
  },
  kraterhuf:()=>{const x=meineKreaturen().length;meineKreaturen().forEach(c=>pumpen(c,x,x,['Trample']));say(`Kreaturen erhalten +${x}/+${x} und Trampelschaden.`)},
  riten:()=>{const o=Z().lib.slice(0,4);waehle('Eine Kreaturenkarte auf die Hand?',o,([c])=>{
    if(c&&istKarteKreatur(c)){say(`zeigt ${info(c).name} und nimmt sie auf die Hand.`);move(c,'hand')}
    o.filter(x=>Z().lib.includes(x)).forEach(x=>move(x,'lib'));changed()},{min:0})},
  verwandeln:w=>{const c=meine().find(x=>x.id===w.quelle);if(c){c.seite=1;c.tapped=false;say('verwandelt die Riten in Itlimoc, Wiege der Sonne.')}},
  spore:w=>{const c=meine().find(x=>x.id===w.ziel);if(c){c.sporen=(c.sporen||0)+2**mein('Doubling Season').length;note(`${karteName(c)}: ${c.sporen} Sporenmarken.`)}},
  mycoloth:w=>{const c=meine().find(x=>x.id===w.ziel);if(c&&c.marken>0)sproesslinge(c.marken)},
  ringschaden:w=>{const c=meine().find(x=>x.id===w.ziel);if(c?.marken>0)leben(c.marken)},
  bibliothek:()=>show(el('b',{textContent:'Sylvan-Bibliothek: zwei zusätzliche Karten ziehen?'}),el('div',{},knopf('Ja',()=>{close();
    const neu=Z().lib.slice(0,2);draw(2);const gezogen=[...new Set([...neu,...(S.gezogen||[]).map(id=>Z().hand.find(c=>c.id===id)).filter(Boolean)])].filter(c=>Z().hand.includes(c));
    waehle('Zwei davon: behalten (4 Leben) oder zurücklegen?',gezogen,w=>{
      const zurueck_=(i)=>{if(i>=w.length){changed();return}
        show(el('b',{textContent:info(w[i]).name}),el('div',{},knopf('4 Leben bezahlen',()=>{close();leben(4);zurueck_(i+1)}),knopf('Oben auf die Bibliothek',()=>{close();move(w[i],'lib',true);zurueck_(i+1)})))};
      zurueck_(0)},{max:2,min:Math.min(2,gezogen.length)});changed()}),knopf('Nein',()=>close()))),
  saga:w=>{const c=meine().find(x=>x.id===w.quelle);if(!c)return;
    suche('Artefakt mit Manabetrag 0 oder 1 suchen',k=>/Artifact/.test(typeOf(k))&&mw(k)<=1&&!/\{[WUBRG]/.test(face(k).mana_cost||''),([a])=>{if(a)insSpiel(a);shuffle();move(c,'grave');say('opfert Urzas Sage.');hinweis(c,karteName(c)+' geopfert','Die Sage hat ihr letztes Kapitel (III) erreicht.');changed()})},
  paradigma:()=>show(el('b',{textContent:'Keimungs-Praktikum: Kopie kostenlos wirken?'}),el('div',{},knopf('Ja',()=>{close();meineKreaturen().forEach(c=>marke(c,2));say('wirkt eine Kopie des Keimungs-Praktikums.');changed()}),knopf('Nein',()=>close()))),
  pflanze:w=>sende(w.an,'pumpen',{id:w.ziel,p:w.p,t:w.t,kw:w.kw||[]}),
  holen:w=>sucheAufsFeld(w.arten.join(' oder ')+' suchen',c=>w.arten.some(a=>typeOf(c).includes(a))),
  enttappen2:w=>sende(w.an,'enttappen',{id:w.ziel}),
  regen:w=>sende(w.an,'pumpen',{id:w.ziel,p:0,t:0,kw:['Indestructible']}),
  dino:()=>{for(const c of meineKreaturen().filter(c=>istArt(c,'Elf'))){const g=altGrundwerte(c);pumpen(c,5-g.p,5-g.t)}},
  oranrief:()=>{const k=meineKreaturen().filter(c=>c.neu&&istGruen(c));k.forEach(c=>marke(c,1));say(`legt +1/+1-Marken auf ${k.length} Kreaturen.`)},
  ring:w=>{const c=meine().find(x=>x.id===w.quelle);if(!c)return;marke(c,1);draw(c.marken);say(`zieht ${c.marken} Karte(n).`)},
  sproessling:()=>sproesslinge(1),
  heil:()=>{lebenPlus(2);draw(1);say('zieht eine Karte.')},
});

/* ---------- Aktivierte Fähigkeiten ---------- */
const altFaehigkeit=window.faehigkeit;
window.faehigkeit=(c,f,los)=>{
  const n=(f.vonName||en(c)).split(' // ')[0];
  const fetch={'Misty Rainforest':['Forest','Island'],'Verdant Catacombs':['Swamp','Forest'],'Windswept Heath':['Forest','Plains'],'Wooded Foothills':['Mountain','Forest'],
    'Arid Mesa':['Mountain','Plains'],'Flooded Strand':['Plains','Island'],'Marsh Flats':['Plains','Swamp'],'Polluted Delta':['Island','Swamp'],'Scalding Tarn':['Island','Mountain']}[n];
  if(fetch){leben(1);move(c,'grave');return los({typ:'holen',arten:fetch})}
  const ziel=(titel,filter,typ,extra={})=>zielWahl(titel,{spieler:false,filter},z=>los({typ,an:z.pid,ziel:z.id,...extra}));
  const graveKreaturen=()=>Z().grave.filter(istKarteKreatur);
  switch(n){
    case'Nylea, God of the Hunt':return ziel('Welche Kreatur bekommt +2/+2?',istKreatur,'pflanze',{p:2,t:2});
    case'Psychotrope Thallid':return opferKreatur('Einen Sprössling opfern',o=>istArt(o,'Saproling'),()=>los({typ:'zieh',n:1}));
    case"Saryth, the Viper's Fang":return ziel('Was enttappen?',o=>o.id!==c.id&&(istKreatur(o)||istLand(o)),'enttappen2');
    case'Asceticism':return ziel('Welche Kreatur regenerieren?',istKreatur,'regen');
    case'Fungal Plots':
      if(/Exile a creature card/.test(f.text)){
        if(!graveKreaturen().length)return show(el('b',{textContent:'Keine Kreaturenkarte im Friedhof.'}));
        return waehle('Kreaturenkarte ins Exil',graveKreaturen(),([k])=>{if(k){move(k,'exile');los({typ:'sproessling'})}})}
      return opferKreatur('Zwei Sprösslinge opfern',o=>istArt(o,'Saproling'),()=>los({typ:'heil'}),2);
    case'Night Soil':
      if(graveKreaturen().length<2)return show(el('b',{textContent:'Es braucht zwei Kreaturenkarten in deinem Friedhof.'}));
      return waehle('Zwei Kreaturenkarten ins Exil',graveKreaturen(),w=>{if(w.length===2){w.forEach(k=>move(k,'exile'));los({typ:'sproessling'})}},{max:2,min:2});
    case'Allosaurus Shepherd':return los({typ:'dino'});
    case'Arbor Elf':return ziel('Welchen Wald enttappen?',istWald,'enttappen2');
    case'Oran-Rief, the Vastwood':return los({typ:'oranrief'});
    case'The One Ring':return los({typ:'ring',quelle:c.id});
    case'Three Tree City':return los({typ:'stamm',quelle:c.id});
  }
  altFaehigkeit(c,f,los);
};
WIRK.stamm=w=>{const q=meine().find(x=>x.id===w.quelle),n=meine().filter(o=>istKreatur(o)&&grundwerte(o).typen.includes(q?.wahl)).length;
  const farbe=(decks.get(q?.deck)?.json.commander.flatMap(k=>decks.get(q.deck).byK.get(k)?.info?.color_identity||[])||[])[0]||'R';addMana(farbe,n);say(`erzeugt ${n} Mana.`)};

/* ---------- Knöpfe für Fähigkeiten, die das Spiel nicht aus dem Text liest ---------- */
const altAktionen2=window.kartenAktionen;
window.kartenAktionen=c=>{
  const out=altAktionen2(c),n=en(c).split(' // ')[0],ak=(t,f)=>out.push(knopf(t,()=>{close();f();changed()}));
  if(n==="Ashnod's Altar")ak('Kreatur opfern: {C}{C}',()=>opferKreatur('Eine Kreatur opfern',istKreatur,()=>addMana('C',2)));
  const farbwahl=()=>show(el('b',{textContent:'Welche Farbe?'}),el('div',{},...Object.entries(FARBNAMEN).map(([k,t])=>knopf(t,()=>{close();addMana(k,1);changed()}))));
  if(n==='Phyrexian Altar')ak('Kreatur opfern: 1 Mana',()=>opferKreatur('Eine Kreatur opfern',istKreatur,farbwahl));
  if(n==='Utopia Mycon')ak('Sprössling opfern: 1 Mana',()=>opferKreatur('Einen Sprössling opfern',o=>istArt(o,'Saproling'),farbwahl));
  if(n==='Utopia Mycon'||n==='Psychotrope Thallid'){
    ak(`Sporenmarken: ${c.sporen||0} (+1)`,()=>c.sporen=(c.sporen||0)+1);
    if((c.sporen||0)>=3)ak('3 Sporen entfernen: Sprössling',()=>{c.sporen-=3;stapeln({id:uid(),art:'faehigkeit',name:karteName(c),text:'Einen Sprössling erzeugen',card:{id:c.id,deck:c.deck,k:c.k}},{typ:'sproessling'})});
  }
  if(n==='Castle Garenbrig')ak('{2}{G}{G}, {T}: sechs grünes Mana',()=>{if(c.tapped)return note('Schon getappt.');c.tapped=true;c.float=false;bezahlen(alsKosten('{2}{G}{G}'),()=>addMana('G',6))});
  if(n==="Urza's Saga"&&(c.marken||0)>=2)ak('{2}, {T}: Konstrukt erzeugen',()=>{if(c.tapped)return note('Schon getappt.');c.tapped=true;c.float=false;bezahlen(alsKosten('{2}'),()=>stapeln({id:uid(),art:'faehigkeit',name:karteName(c),text:'Ein Konstrukt erzeugen',card:{id:c.id,deck:c.deck,k:c.k}},{typ:'steine',art:'Construct',n:1}))});
  return out;
};
/* Boseiju: aus der Hand abwerfen */
window.handAktionen=c=>{
  if(!istName(c,'Boseiju, Who Endures'))return[];
  const legenden=meine().filter(o=>istKreatur(o)&&/Legendary/.test(typeOf(o))).length;
  return[knopf(`Kanalisieren ({${Math.max(0,1-legenden)}}{G}): etwas zerstören`,()=>{close();bleibend('Artefakt, Verzauberung oder Nichtstandardland eines Gegners',
    o=>!meine().includes(o)&&/Artifact|Enchantment|Land/.test(typeOf(o))&&!basisland(o),z=>{bezahlen(alsKosten(legenden?'{G}':'{1}{G}'),()=>{move(c,'grave');say('kanalisiert Boseiju.');sende(z.pid,'weg2',{id:z.id,land:true})})})})];
};
const altAblage=window.ablageAktionen;
window.ablageAktionen=(c,von)=>{
  const out=altAblage(c,von);
  if(von==='grave'&&istName(c,'Quilled Greatwurm'))out.push(knopf('Aus dem Friedhof wirken (6 Marken entfernen)',()=>{close();
    const k=meineKreaturen().filter(o=>o.marken>0),summe=k.reduce((s,o)=>s+o.marken,0);
    if(summe<6)return show(el('b',{textContent:`Du hast nur ${summe} Marken auf Kreaturen, es braucht 6.`}));
    nurWennErlaubt(c,false,()=>bezahlen(costOf(c,'grave'),()=>{let rest=6;for(const o of k){const x=Math.min(rest,o.marken);o.marken-=x;rest-=x}gratis(c)}));
  }));
  return out;
};

/* ---------- Zauber: Zusatzkosten ---------- */
const altVorZauber2=window.vorZauber;
window.vorZauber=(c,cost,weiter)=>{
  const n=en(c).split(' // ')[0],plus=(k,pips=[])=>({generic:cost.generic+k,pips:[...cost.pips,...pips],total:cost.total+k+pips.length});
  const mit=k=>altVorZauber2(c,k,weiter);
  if(['Chord of Calling','Finale of Devastation',"Green Sun's Zenith",'Springleaf Parade','Haldir, Lórien Lieutenant','Arboreal Alliance'].includes(n))
    return frageZahl(`${karteName(c)}: wie groß ist X?`,Math.max(sources().length+(n==='Chord of Calling'?meineKreaturen().length:0)-cost.total,0),x=>{c.x_=x;mit(plus(x))});
  if(n==='Sprout Swarm')return show(el('b',{textContent:'Rückkauf für {3} bezahlen? (Karte kommt zurück auf die Hand)'}),el('div',{},knopf('Ja',()=>{close();c.rueckkauf=true;mit(plus(3))}),knopf('Nein',()=>{close();mit(cost)})));
  if(n==="Galadriel's Dismissal")return show(el('b',{textContent:'Bonus für {2}{W} bezahlen? (alle Kreaturen eines Spielers)'}),el('div',{},knopf('Ja',()=>{close();c.kicker=true;mit(plus(2,[['W']]))}),knopf('Nein',()=>{close();mit(cost)})));
  if(n==='Natural Order'){
    const k=meineKreaturen().filter(istGruen);
    if(!k.length)return show(el('b',{textContent:'Dafür musst du eine grüne Kreatur opfern.'}));
    return opferKreatur('Natürliche Ordnung: grüne Kreatur opfern',o=>istKreatur(o)&&istGruen(o),()=>mit(cost));
  }
  if(n==='Force of Vigor'&&!amZug()){
    const gruen=Z().hand.filter(o=>o!==c&&/\{G\}/.test(face(o)?.mana_cost||''));
    if(gruen.length)return show(el('b',{textContent:'Statt Mana eine grüne Handkarte ins Exil?'}),el('div',{},knopf('Ja',()=>{close();waehle('Welche Karte?',gruen,([k])=>{if(k){move(k,'exile');weiter({generic:0,pips:[],total:0})}})}),knopf('Nein',()=>{close();mit(cost)})));
  }
  mit(cost);
};
const altKosten=window.kostenRegel;
window.kostenRegel=(c,cost)=>['Fierce Guardianship','Flawless Maneuver','Obscuring Haze'].includes(en(c))&&meine().some(kommandeur)?{generic:0,pips:[],total:0}:altKosten(c,cost);

/* ---------- Zauber: Wirkung ---------- */
const meinePump=(p,t,kw,filter=istKreatur)=>meine().filter(filter).forEach(c=>pumpen(c,p,t,kw));
const zielPump=(titel,p,t,kw)=>{const von=S.quelle;bleibend(titel,istKreatur,z=>sende(z.pid,'pumpen',{id:z.id,p,t,kw,karte:von}))};
const phaseRaus=liste=>{
  S.phasiert=S.phasiert||[];
  for(const c of liste){const i=meine().indexOf(c);if(i>=0){meine().splice(i,1);S.phasiert.push(c)}}
  if(liste.length)say(`: ${liste.length} Karte(n) verschwinden durch Phasing bis zum nächsten eigenen Zug.`);
};
const zerstoereZiel=(titel,filter,stein,fertig)=>bleibend(titel,filter,z=>{sende(z.pid,'weg2',{id:z.id,stein,deck:S.deck});fertig?.(z)});
Object.assign(ZAUBER,{
  "Akroma's Will":()=>{
    const a=()=>meinePump(0,0,['Flying','Vigilance','Double strike']),b=()=>meine().forEach(c=>pumpen(c,0,0,['Lifelink','Indestructible'])),schutz=()=>meineKreaturen().forEach(c=>c.kurz.kw.push('Protection'));
    if(meine().some(kommandeur)){a();b();schutz();return say('Kreaturen: Flug, Wachsamkeit, Doppelschlag, Lebensverknüpfung, unzerstörbar.')}
    show(el('b',{textContent:'Akromas Wille'}),el('div',{},knopf('Flug, Wachsamkeit, Doppelschlag',()=>{close();a();changed()}),knopf('Lebensverknüpfung, unzerstörbar, Schutz',()=>{close();b();schutz();changed()})));
  },
  'Beast Within':()=>zerstoereZiel('Bestie: welche Karte zerstören?',()=>true,'Beast'),
  'Generous Gift':()=>zerstoereZiel('Geschenk: welche Karte zerstören?',()=>true,'Elephant'),
  'Flawless Maneuver':()=>meinePump(0,0,['Indestructible']),
  'Galadhrim Ambush':()=>{
    const x=S.verteidigung?S.verteidigung.angreifer.length:S.angriff?S.angriffZahl||0:0;
    frageZahl(`Wie viele Kreaturen greifen an? (erkannt: ${x})`,30,n=>{erzeuge('Elf Warrior',n);changed()});
    sende('*','nebel',{art:'nichtElf'});
  },
  "Galadriel's Dismissal":c=>{
    if(!c.kicker)return bleibend('Welche Kreatur verschwindet?',istKreatur,z=>sende(z.pid,'phase',{id:z.id}));
    delete c.kicker;show(el('b',{textContent:'Wessen Kreaturen verschwinden?'}),el('div',{},...players.map(p=>knopf(p.pid===S.pid?'Meine':p.name,()=>{close();sende(p.pid,'phase',{});changed()}))));
  },
  'Growth Spiral':()=>{draw(1);waehle('Ein Land aus der Hand ins Spiel?',Z().hand.filter(k=>/\bLand\b/.test(typeOf(k))),([k])=>{if(k){insSpiel(k);changed()}},{min:0})},
  'Heroic Intervention':()=>meine().forEach(c=>pumpen(c,0,0,['Hexproof','Indestructible'])),
  'Inspiring Call':()=>{const k=meineKreaturen().filter(c=>c.marken>0);draw(k.length);k.forEach(c=>pumpen(c,0,0,['Indestructible']));say(`zieht ${k.length} Karte(n).`)},
  'Obscuring Haze':()=>sende('*','nebel',{art:'gegner'}),
  'Path to Exile':()=>bleibend('Weg ins Exil: welche Kreatur?',istKreatur,z=>sende(z.pid,'exil',{id:z.id,land:true})),
  'Swords to Plowshares':()=>bleibend('Schwerter: welche Kreatur?',istKreatur,z=>sende(z.pid,'exil',{id:z.id,leben:true})),
  "Teferi's Protection":c=>{S.schutz=true;c.exil=true;say('ist bis zum nächsten eigenen Zug geschützt.');phaseRaus([...meine()])},
  'Chord of Calling':c=>sucheAufsFeld(`Kreatur mit Manabetrag bis ${c.x_||0}`,k=>istKarteKreatur(k)&&mw(k)<=(c.x_||0)),
  'Force of Vigor':()=>{
    const art_=o=>/Artifact|Enchantment/.test(typeOf(o));
    zerstoereZiel('Erstes Ziel: Artefakt oder Verzauberung',art_,null,z=>setTimeout(()=>zerstoereZiel('Zweites Ziel (oder daneben tippen)',o=>art_(o)&&o.id!==z.id,null),0));
  },
  'Get a Leg Up':()=>{const x=meineKreaturen().length;zielPump(`+${x}/+${x} und Reichweite für`,x,x,['Reach'])},
  'Might of the Masses':()=>{const x=meineKreaturen().length;zielPump(`+${x}/+${x} für`,x,x,[])},
  "Hunter's Insight":()=>waehle('Welche deiner Kreaturen?',meineKreaturen(),([k])=>{if(k){(S.einblick||=[]).push(k.id);changed()}}),
  'Second Harvest':()=>{for(const c of meine().filter(c=>c.token))erzeuge((c.name||'').replace(/\s*\d+\/\d+/,''),1,{},c.deck)},
  'Sprout Swarm':c=>{sproesslinge(1);if(c.rueckkauf){c.zurHand=true;delete c.rueckkauf}},
  'Veil of Summer':()=>{meine().forEach(c=>pumpen(c,0,0,[]));show(el('b',{textContent:'Hat ein Gegner in diesem Zug einen blauen oder schwarzen Zauber gewirkt?'}),el('div',{},knopf('Ja, Karte ziehen',()=>{close();draw(1);say('zieht eine Karte.');changed()}),knopf('Nein',()=>close())))},
  'Worldly Tutor':()=>suche('Kreatur suchen (kommt oben auf die Bibliothek)',istKarteKreatur,([k])=>{shuffle();if(k){move(k,'lib',true);say(`legt ${info(k).name} oben auf die Bibliothek.`)}changed()}),
  'Finale of Devastation':c=>{
    const x=c.x_||0,passt=k=>istKarteKreatur(k)&&mw(k)<=x,auswahl=[...Z().grave.filter(passt),...[...Z().lib].filter(passt).sort((a,b)=>info(a).name.localeCompare(info(b).name))];
    waehle(`Kreatur mit Manabetrag bis ${x} (Friedhof oder Bibliothek)`,auswahl,([k])=>{if(k)insSpiel(k);shuffle();
      if(x>=10)setTimeout(()=>{meinePump(x,x,['Haste']);changed()},0);changed()},{min:0});
  },
  'Germination Practicum':c=>{meineKreaturen().forEach(k=>marke(k,2));S.paradigma=true;c.exil=true},
  "Green Sun's Zenith":c=>{c.insDeck=true;sucheAufsFeld(`Grüne Kreatur mit Manabetrag bis ${c.x_||0}`,k=>istKarteKreatur(k)&&/\{[^}]*G/.test(face(k).mana_cost||'')&&mw(k)<=(c.x_||0))},
  'Harvest Season':()=>{const x=meineKreaturen().filter(c=>c.tapped).length;if(x)sucheAufsFeld(`Bis zu ${x} Standardländer`,basisland,{getappt:true,max:x});else shuffle()},
  'Natural Order':()=>sucheAufsFeld('Grüne Kreatur suchen',k=>istKarteKreatur(k)&&/\{[^}]*G/.test(face(k).mana_cost||'')),
  'Planar Engineering':()=>{const l=meine().filter(istLand);waehle('Zwei Länder opfern',l,w=>{w.forEach(o=>move(o,'grave'));sucheAufsFeld('Vier Standardländer',basisland,{getappt:true,max:4})},{max:2,min:Math.min(2,l.length)})},
  'Shamanic Revelation':()=>{const k=meineKreaturen();draw(k.length);say(`zieht ${k.length} Karte(n).`);lebenPlus(4*k.filter(c=>staerke(c)>=4).length)},
  'Triumph of the Hordes':()=>meinePump(1,1,['Trample','Infect']),
});
const altLanden=landen;
landen=function(c,zauber){
  if(!zauber)c.gewirkt=true;
  if(zauber&&(c.insDeck||c.zurHand)){
    const deck=c.insDeck;delete c.insDeck;delete c.zurHand;delete c.wohin;delete c.exil;
    move(c,deck?'lib':'hand');if(deck)shuffle();return;
  }
  altLanden(c,zauber);
};

/* ---------- Wirkungen, die bei Mitspielern ankommen ---------- */
const altFremd=window.fremdeKarten;
window.fremdeKarten=m=>{
  const id=str(m.id,12),c=id&&meine().find(x=>x.id===id),von=str(m.von,12);
  switch(m.was){
    case'weg2':{
      if(!c)return true;
      if((istKreatur(c)?werte(c,S.pid).kw:new Set([...(data(c)?.keywords||[]),...(c.kurz?.kw||[])])).has('Indestructible')){say(`: ${karteName(c)} ist unzerstörbar.`)}
      else{say(`: ${karteName(c)} wird zerstört.`);if(istKreatur(c)){sterben(c);rost()}else move(c,'grave')}
      if(m.stein)erzeuge(str(m.stein,30),1,{},str(m.deck,80));
      if(m.land)setTimeout(()=>sucheAufsFeld('Ein Land mit Standardlandtyp suchen (freiwillig)',k=>/Land.*(Forest|Island|Swamp|Mountain|Plains)/.test(typeOf(k))),0);
      return true}
    case'exil':{
      if(!c)return true;
      const p=istKreatur(c)?Math.max(0,staerke(c)):0;
      say(`: ${karteName(c)} geht ins Exil.`);
      move(c,c.cmd&&confirm(`${karteName(c)} geht ins Exil. Lieber in die Kommandozone?`)?'cz':'exile');
      if(m.leben)lebenPlus(p);
      if(m.land)sucheAufsFeld('Ein Standardland suchen (freiwillig), es kommt getappt',basisland,{getappt:true});
      return true}
    case'pumpen':if(c)pumpen(c,num(m.p,-99,999),num(m.t,-99,999),list(m.kw,k=>str(k,20),10),m.karte&&{deck:str(m.karte.deck,80),k:str(m.karte.k,8)});return true;
    case'enttappen':if(c)c.tapped=c.float=false;return true;
    case'wald':if(c){c.wahl='__wald';delete c.an;say(`: ${karteName(c)} ist jetzt ein Wald.`)}return true;
    case'waldweg':if(c&&c.wahl==='__wald')delete c.wahl;return true;
    case'phase':phaseRaus(id?(c?[c]:[]):meineKreaturen());return true;
    case'nebel':(S.nebel||=[]).push({art:str(m.art,10),pid:von});note('Kampfschaden wird in diesem Zug verhindert.');return true;
  }
  return altFremd(m);
};

/* ---------- Zugbeginn und Zugende ---------- */
const altNeuerZug=window.neuerZug;
window.neuerZug=ich=>{
  S.allianz=[];S.nebel=[];S.einblick=[];
  if(ich){
    delete S.schutz;S.riten=false;
    for(const c of S.phasiert||[])meine().push(c);S.phasiert=[];
  }
  const vorher=new Set(Z().hand.map(c=>c.id));
  altNeuerZug(ich);
  S.gezogen=Z().hand.filter(c=>!vorher.has(c.id)).map(c=>c.id);
  const tun=(q,text,w)=>{for(let i=0;i<(istKreatur(q)?mal(q):1);i++)ausloeser(q,text,w)};
  for(const q of mein('Tendershoot Dryad'))tun(q,'Einen Sprössling erzeugen',{typ:'sproessling'});
  if(!ich)return;
  for(const q of [...meine()]){
    const n=en(q).split(' // ')[0];
    if(n==='Mycoloth'&&q.marken>0)tun(q,`${q.marken} Sprösslinge erzeugen`,{typ:'mycoloth',ziel:q.id});
    if(n==='Utopia Mycon'||n==='Psychotrope Thallid')tun(q,'Eine Sporenmarke',{typ:'spore',ziel:q.id});
    if(n==='The One Ring'&&q.marken>0)tun(q,`${q.marken} Leben verlieren`,{typ:'ringschaden',ziel:q.id});
    if(n==='Sylvan Library')tun(q,'Zwei zusätzliche Karten ziehen?',{typ:'bibliothek'});
    if(n==="Urza's Saga"){marke(q,1);if(q.marken>=3)tun(q,'Kapitel III: Artefakt suchen',{typ:'saga',quelle:q.id})}
  }
  if(S.paradigma&&Z().exile.some(c=>istName(c,'Germination Practicum'))){
    const c=Z().exile.find(c=>istName(c,'Germination Practicum'));tun(c,'Paradigma: Kopie wirken',{typ:'paradigma'});
  }
};
const altEndSegment=window.endSegment;
window.endSegment=()=>{
  const k=S.riten?[]:mein('Growing Rites of Itlimoc').filter(c=>!c.seite);
  if(k.length&&meineKreaturen().length>=4){S.riten=true;for(const c of k)ausloeser(c,'Verwandeln in Itlimoc',{typ:'verwandeln',quelle:c.id});return true}
  return altEndSegment();
};

/* ---------- Kampf ---------- */
const verdoppeln=()=>{const n=mein('Unnatural Growth').length;for(let i=0;i<n;i++)for(const c of meineKreaturen()){const w=werte(c,S.pid);pumpen(c,w.p,w.t)}};
const altKampfbeginn=kampfbeginn;
kampfbeginn=function(){const erst=!S.kampfbeginn;altKampfbeginn();if(erst){verdoppeln();changed()}};
const altOnKampf=window.onKampf;
window.onKampf=m=>{if(S&&m.a==='angriff'&&str(m.ziel,12)===S.pid){verdoppeln();publish()}altOnKampf(m)};
const altAngriffs=angriffsAusloeser;
angriffsAusloeser=function(karten){
  const r=altAngriffs(karten);
  for(const q of mein('Beastmaster Ascension'))marke(q,karten.length);
  for(const q of mein('Pathbreaker Ibex'))if(karten.includes(q))for(let i=0;i<mal(q);i++){
    const x=Math.max(0,...meineKreaturen().map(c=>werte(c,S.pid,karten).p));meineKreaturen().forEach(c=>pumpen(c,x,x,['Trample']));say(`Steinbock: +${x}/+${x} und Trampelschaden.`)}
  S.angriffZahl=r.alle.length;S.angreiferIds=r.alle.map(c=>c.id);
  return r;
};
window.minBlocker=()=>Math.max(0,...mein('Champion of Lambholt').map(c=>staerke(c)));
window.dolmen=()=>mein('Dolmen Gate').length>0;
/* Verhinderter Schaden: Nebel, Dolmentor */
window.verhindert=h=>(S.nebel||[]).some(x=>x.art==='nichtElf'?!h.von.typen?.includes('Elf'):(h.seite==='an'?S.verteidigung.von:S.pid)!==x.pid)||(h.seite==='ab'&&!!h.an?.dolmen);
const altNach=window.nachSchaden;
window.nachSchaden=(ids,pid)=>{
  altNach(ids,pid);
  const treffer=meine().filter(q=>ids.includes(q.id));
  const tun=(q,text,w)=>{for(let i=0;i<mal(q);i++)ausloeser(q,text,w)};
  const zieher=[...mein('Toski, Bearer of Secrets'),...mein('Ohran Frostfang')];
  if(treffer.length)for(const q of zieher)tun(q,`${treffer.length} Karte(n) ziehen`,{typ:'zieh',n:treffer.length});
  for(const s of mein('Shroofus Sproutsire')){
    const n=treffer.filter(c=>istArt(c,'Saproling')).reduce((a,c)=>a+Math.max(0,staerke(c)),0);
    if(n)tun(s,`${n} Sprösslinge erzeugen`,{typ:'steine',art:'Saproling',n});
  }
  for(const c of treffer)if(S.einblick?.includes(c.id))ausloeser(c,`${staerke(c)} Karten ziehen`,{typ:'zieh',n:staerke(c)});
  // Federwurm: jede Kreatur, die Kampfschaden gemacht hat, bekommt so viele Marken
  if(mein('Quilled Greatwurm').length)for(const c of meine().filter(c=>S.angreiferIds?.includes(c.id))){const p=staerke(c);if(p>0)marke(c,p)}
};
/* Toski muss angreifen */
window.mussAngreifen=c=>istName(c,'Toski, Bearer of Secrets');

/* ======================= Galadriel: Elfen-Deck ======================= */
const elfen=()=>meine().filter(c=>istArt(c,'Elf'));
const nameVon=c=>en(c).split(' // ')[0];
const kartentext=c=>decks.get(c.deck)?.byK.get(c.k)?.info;
const idFarben=deck=>{const d=decks.get(deck);const f=d?.json.commander.flatMap(k=>d.byK.get(k)?.info?.color_identity||[])||[];return f.length?f:['W','U','B','R','G']};
const ALLE=['W','U','B','R','G'];
const kopiere=o=>{
  if(o.token){const n=erzeuge((o.name||'').replace(/\s*\d+\/\d+/,''),1,{kopie:o.kopie,xx:o.xx},o.deck);return n}
  return erzeugeKopie(o);
};
function erzeugeKopie(o,anzahl=1){
  const neu=[];anzahl*=steinFaktor();
  for(let i=0;i<anzahl;i++){const c={id:uid(),token:true,kopie:true,deck:o.deck,k:o.k,name:kartentext(o)?.name||o.name};move(c,'field');neu.push(c)}
  if(anzahl)say(`erzeugt ${anzahl}× Kopie von ${karteName(o)}.`);return neu;
}

/* ---------- Mana ---------- */
let zahltFuer=null;
const landFarben=ohne=>[...new Set(meine().filter(l=>l!==ohne&&istLand(l)&&!['Reflecting Pool','Incubation Druid'].includes(nameVon(l))).flatMap(l=>yields(l)?.colors||[]))].filter(x=>x!=='C');
const farbenBleibend=()=>[...new Set(meine().filter(c=>!c.down).flatMap(c=>grundwerte(c).farben))];
const altYields3=yields;
yields=function(c){
  if(c.down||c.wahl==='__wald')return altYields3(c);
  const n=nameVon(c),meins=meine().includes(c),land=istLand(c);
  const forest=()=>meine().some(o=>istWald(o));
  switch(n){
    case'Command Tower':return{n:1,colors:idFarben(c.deck)};
    case'Reflecting Pool':{const f=landFarben(c);return f.length?{n:1,colors:f}:null}
    case'Hushwood Verge':return{n:1,colors:meins&&meine().some(o=>o!==c&&(istWald(o)||/Plains/.test(typeOf(o))))?['G','W']:['G']};
    case'Willowrush Verge':return{n:1,colors:meins&&meine().some(o=>o!==c&&(istWald(o)||/Island/.test(typeOf(o))))?['U','G']:['U']};
    case'Cavern of Souls':return{n:1,colors:zahltFuer&&c.wahl&&/Creature/.test(typeOf(zahltFuer))&&grundwerte(zahltFuer).typen.concat((data(zahltFuer)?.keywords||[]).includes('Changeling')?[c.wahl]:[]).includes(c.wahl)?['C',...ALLE]:['C']};
  }
  if(!land&&istKreatur(c)){
    const bereit=meins&&(!c.neu||werte(c,S.pid).kw.has('Haste'));
    const eigen={'Elvish Mystic':[1,['G']],'Llanowar Elves':[1,['G']],'Fyndhorn Elves':[1,['G']],'Elvish Harbinger':[1,ALLE]}[n]
      ||(n==='Circle of Dreams Druid'&&[meineKreaturen().length,['G']])
      ||(n==='Elvish Archdruid'&&[elfen().length,['G']])
      ||(n==='Priest of Titania'&&[felder().reduce((s,x)=>s+x.f.filter(o=>istArt(o,'Elf')).length,0),['G']])
      ||(n==='Marwyn, the Nurturer'&&[meins?Math.max(0,staerke(c)):0,['G']])
      ||(n==='Incubation Druid'&&[(c.marken||0)>0?3:1,landFarben(c)])
      ||(n==='Bloom Tender'&&[1,meins?farbenBleibend():[]]);
    if(eigen){const[anz,farben]=eigen;return bereit&&anz>0&&farben.length?{n:anz,colors:farben}:null}
    if(bereit&&mein('Elven Chorus').length)return{n:1,colors:ALLE};
  }
  return altYields3(c);
};
const altSources3=sources;
sources=function(){
  const out=altSources3();
  // Blütenpflegerin: für jede Farbe ein eigenes Mana
  for(const c of meine().filter(c=>nameVon(c)==='Bloom Tender')){
    if(!out.some(u=>u.card===c))continue;
    for(let i=out.length-1;i>=0;i--)if(out[i].card===c)out.splice(i,1);
    for(const f of farbenBleibend())out.push({colors:[f],card:c});
  }
  return out;
};
/* Dionus: Elfen enttappen einmal je Zug und bekommen eine Marke */
function dionus(vorher){
  if(!mein('Dionus, Elvish Archdruid').length||!amZug())return;
  for(const c of elfen())if(c.tapped&&!vorher.has(c.id)&&c.dio!==(S.zugNr||0)){
    c.dio=S.zugNr||0;c.tapped=false;c.float=false;marke(c,1);note(`Dionus: ${karteName(c)} wird wieder enttappt und bekommt eine Marke.`)}
}
const getappte=()=>new Set(meine().filter(c=>c.tapped).map(c=>c.id));
const altPay3=pay;
pay=function(cost){
  const vorher=getappte(),henge=mein('The Great Henge').filter(c=>!c.tapped);
  const ok=altPay3(cost);
  if(ok){for(const h of henge)if(h.tapped)lebenPlus(2);dionus(vorher)}
  return ok;
};
const altTap3=tap;
tap=function(c){const vorher=getappte();altTap3(c);if(c.tapped&&nameVon(c)==='The Great Henge')lebenPlus(2);dionus(vorher)};

/* ---------- Kosten, Zusatzkosten, Länder ---------- */
const altKosten3=window.kostenRegel;
window.kostenRegel=(c,cost)=>{
  const k=altKosten3(c,cost);
  if(nameVon(c)!=='The Great Henge')return k;
  const generic=Math.max(0,k.generic-Math.max(0,...meineKreaturen().map(staerke)));
  return{generic,pips:k.pips,total:generic+k.pips.length};
};
const altVorZauber3=window.vorZauber;
window.vorZauber=(c,cost,weiter)=>{
  zahltFuer=c;const n=nameVon(c);
  const mehrfach=(frage,g,pips,merke)=>frageZahl(frage,Math.floor(Math.max(0,sources().length-cost.total)/(g+pips.length)),x=>{
    c[merke]=x;altVorZauber3(c,{generic:cost.generic+g*x,pips:[...cost.pips,...Array(x).fill(pips).flat()],total:cost.total+(g+pips.length)*x},weiter)});
  if(n==='Galadhrim Brigade')return mehrfach('Trupp: wie oft zusätzlich {1}{G} bezahlen?',1,[['G']],'trupp');
  if(n==='Mists of Lórien')return mehrfach('Replizieren: wie oft zusätzlich {U} bezahlen?',0,[['U']],'kopien');
  altVorZauber3(c,cost,weiter);
};
const altLandErlaubt=window.landErlaubt;
window.landErlaubt=(c,weiter)=>{if(S.land&&S.extra>0){S.extra--;return weiter()}altLandErlaubt(c,weiter)};
const altHandGrenze=window.handGrenze;
window.handGrenze=()=>mein('Reliquary Tower').length?false:altHandGrenze();
const altHand=window.handAktionen;
window.handAktionen=c=>{
  const out=altHand(c),n=nameVon(c);
  if(n==="Spara's Headquarters")out.push(knopf('Umwandeln {3}: abwerfen und Karte ziehen',()=>{close();bezahlen(alsKosten('{3}'),()=>{move(c,'grave');draw(1);say('wandelt ein Land um und zieht eine Karte.');changed()})}));
  if(n==='Otawara, Soaring City'){
    const x=Math.max(0,3-meine().filter(o=>istKreatur(o)&&/Legendary/.test(typeOf(o))).length);
    out.push(knopf(`Kanalisieren ({${x}}{U}): auf die Hand zurückschicken`,()=>{close();bleibend('Artefakt, Kreatur oder Verzauberung',o=>o.token||/Artifact|Creature|Enchantment|Planeswalker/.test(typeOf(o)),
      z=>bezahlen(alsKosten(x?`{${x}}{U}`:'{U}'),()=>{move(c,'grave');say('kanalisiert Otawara.');sende(z.pid,'zurhand',{id:z.id})}))}));
  }
  return out;
};

/* ---------- Betreten ---------- */
const altBetritt3=betritt;
betritt=function(c){
  if(istKreatur(c)){
    if(nameVon(c)==='Haldir, Lórien Lieutenant'&&c.x_){marke(c,c.x_);delete c.x_}
    for(const q of mein('Arwen, Weaver of Hope'))if(q!==c){const t=werte(q,S.pid).t;if(t>0)marke(c,t)}
  }
  altBetritt3(c);
  setTimeout(()=>{if(S&&meine().includes(c)){kamIns3(c);changed()}},0);
};
let warmZug=-1;
function kamIns3(c){
  const n=nameVon(c),tun=(q,text,w)=>{for(let i=0;i<(istKreatur(q)?mal(q):1);i++)ausloeser(q,text,w)};
  if(istKreatur(c))for(const q of [...meine()]){
    const name=nameVon(q),andere=q!==c,elf=andere&&istArt(c,'Elf');
    if(name==='Marwyn, the Nurturer'&&elf)tun(q,'+1/+1-Marke auf Marwyn',{typ:'markeauf',ziel:q.id,n:1});
    if(name==='Wolverine Riders'&&elf){const t=werte(c,S.pid).t;tun(q,`${t} Leben erhalten`,{typ:'leben',n:t})}
    if(name==='Elvish Warmaster'&&elf&&warmZug!==(S.zugNr||0)){warmZug=S.zugNr||0;tun(q,'Eine Elfenkriegerin erzeugen',{typ:'steine',art:'Elf Warrior',n:1})}
    if(name==='Gala Greeters'&&andere)tun(q,'Allianz: eine Möglichkeit wählen',{typ:'gala',quelle:q.id});
    if(name==='Rumor Gatherer'&&andere)tun(q,'Allianz: Hellsicht 1 oder ziehen',{typ:'geruecht'});
    if(name==='The Great Henge'&&!c.token)tun(q,`Marke auf ${karteName(c)} und eine Karte ziehen`,{typ:'henge',ziel:c.id});
    if(name==='Guardian Project'&&!c.token&&!meine().some(o=>o!==c&&istKreatur(o)&&nameVon(o)===n)&&!Z().grave.some(o=>/Creature/.test(typeOf(o))&&nameVon(o)===n))tun(q,'Eine Karte ziehen',{typ:'zieh',n:1});
  }
  if(n==='Elvish Harbinger')tun(c,'Elfenkarte suchen, kommt oben auf die Bibliothek',{typ:'herold'});
  if(n==='Wood Elves')tun(c,'Wald suchen',{typ:'holen',arten:['Forest']});
  if(n==='Reclamation Sage')tun(c,'Artefakt oder Verzauberung zerstören',{typ:'weise'});
  if(n==='Moonshaker Cavalry')tun(c,'Flug und +X/+X',{typ:'reiterei'});
  if(n==='Galadhrim Brigade'&&!c.token&&c.trupp){const x=c.trupp;delete c.trupp;tun(c,`Trupp: ${x} Kopie(n)`,{typ:'kopie',ziel:c.id,n:x})}
  if(n==='Arboreal Alliance'){const x=c.x_||0;delete c.x_;tun(c,`Baumhirten-Spielstein ${x}/${x} erzeugen`,{typ:'baum',n:x})}
  // Länder
  if(istLand(c)){
    if(['Bountiful Promenade','Rejuvenating Springs'].includes(n)&&players.length<3)c.tapped=true;
    if(n==="Spara's Headquarters")c.tapped=true;
    if(['Breeding Pool','Temple Garden'].includes(n))show(el('b',{textContent:`${karteName(c)}: 2 Leben bezahlen? (sonst kommt das Land getappt)`}),
      el('div',{},knopf('2 Leben bezahlen',()=>{close();leben(2);changed()}),knopf('Getappt',()=>{close();c.tapped=true;changed()})));
  }
}

/* ---------- Zauber wirken: Auslöser ---------- */
const altStapeln3=stapeln;
stapeln=function(item,wirk){
  altStapeln3(item,wirk);
  if(item.art!=='zauber'||!item.card)return;
  const c=Z().stapel.find(x=>x.id===item.card.id);if(!c||!/Creature/.test(typeOf(c)))return;
  for(const q of mein('Beast Whisperer'))ausloeser(q,'Eine Karte ziehen',{typ:'zieh',n:1});
  if(grundwerte(c).typen.includes('Elf'))for(const q of mein('Leaf-Crowned Visionary'))ausloeser(q,'{G} bezahlen und eine Karte ziehen?',{typ:'vision'});
};

/* ---------- Wirkungen ---------- */
Object.assign(WIRK,{
  leben:w=>lebenPlus(w.n),
  elrond:w=>waehle(`Elrond: Marken auf bis zu ${w.n} Kreaturen`,meineKreaturen(),k=>{k.forEach(c=>marke(c,1));changed()},{max:w.n,min:0}),
  gala:w=>{const q=meine().find(x=>x.id===w.quelle);if(!q)return;S.gala||={};const zug=S.gala[q.id]||=[];
    const wahl=[['m','+1/+1-Marke auf Gala-Empfangsdame',()=>marke(q,1)],['s','Getappter Schatz-Spielstein',()=>{const s={id:uid(),token:true,deck:q.deck,name:'Schatz'};move(s,'field');s.tapped=true;s.schatz=true;say('erzeugt einen Schatz.')}],['l','2 Leben',()=>lebenPlus(2)]].filter(x=>!zug.includes(x[0]));
    if(!wahl.length)return note('Allianz: alle Möglichkeiten sind in diesem Zug schon gewählt.');
    show(el('b',{textContent:'Allianz: was soll passieren?'}),el('div',{},...wahl.map(([k,t,f])=>knopf(t,()=>{close();zug.push(k);f();changed()}))))},
  geruecht:()=>{S.geruecht=(S.geruecht||0)+1;if(S.geruecht===2){draw(1);say('zieht eine Karte.')}else hellsicht(1)},
  henge:w=>{const c=meine().find(x=>x.id===w.ziel);if(c)marke(c,1);draw(1);say('zieht eine Karte.')},
  herold:()=>suche('Elfenkarte suchen (kommt oben auf die Bibliothek)',k=>/Elf/.test(typeOf(k)),([k])=>{shuffle();if(k){move(k,'lib',true);say(`zeigt ${info(k).name} und legt die Karte oben auf.`)}changed()}),
  weise:()=>zielWahl('Artefakt oder Verzauberung zerstören (oder daneben tippen)',{spieler:false,filter:o=>!o.down&&/Artifact|Enchantment/.test(typeOf(o))},z=>{sende(z.pid,'weg2',{id:z.id});changed()}),
  reiterei:()=>{const x=meineKreaturen().length;meinePump(x,x,['Flying']);say(`Kreaturen erhalten Flug und +${x}/+${x}.`)},
  kopie:w=>{const c=meine().find(x=>x.id===w.ziel);if(c)erzeugeKopie(c,w.n)},
  baum:w=>erzeuge('Treefolk',1,{xx:w.n}),
  vision:()=>show(el('b',{textContent:'Blattgekrönte Seherin: {G} bezahlen und eine Karte ziehen?'}),el('div',{},knopf('Ja',()=>{close();bezahlen(alsKosten('{G}'),()=>{draw(1);say('zieht eine Karte.');changed()})}),knopf('Nein',()=>close()))),
  populieren:()=>{const k=meineKreaturen().filter(c=>c.token);if(k.length)waehle('Bevölkern: welchen Kreaturenspielstein kopieren?',k,([o])=>{if(o){kopiere(o);changed()}})},
  elfpumpe:w=>{meinePump(w.p,w.t,w.kw,c=>istArt(c,'Elf'))},
  haldir:w=>{const q=meine().find(x=>x.id===w.quelle),x=Math.max(0,q?.marken||0);meinePump(x,x,['Vigilance'],c=>c!==q&&istArt(c,'Elf'))},
  adapt:w=>{const c=meine().find(x=>x.id===w.quelle);if(c&&!(c.marken>0))marke(c,3)},
  rhyskopie:()=>{for(const o of meine().filter(c=>c.token&&istKreatur(c)))kopiere(o)},
  zeigen:w=>{const oben=Z().lib[0],k=[...Z().hand,...(oben?[oben]:[])].filter(c=>/Creature/.test(typeOf(c)));
    waehle('Kreaturenkarte zeigen (Hand oder oberste Karte): sie kommt ins Spiel',k,([c])=>{if(c){insSpiel(c)}changed()},{min:0})},
});

/* ---------- Aktivierte Fähigkeiten ---------- */
const altFaehigkeit3=window.faehigkeit;
window.faehigkeit=(c,f,los)=>{
  zahltFuer=null;
  const n=nameVon(c),elfZiel=(titel,typ)=>zielWahl(titel,{spieler:false,filter:o=>o.id!==c.id&&istArt(o,'Elf')},z=>los({typ,an:z.pid,ziel:z.id}));
  switch(n){
    case'Elvish Warmaster':return los({typ:'elfpumpe',p:2,t:2,kw:['Deathtouch']});
    case'Ezuri, Renegade Leader':return /Regenerate/.test(f.text)?elfZiel('Welchen anderen Elf regenerieren?','regen'):los({typ:'elfpumpe',p:3,t:3,kw:['Trample']});
    case'Haldir, Lórien Lieutenant':return los({typ:'haldir',quelle:c.id});
    case'Imperious Perfect':return los({typ:'steine',art:'Elf Warrior',n:1});
    case'Incubation Druid':return los({typ:'adapt',quelle:c.id});
    case'Rhys the Redeemed':return /copy/.test(f.text)?los({typ:'rhyskopie'}):los({typ:'steine',art:'Elf Warrior',n:1});
    case'Wirewood Lodge':return zielWahl('Welchen Elf enttappen?',{spieler:false,filter:o=>istArt(o,'Elf')},z=>los({typ:'enttappen2',an:z.pid,ziel:z.id}));
    case'Eladamri, Korvecdal':{
      if(!amZug())return show(el('b',{textContent:'Geht nur in deinem eigenen Zug.'}));
      const k=meineKreaturen().filter(o=>o!==c&&!o.tapped);
      if(k.length<2)return show(el('b',{textContent:'Dafür brauchst du zwei weitere ungetappte Kreaturen.'}));
      return waehle('Zwei ungetappte Kreaturen tappen',k,w=>{if(w.length!==2)return;const vorher=getappte();w.forEach(o=>o.tapped=true);dionus(vorher);los({typ:'zeigen'})},{max:2,min:2});
    }
  }
  altFaehigkeit3(c,f,los);
};
const altStamm=WIRK.stamm;
WIRK.stamm=w=>{const q=meine().find(x=>x.id===w.quelle),n=meine().filter(o=>istKreatur(o)&&grundwerte(o).typen.includes(q?.wahl)).length;
  const farben=idFarben(q?.deck);if(farben.length<2)return altStamm(w);
  show(el('b',{textContent:`${n} Mana: welche Farbe?`}),el('div',{},...farben.map(f=>knopf(FARBNAMEN[f],()=>{close();addMana(f,n);say(`erzeugt ${n} Mana.`);changed()}))));
};
const altAktionen3=window.kartenAktionen;
window.kartenAktionen=c=>{
  const out=altAktionen3(c),n=nameVon(c),ak=(t,f)=>out.push(knopf(t,()=>{close();f();changed()}));
  if(n==='Eladamri, Korvecdal'||n==='Elven Chorus'){
    ak('Oberste Karte ansehen',()=>{const o=Z().lib[0];if(o)show(el('div',{className:'menu'},bigCard(o),details(o)))});
    const o=Z().lib[0];
    if(o&&/Creature/.test(typeOf(o)))ak('Oberste Karte wirken (Kreatur)',()=>play(o,'lib'));
  }
  if(c.schatz||(c.token&&c.name==='Schatz'))ak('Schatz opfern: 1 Mana',()=>show(el('b',{textContent:'Welche Farbe?'}),el('div',{},...ALLE.map(f=>knopf(FARBNAMEN[f],()=>{close();move(c,'grave');addMana(f,1);changed()})))));
  return out;
};
const altIstKreatur3=istKreatur;
istKreatur=function(c){return c.token&&c.name==='Schatz'?false:altIstKreatur3(c)};

/* ---------- Zauber ---------- */
Object.assign(ZAUBER,{
  'Damning Verdict':()=>sende('*','verdikt'),
  'Elvish Promenade':()=>erzeuge('Elf Warrior',elfen().length),
  'Farseek':()=>sucheAufsFeld('Ebene, Insel, Sumpf oder Gebirge suchen',k=>/Land.*(Plains|Island|Swamp|Mountain)/.test(typeOf(k)),{getappt:true}),
  "Nature's Lore":()=>sucheAufsFeld('Wald suchen',k=>/Land.*Forest/.test(typeOf(k))),
  'Three Visits':()=>sucheAufsFeld('Wald suchen',k=>/Land.*Forest/.test(typeOf(k))),
  'Urban Evolution':()=>{draw(3);S.extra=(S.extra||0)+1;say('zieht drei Karten und darf ein zusätzliches Land spielen.')},
  'Raise the Palisade':c=>{
    const typen=[...new Set(felder().flatMap(x=>x.f).filter(istKreatur).flatMap(o=>grundwerte(o).typen))];if(!typen.includes('Elf'))typen.unshift('Elf');
    show(el('b',{textContent:'Welcher Kreaturentyp bleibt?'}),el('div',{},...typen.map(t=>knopf(window.deTypen?.(t)||t,()=>{close();sende('*','palisade',{art:t});changed()}))));
  },
  'Mists of Lórien':c=>{
    let rest=1+(c.kopien||0);delete c.kopien;
    const eins=()=>{if(!rest--)return;bleibend('Bleibende Karte (kein Land) zurückschicken',o=>!istLand(o),z=>{const o=feldVon(z.pid).find(x=>x.id===z.id);if(o)sende('*','nebelweg',{mv:o.token&&!o.kopie?0:kartentext(o)?.cmc||0});setTimeout(eins,300)})};
    eins();
  },
  'Rally the Galadhrim':()=>{
    const los=mal_=>waehle('Von welcher deiner Kreaturen eine Kopie?',meineKreaturen(),([o])=>{if(o){for(let i=0;i<mal_;i++)kopiere(o);changed()}});
    const k=meineKreaturen().filter(o=>!o.tapped&&grundwerte(o).farben.some(f=>f==='G'||f==='U'));
    if(k.length<2)return los(1);
    waehle('Verschwören: zwei Kreaturen tappen (dann zwei Kopien) oder keine',k,w=>{const ja=w.length===2;if(ja){const vorher=getappte();w.forEach(o=>o.tapped=true);dionus(vorher)}setTimeout(()=>los(ja?2:1),0)},{max:2,min:0});
  },
});

/* ---------- Bei den Mitspielern ---------- */
const altFremd3=window.fremdeKarten;
window.fremdeKarten=m=>{
  const c=meine().find(x=>x.id===str(m.id,12));
  const unzerstoerbar=o=>werte(o,S.pid).kw.has('Indestructible');
  switch(m.was){
    case'zurhand':if(c){say(`: ${karteName(c)} geht auf die Hand zurück.`);move(c,'hand')}return true;
    case'verdikt':{const tot=meineKreaturen().filter(o=>!o.marken&&!unzerstoerbar(o));tot.forEach(o=>move(o,'grave'));if(tot.length){say(`: ${tot.length} Kreatur(en) werden zerstört.`);rost()}return true}
    case'palisade':{const art=str(m.art,30),weg_=meineKreaturen().filter(o=>!grundwerte(o).typen.includes(art));weg_.forEach(o=>move(o,'hand'));if(weg_.length)say(`: ${weg_.length} Kreatur(en) gehen auf die Hand zurück.`);return true}
    case'nebelweg':{const mv=num(m.mv,0,99),weg_=meine().filter(o=>!istLand(o)&&(o.token&&!o.kopie?0:kartentext(o)?.cmc||0)===mv);
      weg_.forEach(o=>move(o,'hand'));if(weg_.length)say(`: ${weg_.length} Karte(n) gehen auf die Hand zurück.`);return true}
  }
  return altFremd3(m);
};

/* ---------- Zug, Angriff ---------- */
const altNeuerZug3=window.neuerZug;
window.neuerZug=ich=>{
  S.zugNr=(S.zugNr||0)+1;S.gala={};S.geruecht=0;S.extra=0;
  altNeuerZug3(ich);
  for(const q of mein('Wolverine Riders'))for(let i=0;i<mal(q);i++)ausloeser(q,'Eine Elfenkriegerin erzeugen',{typ:'steine',art:'Elf Warrior',n:1});
};
const altAngriffs3=angriffsAusloeser;
angriffsAusloeser=function(karten){
  const r=altAngriffs3(karten);
  if(karten.some(c=>istArt(c,'Elf')))for(const q of mein('Arboreal Alliance'))ausloeser(q,'Bevölkern',{typ:'populieren'});
  if(mein('Dionus, Elvish Archdruid').length)setTimeout(()=>{const vorher=new Set(meine().filter(c=>c.tapped&&!karten.includes(c)).map(c=>c.id));dionus(vorher);changed()},0);
  return r;
};
