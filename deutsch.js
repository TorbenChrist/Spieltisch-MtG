/* Alles Angezeigte auf Deutsch. Die Kartentexte kommen beim Erstellen des Decks mit (Kartenbogen), hier nur Anzeige und Wortlisten */
(()=>{
const TYP={Vampire:'Vampir',Warlock:'Hexer',Insect:'Insekt',Food:'Speise',Dragon:'Drache',Bird:'Vogel',Angel:'Engel',Pirate:'Pirat',Faerie:'Feenwesen',Wall:'Mauer',Robot:'Roboter',Villain:'Schurke',Juggernaut:'Moloch',Demon:'Dämon',Legendary:'Legendäre(s)',Basic:'Standard',Creature:'Kreatur',Artifact:'Artefakt',Enchantment:'Verzauberung',Land:'Land',Instant:'Spontanzauber',Sorcery:'Hexerei',Token:'Spielstein',Snow:'Verschneit',Planeswalker:'Planeswalker',Kindred:'Sippe',Aura:'Aura',Equipment:'Ausrüstung',Saga:'Sage',Treasure:'Schatz',
  Forest:'Wald',Island:'Insel',Plains:'Ebene',Swamp:'Sumpf',Mountain:'Gebirge',Elf:'Elf',Warrior:'Krieger',Human:'Mensch',Druid:'Druide',Beast:'Bestie',Snake:'Schlange',Goat:'Ziege',Squirrel:'Eichhörnchen',Dryad:'Dryade',Golem:'Golem',Construct:'Konstrukt',Shapeshifter:'Gestaltwandler',Cat:'Katze',Elephant:'Elefant',Dinosaur:'Dinosaurier',Saproling:'Saproling',Fungus:'Pilzwesen',Wurm:'Wurm',Goblin:'Goblin',Shaman:'Schamane',Wizard:'Zauberer',Rogue:'Räuber',Scout:'Späher',Noble:'Adliger',Spirit:'Geist',God:'Gott',Elk:'Elch',Glimmer:'Schimmer',Elemental:'Elementarwesen',Soldier:'Soldat',Archer:'Bogenschütze'};
const KW={Flying:'Flugfähigkeit',Trample:'Verursacht Trampelschaden',Haste:'Eile',Vigilance:'Wachsamkeit',Deathtouch:'Todesberührung',Lifelink:'Lebensverknüpfung',Reach:'Reichweite','First strike':'Erstschlag','Double strike':'Doppelschlag',Hexproof:'Fluchsicher',Indestructible:'Unzerstörbar',Menace:'Bedrohlich',Defender:'Verteidiger',Flash:'Aufblitzen',Ward:'Abwehr',Protection:'Schutz',Changeling:'Wandelwicht',Equip:'Ausrüsten',Enchant:'Verzaubert',Kicker:'Bonus',Overload:'Überlast',Transform:'Transformieren',Offspring:'Nachwuchs',Convoke:'Einberufen',Infect:'Infizieren',Scry:'Hellsicht',Mill:'Millen',Fight:'Kampf',Proliferate:'Wuchern',Populate:'Bevölkern',Regenerate:'Regenerieren',Landwalk:'Landtarnung',Forestwalk:'Waldtarnung',Mountainwalk:'Gebirgstarnung',Persist:'Beharrlich',Undying:'Unsterblich',Toxic:'Toxisch',Training:'Ausbildung',Intimidate:'Einschüchtern',Shroud:'Verhüllt',Read:'Kapitel'};
const typName=t=>TYP[t]||t;
window.deTypen=typName;
const typZeile=t=>String(t||'').replace('Basic Land','Standardland').replace('Legendary Creature','Legendäre Kreatur').replace('Legendary Artifact','Legendäres Artefakt').replace('Legendary Enchantment','Legendäre Verzauberung').replace('Legendary Land','Legendäres Land').replace('Token Creature','Spielstein-Kreatur').replace(/[A-Za-z]+/g,typName);

/* die deutschen Angaben der gezeigten Seite */
const deSeite=c=>{const i=data(c);return i?.deutsch?.seiten?.[c.seite||0]||i?.deutsch};
/* zu einer englischen Regelzeile die deutsche Zeile derselben Karte */
window.deZeile=(card,zeile)=>{
  if(!card||!zeile)return zeile;
  const de=deSeite(card)?.text;if(!de)return zeile;
  const en=(face(card)?.oracle_text||data(card)?.oracle_text||'').split('\n'),d=de.split('\n'),n=en.indexOf(zeile);
  if(n>=0&&en.length===d.length)return d[n];
  const mitDoppelpunkt=a=>a.filter(z=>/^[^"„]*:/.test(z)),m=mitDoppelpunkt(en).indexOf(zeile);
  return mitDoppelpunkt(d)[m]||de;
};
window.deDetails=(c,i,f)=>({typ:deSeite(c)?.typ||typZeile(f.type_line||i.type_line),
  text:deSeite(c)?.text||f.oracle_text||i.oracle_text||'', // ältere Decks ohne deutschen Text: Original
  kw:(i.keywords||[]).map(x=>KW[x]||x)});
})();
