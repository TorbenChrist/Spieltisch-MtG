'use strict';
/* Roboter-Stufe „Experte“: kennt die Karten der Decks, hat je Karte eine Wichtigkeit und Bedingungen,
   nutzt Fähigkeiten, sucht gezielt, trifft die gefährlichsten Ziele und hält Antworten zurück. */
window.experte=function(h){
const WICHTIG={
  // Krenko (Goblins)
  'Sol Ring':100,'Arcane Signet':90,'Krenko, Mob Boss':92,'Muxus, Goblin Grandee':91,'Goblin Lackey':84,'Warren Instigator':80,
  'Purphoros, God of the Forge':78,'Impact Tremors':77,'Goblin Chieftain':72,'Goblin King':66,'Goblin Warchief':66,'Goblin Recruiter':64,
  'Goblin Matron':63,'Imperial Recruiter':60,'Goblin Rabblemaster':68,'General Kreat, the Boltbringer':70,'Mana Echoes':74,'Skirk Fire Marshal':55,
  'Goblin Bombardment':62,'Roaming Throne':65,"Vanquisher's Banner":58,'Shared Animosity':60,'Coat of Arms':57,
  'Krenko, Tin Street Kingpin':69,'Torbran, Thane of Red Fell':61,'Hobgoblin Bandit Lord':58,'Goblin Trashmaster':54,
  // Sprossvater (Saprolinge)
  'Utopia Sprawl':93,'Wild Growth':93,'Doubling Season':82,'Parallel Lives':80,'Primal Vigor':66,'Cryptolith Rite':76,'Enduring Vitality':73,
  'Shroofus Sproutsire':79,'Tendershoot Dryad':81,'Sporecrown Thallid':67,'Utopia Mycon':62,'Mycoloth':70,'Skullclamp':75,'The One Ring':83,
  'Toski, Bearer of Secrets':71,'Ohran Frostfang':70,'Beastmaster Ascension':64,"Ashnod's Altar":40,'Phyrexian Altar':40,
  // Galadriel (Elfen)
  'Llanowar Elves':95,'Elvish Mystic':95,'Fyndhorn Elves':95,'Arbor Elf':88,"Nature's Lore":89,'Three Visits':89,'Farseek':87,'Wood Elves':70,
  'Priest of Titania':86,'Elvish Archdruid':84,'Bloom Tender':72,'Circle of Dreams Druid':73,'Galadriel, Light of Valinor':85,
  'Arwen, Weaver of Hope':82,'Marwyn, the Nurturer':76,'Elvish Warmaster':75,'Imperious Perfect':68,'Elvish Champion':60,'Beast Whisperer':69,
  'Guardian Project':68,'The Great Henge':80,'Leaf-Crowned Visionary':66,'Dionus, Elvish Archdruid':74};
const name=c=>{try{return en(c)}catch(e){return''}};
const meine=()=>h.kreaturen(S.pid);
const goblins=()=>meine().filter(c=>{try{return istGoblin(c)}catch(e){return false}}).length;
const bereit=()=>meine().filter(c=>!c.tapped&&(!c.neu||h.kraft(c,S.pid).kw.has('Haste'))).length;
const feindBretter=()=>h.feinde().map(p=>h.kreaturen(p.pid));
const groesste=()=>Math.max(0,...feindBretter().map(b=>b.length));
/* Wann sich eine Karte lohnt; ohne Eintrag entscheidet die allgemeine Regel */
const WANN={
  'Craterhoof Behemoth':()=>bereit()>=4,'Moonshaker Cavalry':()=>bereit()>=4,'Triumph of the Hordes':()=>bereit()>=4,
  "Akroma's Will":()=>bereit()>=4,'Might of the Masses':()=>false,'Get a Leg Up':()=>false,
  'Goblin Offensive':()=>sources().length>=6,'Goblin War Strike':()=>h.feinde().some(p=>others[p.pid].life<=goblins())||goblins()>=8,
  'Massive Raid':()=>h.feinde().some(p=>others[p.pid].life<=meine().length)||meine().length>=8,
  'Blasphemous Act':()=>groesste()>=meine().length+3,'Damning Verdict':()=>groesste()>=2&&meine().filter(c=>!c.p1&&!c.marken).length<groesste(),
  'Elvish Promenade':()=>meine().length>=3,'Second Harvest':()=>Z().field.filter(c=>c.token).length>=4,
  'Shamanic Revelation':()=>meine().length>=3,'Inspiring Call':()=>meine().length>=3,'Harvest Season':()=>meine().filter(c=>c.tapped).length>=2,
  'Planar Engineering':()=>sources().length>=6,'Natural Order':()=>meine().length>=2,'Raise the Palisade':()=>groesste()>=meine().length+3,
  'Heroic Intervention':()=>false,"Teferi's Protection":()=>false,'Flawless Maneuver':()=>false,"Galadriel's Dismissal":()=>false,
  'Veil of Summer':()=>false,'Galadhrim Ambush':()=>false,'Obscuring Haze':()=>false,'Deflecting Swat':()=>false,
  // Rituale nur, wenn sie eine sonst zu teure Karte möglich machen
  'Battle Hymn':()=>ritual(meine().length-2),'Brightstone Ritual':()=>ritual(goblins()-1)};
const ritual=plus=>{const hab=sources().length;return plus>=2&&Z().hand.some(c=>data(c)&&!h.land(c)&&h.wert(c)>hab&&h.wert(c)<=hab+plus)};
function wichtig(c){
  const n=name(c);let w=WICHTIG[n]??(/Creature/.test(h.typ(c))?35:20)+Math.min(9,h.wert(c));
  if(/Craterhoof|Moonshaker|Triumph of the Hordes/.test(n))w=bereit()>=4?120:30;
  if(h.rampe(c)&&sources().length>=7)w-=30;
  return w;
}
const retten=['Heroic Intervention',"Teferi's Protection",'Flawless Maneuver'];
/* wie gefährlich ist eine Karte eines Gegners */
function gefahr(c,pid){
  const t=h.txt(c);let w=WICHTIG[name(c)]||0;
  if(h.typ(c).includes('Creature'))w+=h.kraft(c,pid).p*7+h.kraft(c,pid).t;
  if(/whenever|twice|double|\{T\}[^.]*: Add/i.test(t))w+=15;
  if(/Legendary/.test(h.typ(c)))w+=12;
  if(/\bLand\b/.test(h.typ(c)))w-=40;
  return w;
}
return {
  wichtig,gefahr,
  braucht:c=>{const f=WANN[name(c)];return f?f():null},
  behalten:()=>{const z=Z().hand,l=z.filter(h.land).length,frueh=z.some(c=>!h.land(c)&&data(c)&&h.wert(c)<=3);
    return (S.mulls||0)>=3||l>=2&&l<=5&&(frueh||l>=3)},
  /* Mana für einen Gegenzauber offen lassen, außer die Karte ist wichtig */
  zurueckhalten:c=>{
    const g=Z().hand.find(x=>x!==c&&data(x)&&/counter target/i.test(h.txt(x))&&h.typ(x).includes('Instant'));
    return !!g&&wichtig(c)<70&&sources().filter(u=>!u.c?.tapped).length-h.wert(c)<h.wert(g);
  },
  /* eine nützliche Fähigkeit nutzen; liefert true, wenn etwas passiert ist */
  faehigkeit(versucht){
    for(const c of Z().field){
      const n=name(c);let fs;try{fs=faehigkeiten(c)}catch(e){continue}
      for(const [i,f] of fs.entries()){
        const key=c.id+':'+i;if(versucht.has(key)||f.anlegen&&c.an)continue;
        if(f.tappt&&(c.tapped||c.neu&&istKreatur(c)&&!h.kraft(c,S.pid).kw.has('Haste')))continue;
        const gut=f.anlegen?meine().length>0&&!/Lizard Blades/.test(n)
          :n==='Krenko, Mob Boss'?goblins()>0
          :/Imperious Perfect|Rhys the Redeemed/.test(n)?/Create a 1\/1/.test(f.text)
          :/Spikeshot Goblin|Hobgoblin Bandit Lord/.test(n)?feindBretter().some(b=>b.length)||h.feinde().some(p=>others[p.pid].life<=goblins())
          :/Ezuri|Allosaurus Shepherd/.test(n)?/\+3\/\+3|5\/5/.test(f.text)&&bereit()>=4
          :/Utopia Mycon|Psychotrope Thallid/.test(n)?/spore/i.test(f.text)&&/Create/i.test(f.text)
          :n==='Fungal Plots'?/Exile a creature card/i.test(f.text)&&Z().grave.some(x=>/Creature/.test(h.typ(x)))
          :n==='Aggravated Assault'?bereit()===0&&meine().length>=4
          :false;
        if(!gut)continue;
        let geht=false;try{geht=reicht(alsKosten(f.kosten))}catch(e){}
        if(!geht)continue;
        versucht.add(key);aktivieren(c,f);return true;
      }
    }
    return false;
  },
  /* Karten im Auswahlfenster: beste zuerst */
  sortiere(karten,schlecht){
    const finde=e=>[...Z().lib,...Z().hand,...Z().grave,...Z().field].find(c=>String(c.id)===e.dataset.id);
    const w=e=>{const c=finde(e);if(!c||!data(c))return 0;
      if(h.land(c))return sources().length<4?90:schlecht&&sources().length>=6?5:30;
      return wichtig(c)};
    return [...karten].sort((a,b)=>schlecht?w(a)-w(b):w(b)-w(a));
  },
  /* das gefährlichste Ziel im Auswahlfenster */
  ziel(karten){
    const finde=e=>{for(const p of h.feinde()){const c=(others[p.pid]?.field||[]).find(x=>String(x.id)===e.dataset.id);if(c)return[c,p.pid]}};
    return [...karten].map(e=>[e,finde(e)]).filter(x=>x[1]).sort((a,b)=>gefahr(...b[1])-gefahr(...a[1]))[0]?.[0];
  },
  /* auf den Stapel antworten: gefährliches neutralisieren, vor Massenvernichtung schützen */
  antwort(top,versucht){
    if(top.von===S.pid)return null;
    const t=top.card?h.txt(top.card):'',feger=/(destroy|exile) all|damage to each creature/i.test(t);
    const hand=Z().hand.filter(c=>data(c)&&!versucht.has(c.id)&&h.bezahlbar(c,'hand'));
    if(top.art==='zauber'){
      const g=hand.find(c=>/counter target/i.test(h.txt(c))&&h.typ(c).includes('Instant'));
      if(g&&(feger||(WICHTIG[name(top.card)]||0)>=70||(data(top.card)?.cmc??0)>=4))return g;
    }
    if(feger&&meine().length>=3)return hand.find(c=>retten.includes(name(c)))||null;
    return null;
  },
  /* den Spieler angreifen, der am meisten droht */
  drohung:pid=>(others[pid]?.field||[]).reduce((s,c)=>s+Math.max(0,gefahr(c,pid)),0)-(others[pid]?.life||0)*3
};
};
