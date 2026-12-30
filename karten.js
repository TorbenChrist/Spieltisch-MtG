'use strict';
/* Sonderregeln einzelner Karten: Wahl beim Ausspielen, Ausrüstung, „bis Zugende“, Auslöser im Kampf */
const meinText=c=>texte(c);
const meine=()=>Z().field;
const FARBNAMEN={W:'Weiß',U:'Blau',B:'Schwarz',R:'Rot',G:'Grün'};
const ARTNAMEN={Goblin:'Goblin',Warrior:'Krieger',Soldier:'Soldat',Shaman:'Schamane',Orc:'Ork',Human:'Mensch',Rogue:'Räuber',Golem:'Konstrukt'};
const brauchtWahl=c=>{const t=meinText(c);return /choose a creature type/i.test(t)?'art':/choose a color\.\s*(\n|$)/i.test(t)?'farbe':''};

function wahlFragen(c){
  const was=brauchtWahl(c);if(!was||!meine().includes(c))return;
  let liste;
  if(was==='farbe')liste=Object.entries(FARBNAMEN);
  else{
    const n=new Map();
    for(const k of decks.get(c.deck)?.json.karten||[]){const [a,b]=(k.info?.type_line||'').split('—');if(/Creature/.test(a))for(const x of (b||'').split('//')[0].trim().split(/\s+/))if(x)n.set(x,(n.get(x)||0)+k.n)}
    for(const s of decks.get(c.deck)?.json.spielsteine||[]){const b=(s.info?.type_line||'').split('—')[1];for(const x of (b||'').trim().split(/\s+/))if(x)n.set(x,(n.get(x)||0)+100)}
    liste=[...n].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([x])=>[x,ARTNAMEN[x]||x]);
  }
  show(el('b',{textContent:`${karteName(c)}: ${was==='farbe'?'Farbe':'Kreaturentyp'} wählen`}),el('div',{},...liste.map(([wert,roh])=>[wert,window.deTypen?.(roh)||roh]).map(([wert,name])=>knopf(name,()=>{close();c.wahl=wert;say(`wählt ${name} für ${karteName(c)}.`);changed()}))));
}

/* Spielsteine */
function goblins(anzahl,extra={}){
  const d=decks.get(S.deck),t=d?.json.spielsteine.find(s=>/^Goblin\b/.test(s.name)),neu=[];
  for(let i=0;i<anzahl;i++){
    const c={id:uid(),token:true,deck:S.deck,...(t?{k:t.k,name:t.name}:{name:'Goblin 1/1'}),...structuredClone(extra)};
    move(c,'field');neu.push(c);
  }
  return neu;
}
/* Wandelnder Thron: Auslöser anderer Kreaturen des gewählten Typs zählen doppelt */
const mal=c=>1+meine().filter(q=>q!==c&&q.wahl&&/triggers an additional time/.test(meinText(q))&&grundwerte(c).typen.includes(q.wahl)).length;

/* einmal je Zug, sobald der Kampf beginnt */
function kampfbeginn(){
  if(S.kampfbeginn)return;S.kampfbeginn=true;snap();let neu=0;
  for(const c of [...meine()]){
    const t=meinText(c);
    if(/beginning of combat on your turn, create a 1\/1 red Goblin/.test(t))neu+=goblins(mal(c),{kurz:{p:0,t:0,kw:['Haste']}}).length;
    if(/beginning of combat on your turn, if you control your commander, create two/.test(t)&&meine().some(q=>q.cmd))neu+=goblins(2*mal(c),{kurz:{p:0,t:0,kw:['Haste']}}).length;
    if(c.an&&/beginning of each combat, untap equipped/.test(t)){const z=meine().find(q=>q.id===c.an);if(z)z.tapped=z.float=false}
  }
  if(neu)say(`bekommt zu Kampfbeginn ${neu} Goblin-Spielstein${neu>1?'e':''}.`);
  changed();
}
/* Auslöser beim Angreifen; gibt die vollständige Angreiferliste zurück */
function angriffsAusloeser(karten){
  const alle=[...karten],dabei=c=>karten.includes(c);
  let ohneSteine=false;
  for(const c of [...meine()]){
    const t=meinText(c);
    if(dabei(c)&&/attacks, put a \+1\/\+1 counter on it, then create/.test(t))
      for(let i=0;i<mal(c);i++){c.marken=(c.marken||0)+1;goblins(werte(c,S.pid,karten).p)}
    if(dabei(c)&&/Battalion/.test(t)&&karten.length>=3){
      for(const q of meine().filter(istKreatur)){q.kurz||={p:0,t:0,kw:[]};q.kurz.kw.push('First strike','Trample')}
      ohneSteine=true;
    }
    if(/Whenever one or more Goblins you control attack, create/.test(t)&&karten.some(q=>grundwerte(q).typen.includes('Goblin')))
      alle.push(...goblins(mal(c),{tapped:true}));
    if(dabei(c)&&/Pack tactics/.test(t)&&karten.reduce((s,q)=>s+werte(q,S.pid,karten).p,0)>=6)
      alle.push(...goblins(mal(c),{tapped:true}));
  }
  // move() setzt neue Karten ungetappt ins Feld
  for(const c of alle)if(!karten.includes(c))c.tapped=true;
  return{alle,ohneSteine};
}

/* ---------- Ausrüstung und Fähigkeiten im Kartenmenü ---------- */
const alsKosten=s=>{const cost={generic:0,pips:[]};for(const [,x] of s.matchAll(/\{([^}]+)\}/g))/^\d+$/.test(x)?cost.generic+=+x:cost.pips.push(x.split('/'));return cost};
function bezahlen(cost,weiter){
  const vorher=JSON.stringify([Z(),S.life,S.pool||{},S.casts||{}]);
  const fertig=()=>{weiter();undo.push(vorher);changed()};
  if(pay(cost))return fertig();
  show(el('b',{textContent:'Nicht genug Mana'}),knopf('Trotzdem',()=>{close();fertig()}));
}
function anlegen(c,f){
  const ziele=meine().filter(q=>q!==c&&istKreatur(q));
  if(!ziele.length)return show(el('div',{textContent:'Keine Kreatur auf dem Feld.'}));
  show(el('b',{textContent:`${karteName(c)} anlegen an:`}),el('div',{className:'grid'},...ziele.map(z=>{const e=cardEl({...z,tapped:false});
    e.onclick=()=>{close();nurWennErlaubt(c,false,()=>bezahlen(alsKosten(f.kosten),()=>{
      stapeln({id:uid(),art:'faehigkeit',name:karteName(c),text:'Anlegen an '+karteName(z),card:{id:c.id,deck:c.deck,k:c.k}},{typ:'anlegen',quelle:c.id,ziel:z.id});
      say(`legt ${karteName(c)} an ${karteName(z)} an.`)}))};return e})));
}
window.kartenAktionen=c=>{
  if(c.down)return[];
  const out=[],ak=(text,f)=>out.push(knopf(text,()=>{close();f()}));
  for(const f of faehigkeiten(c)){
    const de=window.deZeile?.(c,f.text)??f.text,kosten=de.includes(':')?de.slice(0,de.indexOf(':')):[f.tappt?'{T}':'',f.kosten].filter(Boolean).join(' ');
    if(f.anlegen){ak(`Anlegen ${f.kosten}`,()=>anlegen(c,f));if(c.an)ak('Abnehmen',()=>{snap();delete c.an;changed()})}
    else ak(`Fähigkeit ${kosten}`,()=>aktivieren(c,f));
  }
  for(const z of texte(c).split('\n'))if(/^(Whenever |When |At the beginning |[A-Z][a-z]+(?: [a-z]+)? — )/.test(z))
    ak(`Auslöser auf den Stapel: ${(window.deZeile?.(c,z)??z).slice(0,50)}…`,()=>{stapeln({id:uid(),art:'faehigkeit',name:karteName(c),text:z,card:{id:c.id,deck:c.deck,k:c.k}});say(`legt einen Auslöser von ${karteName(c)} auf den Stapel.`)});
  if(brauchtWahl(c))ak('Wahl ändern',()=>wahlFragen(c));
  return out;
};
/* Kommt eine Karte aufs Feld oder verlässt es */
window.feldWechsel=(c,to)=>{
  if(to==='field'){
    if(brauchtWahl(c))setTimeout(()=>wahlFragen(c),0);
    if(istKreatur(c)&&grundwerte(c).typen.includes('Goblin'))for(const q of meine())if(/quest counter on this enchantment/.test(meinText(q)))q.marken=(q.marken||0)+1;
  }else{
    delete c.wahl;delete c.an;delete c.kurz;
    for(const q of meine())if(q.an===c.id)delete q.an;
  }
};
