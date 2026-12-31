'use strict';
/* Warteraum: Gastgeber wählt das Format, jeder sein passendes Deck, dann startet der Gastgeber.
   Fehlende Decks kommen direkt von den Mitspielern im Raum (nie über die Webseite). */
(()=>{
if(window.BOT)return;
const NAMEN={commander:'Commander',standard:'Standard'};
const gast=p=>String(p.name).startsWith('👀'),bot=p=>String(p.name).startsWith('🤖');
const modusVon=d=>d?.json?.modus==='standard'?'standard':'commander';
const format=()=>S.format||modusVon(decks.get(S.deck));
const passende=()=>[...decks.values()].filter(d=>modusVon(d)===format());
const deckVon=p=>p.decks.find(d=>d.id===p.deck);

/* ---------- was mir fehlt ---------- */
/* ein eigenes Deck besteht aus Karten anderer Deckdateien: geholt werden dann die Quellen */
const teile=d=>d.q?.length?d.q.map(([id,name])=>({id,name})):String(d.id).startsWith('eigen-')?[]:[{id:d.id,name:d.name}];
const fehltBei=(p,d)=>teile(d).filter(t=>p.pid===S.pid?!decks.has(t.id):!p.decks.some(x=>x.id===t.id));
function holbar(){
  const m=new Map();
  for(const p of players){if(p.pid===S.pid||!p.online)continue;
    for(const d of p.decks){const imRaum=(S.warte&&(d.modus==='standard'?'standard':'commander')===format())||d.id===p.deck;
      if(imRaum)for(const t of teile(d))if(!decks.has(t.id))m.set(t.id,t.name)}}
  return [...m];
}

/* ---------- eigenes Deck wechseln ---------- */
function melden(){
  save();
  if(S.isHost)roster();
  else{S.seq++;save();tx(host,{t:'hallo',v:VER,player:me(),s:publicState()});players=[me(),...players.filter(p=>p.pid!==S.pid)]}
}
function nehmen(id){
  S.deck=id;delete S.board;S.punkte={};S.tauschen=false;undo=[];
  if(id){store.set('spieltisch-deck',id);S.deckWunsch=id}
  newGame();melden();render();
}
/* Das Deck muss zum Format des Raums passen */
function anpassen(){
  const ok=decks.has(S.deck)&&modusVon(decks.get(S.deck))===format();
  if(ok)return false;
  const l=passende(),neu=l.find(d=>d.id===S.deckWunsch)?.id||l[0]?.id||'';
  if(neu===S.deck)return false;
  setTimeout(()=>{if(S?.warte)nehmen(neu)},0);return true;
}
function formatWaehlen(v){
  S.format=v;try{localStorage.setItem('spieltisch-format',v)}catch(e){}
  for(const b of window.botListe?.()||[])if(!decks.has(b.deck)||modusVon(decks.get(b.deck))!==v){window.botWeg(b.name);hinweis=`Roboter mit einem anderen Format wurden entfernt.`}
  if(!anpassen())melden();
  render();
}

/* ---------- Starten ---------- */
const mitspieler=()=>players.filter(p=>p.online&&!gast(p));
const bereit=p=>{if(p.pid===S.pid)return decks.has(S.deck)&&modusVon(decks.get(S.deck))===format();
  const d=deckVon(p);return !!d&&(d.modus==='standard'?'standard':'commander')===format()};
function starten(){
  S.warte=false;save();roster();render();
}

/* ---------- Anzeige ---------- */
const feld=el('div',{id:'warteraum'});feld.hidden=true;document.body.append(feld);
let stand='',hinweis='';
function zeigen(){
  const an=!!(S&&S.code&&S.warte&&!S.zuschauer);
  document.body.classList.toggle('warten',an);
  if(!an){feld.hidden=true;stand='';return}
  feld.hidden=false;
  if(anpassen())return;
  const l=passende(),alle=mitspieler(),wen=alle.filter(p=>!bereit(p)),holen=holbar();
  const neu=JSON.stringify([S.code,S.isHost,format(),S.deck,l.map(d=>d.id+d.json.name),players.map(p=>[p.pid,p.name,p.online,p.deck,deckVon(p)?.name,p.decks.map(d=>d.id)]),holen,hinweis,lauf?.text]);
  if(neu===stand)return;stand=neu;
  const wahl=el('select',{id:'wr-format',disabled:!S.isHost,onchange:e=>formatWaehlen(e.target.value)},
    ...Object.entries(NAMEN).map(([v,t])=>el('option',{value:v,textContent:t})));
  wahl.value=format();
  const deck=el('select',{id:'wr-deck',onchange:e=>nehmen(e.target.value)},
    ...(l.length?l.map(d=>el('option',{value:d.id,textContent:d.json.name})):[el('option',{value:'',textContent:`Noch kein ${NAMEN[format()]}-Deck auf diesem Gerät`})]));
  deck.value=l.some(d=>d.id===S.deck)?S.deck:l[0]?.id||'';
  const chef=players.find(p=>p.pid!==S.pid&&!bot(p))?.name||'der Gastgeber';
  const zeilen=alle.map(p=>{
    const d=p.pid===S.pid?decks.get(S.deck)&&{name:decks.get(S.deck).json.name,id:S.deck,q:decks.get(S.deck).json.quellIds}:deckVon(p);
    const fehlt=[];
    for(const q of alle){const x=q.pid===S.pid?decks.get(S.deck)&&{id:S.deck,name:decks.get(S.deck).json.name,q:decks.get(S.deck).json.quellIds}:deckVon(q);
      if(x&&q.pid!==p.pid)for(const t of fehltBei(p,x))if(!fehlt.includes(t.name))fehlt.push(t.name)}
    return el('div',{className:'wr-zeile'+(bereit(p)?' ok':'')},
      el('b',{textContent:(bereit(p)?'✔ ':'… ')+(p.pid===S.pid?S.name+' (du)':p.name)}),
      el('span',{textContent:bereit(p)?d.name:'wählt noch ein Deck'}),
      ...(fehlt.length?[el('small',{textContent:'Fehlt noch: '+fehlt.join(', ')})]:[]));
  });
  feld.replaceChildren(el('div',{className:'wr-kasten'},
    el('h2',{textContent:'Warteraum'}),
    el('div',{className:'wr-code',textContent:S.code}),
    el('div',{className:'wr-knoepfe'},
      el('button',{id:'wr-einladen',textContent:'📨 Einladen (Link/QR)',onclick:()=>$('einladen').click()}),
      ...(S.isHost?[el('button',{id:'wr-robo',textContent:'🤖 Roboter',onclick:()=>$('robo').click()})]:[])),
    el('label',{},'Format',wahl,...(S.isHost?[]:[el('small',{textContent:'wählt der Gastgeber'})])),
    el('label',{},'Dein Deck',deck),
    el('div',{className:'wr-liste'},...zeilen),
    ...(holen.length?[el('div',{className:'wr-holen'},el('b',{textContent:'Von Mitspielern holen'}),
      ...holen.map(([id,name])=>el('button',{className:'wr-hol',disabled:!!lauf,textContent:'📥 '+name,onclick:()=>bitten(id,name)})))]:[]),
    ...(lauf?[el('div',{className:'wr-lauf',textContent:lauf.text})]:[]),
    ...(hinweis?[el('div',{className:'wr-lauf',textContent:hinweis})]:[]),
    S.isHost?el('button',{id:'wr-start',className:'main',disabled:wen.length>0,textContent:wen.length?'Noch nicht alle haben ein Deck':alle.length<2?'Allein starten (zum Testen)':'▶ Spiel starten',onclick:starten})
      :el('div',{className:'wr-warten',textContent:`Warte, bis ${chef} das Spiel startet.`}),
    el('button',{className:'wr-raus',textContent:'Raum verlassen',onclick:()=>$('leave').click()})));
}

/* ---------- Deck vom Mitspieler holen ---------- */
let lauf=null,uhr=0;
const neuZeichnen=()=>{stand='';render()};
function abbrechen(text){clearTimeout(uhr);lauf=null;hinweis=text;neuZeichnen()}
const wache=()=>{clearTimeout(uhr);uhr=setTimeout(()=>abbrechen('Das Deck ist nicht angekommen. Bitte noch einmal versuchen.'),45000)};
function bitten(id,name){
  if(lauf||decks.has(id))return;
  lauf={id,name,blobs:{},n:0,text:`„${name}“ wird geholt …`};hinweis='';wache();neuZeichnen();
  if(S.isHost)weiterreichen({t:'deckwunsch',id},S.pid);else tx(host,{t:'deckwunsch',id});
}
/* beim Gastgeber: an den schicken, der das Deck hat */
function weiterreichen(m,von){
  const id=str(m.id,80);
  if(m.t==='deckwunsch'){
    if(von!==S.pid&&decks.has(id))return schicken(id,von);
    const wer=players.find(p=>p.pid!==von&&p.pid!==S.pid&&p.online&&!bot(p)&&p.decks.some(d=>d.id===id));
    const c=wer&&conns.get(wer.pid);if(c)tx(c.conn,{t:'deckwunsch',id,an:von});
    return;
  }
  const an=str(m.an,12);
  if(an===S.pid)return empfangen(m);
  const c=conns.get(an);if(c)tx(c.conn,m);
}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function schicken(id,an){
  const d=decks.get(id);if(!d||d.eigen)return;
  const leitung=()=>S?.isHost?conns.get(an)?.conn:host;
  const raus=async m=>{
    for(let i=0;i<600;i++){const c=leitung();if(!c?.open)throw 0;if((c.dataChannel?.bufferedAmount||0)<1e6&&!(c.bufferSize>8))break;await pause(50)}
    tx(leitung(),{t:'deckteil',an,id,...m});
  };
  try{
    const namen=Object.keys(d.blobs);
    await raus({art:'kopf',json:JSON.stringify(d.json),namen});
    for(const name of namen)await raus({art:'bild',name,typ:d.blobs[name].type,daten:await d.blobs[name].arrayBuffer()});
    await raus({art:'ende'});
  }catch(e){}
}
async function empfangen(m){
  if(!lauf||str(m.id,80)!==lauf.id)return;
  wache();
  if(m.art==='kopf'){
    let j=null;try{j=JSON.parse(m.json)}catch(e){}
    if(!j||j.format!==1||j.id!==lauf.id||!Array.isArray(j.karten)||!Array.isArray(j.spielsteine))return abbrechen('Das Deck war beschädigt.');
    lauf.json=j;lauf.namen=new Set((Array.isArray(m.namen)?m.namen:[]).slice(0,600).map(x=>str(x,120)));return;
  }
  if(m.art==='bild'){
    const name=str(m.name,120);if(!lauf.namen?.has(name)||!m.daten)return;
    lauf.blobs[name]=new Blob([m.daten],{type:['image/webp','image/jpeg','image/png'].includes(m.typ)?m.typ:''});
    lauf.text=`„${lauf.name}“: ${++lauf.n} von ${lauf.namen.size} Bildern`;
    const t=feld.querySelector('.wr-lauf');if(t)t.textContent=lauf.text;const k=$('deckholenlauf');if(k)k.textContent=lauf.text;
    return;
  }
  if(m.art!=='ende'||!lauf.json)return;
  if(lauf.n<lauf.namen.size)return abbrechen('Das Deck kam nicht vollständig an. Bitte noch einmal versuchen.');
  const {id,json,blobs,name}=lauf,rec={id,json,blobs};clearTimeout(uhr);lauf=null;
  try{await idb('readwrite',s=>s.put({...rec}))}catch(e){}
  addDeck(rec);deckList($('deck').value);
  hinweis=`„${name}“ ist jetzt auf diesem Gerät.`;
  if(!S||!S.code)return;
  if(S.warte&&!decks.has(S.deck)&&modusVon(rec)===format())nehmen(id);
  else{melden();if(!S.warte)say(`hat das Deck „${name}“ bekommen.`)}
  neuZeichnen();
}

/* Gastgeber: die Deck-Nachrichten der Gäste abfangen */
const altWelcome=welcome;
welcome=function(conn){
  let pid='';
  const on=conn.on.bind(conn);
  conn.on=(art,f)=>on(art,art!=='data'?f:m=>{
    if(m?.t==='hallo')pid=str(m.player?.pid,12);
    if(m?.t==='deckwunsch'||m?.t==='deckteil'){const c=conns.get(pid);if(!S||!c||c.conn!==conn)return;c.seen=Date.now();return weiterreichen(m,pid)}
    f(m);
  });
  altWelcome(conn);
};
/* Gast: alles kommt über den Gastgeber */
const altCommon=common;
common=function(m){
  if(S&&!S.isHost){
    if(m.t==='raum'){
      if(NAMEN[m.format])S.format=m.format;
      const warte=!!m.warte;if(S.warte!==warte){S.warte=warte;save()}
      render();
    }
    if(m.t==='deckwunsch')schicken(str(m.id,80),str(m.an,12));
    if(m.t==='deckteil')empfangen(m);
  }
  return altCommon(m);
};

/* ---------- im laufenden Spiel: fehlendes Deck holen ---------- */
function holKnopf(){
  const w=$('warn');if(!S||!S.code||S.warte||!w)return;
  const h=holbar();
  if(lauf){w.append(' ',el('span',{id:'deckholenlauf',textContent:lauf.text}));return}
  for(const [id,name] of h.slice(0,3))w.append(' ',el('button',{className:'deckholen',textContent:'📥 „'+name+'“ holen',onclick:ev=>{ev.stopPropagation();bitten(id,name)}}));
}

const altRender=render;
render=function(...a){const r=altRender.apply(this,a);zeigen();holKnopf();return r};
const altLeave=leave;
leave=function(...a){feld.hidden=true;stand='';document.body.classList.remove('warten');return altLeave(...a)};

document.head.append(el('style',{textContent:`
#warteraum{position:fixed;inset:0;z-index:8;background:#10201af7;overflow:auto;display:flex;justify-content:center;align-items:flex-start;padding:calc(14px + env(safe-area-inset-top)) 14px calc(20px + env(safe-area-inset-bottom))}
#warteraum[hidden]{display:none}
body.warten #start{display:none!important}
.wr-kasten{width:100%;max-width:460px;display:flex;flex-direction:column;gap:10px;margin:auto 0}
.wr-kasten h2{margin:0;text-align:center}
.wr-code{font-size:52px;font-weight:800;letter-spacing:.18em;text-align:center;line-height:1.1;user-select:all;-webkit-user-select:all}
.wr-knoepfe{display:flex;gap:8px}.wr-knoepfe button{flex:1}
.wr-kasten button,.wr-kasten select{min-height:44px;margin:0}
.wr-kasten label{display:flex;flex-direction:column;gap:3px;font-size:13px}.wr-kasten select{width:100%}
.wr-kasten small{opacity:.7}
.wr-liste{display:flex;flex-direction:column;gap:6px}
.wr-zeile{display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline;background:#ffffff12;border-radius:12px;padding:8px 12px}
.wr-zeile b{flex:1}.wr-zeile.ok b{color:#30d158}.wr-zeile small{flex-basis:100%;color:#ffd60a;opacity:1}
.wr-holen{display:flex;flex-direction:column;gap:6px}
.wr-lauf{color:#ffd60a;text-align:center}.wr-warten{text-align:center;opacity:.85;padding:8px}
.deckholen{min-height:28px;padding:2px 10px}
@media (orientation:landscape) and (max-height:600px){.wr-kasten{max-width:760px;display:grid;grid-template-columns:1fr 1fr;align-content:start}.wr-kasten h2{display:none}.wr-code{font-size:34px}
  .wr-liste,.wr-holen,.wr-lauf,.wr-kasten>#wr-start,.wr-warten{grid-column:1/-1}}
`}));
})();
