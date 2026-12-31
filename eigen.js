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
const kostenFarben=c=>[...new Set(String(kosten(c)).match(/[WUBRG]/g)||[])];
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
    quellIds:ids.map(i=>[i,decks.get(i).json.name]),modus:e.modus==='standard'?'standard':'',farbe:farben.length===1?FNAME[farben[0]]:farben.length?'':'Farblos',quellen:ids.map(i=>decks.get(i).json.name)};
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
/* in diesem Format erlaubt? Ohne Angabe in den Kartendaten gilt die Karte als erlaubt */
const erlaubtIn=(c,modus)=>{const l=inf(c).legalities?.[modus==='standard'?'standard':'commander'];return !l||l==='legal'||l==='restricted'};
const summe=l=>l.reduce((s,r)=>s+r.n,0);
function regeln(e){
  const f=[],voll=r=>quellKarte(r.d,r.k),alle=[...e.karten,...(e.side||[])];
  if(alle.some(r=>!voll(r))||(e.commander&&!voll(e.commander))){
    const weg=[...new Set([...alle,...(e.commander?[e.commander]:[])].filter(r=>!voll(r)).map(r=>e.q?.[r.d]||r.d))];
    return[`Deckdatei fehlt auf diesem Gerät: ${weg.join(', ')}`];
  }
  const anzahl=new Map();for(const r of alle){const n=enName(voll(r));anzahl.set(n,[(anzahl.get(n)?.[0]||0)+r.n,voll(r)])}
  if(!e.frei)for(const c of [...[...anzahl.values()].map(x=>x[1]),...(e.commander?[voll(e.commander)]:[])])if(!erlaubtIn(c,e.modus))f.push(`${c.name}: in ${e.modus==='standard'?'Standard':'Commander'} nicht erlaubt`);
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
let e=null,filter=leerFilter(),insSide=false,ansicht='karten',menuOffen=false,filterOffen=false,vorher=null;
const neu=()=>({id:'eigen-'+uid(),name:'',notiz:'',frei:false,modus:$('format')?.value==='commander'?'commander':'standard',commander:null,karten:[],side:[],stand:0});
const leer=x=>!x.karten.length&&!(x.side||[]).length&&!x.commander&&!x.notiz&&!x.name;
const ohneStand=x=>JSON.stringify({...x,stand:0,name:x.name?.trim(),q:0});
/* jede Änderung landet sofort im Speicher; die Fassung zählt nur bei echten Änderungen hoch */
function merken(){
  if(!e||formatFragen)return;
  const l=lesen(),alt=l.find(x=>x.id===e.id);
  if(!alt&&leer(e))return;
  if(alt&&ohneStand(alt)===ohneStand(e))return;
  e.stand=Date.now();
  e.q={...e.q};for(const r of [...e.karten,...(e.side||[]),...(e.commander?[e.commander]:[])])if(decks.get(r.d))e.q[r.d]=decks.get(r.d).json.name;
  const fest={...e,name:e.name.trim()||freierName(l)};
  if(alt)l[l.indexOf(alt)]=fest;else l.push(fest);
  schreiben(l);
}
const freierName=l=>{let i=1;while(l.some(x=>x.name==='Mein Deck '+i))i++;return 'Mein Deck '+i};
function zu(){
  if(feld.hidden)return;
  merken();const m=e?.modus==='standard'?'standard':e&&'commander';
  feld.hidden=true;designOffen='';e=null;document.body.classList.remove('baut');deckList($('deck').value);
  // die Startseite zeigt das Format des Decks, an dem man gerade gebaut hat, sonst wäre der Entwurf weg
  if(m&&$('format')&&$('format').value!==m){$('format').value=m;$('format').dispatchEvent(new Event('change'));$('format').onchange?.()}
}
/* ein Deck im Deckbau öffnen (null = neues) */
function oeffnen(id){
  const x=id&&lesen().find(x=>x.id===id);
  e=x?structuredClone(x):neu();if(!x)e.name='';
  vorher=x?structuredClone(x):null;formatFragen=!x;insSide=false;ansicht='karten';menuOffen=false;filter=leerFilter();
}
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
  if(!e.frei&&!erlaubtIn(c,e.modus))return false;
  if(t&&!`${c.name} ${enName(c)} ${typ(c)} ${inf(c).printed_type_line||''} ${text(c)}`.toLowerCase().includes(t))return false;
  /* Es zählen die Manakosten, nicht der Kartentext; Länder haben keine Kosten, bei ihnen zählt ihre Farbe */
  if(filter.farben.length){const f=/\bLand\b/.test(typ(c))?farbId(c):kostenFarben(c);if(!(f.length?f.every(x=>filter.farben.includes(x)):filter.farben.includes('C')))return false}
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
  const art={W:'Plains',U:'Island',B:'Swamp',R:'Mountain',G:'Forest'},v=vorrat();if(!e.commander&&e.modus!=='standard')return note('Wähle zuerst deinen Commander.');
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
function fertig(){
  e.name=e.name.trim()||freierName(lesen());merken();
  const f=regeln(e),id=e.id,name=e.name;
  auffrischen();
  if(!f.length&&$('format')){$('format').value=e.modus==='standard'?'standard':'commander';try{localStorage.setItem('spieltisch-format',$('format').value)}catch(x){}}
  feld.hidden=true;designOffen='';e=null;document.body.classList.remove('baut');
  deckList(f.length?$('deck').value:id);$('deck').dispatchEvent(new Event('change'));
  $('msg').textContent=f.length?`„${name}“ ist als Entwurf gespeichert: ${f[0]}`:`„${name}“ ist gespeichert und ausgewählt.`;
}
/* ---------- Teilen: nur Kartennamen, Anzahl, Design-Kennung und Notiz, keine Bilder ---------- */
const bildId=(c,d,k)=>inf(c).illustration_id||inf(c).card_faces?.[0]?.illustration_id||inf(c).id||d+'~'+k;
const b64=u=>{let t='';for(let i=0;i<u.length;i+=4096)t+=String.fromCharCode(...u.subarray(i,i+4096));return btoa(t).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const ab64=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const durch=async(u,strom)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(strom)).arrayBuffer());
async function packen(e){
  const z=r=>{const c=quellKarte(r.d,r.k);return[r.n,enName(c),bildId(c,r.d,r.k)]};
  const u=new TextEncoder().encode(JSON.stringify({i:e.id,n:e.name,m:e.modus,s:e.stand,t:e.notiz||'',f:e.frei?1:0,c:e.commander?z({...e.commander,n:1}):null,k:e.karten.map(z),b:(e.side||[]).map(z)}));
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
    stand:+j.s||Date.now(),frei:!!j.f,notiz:kurz(j.t,3000),commander:c?{d:c.d,k:c.k}:null,karten:liste(j.k),side:liste(j.b)};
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
    if(!feld.hidden){oeffnen(neues.id);malen()}
    return true;
  }catch(x){alert('Übernehmen hat nicht geklappt: '+x.message);return false}
}
window.deckEinlesen=einlesen;
/* speichert, ohne das Fenster zu schließen */
function sichern(){
  e.name=e.name.trim()||freierName(lesen());merken();auffrischen();return true;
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
  merken();
  const t=el('textarea',{id:'dbeingabe',placeholder:'Deck-Link hier einfügen'});
  const f=el('div',{className:'dbgross',id:'dbimport'},el('b',{className:'dbtitel',textContent:'Geteiltes Deck übernehmen'}),t,
    el('button',{id:'dbuebernehmen',className:'main',textContent:'Übernehmen',onclick:async()=>{if(await einlesen(t.value))f.remove()}}),
    el('button',{textContent:'Abbrechen',onclick:()=>f.remove()}));
  (feld.hidden?document.body:feld).append(f);
}
window.deckEinfuegen=einfuegen;
function loeschen(){
  if(!confirm(`Dein Deck „${e.name||'Neues Deck'}“ löschen?`))return;
  schreiben(lesen().filter(x=>x.id!==e.id));decks.delete(e.id);e=null;oeffnen(null);deckList();malen();
}
function verwerfen(){
  if(!confirm('Alle Änderungen seit dem Öffnen verwerfen?'))return;
  const l=lesen().filter(x=>x.id!==e.id);if(vorher)l.push(vorher);schreiben(l);auffrischen();
  if(!vorher){e=null;feld.hidden=true;document.body.classList.remove('baut');return deckList()}
  const id=vorher.id;e=null;oeffnen(id);malen();
}
/* ein fertiges Deck als Ausgangspunkt nehmen */
function ausVorlage(id){
  const d=decks.get(id);if(!d)return;
  merken();
  const ref=c=>({d:id,k:c.k,n:c.n}),cmd=d.json.commander?.[0],std=d.json.modus==='standard';
  const x={...neu(),name:(d.json.name+' (meins)').slice(0,40),modus:std?'standard':'commander',commander:cmd?{d:id,k:cmd}:null,
    karten:d.json.karten.filter(c=>c.k!==cmd).map(ref),side:std?(d.json.sideboard||[]).map(ref):[]};
  x.frei=regeln(x).some(t=>/nicht erlaubt/.test(t));
  e=x;vorher=null;formatFragen=false;insSide=false;ansicht='liste';menuOffen=false;filter=leerFilter();merken();malen();
  note('Kopie angelegt. Das Original bleibt, wie es ist.');
}
const auswahl=(wert,opts,aendern,id)=>{const s=el('select',{id,onchange:ev=>aendern(ev.target.value)},...opts.map(([v,t])=>el('option',{value:v,textContent:t})));s.value=wert;return s};
const karteVon=r=>quellKarte(r.d,r.k)||{name:'(Karte fehlt)'};
const alsX=r=>{const x=vorrat().find(x=>enName(x.c)===enName(karteVon(r)));return x?{...x,d:r.d,k:r.k,c:karteVon(r)}:{d:r.d,k:r.k,c:karteVon(r),varianten:[]}};
const manaText=c=>kosten(c).replace(/\{([^}]*)\}/g,'$1 ').trim();

/* ---------- „Mein Deck“ als Liste ---------- */
function deckliste(){
  const box=el('div',{id:'dbliste'});
  const reihe=(r,l,ziel)=>{const c=karteVon(r);return el('div',{className:'dbreihe'},
    el('b',{textContent:r.n+'×'}),
    el('button',{className:'dbname',onclick:()=>ansehen(alsX(r))},el('span',{textContent:c.name}),el('small',{textContent:manaText(c)})),
    ...(ziel?[el('button',{title:ziel===e.side?'Eine ins Sideboard':'Eine ins Deck',textContent:'⇄',onclick:()=>{
      const z=ziel.find(y=>y.d===r.d&&y.k===r.k);z?z.n++:ziel.push({d:r.d,k:r.k,n:1});if(!--r.n)l.splice(l.indexOf(r),1);malen()}})]:[]),
    el('button',{title:'Eine weniger',textContent:'−',onclick:()=>{if(!--r.n)l.splice(l.indexOf(r),1);malen()}}),
    el('button',{title:'Eine dazu',textContent:'+',disabled:drin(c)>=grenze(c),onclick:()=>{r.n++;malen()}}))};
  const sortiert=l=>[...l].sort((a,b)=>artVon(karteVon(a))-artVon(karteVon(b))||(inf(karteVon(a)).cmc||0)-(inf(karteVon(b)).cmc||0)||karteVon(a).name.localeCompare(karteVon(b).name,'de'));
  if(e.commander){const c=karteVon(e.commander);box.append(el('h3',{className:'dbgruppe',textContent:'Commander'}),
    el('div',{className:'dbreihe'},el('b',{textContent:'👑'}),el('button',{className:'dbname',onclick:()=>ansehen(alsX(e.commander))},el('span',{textContent:c.name}),el('small',{textContent:manaText(c)})),
      el('button',{textContent:'✕',title:'Commander wechseln',onclick:()=>{e.commander=null;ansicht='karten';malen()}})))}
  let art=-1;
  for(const r of sortiert(e.karten)){const a=artVon(karteVon(r));
    if(a!==art){art=a;box.append(el('h3',{className:'dbgruppe',textContent:`${ARTEN[a][1]} (${summe(e.karten.filter(y=>artVon(karteVon(y))===a))})`}))}
    box.append(reihe(r,e.karten,e.modus==='standard'?e.side:null));}
  if(e.modus==='standard'&&e.side.length){box.append(el('h3',{className:'dbgruppe',textContent:`Sideboard (${summe(e.side)})`}));for(const r of sortiert(e.side))box.append(reihe(r,e.side,e.karten))}
  if(!e.karten.length&&!e.commander)box.append(el('div',{className:'dbleer',textContent:'Noch keine Karten im Deck.'}));
  return box;
}

/* ---------- Tipps und Vorschläge ---------- */
const ZIEHT=c=>/draws? (a|an|one|two|three|four|x|that many|\d+)?\s*(additional )?cards?/i.test(text(c)||'');
const ENTFERNT=c=>/(destroy|exile) (up to \w+ )?(target|all|each)|deals? (\d+|x) damage to (any|target|each)|counter target|fights? |target creature gets -|return (up to \w+ )?target .{0,40}owner'?s'? hand/i.test(text(c)||'');
const UNTERTYPEN=c=>/Creature/.test(typ(c))?(typ(c).split('—')[1]||'').split('//')[0].trim().split(/\s+/).filter(Boolean):[];
function tipps(v){
  const std=e.modus==='standard',box=el('div',{id:'dbtipps'});
  const meine=e.karten.map(r=>({n:r.n,c:karteVon(r)})),nichtLand=meine.filter(x=>!/Land/.test(typ(x.c)));
  const zahl=f=>meine.reduce((s,x)=>s+(f(x.c)?x.n:0),0),laender=zahl(c=>/Land/.test(typ(c)));
  const ziel={laender:std?24:37,ziehen:std?4:10,weg:std?6:10,kreaturen:std?20:28};
  const zeile=(t,hat,soll)=>el('div',{className:'dbtipp '+(hat>=soll?'gut':'wenig')},el('span',{textContent:`${hat>=soll?'✓':'!'} ${t}`}),el('b',{textContent:`${hat} (gut: etwa ${soll})`}));
  box.append(zeile('Länder',laender,ziel.laender),zeile('Karten ziehen',zahl(ZIEHT),ziel.ziehen),zeile('Entfernen und Kontern',zahl(ENTFERNT),ziel.weg),zeile('Kreaturen',zahl(c=>/Creature/.test(typ(c))),ziel.kreaturen),
    el('div',{className:'klein',textContent:'Faustregeln, grob aus dem englischen Kartentext gezählt.'}));
  // Vorschläge
  const farben=new Set(e.commander?farbId(karteVon(e.commander)):[...nichtLand.flatMap(x=>farbId(x.c))]);
  const stamm={};for(const x of [...nichtLand,...(e.commander?[{n:4,c:karteVon(e.commander)}]:[])])for(const t of UNTERTYPEN(x.c))stamm[t]=(stamm[t]||0)+x.n;
  const kurve=[0,0,0,0,0,0,0];for(const x of nichtLand)kurve[Math.min(6,inf(x.c).cmc||0)]+=x.n;
  const wunsch=std?[0,.11,.25,.23,.19,.13,.09]:[0,.08,.22,.23,.2,.14,.13],ges=Math.max(1,nichtLand.reduce((s,x)=>s+x.n,0));
  if(!nichtLand.length&&!e.commander){box.append(el('div',{className:'dbleer',textContent:'Vorschläge kommen, sobald ein paar Karten oder ein Commander im Deck sind.'}));return box}
  const liste=v.filter(x=>!/Land/.test(typ(x.c))&&!drin(x.c)&&(e.frei||erlaubtIn(x.c,e.modus))&&farbId(x.c).every(f=>farben.has(f))&&!(e.commander&&enName(karteVon(e.commander))===enName(x.c))).map(x=>{
    const c=x.c,gruende=[];let p=0;
    const t=UNTERTYPEN(c).filter(t=>stamm[t]>=4),erw=Object.keys(stamm).find(t=>stamm[t]>=6&&new RegExp('\\b'+t+'(s)?\\b').test(text(c)||''));
    if(t.length){p+=4;gruende.push(`Du hast schon viele vom Typ ${window.deTypen?.(t[0])||t[0]}`)}
    if(erw){p+=4;gruende.push('stärkt deinen Kreaturentyp')}
    if(zahl(ZIEHT)<ziel.ziehen&&ZIEHT(c)){p+=3;gruende.push('zieht Karten')}
    if(zahl(ENTFERNT)<ziel.weg&&ENTFERNT(c)){p+=3;gruende.push('entfernt Bedrohungen')}
    const m=Math.min(6,inf(c).cmc||0);if(kurve[m]/ges<wunsch[m]){p+=2;gruende.push(`Lücke bei ${m===6?'6+':m} Mana`)}
    p+=Math.max(0,2-(inf(c).edhrec_rank||20000)/4000);
    return{x,p,gruende};
  }).filter(y=>y.gruende.length).sort((a,b)=>b.p-a.p).slice(0,12);
  box.append(el('h3',{className:'dbgruppe',textContent:'Passt gut dazu'}),
    el('div',{className:'dbraster'},...liste.map(({x,gruende})=>{const u=bildUrl(x);return el('div',{className:'dbkarte'},
      el('button',{className:'dbbild',title:x.c.name,onclick:()=>ansehen(x)},...(u?[el('img',{src:u,alt:x.c.name,loading:'lazy'})]:[el('span',{textContent:x.c.name})])),
      el('small',{textContent:gruende.slice(0,2).join(', ')}),
      el('div',{className:'dbzeile'},el('button',{textContent:'+ ins Deck',onclick:()=>{insSide=false;x.varianten.length>1?designs(x):dazu(x)}})))})));
  if(!liste.length)box.append(el('div',{className:'dbleer',textContent:'Gerade nichts Passendes in deinen Karten.'}));
  return box;
}

/* ---------- Probehand ---------- */
function probehand(){
  const stapel=[];for(const r of e.karten)for(let i=0;i<r.n;i++)stapel.push(r);
  if(stapel.length<7)return note('Dafür braucht das Deck mindestens 7 Karten.');
  let rest=[],hand=[];
  const mischen=()=>{rest=[...stapel];for(let i=rest.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[rest[i],rest[j]]=[rest[j],rest[i]]}hand=rest.splice(0,7)};
  const f=el('div',{className:'dbgross',id:'dbhand'});
  const zeig=()=>f.replaceChildren(el('b',{className:'dbtitel',textContent:`Probehand: ${hand.length} Karten, davon ${hand.filter(r=>/Land/.test(typ(karteVon(r)))).length} Länder`}),
    el('div',{className:'dbraster'},...hand.map(r=>{const u=bildUrl(r);return el('button',{className:'dbbild',onclick:()=>ansehen(alsX(r))},...(u?[el('img',{src:u,alt:karteVon(r).name})]:[el('span',{textContent:karteVon(r).name})]))})),
    el('div',{className:'dbknoepfe'},el('button',{id:'dbneu',textContent:'🔀 Neue Hand',onclick:()=>{mischen();zeig()}}),el('button',{id:'dbzieh',textContent:'+1 ziehen',disabled:!rest.length,onclick:()=>{hand.push(rest.shift());zeig()}}),el('button',{id:'dbhandzu',className:'main',textContent:'Schließen',onclick:()=>f.remove()})));
  mischen();zeig();feld.append(f);
}
/* Deck direkt gegen einen Roboter ausprobieren */
function gegenRoboter(){
  const f=regeln(e);if(f.length)return note('Noch nicht spielbereit: '+f[0]);
  const id=e.id;fertig();
  if(!$('name').value.trim())$('name').value='Ich';
  $('create').click();
  let n=0;const t=setInterval(()=>{
    if(++n>40)return clearInterval(t);
    if(!S?.code||!$('robo'))return;
    clearInterval(t);S.warte=false;render();$('robo').click(); // zum Testen ohne Warteraum
    const w=$('botdeck');if(w){const andere=[...w.options].filter(o=>o.value!==id);if(andere.length)w.value=andere[Math.random()*andere.length|0].value}
    $('bot-klug')?.click();setTimeout(close,1500);
  },300);
}

function malen(){
  if(!e)return;
  merken();
  const alt=feld.querySelector('#dbinhalt'),scroll=alt&&alt.dataset.a===ansicht?alt.scrollTop:0,fokus=document.activeElement?.id;
  const std=e.modus==='standard',f=regeln(e),v=vorrat(),gespeichert=lesen(),da=gespeichert.some(x=>x.id===e.id);
  const cmdK=e.commander&&quellKarte(e.commander.d,e.commander.k);
  const zahlJetzt=()=>std?`${summe(e.karten)} / 60${e.side.length?` · Sideboard ${summe(e.side)}/15`:''}`:`${summe(e.karten)+(cmdK?1:0)} / 100`;
  const kurve=[0,1,2,3,4,5,6].map(i=>e.karten.reduce((s,r)=>{const c=karteVon(r);if(/Land/.test(typ(c)))return s;return Math.min(6,inf(c).cmc||0)===i?s+r.n:s},0));
  const gcZahl=[...e.karten,...(e.side||[]),...(e.commander?[{...e.commander,n:1}]:[])].reduce((s,r)=>s+(istGC(karteVon(r))?r.n:0),0);
  const max=Math.max(1,...kurve),laender=e.karten.reduce((s,r)=>s+(/Land/.test(typ(karteVon(r)))?r.n:0),0);
  const inhalt=el('div',{id:'dbinhalt'});inhalt.dataset.a=ansicht;
  const karten=el('div',{id:'dbkarten',className:'dbraster'});
  function raster(){
    let l=v.filter(passt);
    if(e.modus==='commander'&&!e.commander)l=l.filter(x=>darfCommander(x.c));
    const nachName=(a,b)=>a.c.name.localeCompare(b.c.name,'de'),nachKosten=(a,b)=>(inf(a.c).cmc||0)-(inf(b.c).cmc||0)||nachName(a,b);
    l.sort(sortierung==='name'?nachName:sortierung==='kosten'?(a,b)=>(artVon(a.c)===5)-(artVon(b.c)===5)||nachKosten(a,b)
      :sortierung==='farbe'?(a,b)=>farbRang(a.c)-farbRang(b.c)||nachKosten(a,b):(a,b)=>artVon(a.c)-artVon(b.c)||nachKosten(a,b));
    const gruppe=x=>sortierung==='art'?ARTEN[artVon(x.c)][1]:sortierung==='farbe'?['Weiß','Blau','Schwarz','Rot','Grün','Mehrfarbig','Farblos'][farbRang(x.c)]:'';
    const kacheln=l.map(x=>{
      const n=drin(x.c),waehlen=e.modus==='commander'&&!e.commander;
      const tippen=()=>{if(waehlen){e.commander={d:x.d,k:x.k};e.karten=e.karten.filter(r=>enName(karteVon(r))!==enName(x.c));filter=leerFilter();return malen()}if(x.varianten.length>1)return designs(x);dazu(x)};
      const u=bildUrl(x);
      return el('div',{className:'dbkarte'+(n?' drin':'')+(!waehlen&&n>=grenze(x.c)?' voll':'')+(istGC(x.c)?' gc':'')},
        el('button',{className:'dbbild',title:x.c.name,onclick:tippen},...(u?[el('img',{src:u,alt:x.c.name,loading:'lazy'})]:[el('span',{textContent:x.c.name})])),
        ...(n?[el('b',{className:'dbzahl',textContent:n+'×'})]:[]),
        ...(istGC(x.c)?[el('span',{className:'dbgc',title:'Game Changer',textContent:'⭐ Game Changer'})]:[]),
        ...(x.varianten.length>1?[el('span',{className:'dbmehr',textContent:`🎨 ${x.varianten.length} Designs`})]:[]),
        ...(erlaubtIn(x.c,e.modus)?[]:[el('span',{className:'dbverbot',textContent:'nicht erlaubt'})]),
        el('div',{className:'dbzeile'},
          el('button',{textContent:'−',disabled:!n,title:'Eine weniger',onclick:()=>raus(x)}),
          el('button',{textContent:'🔍',title:'Groß ansehen',onclick:()=>ansehen(x)}),
          el('button',{textContent:'+',disabled:waehlen?false:n>=grenze(x.c)&&x.varianten.length<2,title:'Eine dazu',onclick:tippen})));
    });
    let letzte='';
    karten.replaceChildren(...l.flatMap((x,i)=>{
      const g=gruppe(x);if(!g||g===letzte)return[kacheln[i]];letzte=g;
      return[el('h3',{className:'dbgruppe',textContent:g}),kacheln[i]];
    }));
    if(!l.length)karten.append(el('div',{className:'dbleer',textContent:'Keine Karte passt zu dieser Suche.'}));
  }
  const reiter=(a,t)=>el('button',{id:'dbreiter-'+a,className:ansicht===a?'an':'',textContent:t,onclick:()=>{ansicht=a;malen()}});
  const filterZahl=filter.farben.length+(filter.typ?1:0)+(filter.mana!==''?1:0);
  const menu=el('div',{id:'dbmenu'},
    auswahl(da?e.id:'',[['','➕ Neues Deck'],...gespeichert.map(x=>[x.id,`${x.name} · ${x.modus==='standard'?'Standard':'Commander'}${regeln(x).length?' (Entwurf)':''}`])],
      id=>{merken();oeffnen(id);malen()},'dbwahl'),
    auswahl(e.modus,[['standard','Standard (60)'],['commander','Commander (100)']],m=>{e.modus=m;if(m==='standard'&&e.commander){e.karten.push({...e.commander,n:1});e.commander=null}if(m==='commander'){e.karten.push(...e.side);e.side=[];insSide=false}menuOffen=false;malen()},'dbmodus'),
    auswahl('',[['','📋 Fertiges Deck als Vorlage …'],...quellen().filter(d=>(d.json.modus==='standard'?'standard':'commander')===e.modus).map(d=>[d.id,d.json.name])],ausVorlage,'dbvorlage'),
    el('button',{id:'dbteilenknopf',textContent:'📤 Teilen',onclick:teilen}),
    el('button',{id:'dbholen',textContent:'📥 Geteiltes einfügen',onclick:einfuegen}),
    ...(da?[el('button',{id:'dbkopie',textContent:'⧉ Deck kopieren',onclick:()=>{e={...structuredClone(e),id:'eigen-'+uid(),name:(e.name.trim()+' Kopie').slice(0,40)};vorher=null;menuOffen=false;malen();note('Kopie angelegt.')}}),
      el('button',{id:'dbverwerfen',textContent:'↩ Änderungen verwerfen',onclick:verwerfen}),
      el('button',{id:'dbweg',textContent:'🗑 Deck löschen',onclick:loeschen})]:[]),
    el('label',{className:'dbhaus'},el('input',{type:'checkbox',id:'dbfrei',checked:!!e.frei,onchange:ev=>{e.frei=ev.target.checked;malen()}}),'Hausregel: auch Karten, die im Format nicht erlaubt sind'),
    el('details',{id:'dbnotizen',open:notizOffen,ontoggle:ev=>notizOffen=ev.target.open},el('summary',{textContent:`📝 Notizen${e.notiz?' ✓':''}`}),
      el('textarea',{id:'dbnotiz',maxLength:3000,placeholder:'Spielweise, Ideen, Karten zum Testen …',value:e.notiz||'',oninput:ev=>{e.notiz=ev.target.value;merken()}})));
  menu.hidden=!menuOffen;
  const filterfeld=el('div',{id:'dbfilter'},
    el('span',{className:'dbfarben'},...FARBEN.map(([f,t,farbe])=>el('button',{id:'dbf-'+f,title:t,ariaLabel:t,ariaPressed:filter.farben.includes(f),className:'dbfarbe'+(filter.farben.includes(f)?' an':''),style:'--f:'+farbe,textContent:filter.farben.includes(f)?'✓':f==='C'?'◇':'',
      onclick:()=>{filter.farben=filter.farben.includes(f)?filter.farben.filter(x=>x!==f):[...filter.farben,f];malen()}}))),
    el('small',{textContent:filter.farben.length?`Nur ${FARBEN.filter(x=>filter.farben.includes(x[0])).map(x=>x[1]).join(' + ')}`:'Farben antippen, auch mehrere'}),
    auswahl(sortierung,[['art','Sortiert: Kartenart'],['kosten','Sortiert: Kosten'],['farbe','Sortiert: Farbe'],['name','Sortiert: Name']],x=>{sortierung=x;try{localStorage.setItem('spieltisch-sortierung',x)}catch(y){}malen()},'dbsort'),
    auswahl(filter.typ,[['','Alle Typen'],['Creature','Kreaturen'],['Land','Länder'],['Instant|Sorcery','Spontan/Hexerei'],['Artifact','Artefakte'],['Enchantment','Verzauberungen'],['Planeswalker','Planeswalker']],x=>{filter.typ=x;malen()},'dbtyp'),
    auswahl(filter.mana,[['','Alle Kosten'],...[0,1,2,3,4,5].map(i=>[String(i),i+' Mana']),['6','6+ Mana']],x=>{filter.mana=x;malen()},'dbmana'),
    ...(filterZahl?[el('button',{id:'dbfilterweg',textContent:'✕ Filter löschen',onclick:()=>{filter={...leerFilter(),text:filter.text};malen()}})]:[]));
  filterfeld.hidden=!filterOffen;
  const imDeck=summe(e.karten)+(cmdK?1:0);
  feld.replaceChildren(
    el('div',{className:'dbkopf'},
      el('button',{id:'dbzu',textContent:'←',title:'Zurück (wird gespeichert)',onclick:zu}),
      el('input',{id:'dbname',placeholder:'Name des Decks',maxLength:40,value:e.name,oninput:ev=>{e.name=ev.target.value;merken()}}),
      el('button',{id:'dbspeichern',className:'main',textContent:'✓ Fertig',onclick:fertig}),
      el('button',{id:'dbmehrknopf',className:menuOffen?'an':'',textContent:'⋯',title:'Mehr',onclick:()=>{menuOffen=!menuOffen;malen()}})),
    menu,
    el('div',{className:'dbstand'},
      el('b',{id:'dbzahl',textContent:zahlJetzt()}),
      el('span',{className:f.length?'dbfehlt':'dbok',textContent:f.length?f[0]+(f.length>1?` (+${f.length-1})`:''):e.frei?'✓ spielbereit (Hausregel)':'✓ spielbereit'}),
      el('span',{textContent:`Länder ${laender}`}),
      ...(gcZahl?[el('span',{id:'dbgczahl',title:'Commander: ab einem Game Changer mindestens Stufe 3, mehr als drei erst ab Stufe 4',textContent:`⭐ ${gcZahl}`})]:[]),
      el('span',{className:'dbkurve',title:'Manakurve 0 bis 6+'},...kurve.map((n,i)=>el('i',{title:`${i===6?'6+':i} Mana: ${n}`},el('u',{style:`height:${Math.round(n/max*20)}px`}),el('s',{textContent:i===6?'6+':i}))))),
    el('div',{className:'dbreiter'},reiter('karten','Karten'),reiter('liste',`Mein Deck (${imDeck})`),reiter('tipps','💡 Tipps'),
      el('button',{id:'dblaender',textContent:'+ Länder',title:'Länder auffüllen',onclick:auffuellen}),
      el('button',{id:'dbprobe',textContent:'🃏 Probehand',onclick:probehand}),
      el('button',{id:'dbrobo',textContent:'🤖 Testen',title:'Gegen einen Roboter spielen',onclick:gegenRoboter})),
    ...(ansicht==='karten'?[el('div',{className:'dbsuchzeile'},
      el('input',{id:'dbsuche',type:'search',placeholder:'Suchen: Name, Typ, Text',value:filter.text,oninput:ev=>{filter.text=ev.target.value;raster()}}),
      el('button',{id:'dbfilterknopf',className:filterOffen||filterZahl?'an':'',textContent:`Filter${filterZahl?` (${filterZahl})`:''} ${filterOffen?'▴':'▾'}`,onclick:()=>{filterOffen=!filterOffen;malen()}}),
      ...(std?[el('button',{id:'dbside',className:insSide?'an':'',textContent:insSide?'➕ Sideboard':'➕ Deck',onclick:()=>{insSide=!insSide;malen()}})]:[])),
      filterfeld]:[]),
    ...(e.modus==='commander'&&!e.commander?[el('div',{className:'dbhinweis',textContent:'Wähle zuerst deinen Commander (legendäre Kreatur).'})]:[]),
    inhalt);
  if(formatFragen)feld.append(el('div',{className:'dbgross',id:'dbformat'},
    el('b',{className:'dbtitel',textContent:'Für welches Format ist das Deck?'}),
    ...[['standard','Standard','60 Karten, höchstens 4 gleiche, Sideboard bis 15'],['commander','Commander','100 Karten, jede nur einmal, mit Commander']].map(([m,t,u])=>
      el('button',{id:'dbformat-'+m,className:'main',onclick:()=>{formatFragen=false;e.modus=m;malen()}},el('b',{textContent:t}),el('small',{textContent:u}))),
    el('label',{},auswahl('',[['','📋 Oder: fertiges Deck als Vorlage …'],...quellen().filter(d=>(d.json.modus==='standard'?'standard':'commander')===($('format')?.value||'commander')).map(d=>[d.id,d.json.name])],ausVorlage,'dbvorlage2')),
    el('button',{textContent:'Abbrechen',onclick:zu})));
  if(ansicht==='karten'){raster();inhalt.append(karten)}else inhalt.append(ansicht==='liste'?deckliste():tipps(v));
  if(designOffen){const x=v.find(x=>enName(x.c)===designOffen);if(x)designs(x)}
  inhalt.scrollTop=scroll;
  if(fokus==='dbname')feld.querySelector('#dbname').focus();
}
window.deckBauenFenster=id=>{
  if(!quellen().length){$('msg').textContent='Lade zuerst mindestens eine Deckdatei.';return}
  const d=decks.get($('deck').value);
  oeffnen(typeof id==='string'?id:d?.eigen?d.id:null);
  feld.hidden=false;document.body.classList.add('baut');malen();
};
window.eigeneEntwuerfe=()=>lesen().filter(x=>(x.modus==='standard'?'standard':'commander')===($('format')?.value||'commander')).map(x=>({id:x.id,name:x.name,grund:regeln(x)[0]})).filter(x=>x.grund);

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
#deckbau{overflow:hidden!important}
.dbkopf{flex-wrap:nowrap!important}#deckbau .dbkopf #dbname{flex:1 1 0;min-width:0}
#deckbau .dbkopf button{flex:none;padding:0 12px}
#dbmenu{display:flex;flex-direction:column;gap:6px;flex:0 1 auto;overflow:auto;max-height:60dvh;background:#17181d;border-radius:12px;padding:8px}
#dbmenu[hidden],#deckbau #dbfilter[hidden]{display:none}
#deckbau #dbmenu>button,#deckbau #dbmenu>select{width:100%;flex:none}
.dbhaus{display:flex;align-items:center;gap:8px;font-size:13px;min-height:36px}
#deckbau .dbhaus input{width:20px;height:20px;min-height:0;flex:none}
.dbreiter{display:flex;flex-wrap:wrap;gap:4px;flex:none}
#deckbau .dbreiter button{flex:1 0 auto;padding:0 9px;font-size:13px;white-space:nowrap}
.dbsuchzeile{display:flex;gap:6px;flex:none}#deckbau .dbsuchzeile #dbsuche{flex:1 1 0;min-width:0}
#deckbau .dbsuchzeile button{flex:none;padding:0 9px}
#dbfilter{display:flex;flex-wrap:wrap;gap:6px;align-items:center;flex:none}#dbfilter small{color:#bbb;font-size:12px}
#dbinhalt{flex:1 1 0;min-height:0;overflow:auto;padding-bottom:12px}
.dbraster{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;align-content:start}
.dbverbot{position:absolute;left:3px;top:24px;background:#ff453a;color:#fff;border-radius:8px;padding:1px 5px;font-size:10px;pointer-events:none}
.dbreihe{display:flex;gap:4px;align-items:center;padding:3px 0;border-bottom:1px solid #ffffff14}
.dbreihe>b{width:28px;flex:none;text-align:right}
#deckbau .dbreihe button{flex:none;min-width:38px;padding:0 8px}
#deckbau .dbreihe button.dbname{flex:1;min-width:0;display:flex;justify-content:space-between;gap:8px;align-items:center;background:none;text-align:left}
.dbname span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dbname small{color:#aaa;flex:none}
.dbtipp{display:flex;justify-content:space-between;gap:8px;padding:6px 2px;border-bottom:1px solid #ffffff14;font-size:14px}
.dbtipp.gut span{color:#30d158}.dbtipp.wenig span{color:#ffd60a}
#dbtipps .dbkarte small{font-size:11px;color:#bbb;min-height:28px;line-height:1.25}
#dbhand{background:#0d0e12!important;padding-top:calc(16px + env(safe-area-inset-top));overflow:auto;flex-direction:column;flex-wrap:nowrap;justify-content:flex-start}
#dbhand>*{flex:none}#dbhand .dbraster{width:min(560px,100%);grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}
.dbknoepfe{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.dbkarte.voll .dbbild{opacity:.75!important}
@media (max-height:500px){.dbkurve{display:none!important}#deckbau{gap:4px!important}#deckbau button,#deckbau select,#deckbau input{min-height:34px!important}.dbraster{grid-template-columns:repeat(auto-fill,minmax(84px,1fr))}}

#deckbau{position:fixed;inset:0;z-index:60;background:#0d0e12;display:flex;flex-direction:column;gap:6px;padding:calc(8px + env(safe-area-inset-top)) calc(8px + env(safe-area-inset-right)) calc(4px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left));overflow:auto}
#deckbau[hidden]{display:none}
#deckbau button,#deckbau select,#deckbau input{min-height:38px;font-size:14px;margin:0;width:auto}
#deckbau input,#deckbau select{background:#1c1c1e;color:#fff;border:1px solid #ffffff30;border-radius:10px;padding:4px 8px;font-size:16px}
#deckbau button.an{background:#0a84ff}
.dbkopf,.dbstand,.dbfilter{display:flex;flex-wrap:wrap;gap:6px;align-items:center;flex:none}
.dbfehlt{color:#ffd60a}.dbok{color:#30d158}.dbhinweis{color:#ffd60a;flex:none}
.dbkurve{display:inline-flex;gap:3px;align-items:flex-end}.dbkurve i{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;font-style:normal;width:14px}
.dbkurve u{display:block;width:10px;background:#0a84ff;border-radius:2px 2px 0 0}.dbkurve s{text-decoration:none;font-size:10px;color:#999}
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
`}));
})();
