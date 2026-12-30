'use strict';
/* Karten der sechs Standard-Decks. Zuordnung über den englischen Kartennamen.
   Reine Schlüsselwort-Karten (Fliegen, Wachsamkeit …) und Boni wie bei Dwynen erledigen kampf.js und wirkungen.js. */
(()=>{
KW.CantBlock='Kann nicht blocken';KW.Unblockable='Nicht blockbar';
const sache=c=>!!c.token&&/^(Treasure|Food|Schatz)/.test(c.name||'');
const istArtefakt=o=>!o.down&&(sache(o)||/Artifact/.test(typeOf(o))||(o.token&&/Robot/.test(o.name||'')));
const istVerz=o=>!o.down&&/Enchantment/.test(typeOf(o));
const fliegt=o=>istKreatur(o)&&werte(o,(felder().find(x=>x.f.some(q=>q.id===o.id))||{}).pid).kw.has('Flying');
const powerVon=o=>werte(o,(felder().find(x=>x.f.some(q=>q.id===o.id))||{pid:S.pid}).pid).p;
const nichtLand=o=>!o.down&&!istLand(o);
const basis=c=>/Basic/.test(typeOf(c));
const fremd=o=>!meine().includes(o);
const neuStein=(art,n,deck,extra={})=>erzeuge(art,n,/^(Treasure|Food)/.test(art)?{...extra,schatz:art==='Treasure'}:extra,deck);
const zug=()=>S.std||(S.std={gezogen:0,angriff:false,verlust:{},einmal:{}});
const einmal=(k)=>{const e=zug().einmal;if(e[k])return false;return e[k]=true};
const alleSpieler=()=>players.filter(p=>!window.istRaus?.(p.pid)&&!p.name.startsWith('👀'));
const aus=(q,text,f,extra={})=>ausloeser(q,text,{typ:'std',f,deck:q.deck,q:q.id,...extra});
const quelle=w=>meine().find(x=>x.id===w.q);
const gewinn=n=>{if(S.schutz||!n)return;S.life+=n;say(`erhält ${n} Leben, jetzt ${S.life}.`)};
const verlieren=(pid,n)=>sende(pid,'schaden',{n});
const jederGegner=n=>gegnerListe().forEach(p=>verlieren(p.pid,n));
const abwerfenN=(n,titel='Karte(n) abwerfen')=>{const k=Math.min(n,Z().hand.length);if(!k)return;
  waehle(`${k} ${titel}`,[...Z().hand],w=>{w.forEach(c=>move(c,'grave'));say(`wirft ${w.map(karteName).join(', ')} ab.`);changed()},{max:k,min:k,knopftext:'Abwerfen'})};
const ziehAb=()=>{draw(1);setTimeout(()=>abwerfenN(1),0)};
const ueberwachen=n=>{const o=Z().lib.slice(0,n);if(!o.length)return;
  waehle(`Überwachen ${o.length}: welche Karte(n) in den Friedhof?`,o,w=>{w.forEach(c=>move(c,'grave'));changed()},{max:o.length,min:0,knopftext:'Fertig'})};
const friedhoefe=(filter,nurPid)=>felderG().filter(x=>!nurPid||x.pid===nurPid).flatMap(x=>x.g.filter(filter).map(c=>({c,pid:x.pid})));
const felderG=()=>[{pid:S.pid,g:Z().grave},...Object.entries(others).map(([pid,s])=>({pid,g:s.grave||[]}))];
const tun=(titel,filter,fertig,{spieler=false}={})=>zielWahl(titel,{spieler,filter},z=>{fertig(z);changed()});
const zerstoere=z=>{const tot=sache(z.c||{});sende(z.pid,tot?'stdweg':'weg2',{id:z.id})};
const schaden=(z,n,c)=>z.id?schadenKarte(z.pid,z.id,n,roteQuelle(c)):schadenSpieler(z.pid,n,roteQuelle(c));
const pumpZiel=(z,p,t,kw=[])=>{sende(z.pid,'pumpen',{id:z.id,p,t,kw});if(t<0)sende(z.pid,'stdpruefen')};
const suchland=(c,text,aufsFeld)=>suche(text,basis,([k])=>{
  if(k){say(`sucht ${info(k).name}.`);
    if(aufsFeld){shuffle0();move(k,'field');k.tapped=true}else{shuffle0(k);move(k,'lib',true)}}
  else shuffle();changed()});
// mischt, ohne die gesuchte Karte neu zu nummerieren
function shuffle0(oben){const a=Z().lib;for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}}
const biss=(titel,marken)=>opfer=>{
  const meins=meineKreaturen();if(!meins.length)return note('Keine eigene Kreatur.');
  waehle(`${titel}: deine Kreatur wählen`,meins,([a])=>{if(!a)return;if(marken)marke(a,1);
    tun(`${titel}: Schaden auf welche gegnerische Kreatur?`,o=>istKreatur(o)&&fremd(o),z=>{
      const w=werte(a,S.pid);schadenKarte(z.pid,z.id,w.p,roteQuelle(a));if(w.kw.has('Deathtouch')&&w.p>0)sende(z.pid,'weg2',{id:z.id})})},{min:1});
};

/* ---------- Spielsteine: Schätze und Nahrung sind keine Kreaturen ---------- */
const altK=istKreatur;istKreatur=function(c){return !c.down&&sache(c)?false:altK(c)};
const altG=grundwerte;grundwerte=function(c){
  if(c.zeuge&&!c.down)return{p:1+0,t:1,kw:new Set(),typen:['Citizen'],farben:['G','W'],schutz:[]};
  return altG(c)};

/* ---------- Wenn etwas ins Spiel kommt ---------- */
const ETB={
  'Campus Guide':['Standardland suchen, oben auf die Bibliothek',c=>suchland(c,'Standardland suchen (liegt dann oben)',false)],
  'Solemn Simulacrum':['Standardland getappt ins Spiel',c=>suchland(c,'Standardland suchen, kommt getappt ins Spiel',true)],
  'Wreck Remover':['Eine Karte aus einem Friedhof ins Exil, 1 Leben',c=>wrack()],
  'Meteor Golem':['Bleibende Karte eines Gegners zerstören',c=>tun('Meteorgolem: was zerstören?',o=>nichtLand(o)&&fremd(o),zerstoere)],
  'Soul-Guide Lantern':['Eine Karte aus einem Friedhof ins Exil',c=>graveWeg('Laterne: welche Karte ins Exil?',1,()=>true)],
  'Watcher of the Wayside':['Spieler mühlt 2, du erhältst 2 Leben',c=>zielWahl('Wegwächter: wer mühlt 2 Karten?',{filter:null},z=>{sende(z.pid,'stdmill',{n:2});gewinn(2);changed()})],
  'Helpful Hunter':['Eine Karte ziehen',c=>{draw(1);say('zieht eine Karte.')}],
  'Cat Collector':['Eine Nahrung erzeugen',c=>neuStein('Food',1,c.deck)],
  'Prideful Parent':['Eine Katze erzeugen',c=>neuStein('Cat',1,c.deck)],
  'Felidar Savior':['Je eine +1/+1-Marke auf bis zu zwei andere Kreaturen',c=>waehle('Feliden-Retterin: Marken auf welche Kreaturen?',meineKreaturen().filter(o=>o.id!==c.id),w=>{w.forEach(o=>marke(o,1));changed()},{max:2,min:0})],
  'Banishing Light':['Bleibende Karte eines Gegners ins Exil',c=>meine().includes(c)&&tun('Verbannendes Licht: was ins Exil?',o=>nichtLand(o)&&fremd(o),z=>{c.bann={pid:z.pid,id:z.id};sende(z.pid,'stdbann',{id:z.id})})],
  'Angel of Finality':['Friedhof eines Spielers ins Exil',c=>zielWahl('Engel der Endgültigkeit: wessen Friedhof ins Exil?',{filter:null},z=>{sende(z.pid,'stdfriedhofweg');changed()})],
  'Gorehorn Raider':['2 Schaden auf ein Ziel',c=>zielWahl('Bluthorn-Plünderer: 2 Schaden – Ziel wählen',{},z=>{schaden(z,2,c);changed()}),c=>zug().angriff],
  'Dragon Trainer':['Einen Drachen erzeugen',c=>neuStein('Dragon',1,c.deck)],
  "Dwynen's Elite":['Eine Elfenkriegerin erzeugen',c=>neuStein('Elf Warrior',1,c.deck),c=>meine().some(o=>o!==c&&istArt(o,'Elf'))],
  'Elvish Regrower':['Bleibende Karte aus dem Friedhof zurück',c=>waehle('Nachzüchterin: welche Karte zurück auf die Hand?',Z().grave.filter(k=>!/Instant|Sorcery/.test(typeOf(k))),([k])=>{if(k)move(k,'hand');changed()},{min:0})],
  'Apothecary Stomper':['Zwei Marken oder 4 Leben',c=>show(el('b',{textContent:'Apotheker-Stampfer: wählen'}),el('div',{},
    ...(meineKreaturen().length?[knopf('Zwei +1/+1-Marken',()=>{close();waehle('Marken auf welche Kreatur?',meineKreaturen(),([o])=>{if(o)marke(o,2);changed()})})]:[]),knopf('4 Leben',()=>{close();gewinn(4);changed()})))],
  "Garruk's Uprising":['Karte ziehen (Kreatur mit Stärke 4+)',c=>{draw(1)},c=>meineKreaturen().some(o=>staerke(o)>=4)],
  'Affectionate Indrik':['Mit einer Kreatur kämpfen',c=>{if(!meine().includes(c))return;tun('Indrik: gegen wen kämpfen? (Schaden beiderseits, freiwillig)',o=>istKreatur(o)&&fremd(o),z=>{
    const g=powerVon(z.c);schadenKarte(z.pid,z.id,staerke(c),false);c.schaden=(c.schaden||0)+g;if(c.schaden>=werte(c,S.pid).t)weg([c])})}],
  'Scavenging Ooze':null,
  'Bigfin Bouncer':['Gegnerische Kreatur auf die Hand zurück',c=>tun('Flossenschläger: welche Kreatur verschwinden lassen?',o=>istKreatur(o)&&fremd(o),z=>sende(z.pid,'zurhand',{id:z.id}))],
  'Icewind Elemental':['Ziehen, dann abwerfen',c=>ziehAb()],
  'Skyship Buccaneer':['Eine Karte ziehen',c=>{draw(1)},c=>zug().angriff],
  'Vampire Soulcaller':['Kreaturenkarte aus dem Friedhof zurück',c=>waehle('Seelenruferin: welche Kreatur zurück auf die Hand?',Z().grave.filter(istKarteKreatur),([k])=>{if(k)move(k,'hand');changed()},{min:0})],
  'Gutless Plunderer':['Obere drei ansehen, eine zurück',c=>{const o=Z().lib.slice(0,3);waehle('Plünderer: welche Karte bleibt oben? (Rest in den Friedhof)',o,([k])=>{o.filter(x=>x!==k).forEach(x=>move(x,'grave'));changed()},{min:0})},c=>zug().angriff],
  'Soul-Shackled Zombie':['Bis zu zwei Karten aus einem Friedhof ins Exil',c=>graveWeg('Zombie: bis zu zwei Karten aus EINEM Friedhof ins Exil',2,k=>true,l=>{
    if(l.some(x=>istKarteKreatur(x.c))){jederGegner(2);gewinn(2)}},true)],
};
delete ETB['Scavenging Ooze'];
function graveWeg(titel,max,filter,danach,einer){
  const l=friedhoefe(filter).sort((a,b)=>(a.pid===S.pid)-(b.pid===S.pid));
  waehle(titel,l.map(x=>x.c),w=>{
    let wahl=l.filter(x=>w.includes(x.c));if(einer&&wahl.length)wahl=wahl.filter(x=>x.pid===wahl[0].pid);
    for(const x of wahl)sende(x.pid,'stdgraveweg',{id:x.c.id});
    danach?.(wahl);changed()},{max,min:0,knopftext:'Ins Exil'});
}
const wrack=()=>graveWeg('Wrackräumer: welche Karte ins Exil?',1,()=>true,()=>gewinn(1));

const altKam=kamIns;
kamIns=function(c){
  altKam(c);
  const n=en(c),e=ETB[n];
  if(e&&(!e[2]||e[2](c)))aus(c,e[0],'etb',{n});
  if(istKreatur(c)){
    for(const q of meine()){
      const qn=en(q);if(q===c)continue;
      if(qn==='Dazzling Angel')aus(q,'1 Leben erhalten','leben',{n:1});
      if(qn==='Beast-Kin Ranger')aus(q,'+1/+0 bis Zugende','selbst',{p:1,t:0});
    }
    for(const q of habe("Garruk's Uprising"))if(staerke(c)>=4)aus(q,'Eine Karte ziehen','zieh',{n:1});
    for(const p of gegnerListe())for(const q of feldVon(p.pid))if(en(q)==='Authority of the Consuls'){
      c.tapped=true;sende(p.pid,'stdleben',{n:1});note(`Autorität der Konsuln: ${karteName(c)} kommt getappt ins Spiel.`)}
  }
  if(istLand(c))for(const q of meine()){
    if(en(q)==='Spitfire Lagac')aus(q,'1 Schaden an jeden Gegner','ping',{n:1});
    if(en(q)==='Elfsworn Giant')aus(q,'Eine Elfenkriegerin erzeugen','stein',{art:'Elf Warrior'});
  }
};

/* ---------- Wenn etwas das Spielfeld verlässt ---------- */
function starb(c,warKreatur){
  const n=en(c);
  if(n==='Gleaming Barrier')aus(c,'Einen Schatz erzeugen','stein',{art:'Treasure'});
  if(n==='Solemn Simulacrum')aus(c,'Eine Karte ziehen','zieh',{n:1});
  if(n==='Infestation Sage')aus(c,'Ein fliegendes Insekt erzeugen','stein',{art:'Insect'});
  if(!warKreatur)return;
  for(const q of [...meine().filter(q=>en(q)==='Vengeful Bloodwitch'),...(n==='Vengeful Bloodwitch'?[c]:[])])aus(q,'Ein Gegner verliert 1 Leben, du erhältst 1','bluthexe');
  if(!c.token){send({t:'effekt',von:S.pid,an:'*',was:'stdgestorben'});for(const q of habe('High-Society Hunter'))if(q!==c)aus(q,'Eine Karte ziehen','zieh',{n:1})}
}
const altMove=move;
move=function(c,to,top){
  const vom=Z().field.includes(c),war=vom&&istKreatur(c),name=vom?en(c):'';
  if(vom){
    if(c.bann){sende(c.bann.pid,'stdbannzurueck',{id:c.bann.id});delete c.bann}
    if(c.zeugeAn){sende(c.zeugeAn.pid,'stdzeuge',{id:c.zeugeAn.id,weg:true});delete c.zeugeAn}
    delete c.zeuge;delete c.auf;
  }
  altMove(c,to,top);
  if(vom&&to==='grave'&&name)starb(c,war);
};

/* ---------- Zauber wirken ---------- */
const altStapeln=stapeln;
stapeln=function(item,wirk){
  altStapeln(item,wirk);
  if(item.art!=='zauber'||!item.card)return;
  const c=Z().stapel.find(x=>x.id===item.card.id);if(!c||istKarteKreatur(c))return;
  for(const q of meine()){
    const n=en(q);
    if(n==='Firebrand Archer'||n==='Firespitter Whelp')aus(q,'1 Schaden an jeden Gegner','ping',{n:1});
    if(n==='Crackling Cyclops')aus(q,'+3/+0 bis Zugende','selbst',{p:3,t:0});
  }
};
// Drachenkarten lösen beim Feuerspucker ebenfalls aus
const altStapeln2=stapeln;
stapeln=function(item,wirk){
  altStapeln2(item,wirk);
  if(item.art!=='zauber'||!item.card)return;
  const c=Z().stapel.find(x=>x.id===item.card.id);
  if(c&&istKarteKreatur(c)&&/Dragon/.test(typeOf(c)))for(const q of habe('Firespitter Whelp'))aus(q,'1 Schaden an jeden Gegner','ping',{n:1});
};

/* Gegenzauber dürfen nur passende Ziele nehmen */
const NUR={'Essence Scatter':true,"An Offer You Can't Refuse":false};
const altZaubern=zaubern;
zaubern=function(c,weiter){
  const n=en(c);if(!(n in NUR))return altZaubern(c,weiter);
  const fremde=tisch().stapel.filter(x=>x.art==='zauber'&&x.von!==S.pid&&x.card&&(!data(x.card)||/Creature/.test(typeOf(x.card))===NUR[n]));
  if(!fremde.length)return show(el('b',{textContent:NUR[n]?'Kein Kreaturenzauber zum Neutralisieren da.':'Kein passender Zauber zum Neutralisieren da.'}));
  show(el('b',{textContent:'Was soll neutralisiert werden?'}),...[...fremde].reverse().map(x=>knopf(`${x.name} (${spielerName(x.von)})`,()=>{close();weiter(x.id)})));
};

const kreaturZiel=o=>istKreatur(o);
Object.assign(ZAUBER,{
  'Joust Through':c=>tun('Turnierangriff: 3 Schaden auf angreifende oder blockende Kreatur',kreaturZiel,z=>{schaden(z,3,c);gewinn(1)}),
  'Make Your Move':()=>tun('Ausspielen: was zerstören? (Artefakt, Verzauberung, Kreatur mit Stärke 4+)',o=>istArtefakt(o)||istVerz(o)||(istKreatur(o)&&powerVon(o)>=4),zerstoere),
  'Day of Judgment':()=>alleSpieler().forEach(p=>sende(p.pid,'stdalletot')),
  'Luminous Rebuke':c=>tun('Strahlende Zurechtweisung: welche Kreatur zerstören?',o=>istKreatur(o)&&(!c.billig||o.tapped),zerstoere),
  'Burst Lightning':c=>{const n=c.kicker?4:2;zielWahl(`Blitzstoß: ${n} Schaden – Ziel wählen`,{},z=>{schaden(z,n,c);changed()})},
  'Boltwave':c=>gegnerListe().forEach(p=>schadenSpieler(p.pid,3,roteQuelle(c))),
  'Fiery Annihilation':c=>tun('Feurige Vernichtung: 5 Schaden, ins Exil statt in den Friedhof',kreaturZiel,z=>{
    const t=werte(z.c,z.pid).t-(z.c.schaden||0);t<=5?sende(z.pid,'exil',{id:z.id}):schaden(z,5,c);
    const a=feldVon(z.pid).find(o=>o.an===z.id&&/Equipment/.test(typeOf(o)));if(a)sende(z.pid,'exil',{id:a.id})}),
  'Abrade':c=>show(el('b',{textContent:'Abschaben: was soll passieren?'}),el('div',{},
    knopf('3 Schaden auf Kreatur',()=>{close();tun('Abschaben: 3 Schaden auf welche Kreatur?',kreaturZiel,z=>schaden(z,3,c))}),
    knopf('Artefakt zerstören',()=>{close();tun('Abschaben: welches Artefakt zerstören?',istArtefakt,zerstoere)}))),
  'Seismic Rupture':()=>alleSpieler().forEach(p=>sende(p.pid,'stdbeben',{n:2})),
  'Slagstorm':c=>show(el('b',{textContent:'Schlackensturm: was soll 3 Schaden bekommen?'}),el('div',{},
    knopf('Jede Kreatur',()=>{close();alleSpieler().forEach(p=>sende(p.pid,'feuer',{n:3}));changed()}),
    knopf('Jeder Spieler',()=>{close();alleSpieler().forEach(p=>schadenSpieler(p.pid,3,true));changed()}))),
  'Incinerating Blast':c=>{tun('Verbrennende Druckwelle: 6 Schaden auf welche Kreatur?',kreaturZiel,z=>{schaden(z,6,c);
    if(Z().hand.length)waehle('Eine Karte abwerfen und dafür ziehen? (freiwillig)',[...Z().hand],([k])=>{if(k){move(k,'grave');draw(1)}changed()},{min:0,knopftext:'Fertig'})})},
  'Sure Strike':()=>tun('Gezielter Hieb: +3/+0 und Erstschlag für welche Kreatur?',kreaturZiel,z=>pumpZiel(z,3,0,['First strike'])),
  'Bite Down':biss('Zubeißen',false),
  'Felling Blow':biss('Niederstrecken',true),
  'Giant Growth':()=>tun('Riesenwuchs: +3/+3 für welche Kreatur?',kreaturZiel,z=>pumpZiel(z,3,3)),
  'Overrun':()=>meineKreaturen().forEach(o=>pumpen(o,3,3,['Trample'])),
  'Broken Wings':()=>tun('Gebrochene Schwingen: was zerstören?',o=>istArtefakt(o)||istVerz(o)||fliegt(o),zerstoere),
  'Snakeskin Veil':()=>tun('Schlangenhaut-Schleier: welche eigene Kreatur schützen?',o=>istKreatur(o)&&!fremd(o),z=>{marke(z.c,1);pumpen(z.c,0,0,['Hexproof'])}),
  'Faebloom Trick':c=>{neuStein('Faerie',2,c.deck);tun('Elfenblüten-Trick: welche Kreatur tappen (verschwinden aus dem Kampf)?',o=>istKreatur(o)&&fremd(o),z=>sende(z.pid,'stdtappen',{id:z.id}))},
  'Think Twice':()=>draw(1),
  'Refute':()=>ziehAb(),
  "An Offer You Can't Refuse":(c,it)=>{const x=tisch().stapel.find(o=>o.id===it.ziel);if(x)sende(x.von,'stdschatz',{n:2,deck:c.deck})},
  'Essence Scatter':()=>{},
  'Aetherize':()=>gegnerListe().forEach(p=>sende(p.pid,'stdaether')),
  'Run Away Together':()=>tun('Zusammen weglaufen: deine Kreatur (zurück auf die Hand)',o=>istKreatur(o)&&!fremd(o),z=>{
    tun('Zusammen weglaufen: welche gegnerische Kreatur verschwinden lassen?',o=>istKreatur(o)&&fremd(o),y=>{sende(y.pid,'zurhand',{id:y.id});move(z.c,'hand')})}),
  'Uncharted Voyage':()=>tun('Unbekannte Reise: welche Kreatur verschwinden lassen?',kreaturZiel,z=>{sende(z.pid,'stdreise',{id:z.id});setTimeout(()=>ueberwachen(1),300)}),
  'Witness Protection':()=>{},
  'Stab':()=>tun('Erdolchen: -2/-2 auf welche Kreatur?',kreaturZiel,z=>pumpZiel(z,-2,-2)),
  "Hero's Downfall":()=>tun('Ende eines Helden: welche Kreatur oder Planeswalker zerstören?',o=>istKreatur(o)||/Planeswalker/.test(typeOf(o)),zerstoere),
  'Bake into a Pie':c=>tun('Zur Pastete verarbeiten: welche Kreatur zerstören?',kreaturZiel,z=>{zerstoere(z);neuStein('Food',1,c.deck)}),
  'Eaten Alive':()=>tun('Bei lebendigem Leibe gefressen: welche Kreatur ins Exil?',o=>istKreatur(o)||/Planeswalker/.test(typeOf(o)),z=>sende(z.pid,'exil',{id:z.id})),
  'Pilfer':()=>gegenerWahl('Stibitzen: wessen Hand ansehen?',pid=>sende(pid,'stdzeighand')),
  "Seeker's Folly":()=>show(el('b',{textContent:'Torheit des Suchers: was soll passieren?'}),el('div',{},
    knopf('Gegner wirft 2 ab',()=>{close();gegenerWahl('Wer wirft zwei Karten ab?',pid=>sende(pid,'stdabwerfen',{n:2}))}),
    knopf('Gegner-Kreaturen -1/-1',()=>{close();gegnerListe().forEach(p=>sende(p.pid,'stdschwach'));changed()}))),
});
function gegenerWahl(titel,f){const g=gegnerListe();if(!g.length)return;if(g.length===1){f(g[0].pid);return changed()}
  show(el('b',{textContent:titel}),el('div',{},...g.map(p=>knopf(p.name,()=>{close();f(p.pid);changed()}))))}

/* ---------- Kosten: Bonuskosten, Wahl und Ermäßigungen ---------- */
const altKosten=window.kostenRegel;
window.kostenRegel=(c,cost)=>{
  let k=altKosten?altKosten(c,cost):cost;
  if(/Instant|Sorcery/.test(typeOf(c))&&habe('Mocking Sprite').length&&k.generic){const n=Math.min(k.generic,habe('Mocking Sprite').length);k={...k,generic:k.generic-n,total:k.total-n}}
  return k;
};
const altVor=window.vorZauber;
window.vorZauber=(c,cost,weiter)=>{
  const n=en(c),plus=(g,pips=[])=>({generic:cost.generic+g,pips:[...cost.pips,...pips],total:cost.total+g+pips.length});
  const frage=(t,...b)=>show(el('b',{textContent:t}),el('div',{},...b.map(([text,f])=>knopf(text,()=>{close();f()}))));
  if(n==='Burst Lightning'){delete c.kicker;if(sources().length<cost.total+4)return weiter(cost);
    return frage('Blitzstoß: {4} extra bezahlen für 4 Schaden?',['Ja, 4 Schaden',()=>{c.kicker=true;weiter(plus(4))}],['Nein, 2 Schaden',()=>weiter(cost)])}
  if(n==='Luminous Rebuke'){delete c.billig;const getappt=gegnerListe().some(p=>feldVon(p.pid).some(o=>o.tapped&&istKreatur(o)));if(!getappt)return weiter(cost);
    const g=Math.max(0,cost.generic-3);
    return frage('Strahlende Zurechtweisung',['Getappte Kreatur ({3} billiger)',()=>{c.billig=true;weiter({generic:g,pips:cost.pips,total:g+cost.pips.length})}],['Ungetappte Kreatur',()=>weiter(cost)])}
  if(n==='Eaten Alive'){const opfern=()=>opferKreatur('Welche Kreatur opfern?',()=>true,()=>weiter(cost));
    if(!meineKreaturen().length)return weiter(plus(3,[['B']]));
    return frage('Zusätzliche Kosten',['Kreatur opfern',opfern],['{3}{B} bezahlen',()=>weiter(plus(3,[['B']]))])}
  return altVor(c,cost,weiter);
};

/* ---------- Aktivierte Fähigkeiten ---------- */
const altF=window.faehigkeit;
window.faehigkeit=(c,f,los)=>{
  const n=f.vonName||en(c),go=(w,x={})=>los({typ:'std',f:w,deck:c.deck,q:c.id,...x});
  const opfern=()=>{move(c,'grave')};
  switch(n){
    case'Chrome Companion':case'Jade-Cast Sentinel':return go('unterlegen');
    case'Steel Hellkite':if(/^\{X\}/.test(f.text))return frageZahl('Stahl-Höllendrache: wie groß ist X?',sources().length,x=>bezahlen({generic:x,pips:[]},()=>go('drachenfeuer',{x})));
      return go('selbst',{p:1,t:0});
    case'Shivan Dragon':return go('selbst',{p:1,t:0});
    case'Axgard Cavalry':return go('eile');
    case'Sower of Chaos':return go('nichtblocken');
    case'Spectral Sailor':return go('zieh',{n:1});
    case'Strix Lookout':return go('ziehab');
    case'Rune-Sealed Wall':return go('ueberwachen');
    case'Treetop Snarespinner':return go('netz');
    case'Scavenging Ooze':return go('schlamm');
    case'Soul-Guide Lantern':opfern();return go(/Exile each/.test(f.text)?'laterne':'zieh',{n:1});
    case'Cathar Commando':opfern();return go('commando');
    case'Scrap Compactor':opfern();return go(/3 damage/.test(f.text)?'presse3':'presseweg');
    case'Aetherjacket':opfern();return go('jacke');
    case'Goblin Firebomb':opfern();return go('bombe');
  }
  return altF(c,f,los);
};

/* ---------- Was beim Verrechnen passiert ---------- */
const EFF={
  etb:w=>{const c=quelle(w)||[...Z().grave,...Z().exile].find(x=>x.id===w.q)||{id:w.q,deck:w.deck};ETB[w.n]?.[1](c)},
  leben:w=>gewinn(w.n),
  zieh:w=>{draw(w.n);say(`zieht ${w.n===1?'eine Karte':w.n+' Karten'}.`)},
  stein:w=>neuStein(w.art,w.n||1,w.deck),
  ping:w=>gegnerListe().forEach(p=>schadenSpieler(p.pid,w.n,true)),
  selbst:w=>{const c=quelle(w);if(c)pumpen(c,w.p,w.t)},
  marke:w=>{const c=quelle(w);if(c)marke(c,w.n||1)},
  eile:()=>tun('Welche Kreatur bekommt Eile?',o=>istKreatur(o)&&!fremd(o),z=>pumpen(z.c,0,0,['Haste'])),
  nichtblocken:()=>tun('Welche Kreatur kann nicht blocken? (opfert nichts)',o=>istKreatur(o)&&fremd(o),z=>pumpZiel(z,0,0,['CantBlock'])),
  ziehab:()=>ziehAb(),
  ueberwachen:()=>ueberwachen(1),
  netz:()=>tun('Netzwerferin: +1/+1-Marke auf welche eigene Kreatur?',o=>istKreatur(o)&&!fremd(o),z=>marke(z.c,1)),
  unterlegen:()=>{const l=friedhoefe(()=>true);waehle('Welche Karte unter die Bibliothek ihres Besitzers?',l.map(x=>x.c),([k])=>{const x=l.find(y=>y.c===k);if(x)sende(x.pid,'stdunter',{id:k.id});changed()},{min:0})},
  schlamm:w=>{const q=quelle(w),l=friedhoefe(()=>true).sort((a,b)=>istKarteKreatur(b.c)-istKarteKreatur(a.c));
    waehle('Schlamm: welche Karte aus einem Friedhof ins Exil?',l.map(x=>x.c),([k])=>{const x=l.find(y=>y.c===k);if(!x)return;
      sende(x.pid,'stdgraveweg',{id:k.id});if(istKarteKreatur(k)&&q){marke(q,1);gewinn(1)}changed()},{min:0})},
  laterne:()=>gegnerListe().forEach(p=>sende(p.pid,'stdfriedhofweg')),
  commando:()=>tun('Kommando: welches Artefakt oder welche Verzauberung zerstören?',o=>istArtefakt(o)||istVerz(o),zerstoere),
  presse3:w=>tun('Schrottpresse: 3 Schaden auf welche Kreatur?',kreaturZiel,z=>schadenKarte(z.pid,z.id,3,false)),
  presseweg:()=>tun('Schrottpresse: welche Kreatur oder welches Fahrzeug zerstören?',o=>istKreatur(o)||/Vehicle/.test(typeOf(o)),zerstoere),
  jacke:()=>tun('Ätherjacke: welches Artefakt zerstören?',istArtefakt,zerstoere),
  bombe:()=>tun('Brandbombe: was zerstören?',o=>!o.down,zerstoere),
  drachenfeuer:w=>{for(const p of gegnerListe())if(zug().treffer?.[w.q]?.includes(p.pid))sende(p.pid,'stdnebel',{mv:w.x})},
  drohne:w=>{const c=quelle(w);if(c)marke(c,2);neuStein('Robot Villain',1,w.deck)},
  nahrung:()=>gewinn(3),
  bluthexe:()=>gegenerWahl('Rachsüchtige Bluthexe: wer verliert 1 Leben?',pid=>{verlieren(pid,1);gewinn(1)}),
  sauger:()=>{jederGegner(1);gewinn(1)},
  gourmand:()=>{},
  jaeger:w=>{const q=quelle(w);if(!q)return;const k=meineKreaturen().filter(o=>o!==q);
    waehle('Jäger: eine andere Kreatur opfern für eine +1/+1-Marke? (freiwillig)',k,([o])=>{if(o){move(o,'grave');rost();sende('*','tod');marke(q,1)}changed()},{min:0,knopftext:'Opfern / Nicht'})},
  dwynen:w=>gewinn(w.n),
  drache:()=>ueberwachen(1),
  blutdieb:()=>tun('Blutdieb: +1/+1-Marke auf welchen Vampir?',o=>istKreatur(o)&&!fremd(o)&&grundwerte(o).typen.includes('Vampire'),z=>marke(z.c,1)),
  arena:()=>{draw(1);leben(1)},
  seraph:()=>ueberwachen(1),
  sammlerin:w=>neuStein('Cat',1,w.deck),
  vorbild:w=>{const c=quelle(w);if(c)marke(c,1)},
};
window.WIRK.std=w=>EFF[w.f]?.(w);

/* ---------- Karten antippen: Sonderaktionen ---------- */
const altAk=window.kartenAktionen;
window.kartenAktionen=c=>{
  const out=altAk(c),n=en(c),ak=(t,f)=>out.push(knopf(t,()=>{close();f()}));
  if(n==='Wreck Remover'&&Z().hand.includes(c))ak('Umwandeln ({2}): abwerfen, Karte ziehen',()=>bezahlen(alsKosten('{2}'),()=>{move(c,'grave');draw(1);say('wandelt um und zieht eine Karte.')}));
  if(n==='Ultron Drone'&&meine().includes(c)&&!c.auf){const k=c.neu?3:6;ak(`Aufladen ({${k}}): 2 Marken und ein Roboter, nur einmal`,()=>bezahlen(alsKosten(`{${k}}`),()=>{c.auf=true;
    stapeln({id:uid(),art:'faehigkeit',name:karteName(c),text:'Aufladen: zwei +1/+1-Marken und ein Roboterschurke',card:{id:c.id,deck:c.deck,k:c.k,seite:0}},{typ:'std',f:'drohne',deck:c.deck,q:c.id})}))}
  if(c.token&&/^Food/.test(c.name||'')&&meine().includes(c)&&!c.tapped)ak('Essen ({2}, opfern): 3 Leben',()=>bezahlen(alsKosten('{2}'),()=>{const d=c.deck;move(c,'grave');gewinn(3)}));
  return out;
};
const altAblage=window.ablageAktionen;
window.ablageAktionen=(c,von)=>{
  const out=altAblage(c,von);
  if(von==='grave'&&en(c)==='Think Twice')out.push(knopf('Rückblende wirken ({2}{U})',()=>{close();nurWennErlaubt(c,true,()=>bezahlen(alsKosten('{2}{U}'),()=>{
    const card={id:c.id,deck:c.deck,k:c.k};move(c,'stapel');c.exil=true;stapeln({id:uid(),art:'zauber',name:karteName(c),card});say('wirkt Zweimal nachdenken als Rückblende.')}))}));
  return out;
};

/* ---------- Angriff und Block ---------- */
const altAus=angriffsAusloeser;
angriffsAusloeser=function(karten){
  const r=altAus(karten);zug().angriff=true;
  const elfen=r.alle.filter(o=>istArt(o,'Elf')).length;
  for(const q of r.alle){
    const n=en(q);
    if(n==='Sanguine Syphoner')aus(q,'Jeder Gegner verliert 1, du erhältst 1','sauger');
    if(n==='Wreck Remover')aus(q,'Eine Karte aus einem Friedhof ins Exil, 1 Leben','etb',{n});
    if(n==='Boulderborn Dragon')aus(q,'Überwachen 1','drache');
    if(n==='High-Society Hunter')aus(q,'Andere Kreatur opfern für eine Marke?','jaeger');
  }
  for(const q of habe('Dwynen, Gilt-Leaf Daen'))if(r.alle.includes(q))aus(q,`${elfen} Leben erhalten`,'leben',{n:elfen});
  return r;
};
const altAngreifen=angreifen;
angreifen=function(ziel,karten){
  const g=karten.filter(c=>en(c)==='Vampire Gourmand'),andere=meineKreaturen().filter(o=>!karten.includes(o)&&en(o)!=='Vampire Gourmand');
  if(!g.length||!andere.length)return altAngreifen(ziel,karten);
  waehle('Feinschmecker: eine andere Kreatur opfern? (Karte ziehen, dann nicht blockbar)',andere,([o])=>{
    if(o){move(o,'grave');rost();sende('*','tod');draw(1);pumpen(g[0],0,0,['Unblockable'])}
    altAngreifen(ziel,karten)},{min:0,knopftext:'Angreifen'});
};
const altMuss=window.mussAngreifen;
window.mussAngreifen=c=>en(c)==='Juggernaut'||!!altMuss?.(c);
const altBlock=blockFehler;
blockFehler=function(a){
  if(a.kw.has('Unblockable')&&a.blocker.length)return `${a.name} kann nicht geblockt werden.`;
  if(a.blocker.some(b=>b.kw.has('CantBlock')||en(Z().field.find(o=>o.id===b.id))==='Vampire Soulcaller'))return 'Eine dieser Kreaturen kann nicht blocken.';
  if(en(a)==='Juggernaut'&&a.blocker.some(b=>b.typen.includes('Wall')))return `${a.name} kann nicht von Mauern geblockt werden.`;
  return altBlock(a);
};
const altNach=window.nachSchaden;
window.nachSchaden=(ids,pid)=>{
  altNach(ids,pid);
  for(const id of ids)((zug().treffer||={})[id]||=[]).push(pid);
};

/* ---------- Karten ziehen, Leben, Zugwechsel ---------- */
const altDraw=draw;
draw=function(n=1){
  const vor=Z().hand.length;altDraw(n);
  if(!S||S.start)return;
  const t=zug(),alt=t.gezogen;t.gezogen+=Z().hand.length-vor;
  if(alt<2&&t.gezogen>=2)for(const q of habe('Mischievous Mystic'))aus(q,'Eine fliegende Fee erzeugen','stein',{art:'Faerie'});
};
function lebenGewonnen(){
  const zuerst=einmal('leben'),meinZug=amZug();
  for(const q of meine()){
    const n=en(q);
    if(n==="Ajani's Pridemate"||n==='Exemplar of Light')aus(q,'+1/+1-Marke','vorbild');
    if(n==='Marauding Blight-Priest')aus(q,'Jeder Gegner verliert 1 Leben','priester');
    if(n==='Vanguard Seraph'&&zuerst)aus(q,'Überwachen 1','seraph');
    if(n==='Cat Collector'&&zuerst&&meinZug)aus(q,'Eine Katze erzeugen','sammlerin');
  }
}
EFF.priester=()=>jederGegner(1);
const altMarke=marke;
marke=function(c,n=1){altMarke(c,n);if(n>0&&en(c)==='Exemplar of Light'&&einmal('vorbild'+c.id))aus(c,'Eine Karte ziehen','zieh',{n:1})};
let merkLeben=null,merkAndere={};
const altRender=render;
render=function(){
  altRender();
  if(!S||!S.code||S.start){merkLeben=null;merkAndere={};return}
  for(const [pid,s] of Object.entries(others)){if(pid in merkAndere&&s.life<merkAndere[pid])zug().verlust[pid]=true;merkAndere[pid]=s.life}
  if(merkLeben!==null&&S.life>merkLeben){merkLeben=S.life;setTimeout(()=>{if(S){lebenGewonnen();publish()}},0)}
  merkLeben=S.life;
  // Zeugenschutz ohne Kreatur geht in den Friedhof
  for(const a of meine())if(a.zeugeAn&&!felder().some(x=>x.f.some(o=>o.id===a.zeugeAn.id))){delete a.zeugeAn;setTimeout(()=>{if(meine().includes(a)){move(a,'grave');changed()}},0)}
};
const altKam2=kamIns;
kamIns=function(c){
  altKam2(c);
  if(en(c)==='Witness Protection'&&!c.zeugeAn)tun('Zeugenschutz: welche Kreatur verschwinden lassen (wird 1/1)?',o=>istKreatur(o),z=>{c.zeugeAn={pid:z.pid,id:z.id};sende(z.pid,'stdzeuge',{id:z.id})});
};
const altNeuerZug=window.neuerZug;
window.neuerZug=ich=>{
  delete S.std;S.stdEnde=false;zug();
  altNeuerZug(ich);
  if(ich)for(const q of habe('Phyrexian Arena'))aus(q,'Eine Karte ziehen, 1 Leben verlieren','arena');
};
const altEnde=window.endSegment;
window.endSegment=()=>{
  if(!S.stdEnde&&Object.keys(zug().verlust).length){
    const d=habe('Stromkirk Bloodthief');if(d.length){S.stdEnde=true;for(const q of d)aus(q,'+1/+1-Marke auf einen Vampir','blutdieb');return true}}
  return altEnde();
};
const altNeu=newGame;
newGame=function(...a){delete S?.std;merkLeben=null;merkAndere={};return altNeu.apply(this,a)};

/* ---------- Wirkungen, die bei Mitspielern ankommen ---------- */
const altFremd=window.fremdeKarten;
window.fremdeKarten=m=>{
  const was=str(m.was,20);if(!was.startsWith('std'))return altFremd(m);
  const id=str(m.id,12),c=id&&meine().find(x=>x.id===id),von=str(m.von,12),n=num(m.n,0,99);
  const unzerstoerbar=o=>werte(o,S.pid).kw.has('Indestructible');
  switch(was){
    case'stdweg':if(c){say(`: ${karteName(c)} wird zerstört.`);move(c,'grave')}break;
    case'stdbann':if(c){say(`: ${karteName(c)} geht ins Exil.`);move(c,'exile')}break;
    case'stdbannzurueck':{const k=Z().exile.find(x=>x.id===id);if(k){say(`: ${karteName(k)} kehrt zurück.`);move(k,'field')}break}
    case'stdmill':Z().lib.slice(0,n).forEach(k=>move(k,'grave'));say(`: mühlt ${n} Karten.`);break;
    case'stdleben':gewinn(n);break;
    case'stdschatz':neuStein('Treasure',n,str(m.deck,80));break;
    case'stdgestorben':if(von!==S.pid)for(const q of habe('High-Society Hunter'))aus(q,'Eine Karte ziehen','zieh',{n:1});break;
    case'stdfriedhofweg':[...Z().grave].forEach(k=>move(k,'exile'));say(': der Friedhof geht ins Exil.');break;
    case'stdgraveweg':{const k=Z().grave.find(x=>x.id===id);if(k){say(`: ${karteName(k)} geht aus dem Friedhof ins Exil.`);move(k,'exile')}break}
    case'stdunter':{const k=Z().grave.find(x=>x.id===id);if(k){move(k,'lib');say(`: ${info(k).name} geht unter die Bibliothek.`)}break}
    case'stdalletot':{const t=meineKreaturen().filter(o=>!unzerstoerbar(o));t.forEach(o=>move(o,'grave'));if(t.length){say(`: ${t.length} Kreatur(en) werden zerstört.`);rost()}break}
    case'stdbeben':weg(meineKreaturen().filter(o=>!werte(o,S.pid).kw.has('Flying')).filter(o=>schadenAufKarte(o,n,true)));break;
    case'stdschwach':meineKreaturen().forEach(o=>pumpen(o,-1,-1));setTimeout(()=>{pruefeZustand();changed()},50);break;
    case'stdtappen':if(c){c.tapped=true;c.float=false}break;
    case'stdzeuge':if(c){if(m.weg)delete c.zeuge;else c.zeuge=true}break;
    case'stdaether':if(S.angriff){const l=meine().filter(o=>S.angreiferIds?.includes(o.id));l.forEach(o=>move(o,'hand'));if(l.length)say(`: die Angreifer gehen auf die Hand zurück.`);
      send({t:'kampf',a:'abbruch',id:S.angriff.id,von:S.pid,ziel:S.angriff.ziel});S.angriff=null}break;
    case'stdreise':if(c)show(el('b',{textContent:`${karteName(c)}: oben oder unten in die Bibliothek?`}),el('div',{},
      knopf('Oben',()=>{close();move(c,'lib',true);changed()}),knopf('Unten',()=>{close();move(c,'lib');changed()})));break;
    case'stdabwerfen':abwerfenN(n);break;
    case'stdzeighand':send({t:'effekt',von:S.pid,an:von,was:'stdhand',karten:Z().hand.map(view)});break;
    case'stdhand':{const k=list(m.karten,cardIn,30);waehle('Stibitzen: welche Karte wird abgeworfen?',k.filter(x=>!/\bLand\b/.test(typeOf(x))),([x])=>{if(x)sende(von,'stdwirfab',{id:x.id});changed()},{min:0,knopftext:'Abwerfen lassen'});break}
    case'stdwirfab':{const k=Z().hand.find(x=>x.id===id);if(k){say(`: muss ${karteName(k)} abwerfen.`);move(k,'grave')}break}
    case'stdnebel':{const mv=num(m.mv,0,99),l=meine().filter(o=>!istLand(o)&&(o.token?0:data(o)?.cmc||0)===mv&&!unzerstoerbar(o));l.forEach(o=>move(o,'grave'));if(l.length)say(`: ${l.length} Karte(n) werden zerstört.`);break}
  }
  setTimeout(()=>{if(S)pruefeZustand()},40);
  return true;
};
})();
