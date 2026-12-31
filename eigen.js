'use strict';
/* Eigenes Deck bauen: aus allen Karten der geladenen Decks. Gespeichert werden nur Verweise (Deck, Nummer, Anzahl),
   keine Bilder. Im Spiel trägt jede Karte ihr Ursprungsdeck, so sehen Mitspieler mit denselben Decks alle Bilder. */
(()=>{
const KEY2='spieltisch-eigenedecks';
const lesen=()=>{try{return JSON.parse(localStorage.getItem(KEY2))||[]}catch(e){return[]}};
const schreiben=l=>{try{localStorage.setItem(KEY2,JSON.stringify(l))}catch(e){alert('Speichern hat nicht geklappt: Speicher des Browsers ist voll.')}};
const BASIS=/^(Plains|Island|Swamp|Mountain|Forest|Wastes)$/;
const inf=c=>c.info||{};
const enName=c=>inf(c).name||c.name;
const typ=c=>inf(c).type_line||inf(c).card_faces?.[0]?.type_line||'';
const istBasis=c=>BASIS.test(enName(c))||/Basic/.test(typ(c));
const kosten=c=>inf(c).mana_cost??inf(c).card_faces?.[0]?.mana_cost??'';
const farbId=c=>inf(c).color_identity||[];
const text=c=>inf(c).oracle_text??(inf(c).card_faces||[]).map(f=>f.oracle_text).join(' ');
const darfCommander=c=>/Legendary.*Creature/.test(typ(c))||/can be your commander/.test(text(c)||'');
const FNAME={W:'Weiß',U:'Blau',B:'Schwarz',R:'Rot',G:'Grün'};

/* ---------- aus den Verweisen ein spielbares Deck machen ---------- */
const quellen=()=>[...decks.values()].filter(d=>!d.eigen);
const quellKarte=(d,k)=>decks.get(d)?.byK.get(k);
function deckBauen(e){
  const blobs={},eintrag=r=>{
    const q=quellKarte(r.d,r.k);if(!q)return null;
    const bild=b=>{if(!b)return b;blobs[r.d+'~'+b]=decks.get(r.d).blobs[b];return r.d+'~'+b};
    return{...q,k:r.d+'~'+r.k,n:r.n,bild:bild(q.bild),...(q.rueck?{rueck:{...q.rueck,bild:bild(q.rueck.bild)}}:{})};
  };
  const karten=e.karten.map(eintrag),side=(e.side||[]).map(eintrag);
  const fehlt=[...karten,...side].some(c=>!c);if(fehlt)return null;
  let cmd=null;
  if(e.commander){cmd=eintrag({...e.commander,n:1});if(!cmd)return null}
  // Spielsteine aus allen beteiligten Decks
  const ids=[...new Set([...e.karten,...(e.side||[]),...(e.commander?[e.commander]:[])].map(r=>r.d))],steine=[],namen=new Set();
  for(const id of ids)for(const s of decks.get(id).json.spielsteine){
    if(namen.has(s.name))continue;namen.add(s.name);
    const b=s.bild&&id+'~'+s.bild;if(b)blobs[b]=decks.get(id).blobs[s.bild];
    steine.push({...s,k:id+'~'+s.k,bild:b});
  }
  const alle=[...(cmd?[cmd]:[]),...karten];
  const farben=[...new Set(alle.flatMap(farbId))];
  const json={format:1,id:e.id,beschreibung:e.notiz||'',name:e.name,version:'e'+e.stand,commander:cmd?[cmd.k]:[],karten:alle,sideboard:side,spielsteine:steine,
    modus:e.modus==='standard'?'standard':'',farbe:farben.length===1?FNAME[farben[0]]:farben.length?'':'Farblos',quellen:ids.map(i=>decks.get(i).json.name)};
  const byK=new Map([...alle,...side,...steine].map(c=>[c.k,c]));
  const vorne=cmd||karten.find(c=>!istBasis(c))||karten[0];
  if(vorne)byK.set('c001',vorne); // Titelbild
  return{id:e.id,json,blobs,byK,eigen:true};
}
function auffrischen(){
  const l=lesen(),ids=new Set(l.map(e=>e.id));
  for(const [id,d] of decks)if(d.eigen&&!ids.has(id))decks.delete(id);
  for(const e of l){
    if(regeln(e).length){decks.delete(e.id);continue}
    const alt=decks.get(e.id);if(alt&&alt.json.version==='e'+e.stand)continue;
    const d=deckBauen(e);
    for(const key of [...urls.keys()])if(key.startsWith(e.id+'|'))urls.delete(key);
    d?decks.set(e.id,d):decks.delete(e.id);
  }
}

/* ---------- Deckregeln ---------- */
const summe=l=>l.reduce((s,r)=>s+r.n,0);
function regeln(e){
  const f=[],voll=r=>quellKarte(r.d,r.k),alle=[...e.karten,...(e.side||[])];
  if(alle.some(r=>!voll(r))||(e.commander&&!voll(e.commander)))return['Ein Deck, aus dem Karten stammen, ist auf diesem Gerät nicht geladen.'];
  const anzahl=new Map();for(const r of alle){const n=enName(voll(r));anzahl.set(n,[(anzahl.get(n)?.[0]||0)+r.n,voll(r)])}
  if(e.modus==='standard'){
    if(summe(e.karten)<60)f.push(`Noch ${60-summe(e.karten)} Karten bis 60`);
    if(summe(e.side||[])>15)f.push('Sideboard höchstens 15');
    for(const [,[n,c]] of anzahl)if(n>4&&!istBasis(c))f.push(`${c.name}: höchstens 4`);
  }else{
    if(!e.commander)f.push('Noch kein Commander gewählt');
    const soll=e.commander?99:100,hat=summe(e.karten);
    if(e.commander&&hat!==99)f.push(hat<99?`Noch ${soll-hat} Karten bis 100`:`${hat-soll} Karten zu viel`);
    const erlaubt=e.commander?farbId(voll(e.commander)):null;
    for(const [,[n,c]] of anzahl)if(n>1&&!istBasis(c))f.push(`${c.name}: nur einmal`);
    for(const r of e.karten){const c=voll(r);
      if(erlaubt&&farbId(c).some(x=>!erlaubt.includes(x)))f.push(`${c.name}: falsche Farbe`);
    }
  }
  return f;
}

/* ---------- alle vorhandenen Karten, jede nur einmal, mit ihren verschiedenen Designs ---------- */
const merkDesign=(n,wert)=>{try{return wert?localStorage.setItem('spieltisch-design-'+n,wert):localStorage.getItem('spieltisch-design-'+n)}catch(x){return null}};
const istGC=c=>!!inf(c).game_changer;
function vorrat(){
  const m=new Map();
  for(const d of quellen())for(const c of [...d.json.karten,...(d.json.sideboard||[])]){
    const n=enName(c),bildId=inf(c).illustration_id||inf(c).card_faces?.[0]?.illustration_id||inf(c).id||d.id+'~'+c.k;
    if(!m.has(n))m.set(n,new Map());
    if(!m.get(n).has(bildId))m.get(n).set(bildId,{d:d.id,k:c.k,c});
  }
  return [...m].map(([n,v])=>{const varianten=[...v.values()],lieb=merkDesign(n);return{...(varianten.find(x=>x.d+'~'+x.k===lieb)||varianten[0]),varianten}}).sort((a,b)=>(istBasis(a.c)-istBasis(b.c))||((inf(a.c).cmc||0)-(inf(b.c).cmc||0))||a.c.name.localeCompare(b.c.name,'de'));
}

/* ---------- Fenster ---------- */
const feld=el('div',{id:'deckbau'});feld.hidden=true;document.body.append(feld);
const ARTEN=[['Creature','Kreaturen'],['Planeswalker','Planeswalker'],['Instant|Sorcery','Spontan- und Hexereizauber'],['Artifact','Artefakte'],['Enchantment','Verzauberungen'],['Land','Länder']];
const artVon=c=>{if(/Land/.test(typ(c))&&!/Creature/.test(typ(c)))return ARTEN.length-1;const i=ARTEN.findIndex(([r])=>new RegExp(r).test(typ(c)));return i<0?ARTEN.length-1:i};
const FARBEN=[['W','Weiß','#f3ecd0'],['U','Blau','#2f7fd6'],['B','Schwarz','#3b3540'],['R','Rot','#d0452f'],['G','Grün','#2f8a4a'],['C','Farblos','#9a9a9a']];
const farbRang=c=>{const f=farbId(c);return f.length===1?'WUBRG'.indexOf(f[0]):f.length?5:6};
let formatFragen=false,notizOffen=false;
let sortierung='art';try{sortierung=localStorage.getItem('spieltisch-sortierung')||'art'}catch(x){}
const leerFilter=()=>({text:'',farben:[],typ:'',mana:''});
let e=null,filter=leerFilter(),insSide=false,nurMeine=false;
const neu=()=>({id:'eigen-'+uid(),name:'',notiz:'',modus:$('format')?.value==='commander'?'commander':'standard',commander:null,karten:[],side:[],stand:0});
function zu(){feld.hidden=true;designOffen='';e=null;document.body.classList.remove('baut')}
const bildUrl=r=>imgUrl({deck:r.d,k:r.k});
const liste=()=>insSide&&e.modus==='standard'?e.side:e.karten;
const finde=(l,c)=>l.find(r=>enName(quellKarte(r.d,r.k)||{name:''})===enName(c));
const gleich=(r,c)=>enName(quellKarte(r.d,r.k)||{name:''})===enName(c);
const drin=c=>summe([...e.karten,...e.side].filter(r=>gleich(r,c)));
const grenze=c=>istBasis(c)?99:e.modus==='standard'?4:1;
function dazu(x){
  if(e.commander&&enName(quellKarte(e.commander.d,e.commander.k))===enName(x.c))return;
  if(drin(x.c)>=grenze(x.c))return;
  const l=liste(),r=l.find(r=>r.d===x.d&&r.k===x.k);r?r.n++:l.push({d:x.d,k:x.k,n:1});malen();
}
/* eine weniger: zuerst aus der gerade gewählten Liste, sonst aus der anderen */
function raus(x,genau){
  for(const l of [liste(),liste()===e.side?e.karten:e.side]){
    const r=[...l].reverse().find(r=>genau?r.d===x.d&&r.k===x.k:gleich(r,x.c));
    if(r){if(!--r.n)l.splice(l.indexOf(r),1);return malen()}
  }
}
/* Fenster: welches Design soll ins Deck? */
let designOffen='';
function designs(x){
  designOffen=enName(x.c);
  const alt=feld.querySelector('#dbdesigns'),oben=alt?.scrollTop||0;alt?.remove();
  const zahl=v=>summe([...e.karten,...e.side].filter(r=>r.d===v.d&&r.k===v.k));
  const f=el('div',{className:'dbgross',id:'dbdesigns'},
    el('b',{className:'dbtitel',textContent:`${x.c.name}: Design wählen (${drin(x.c)} im Deck)`}),
    ...x.varianten.map(v=>{const u=bildUrl(v),n=zahl(v),nimm=()=>{merkDesign(enName(v.c),v.d+'~'+v.k);dazu(v)};
      return el('div',{className:'dbdesign'+(n?' drin':'')},
        el('button',{className:'dbbild',onclick:nimm},...(u?[el('img',{src:u,alt:v.c.name,loading:'lazy'})]:[el('span',{textContent:v.c.name})])),
        el('div',{className:'dbzeile'},el('button',{textContent:'−',disabled:!n,onclick:()=>raus(v,true)}),el('b',{textContent:n+'×'}),
          el('button',{textContent:'+',disabled:drin(v.c)>=grenze(v.c),onclick:nimm})))}),
    el('button',{id:'dbdesignzu',className:'main',textContent:'Fertig',onclick:()=>{designOffen='';f.remove();malen()}}));
  feld.append(f);f.scrollTop=oben;
}
const passt=x=>{
  const c=x.c,t=filter.text.toLowerCase();
  if(nurMeine&&!drin(c))return false;
  if(t&&!`${c.name} ${enName(c)} ${typ(c)} ${inf(c).printed_type_line||''} ${text(c)}`.toLowerCase().includes(t))return false;
  if(filter.farben.length){const f=farbId(c);if(!(f.length?f.some(x=>filter.farben.includes(x)):filter.farben.includes('C')))return false}
  if(filter.typ&&!new RegExp(filter.typ).test(typ(c)))return false;
  if(filter.mana!==''){const m=inf(c).cmc||0;if(/Land/.test(typ(c))||(filter.mana==='6'?m<6:m!==+filter.mana))return false}
  if(e.modus==='commander'&&e.commander&&farbId(c).some(f=>!farbId(quellKarte(e.commander.d,e.commander.k)).includes(f)))return false;
  return true;
};
function auffuellen(){
  const ziel=e.modus==='standard'?60:99;
  const nichtLand=e.karten.filter(r=>!/Land/.test(typ(quellKarte(r.d,r.k)))),laender=summe(e.karten)-summe(nichtLand);
  const frei=ziel-summe(e.karten);if(frei<=0)return note('Das Deck ist schon voll.');
  const soll=Math.round(ziel*(e.modus==='standard'?.4:.375)),n=Math.max(0,Math.min(frei,soll-laender));
  if(!n)return note('Es sind schon genug Länder drin.');
  const pips={W:0,U:0,B:0,R:0,G:0};
  for(const r of nichtLand)for(const m of kosten(quellKarte(r.d,r.k)).match(/[WUBRG]/g)||[])pips[m]+=r.n;
  if(e.commander)for(const f of farbId(quellKarte(e.commander.d,e.commander.k)))pips[f]+=1;
  const ges=Object.values(pips).reduce((a,b)=>a+b,0);if(!ges)return note('Leg erst ein paar Karten mit Farbe ins Deck.');
  const art={W:'Plains',U:'Island',B:'Swamp',R:'Mountain',G:'Forest'},v=vorrat();
  const teile=Object.keys(pips).filter(f=>pips[f]).map(f=>({x:v.find(x=>enName(x.c)===art[f]),f,a:n*pips[f]/ges}));
  const ohne=teile.filter(t=>!t.x).map(t=>FNAME[t.f]);
  const da=teile.filter(t=>t.x);if(!da.length)return note('In deinen Decks gibt es dafür keine Standardländer.');
  da.forEach(t=>t.n=Math.floor(t.a));
  let rest=n-da.reduce((s,t)=>s+t.n,0);
  for(const t of [...da].sort((a,b)=>(b.a%1)-(a.a%1))){if(rest<=0)break;t.n++;rest--}
  while(rest>0){da[0].n++;rest--}
  for(const t of da){if(!t.n)continue;const r=finde(e.karten,t.x.c);r?r.n+=t.n:e.karten.push({d:t.x.d,k:t.x.k,n:t.n})}
  if(ohne.length)note('Kein Standardland für '+ohne.join(', ')+' vorhanden.');
  malen();
}
function ansehen(x){
  const u=bildUrl(x),u2=x.c.rueck?.bild&&imgUrl({deck:x.d,k:x.k,seite:1});
  const f=el('div',{className:'dbgross',onclick:()=>f.remove()},...(u?[el('img',{src:u,alt:x.c.name})]:[el('b',{textContent:x.c.name})]),...(u2?[el('img',{src:u2,alt:''})]:[]),el('button',{textContent:'Schließen'}));
  feld.append(f);
}
function speichern(){
  const name=e.name.trim();if(!name)return note('Gib dem Deck zuerst einen Namen.'),feld.querySelector('#dbname').focus();
  e.name=name;e.stand=Date.now();
  const l=lesen().filter(x=>x.id!==e.id);l.push(e);schreiben(l);
  const f=regeln(e),id=e.id;
  auffrischen();
  if(f.length){note('Als Entwurf gespeichert: '+f[0]);return malen()}
  if($('format')){$('format').value=e.modus;try{localStorage.setItem('spieltisch-format',e.modus)}catch(x){}}
  zu();deckList(id);$('deck').dispatchEvent(new Event('change'));
  $('msg').textContent=`„${name}“ ist gespeichert und ausgewählt.`;
}
/* ---------- Teilen: nur Kartennamen, Anzahl, Design-Kennung und Notiz, keine Bilder ---------- */
const bildId=(c,d,k)=>inf(c).illustration_id||inf(c).card_faces?.[0]?.illustration_id||inf(c).id||d+'~'+k;
const b64=u=>{let t='';for(let i=0;i<u.length;i+=4096)t+=String.fromCharCode(...u.subarray(i,i+4096));return btoa(t).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const ab64=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const durch=async(u,strom)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(strom)).arrayBuffer());
async function packen(e){
  const z=r=>{const c=quellKarte(r.d,r.k);return[r.n,enName(c),bildId(c,r.d,r.k)]};
  const u=new TextEncoder().encode(JSON.stringify({i:e.id,n:e.name,m:e.modus,s:e.stand,t:e.notiz||'',c:e.commander?z({...e.commander,n:1}):null,k:e.karten.map(z),b:(e.side||[]).map(z)}));
  return window.CompressionStream?'SPD1.'+b64(await durch(u,new CompressionStream('deflate-raw'))):'SPD0.'+b64(u);
}
async function auspacken(text){
  const m=/SPD([01])\.([A-Za-z0-9_-]+)/.exec(text||'');if(!m)throw new Error('Das ist kein Deck-Link.');
  if(m[2].length>40000)throw new Error('Der Link ist zu lang.');
  let u=ab64(m[2]);if(m[1]==='1')u=await durch(u,new DecompressionStream('deflate-raw'));
  const j=JSON.parse(new TextDecoder().decode(u)),v=vorrat(),fehlt=[];
  const kurz=(x,n)=>String(x??'').slice(0,n);
  const hol=a=>{const name=kurz(a?.[1],120),x=v.find(x=>enName(x.c)===name);if(!x){fehlt.push(name);return null}
    const w=x.varianten.find(y=>bildId(y.c,y.d,y.k)===a[2])||x;return{d:w.d,k:w.k,n:Math.max(1,Math.min(99,a[0]|0))}};
  const liste=l=>(Array.isArray(l)?l.slice(0,300):[]).map(hol).filter(Boolean);
  const c=j.c?hol(j.c):null;
  const e={id:/^eigen-[\w-]{1,30}$/.test(j.i)?j.i:'eigen-'+uid(),name:kurz(j.n,40)||'Geteiltes Deck',modus:j.m==='commander'?'commander':'standard',
    stand:+j.s||Date.now(),notiz:kurz(j.t,3000),commander:c?{d:c.d,k:c.k}:null,karten:liste(j.k),side:liste(j.b)};
  return{e,fehlt};
}
async function einlesen(text){
  try{
    if(!quellen().length)throw new Error('Lade zuerst deine Deckdateien, dann den Link noch einmal öffnen.');
    const{e:neues,fehlt}=await auspacken(text);
    if(fehlt.length)return alert(`„${neues.name}“ kann nicht übernommen werden. Auf diesem Gerät fehlen ${fehlt.length} Karten, zum Beispiel: ${[...new Set(fehlt)].slice(0,8).join(', ')}. Ladet dieselben Deckdateien.`),false;
    const alt=lesen().find(x=>x.id===neues.id);
    if(alt){
      if(alt.stand===neues.stand)return note(`„${neues.name}“ ist schon auf diesem Stand.`),false;
      if(!confirm(alt.stand>neues.stand?`Dein Stand von „${alt.name}“ ist NEUER als der geteilte. Trotzdem ersetzen?`:`„${alt.name}“ auf den neueren Stand bringen?`))return false;
    }
    schreiben([...lesen().filter(x=>x.id!==neues.id),neues]);decks.delete(neues.id);auffrischen();
    if($('format')){$('format').value=neues.modus;try{localStorage.setItem('spieltisch-format',neues.modus)}catch(x){}}
    deckList(neues.id);$('msg').textContent=`„${neues.name}“ ist übernommen.`;
    if(!feld.hidden){e=structuredClone(neues);formatFragen=false;malen()}
    return true;
  }catch(x){alert('Übernehmen hat nicht geklappt: '+x.message);return false}
}
window.deckEinlesen=einlesen;
/* speichert, ohne das Fenster zu schließen */
function sichern(){
  const name=e.name.trim();if(!name){note('Gib dem Deck zuerst einen Namen.');feld.querySelector('#dbname').focus();return false}
  const l=lesen(),alt=l.find(x=>x.id===e.id),ohne=x=>JSON.stringify({...x,stand:0});
  e.name=name;if(!alt||ohne(alt)!==ohne(e))e.stand=Date.now();
  schreiben([...l.filter(x=>x.id!==e.id),e]);auffrischen();return true;
}
async function teilen(){
  if(!sichern())return;
  const link=location.origin+location.pathname+'#deck='+await packen(e);
  malen();
  const f=el('div',{className:'dbgross',id:'dbteilen'},el('b',{className:'dbtitel',textContent:`„${e.name}“ teilen`}),
    el('div',{className:'dbtext',textContent:'Schick den Link deinen Kumpels. Er enthält Kartennamen, Anzahl und deine Notizen, keine Bilder. Sie brauchen dieselben Deckdateien.'}),
    el('textarea',{id:'dblink',readOnly:true,value:link,onclick:ev=>ev.target.select()}),
    ...(navigator.share?[el('button',{className:'main',textContent:'📤 Verschicken',onclick:()=>navigator.share({title:'Deck '+e.name,url:link}).catch(()=>{})})]:[]),
    el('button',{id:'dbkopieren',textContent:'📋 Link kopieren',onclick:ev=>{const t=feld.querySelector('#dblink');t.select();
      (navigator.clipboard?.writeText(link)||Promise.reject()).then(()=>ev.target.textContent='✓ Kopiert',()=>{document.execCommand('copy');ev.target.textContent='✓ Kopiert'})}}),
    el('button',{textContent:'Schließen',onclick:()=>f.remove()}));
  feld.append(f);
}
function einfuegen(){
  const t=el('textarea',{id:'dbeingabe',placeholder:'Deck-Link hier einfügen'});
  const f=el('div',{className:'dbgross',id:'dbimport'},el('b',{className:'dbtitel',textContent:'Geteiltes Deck übernehmen'}),t,
    el('button',{id:'dbuebernehmen',className:'main',textContent:'Übernehmen',onclick:async()=>{if(await einlesen(t.value))f.remove()}}),
    el('button',{textContent:'Abbrechen',onclick:()=>f.remove()}));
  (feld.hidden?document.body:feld).append(f);
}
window.deckEinfuegen=einfuegen;
function loeschen(){
  if(!confirm(`Dein Deck „${e.name}“ löschen?`))return;
  schreiben(lesen().filter(x=>x.id!==e.id));decks.delete(e.id);deckList();e=neu();formatFragen=true;malen();
}
const auswahl=(wert,opts,aendern,id)=>{const s=el('select',{id,onchange:ev=>aendern(ev.target.value)},...opts.map(([v,t])=>el('option',{value:v,textContent:t})));s.value=wert;return s};
function malen(){
  if(!e)return;
  const scroll=feld.querySelector('#dbkarten')?.scrollTop||0,oben=feld.scrollTop,fokus=document.activeElement?.id;
  const std=e.modus==='standard',f=regeln(e),v=vorrat();
  const gespeichert=lesen();
  const cmdK=e.commander&&quellKarte(e.commander.d,e.commander.k);
  const stand=std?`${summe(e.karten)} / 60${e.side.length?` · Sideboard ${summe(e.side)}/15`:''}`:`${summe(e.karten)+(cmdK?1:0)} / 100`;
  const kurve=[0,1,2,3,4,5,6].map(i=>e.karten.reduce((s,r)=>{const c=quellKarte(r.d,r.k);if(!c||/Land/.test(typ(c)))return s;const m=Math.min(6,inf(c).cmc||0);return m===i?s+r.n:s},0));
  const gcZahl=[...e.karten,...(e.side||[]),...(e.commander?[{...e.commander,n:1}]:[])].reduce((s,r)=>s+(istGC(quellKarte(r.d,r.k)||{})?r.n:0),0);
  const max=Math.max(1,...kurve),laender=e.karten.reduce((s,r)=>s+(/Land/.test(typ(quellKarte(r.d,r.k)||{}))?r.n:0),0);
  const suche=el('input',{id:'dbsuche',type:'search',placeholder:'Suchen: Name, Typ, Text',value:filter.text,oninput:ev=>{filter.text=ev.target.value;raster()}});
  const karten=el('div',{id:'dbkarten'});
  function raster(){
    let l=v.filter(passt);
    if(e.modus==='commander'&&!e.commander)l=l.filter(x=>darfCommander(x.c));
    const nachName=(a,b)=>a.c.name.localeCompare(b.c.name,'de'),nachKosten=(a,b)=>(inf(a.c).cmc||0)-(inf(b.c).cmc||0)||nachName(a,b);
    l.sort(sortierung==='name'?nachName:sortierung==='kosten'?(a,b)=>(artVon(a.c)===5)-(artVon(b.c)===5)||nachKosten(a,b)
      :sortierung==='farbe'?(a,b)=>farbRang(a.c)-farbRang(b.c)||nachKosten(a,b):(a,b)=>artVon(a.c)-artVon(b.c)||nachKosten(a,b));
    const gruppe=x=>sortierung==='art'?ARTEN[artVon(x.c)][1]:sortierung==='farbe'?['Weiß','Blau','Schwarz','Rot','Grün','Mehrfarbig','Farblos'][farbRang(x.c)]:'';
    const kacheln=l.map(x=>{
      const n=drin(x.c),waehlen=e.modus==='commander'&&!e.commander;
      const tippen=()=>{if(!waehlen&&x.varianten.length>1)return designs(x);if(waehlen){e.commander={d:x.d,k:x.k};e.karten=e.karten.filter(r=>enName(quellKarte(r.d,r.k))!==enName(x.c));filter=leerFilter();malen()}else dazu(x)};
      const u=bildUrl(x);
      return el('div',{className:'dbkarte'+(n?' drin':'')+(!waehlen&&n>=grenze(x.c)?' voll':'')+(istGC(x.c)?' gc':'')},
        el('button',{className:'dbbild',title:x.c.name,onclick:tippen},...(u?[el('img',{src:u,alt:x.c.name,loading:'lazy'})]:[el('span',{textContent:x.c.name})])),
        ...(n?[el('b',{className:'dbzahl',textContent:n+'×'})]:[]),
        ...(istGC(x.c)?[el('span',{className:'dbgc',title:'Game Changer',textContent:'⭐ Game Changer'})]:[]),
        ...(x.varianten.length>1?[el('span',{className:'dbmehr',textContent:`🎨 ${x.varianten.length} Designs`})]:[]),
        el('div',{className:'dbzeile'},
          el('button',{textContent:'−',disabled:!n,title:'Eine weniger',onclick:()=>raus(x)}),
          el('button',{textContent:'🔍',title:'Groß ansehen',onclick:()=>ansehen(x)}),
          el('button',{textContent:'+',disabled:waehlen?false:n>=grenze(x.c)&&x.varianten.length<2,title:'Eine dazu',onclick:tippen})));
    });
    let vorher='';
    karten.replaceChildren(...l.flatMap((x,i)=>{
      const g=gruppe(x);if(!g||g===vorher)return[kacheln[i]];vorher=g;
      const meine=l.filter(y=>gruppe(y)===g).reduce((s,y)=>s+drin(y.c),0);
      return[el('h3',{className:'dbgruppe',textContent:`${g} (${meine} im Deck)`}),kacheln[i]];
    }));
    if(!l.length)karten.append(el('div',{className:'dbleer',textContent:'Keine Karte passt zu dieser Suche.'}));
  }
  feld.replaceChildren(
    el('div',{className:'dbkopf'},
      el('button',{id:'dbzu',textContent:'← Zurück',onclick:zu}),
      auswahl(gespeichert.some(x=>x.id===e.id)?e.id:'',[['','➕ Neues Deck'],...gespeichert.map(x=>[x.id,`${x.name} · ${x.modus==='standard'?'Standard':'Commander'}${regeln(x).length?' (Entwurf)':''}`])],
        id=>{e=id?structuredClone(lesen().find(x=>x.id===id)):neu();formatFragen=!id;insSide=false;malen()},'dbwahl'),
      el('input',{id:'dbname',placeholder:'Name des Decks',maxLength:40,value:e.name,oninput:ev=>e.name=ev.target.value}),
      auswahl(e.modus,[['standard','Standard (60)'],['commander','Commander (100)']],m=>{e.modus=m;if(m==='standard'&&e.commander){e.karten.push({...e.commander,n:1});e.commander=null}if(m==='commander'){e.karten.push(...e.side);e.side=[];insSide=false}malen()},'dbmodus'),
      el('button',{id:'dbspeichern',className:'main',textContent:'Speichern',onclick:speichern}),
      el('button',{id:'dbteilenknopf',textContent:'📤 Teilen',onclick:teilen}),
      el('button',{id:'dbholen',textContent:'📥 Einfügen',title:'Geteiltes Deck übernehmen',onclick:einfuegen}),
      ...(gespeichert.some(x=>x.id===e.id)?[el('button',{id:'dbkopie',textContent:'Kopie',onclick:()=>{e={...structuredClone(e),id:'eigen-'+uid(),name:(e.name+' Kopie').slice(0,40)};speichern()}}),
        el('button',{id:'dbweg',textContent:'🗑',title:'Deck löschen',onclick:loeschen})]:[])),
    el('div',{className:'dbstand'},
      el('b',{id:'dbzahl',textContent:stand}),
      el('span',{className:f.length?'dbfehlt':'dbok',textContent:f.length?f[0]+(f.length>1?` (+${f.length-1})`:''):'✓ spielbereit'}),
      el('span',{textContent:`Länder ${laender}`}),
      ...(gcZahl?[el('span',{id:'dbgczahl',title:'Commander: ab einem Game Changer mindestens Stufe 3, mehr als drei erst ab Stufe 4',textContent:`⭐ ${gcZahl} Game Changer`})]:[]),
      el('span',{className:'dbkurve',title:'Manakurve 0 bis 6+'},...kurve.map((n,i)=>el('i',{title:`${i===6?'6+':i} Mana: ${n}`},el('u',{style:`height:${Math.round(n/max*24)}px`}),el('s',{textContent:i===6?'6+':i})))),
      el('button',{id:'dblaender',textContent:'Länder auffüllen',onclick:auffuellen}),
      ...(cmdK?[el('button',{id:'dbcmd',textContent:`👑 ${cmdK.name} ✕`,title:'Commander wechseln',onclick:()=>{e.commander=null;malen()}})]:[])),
    el('details',{id:'dbnotizen',open:notizOffen,ontoggle:ev=>notizOffen=ev.target.open},el('summary',{textContent:`📝 Notizen${e.notiz?' ✓':''}`}),
      el('textarea',{id:'dbnotiz',maxLength:3000,placeholder:'Spielweise, Ideen, Karten zum Testen …',value:e.notiz||'',oninput:ev=>e.notiz=ev.target.value})),
    el('div',{className:'dbfilter'},suche,
      el('span',{className:'dbfarben'},...FARBEN.map(([f,t,farbe])=>el('button',{id:'dbf-'+f,title:t,ariaLabel:t,className:'dbfarbe'+(filter.farben.includes(f)?' an':''),style:'--f:'+farbe,textContent:f==='C'?'◇':'',
        onclick:()=>{filter.farben=filter.farben.includes(f)?filter.farben.filter(x=>x!==f):[...filter.farben,f];malen()}}))),
      auswahl(sortierung,[['art','Sortiert: Kartenart'],['kosten','Sortiert: Kosten'],['farbe','Sortiert: Farbe'],['name','Sortiert: Name']],x=>{sortierung=x;try{localStorage.setItem('spieltisch-sortierung',x)}catch(y){}malen()},'dbsort'),
      auswahl(filter.typ,[['','Alle Typen'],['Creature','Kreaturen'],['Land','Länder'],['Instant|Sorcery','Spontan/Hexerei'],['Artifact','Artefakte'],['Enchantment','Verzauberungen'],['Planeswalker','Planeswalker']],x=>{filter.typ=x;malen()},'dbtyp'),
      auswahl(filter.mana,[['','Alle Kosten'],...[0,1,2,3,4,5].map(i=>[String(i),i+' Mana']),['6','6+ Mana']],x=>{filter.mana=x;malen()},'dbmana'),
      el('button',{id:'dbmeine',className:nurMeine?'an':'',textContent:'Nur mein Deck',onclick:()=>{nurMeine=!nurMeine;malen()}}),
      ...(std?[el('button',{id:'dbside',className:insSide?'an':'',textContent:insSide?'➕ ins Sideboard':'➕ ins Deck',onclick:()=>{insSide=!insSide;malen()}})]:[])),
    ...(e.modus==='commander'&&!e.commander?[el('div',{className:'dbhinweis',textContent:'Wähle zuerst deinen Commander (legendäre Kreatur).'})]:[]),
    karten);
  if(formatFragen)feld.append(el('div',{className:'dbgross',id:'dbformat'},
    el('b',{className:'dbtitel',textContent:'Für welches Format ist das Deck?'}),
    ...[['standard','Standard','60 Karten, höchstens 4 gleiche, Sideboard bis 15'],['commander','Commander','100 Karten, jede nur einmal, mit Commander']].map(([m,t,u])=>
      el('button',{id:'dbformat-'+m,className:'main',onclick:()=>{formatFragen=false;e.modus=m;malen()}},el('b',{textContent:t}),el('small',{textContent:u}))),
    el('button',{textContent:'Abbrechen',onclick:zu})));
  raster();if(designOffen){const x=v.find(x=>enName(x.c)===designOffen);if(x)designs(x)}karten.scrollTop=scroll;feld.scrollTop=oben;
  if(fokus==='dbname')feld.querySelector('#dbname').focus();
}
window.deckBauenFenster=()=>{
  if(!quellen().length){$('msg').textContent='Lade zuerst mindestens eine Deckdatei.';return}
  const d=decks.get($('deck').value);
  e=d?.eigen?structuredClone(lesen().find(x=>x.id===d.id)):neu();formatFragen=!d?.eigen;insSide=false;nurMeine=false;filter=leerFilter();
  feld.hidden=false;document.body.classList.add('baut');malen();
};

/* ---------- einhängen ---------- */
const altListe=deckList;
deckList=function(...a){
  if(!window.BOT)auffrischen();
  const r=altListe.apply(this,a);
  // bei eigenen Decks steht das Format dabei
  for(const o of $('deck').options){const d=decks.get(o.value);if(d?.eigen&&!o.textContent.includes(' · '))o.textContent=`${o.textContent} · eigenes ${d.json.modus==='standard'?'Standard':'Commander'}-Deck`}
  return r;
};
$('format')?.addEventListener('change',()=>{for(const o of $('deck').options){const d=decks.get(o.value);if(d?.eigen&&!o.textContent.includes(' · '))o.textContent=`${o.textContent} · eigenes ${d.json.modus==='standard'?'Standard':'Commander'}-Deck`}});
/* Im Spiel: jede Karte wieder ihrem Ursprungsdeck zuordnen */
function entflechten(){
  const z=S?.zones?.[S.pid];if(!z)return;
  for(const l of Object.values(z))if(Array.isArray(l))for(const c of l){
    const i=typeof c.k==='string'?c.k.lastIndexOf('~'):-1;
    if(i>0){c.deck=c.k.slice(0,i);c.k=c.k.slice(i+1)}
  }
}
const altNeu=newGame;
newGame=function(...a){
  const r=altNeu.apply(this,a);entflechten();
  const d=decks.get(S.deck);
  if(d?.json.quellen&&S.code)setTimeout(()=>{if(S?.code)say(`spielt ein eigenes Deck aus: ${d.json.quellen.join(', ')}.`)},600);
  return r;
};
const altPublish=publish;
publish=function(...a){entflechten();return altPublish.apply(this,a)};
const altRender=render;
render=function(...a){if(S)entflechten();return altRender.apply(this,a)};
/* Link mit Deck geöffnet */
async function ausAdresse(){
  if(window.BOT||!location.hash.startsWith('#deck='))return;
  const t=location.hash.slice(6);window.history.replaceState(null,'',location.pathname+location.search);
  await einlesen(t);
}
const warte=setInterval(()=>{if(!window.READY)return;clearInterval(warte);ausAdresse()},250);
addEventListener('hashchange',ausAdresse);
const weg=$('deckweg');
if(weg){const alt=weg.onclick;weg.onclick=async function(ev){
  const id=$('deck').value;
  if(decks.get(id)?.eigen){
    if(!confirm(`Dein Deck „${decks.get(id).json.name}“ löschen?`))return;
    schreiben(lesen().filter(x=>x.id!==id));decks.delete(id);return deckList();
  }
  return alt.call(this,ev);
}}

document.head.append(el('style',{textContent:`
#deckbau{position:fixed;inset:0;z-index:60;background:#0d0e12;display:flex;flex-direction:column;gap:6px;padding:calc(8px + env(safe-area-inset-top)) calc(8px + env(safe-area-inset-right)) calc(4px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left));overflow:auto}
#deckbau[hidden]{display:none}
#deckbau button,#deckbau select,#deckbau input{min-height:38px;font-size:14px;margin:0;width:auto}
#deckbau input,#deckbau select{background:#1c1c1e;color:#fff;border:1px solid #ffffff30;border-radius:10px;padding:4px 8px;font-size:16px}
#deckbau button.an{background:#0a84ff}
.dbkopf,.dbstand,.dbfilter{display:flex;flex-wrap:wrap;gap:6px;align-items:center;flex:none}
#dbname{flex:1 1 140px}#dbsuche{flex:1 1 160px}#dbwahl{max-width:46vw}
.dbfehlt{color:#ffd60a}.dbok{color:#30d158}.dbhinweis{color:#ffd60a;flex:none}
.dbkurve{display:inline-flex;gap:3px;align-items:flex-end}.dbkurve i{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;font-style:normal;width:14px}
.dbkurve u{display:block;width:10px;background:#0a84ff;border-radius:2px 2px 0 0}.dbkurve s{text-decoration:none;font-size:10px;color:#999}
#dbkarten{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;align-content:start;overflow:auto;flex:1 0 260px;min-height:0;padding-bottom:12px}
.dbkarte{position:relative;display:flex;flex-direction:column;gap:3px;min-width:0}
#deckbau .dbbild{padding:0;background:#222;border:2px solid transparent;border-radius:8px;aspect-ratio:63/88;width:100%;overflow:hidden;min-height:0}
.dbbild img{width:100%;height:100%;object-fit:cover;display:block}
.dbkarte.drin .dbbild{border-color:#30d158}.dbkarte.voll .dbbild{opacity:.55}
.dbzahl{position:absolute;top:4px;right:4px;background:#30d158;color:#000;border-radius:10px;padding:1px 7px}
.dbzeile{display:flex;gap:3px}#deckbau .dbzeile button{flex:1;min-height:34px;padding:0;min-width:0}
.dbgruppe{grid-column:1/-1;margin:6px 0 0;font-size:15px;color:#ffd60a}
.dbfarben{display:inline-flex;gap:5px}
#deckbau button.dbfarbe{width:36px;height:36px;min-height:36px;padding:0;border-radius:50%;background:var(--f);border:2px solid #ffffff40;color:#000}
#deckbau button.dbfarbe.an{border:3px solid #fff;box-shadow:0 0 0 3px #0a84ff}
.dbgc{position:absolute;left:3px;top:3px;background:#ffd60a;color:#000;border-radius:8px;padding:1px 5px;font-size:10px;font-weight:700;pointer-events:none}
.dbkarte.gc .dbbild{box-shadow:0 0 0 2px #ffd60a}
.dbmehr{position:absolute;left:3px;bottom:40px;background:#000c;border-radius:8px;padding:1px 6px;font-size:11px;pointer-events:none}
#dbformat{flex-direction:column;flex-wrap:nowrap}
#deckbau #dbformat button{width:min(340px,90vw);min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:18px}
#dbformat small{font-size:12px;opacity:.85}
#dbnotizen{flex:none}#dbnotizen summary{cursor:pointer;min-height:32px;display:flex;align-items:center}
#dbnotiz{width:100%;min-height:96px;box-sizing:border-box}
#deckbau textarea,#dbimport textarea{background:#1c1c1e;color:#fff;border:1px solid #ffffff30;border-radius:10px;padding:8px;font:inherit;font-size:16px}
#dbteilen,#dbimport{flex-direction:column;flex-wrap:nowrap;overflow:auto;justify-content:safe center}
#dblink,#dbeingabe{width:min(420px,90vw);height:90px;flex:none;word-break:break-all}
#deckbau #dbteilen button,#dbimport button{width:min(320px,90vw);min-height:46px}
.dbtext{max-width:420px;text-align:center;font-size:14px}
#dbdesigns{overflow:auto;flex-wrap:wrap;align-content:flex-start;justify-content:center}
.dbtitel{flex-basis:100%;text-align:center}.dbdesign{display:flex;flex-direction:column;gap:4px;width:min(150px,42vw)}
.dbdesign.drin .dbbild{border-color:#30d158}#dbdesigns .dbdesign img{max-height:none;max-width:100%;width:100%;border-radius:6px}
.dbdesign .dbzeile{align-items:center;text-align:center}.dbdesign .dbzeile b{flex:1}
#dbdesignzu{position:sticky;bottom:0;flex-basis:100%;max-width:320px}
.dbleer{grid-column:1/-1;color:#999;padding:20px}
.dbgross{position:fixed;inset:0;z-index:61;background:#000d;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;align-content:center;padding:16px}
.dbgross img{max-height:80dvh;max-width:92vw;border-radius:14px}
@media (max-height:500px){#dbkarten{flex-basis:200px;grid-template-columns:repeat(auto-fill,minmax(84px,1fr))}}
`}));
})();
