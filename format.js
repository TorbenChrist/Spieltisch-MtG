'use strict';
/* Format Standard: Auswahl beim Raum, Sideboard zwischen den Spielen, Deckbeschreibung, Match „Wer zuerst zwei gewinnt“. */
(()=>{
const modus=d=>d?.json?.modus==='standard'?'standard':'commander';
const FORMATE={commander:'Commander',standard:'Standard'};
const merke=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const lies=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const roomModus=()=>S?.format||modus(decks.get(S?.deck));
window.deckModus=modus;
window.passtFormat=d=>!S?.code||modus(d)===roomModus();
const zahlK=l=>l.reduce((s,c)=>s+c.n,0);

/* ---------- Lobby ---------- */
const wahl=el('select',{id:'format',style:'width:100%'},...Object.entries(FORMATE).map(([v,t])=>el('option',{value:v,textContent:t})));
const wahlFeld=el('label',{id:'formatfeld'},'Format:',el('br'),wahl);
$('deck').closest('label').before(wahlFeld);
const info_=el('button',{id:'deckinfo',type:'button',textContent:'📖 Über dieses Deck',onclick:()=>beschreibung($('deck').value)});
$('deck').closest('label').after(info_);
const zeigeInfo=()=>info_.style.display=decks.get($('deck').value)?.json.beschreibung?'':'none';
const altListe=deckList;
deckList=function(sel){
  altListe(sel);
  wahl.value=sel&&decks.has(sel)?modus(decks.get(sel)):lies('spieltisch-format')||'commander';
  filtern(sel);
};
function filtern(sel){
  const passend=[...decks.values()].filter(d=>modus(d)===wahl.value);
  $('deck').replaceChildren(...passend.map(d=>el('option',{value:d.id,textContent:d.json.name})));
  if(sel&&passend.some(d=>d.id===sel))$('deck').value=sel;
  if(!passend.length)$('deck').append(el('option',{value:'',textContent:decks.size?`Kein ${FORMATE[wahl.value]}-Deck geladen`:'Noch kein Deck geladen'}));
  zeigeInfo();
}
wahl.onchange=()=>{merke('spieltisch-format',wahl.value);filtern()};
$('deck').addEventListener('change',zeigeInfo);

/* ---------- Deckbeschreibung mit den wichtigsten Karten ---------- */
function beschreibung(id){
  const d=decks.get(id);if(!d?.json.beschreibung)return;
  const text=d.json.beschreibung,alle=[...d.json.karten,...(d.json.sideboard||[])];
  const namen=[...text.matchAll(/\(([^)]+)\):/g)].map(m=>m[1]);
  const karten=namen.map(n=>alle.find(c=>c.info?.name===n)).filter(Boolean).map(c=>({id:'b'+c.k,deck:d.id,k:c.k}));
  // das Fenster liegt sonst im Spielbereich, der in der Lobby unsichtbar ist
  if($('modal').parentNode!==document.body)document.body.append($('modal'));
  show(el('b',{textContent:d.json.name}),
    el('div',{style:'white-space:pre-wrap;max-width:560px;text-align:left',textContent:text.replace(/ \([^)]+\):/g,':')}),
    el('div',{className:'wichtig'},...karten.map(c=>{const bild=imgUrl(c);return el('img',{src:bild,alt:info(c).name,onclick:()=>
      show(el('img',{src:bild,className:'gross'}),knopf('Zurück zur Beschreibung',()=>beschreibung(id)))})})));
}
window.deckBeschreibung=beschreibung;

/* ---------- Gastgeber lässt nur Decks des Raum-Formats herein ---------- */
const altWelcome=welcome;
welcome=function(conn){
  const on=conn.on.bind(conn);
  conn.on=(art,f)=>on(art,art!=='data'?f:m=>{
    if(m?.t==='hallo'&&S&&m.player&&!String(m.player.name||'').startsWith('👀')){
      const d=(m.player.decks||[]).find(x=>x.id===m.player.deck),g=d?.modus==='standard'?'standard':'commander';
      if(!S.warte&&!d)return tx(conn,{t:'nein',why:'Das Spiel läuft schon. Bitte zuerst ein passendes Deck laden.'});
      if(!S.warte&&g!==roomModus())return tx(conn,{t:'nein',why:`Dieser Raum spielt ${FORMATE[roomModus()]}. Bitte beim Format „${FORMATE[roomModus()]}“ wählen.`});
    }
    f(m);
  });
  altWelcome(conn);
};

/* ---------- Match und Sideboard ---------- */
const spieler=()=>players.filter(p=>!p.name.startsWith('👀'));
window.matchModus=()=>!!S&&roomModus()==='standard'&&spieler().length===2;
window.punktZaehlen=pid=>{if(!matchModus()||S.gezaehlt)return;S.gezaehlt=true;(S.punkte||={})[pid]=(S.punkte[pid]||0)+1;save()};
window.punktStand=()=>spieler().map(p=>`${p.pid===S.pid?S.name:p.name} ${S.punkte?.[p.pid]||0}`).join(' : ');
window.matchFertig=()=>Object.values(S.punkte||{}).some(n=>n>=2);
/* vor dem nächsten Spiel: neu = neues Match mit den Originaldecks */
window.naechstesSpiel=neu=>{
  S.gezaehlt=false;
  const d=decks.get(S.deck);
  if(neu||!matchModus()){S.punkte={};delete S.board;S.tauschen=false}
  else S.tauschen=!!d.json.sideboard?.length;
};
const altNeu=newGame;
newGame=function(...a){
  const d=decks.get(S.deck),b=d&&(S.board?.deck===d.id?S.board:gemerkt(d));
  if(!b)return altNeu.apply(this,a);
  const orig=d.json.karten;d.json.karten=b.karten;
  try{return altNeu.apply(this,a)}finally{d.json.karten=orig}
};

/* „für nächstes Mal merken“: die eigene Zusammenstellung je Deck auf diesem Gerät */
function gemerkt(d){
  if(window.BOT||!d)return null;
  try{
    const g=JSON.parse(lies('spieltisch-eigen-'+d.id)),da=new Set([...d.json.karten,...(d.json.sideboard||[])].map(c=>c.k));
    if(g&&[...g.karten,...g.side].every(c=>da.has(c.k))&&zahlK(g.karten)>=60)return{deck:d.id,karten:g.karten,side:g.side};
  }catch(e){}
  return null;
}
const aktuell=d=>S.board?.deck===d.id?S.board:gemerkt(d)||original(d);
let merkWahl=false;
const feld=el('div',{id:'sideboard'});feld.style.display='none';document.body.append(feld);
let entwurf=null;
const original=d=>({deck:d.id,karten:d.json.karten.map(c=>({k:c.k,n:c.n})),side:(d.json.sideboard||[]).map(c=>({k:c.k,n:c.n}))});
const kopie=b=>({deck:b.deck,karten:b.karten.map(c=>({...c})),side:b.side.map(c=>({...c}))});
function schieben(von,nach,k){
  const a=von.find(c=>c.k===k);if(!a?.n)return;a.n--;
  const b=nach.find(c=>c.k===k);b?b.n++:nach.push({k,n:1});
}
/* Vor dem ersten Spiel: Deck selbst anpassen, solange die Hand noch nicht behalten ist */
let anpassen=false;
const gleichesDeck=(a,b)=>{const t=x=>x.karten.filter(c=>c.n).map(c=>c.k+':'+c.n).sort().join();return t(a)===t(b)};
function schliessen(){anpassen=false;entwurf=null;offen='';feld.style.display='none';render()}
function fertig(){
  const d=decks.get(S.deck),alt=aktuell(d),vorher=anpassen,mulls=S.mulls;
  if(vorher){
    if(merkWahl&&!gleichesDeck(original(d),entwurf))merke('spieltisch-eigen-'+d.id,JSON.stringify(entwurf));
    else try{localStorage.removeItem('spieltisch-eigen-'+d.id)}catch(e){}
  }
  if(vorher&&gleichesDeck(alt,entwurf))return schliessen();
  S.board=kopie(entwurf);S.tauschen=false;anpassen=false;entwurf=null;feld.style.display='none';
  undo=[];newGame();if(vorher)S.mulls=mulls;
  say(vorher?'hat das Deck angepasst und neu gezogen.':'ist mit dem Sideboard fertig.');changed();
}
function zeichnen(){
  const d=decks.get(S.deck);
  if(!entwurf||entwurf.deck!==d.id)entwurf=kopie(aktuell(d));
  const tipp=(d.json.beschreibung||'').split(/Sideboard-Tipp\s*/)[1]||'';
  const spalte=(titel,liste,ziel,id)=>el('div',{className:'sbspalte',id},el('h3',{textContent:`${titel} (${zahlK(liste)})`}),
    el('div',{className:'sbkarten'},...liste.filter(c=>c.n).map(c=>{
      const karte={id:'s'+c.k,deck:d.id,k:c.k},e=cardEl(karte);
      e.onclick=()=>{schieben(liste,ziel,c.k);zeichnen()};
      return el('div',{className:'sbkarte'},e,el('div',{className:'sbzeile'},el('b',{textContent:c.n+'×'}),
        el('button',{textContent:'🔍',title:'Ansehen',onclick:()=>show(el('div',{className:'menu'},bigCard(karte),details(karte)))})));
    })));
  const ok=zahlK(entwurf.karten)>=60&&zahlK(entwurf.side)<=15;
  const alt=[...feld.querySelectorAll('.sbkarten')].map(x=>x.scrollTop),oben=feld.scrollTop;
  feld.replaceChildren(el('h2',{textContent:(anpassen?'Deck anpassen':'Sideboard')+' – Karten antippen zum Tauschen'}),
    el('div',{textContent:anpassen?'Nach „Fertig“ wird neu gemischt und du ziehst eine neue Hand.':'Stand im Match: '+punktStand()}),
    ...(tipp?[el('div',{className:'sbtipp',textContent:'💡 '+tipp.trim()})]:[]),
    el('div',{className:'sbreihe'},spalte('Deck',entwurf.karten,entwurf.side,'sbdeck'),spalte('Sideboard',entwurf.side,entwurf.karten,'sbside')),
    ...(anpassen?[el('label',{className:'sbmerken'},el('input',{type:'checkbox',id:'sbmerken',checked:merkWahl,onchange:e=>merkWahl=e.target.checked}),' Für nächstes Mal merken')]:[]),
    el('div',{className:'sbfuss'},
      ...(anpassen?[el('button',{id:'sbzurueck',textContent:'Abbrechen',onclick:schliessen})]:[]),
      el('button',{textContent:'Originaldeck',onclick:()=>{entwurf=original(d);zeichnen()}}),
      el('button',{id:'sbfertig',className:'main',disabled:!ok,textContent:ok?'Fertig':'Deck braucht 60, Sideboard höchstens 15',onclick:fertig})));
  feld.querySelectorAll('.sbkarten').forEach((x,i)=>x.scrollTop=alt[i]||0);feld.scrollTop=oben;
}
/* Roboter tauschen nach festen Regeln */
const BOTREIN={
  blutsauger:{drachenfeuer:["Seeker's Folly"],himmelslicht:["Seeker's Folly"],elfenwald:["Seeker's Folly"],luftpiraten:['Pilfer','Phyrexian Arena'],maschinenpark:['Gutless Plunderer',"Hero's Downfall"]},
  drachenfeuer:{maschinenpark:['Abrade'],elfenwald:['Slagstorm','Incinerating Blast'],himmelslicht:['Slagstorm'],blutsauger:['Slagstorm'],luftpiraten:['Slagstorm']},
  elfenwald:{luftpiraten:['Broken Wings'],himmelslicht:['Broken Wings'],drachenfeuer:['Snakeskin Veil'],blutsauger:['Snakeskin Veil'],maschinenpark:['Reclamation Sage']},
  himmelslicht:{maschinenpark:['Cathar Commando','Make Your Move'],elfenwald:['Day of Judgment'],blutsauger:['Angel of Finality'],drachenfeuer:['Authority of the Consuls'],luftpiraten:['Authority of the Consuls']},
  luftpiraten:{drachenfeuer:['Aegis Turtle','Refute'],himmelslicht:['Aegis Turtle'],elfenwald:['Aetherize','Aegis Turtle'],blutsauger:["An Offer You Can't Refuse"],maschinenpark:['Aetherize']},
  maschinenpark:{luftpiraten:['Jade-Cast Sentinel'],himmelslicht:['Jade-Cast Sentinel'],drachenfeuer:['Watcher of the Wayside'],elfenwald:['Watcher of the Wayside','Goblin Firebomb'],blutsauger:['Soul-Guide Lantern']},
};
const BOTRAUS={blutsauger:['Infestation Sage','Vampire Soulcaller','Marauding Blight-Priest','Stab'],drachenfeuer:['Axgard Cavalry','Crackling Cyclops','Boltwave','Dragon Trainer'],
  elfenwald:['Quakestrider Ceratops','Overrun',"Garruk's Uprising",'Giant Growth'],himmelslicht:['Cat Collector','Joust Through','Helpful Hunter',"Healer's Hawk"],
  luftpiraten:['Rune-Sealed Wall','Think Twice','Witness Protection','Mischievous Mystic'],maschinenpark:['Gleaming Barrier','Campus Guide','Swiftfoot Boots','Chrome Companion']};
function botTausch(){
  const d=decks.get(S.deck),b=original(d),gegner=spieler().find(p=>p.pid!==S.pid)?.deck;
  const k=(liste,name)=>liste.find(c=>d.byK.get(c.k)?.info?.name===name);
  let raus=0;
  for(const name of BOTREIN[d.id]?.[gegner]||[]){const c=k(d.json.sideboard,name);if(!c)continue;for(let i=0;i<c.n;i++){schieben(b.side,b.karten,c.k);raus++}}
  for(const name of BOTRAUS[d.id]||[]){const c=k(d.json.karten,name);if(!c)continue;const x=b.karten.find(y=>y.k===c.k);while(raus>0&&x.n){schieben(b.karten,b.side,c.k);raus--}}
  entwurf=b;fertig();
}
let offen='';
const altRender=render;
render=function(){
  altRender();
  if(!S||!S.code){feld.style.display='none';entwurf=null;offen='';anpassen=false;return}
  document.body.classList.toggle('standard',roomModus()==='standard');
  if(S.bereit||!S.start)anpassen=false;
  deckKnopf();
  if((S.tauschen||anpassen)&&S.start){
    if(window.BOT){setTimeout(()=>{if(S?.tauschen)botTausch()},300);return}
    if(feld.style.display==='none'){feld.style.display='flex';offen='';}
    const stand=S.deck+JSON.stringify(punktStand());
    if(offen!==stand){offen=stand;zeichnen()}
  }else{feld.style.display='none';offen=''}
};
function deckKnopf(){
  const leiste=document.querySelector('#start .startliste');if(window.BOT||!leiste)return;
  const da=S.start&&!S.bereit&&!S.tauschen&&roomModus()==='standard'&&decks.has(S.deck),knopf=$('deckanpassen');
  if(!da)return knopf?.remove();
  const d=decks.get(S.deck),n=zahlK(aktuell(d).karten),text=`🃏 Deck anpassen (${n} Karten)`;
  if(knopf){if(knopf.textContent!==text)knopf.textContent=text;return}
  leiste.before(el('button',{id:'deckanpassen',textContent:text,onclick:()=>{merkWahl=!!gemerkt(d);anpassen=true;entwurf=null;offen='';render()}}));
}
const altLeave=leave;
leave=function(...a){feld.style.display='none';entwurf=null;anpassen=false;return altLeave(...a)};

document.head.append(el('style',{textContent:`
#sideboard{position:fixed;inset:0;z-index:48;background:#111f;flex-direction:column;align-items:center;gap:8px;padding:10px;overflow:auto}
#sideboard h2,#sideboard h3{margin:0}
.sbtipp{max-width:760px;background:#ffd60a22;border:1px solid #ffd60a66;border-radius:12px;padding:8px 12px}
.sbreihe{display:flex;gap:12px;width:100%;flex:1;min-height:300px;justify-content:center}
.sbspalte{display:flex;flex-direction:column;gap:6px;min-height:0;background:#ffffff10;border-radius:14px;padding:8px}
#sbdeck{flex:3}#sbside{flex:2}
.sbkarten{display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start;overflow:auto;flex:1;min-height:0}
.sbkarte .card{position:static;width:82px;height:115px;cursor:pointer}
.sbzeile{display:flex;justify-content:space-between;align-items:center}.sbzeile button{min-height:28px;padding:2px 6px}
.sbfuss{display:flex;gap:10px}.sbfuss button{min-height:46px;min-width:150px}
.sbmerken{display:flex;gap:8px;align-items:center;min-height:36px}.sbmerken input{width:22px;height:22px;min-height:0}
#deckanpassen{min-height:44px;padding:8px 18px;flex:none}
@media (max-width:600px){.sbfuss button{min-width:0}}
@media (max-width:600px){.sbkarte .card{width:62px;height:87px}.sbreihe{gap:6px}.sbspalte{padding:5px}}
body.standard #cz{display:none}
#deckinfo{min-height:36px}.wichtig{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:560px}.wichtig img{width:110px;border-radius:6px;cursor:pointer}img.gross{max-width:min(340px,85vw);border-radius:14px}`}));
})();
