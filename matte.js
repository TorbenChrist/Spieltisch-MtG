/* Eigene Spielmatte: jeder wählt ein Bild vom Gerät als Hintergrund seines Feldes; die Mitspieler im Raum sehen es. */
(()=>{
if(window.BOT)return; // Roboter teilen sich den Speicher des Geräts, sie bekommen keine Matte
const SCHL='mtg-matte';
/* eine Kartenrückseite für alle; wird durch das Bild des Nutzers ersetzt, sobald es da ist */
const WERK='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 63 88" preserveAspectRatio="none"><defs><radialGradient id="g" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#3a2f6b"/><stop offset="1" stop-color="#0b0a18"/></radialGradient></defs><rect width="63" height="88" rx="4" fill="url(#g)"/><rect x="4" y="4" width="55" height="80" rx="3" fill="none" stroke="#d9b45a" stroke-width="1.2"/><g transform="translate(31.5 44)" fill="none" stroke="#d9b45a" stroke-width="1"><circle r="18"/><circle r="13" opacity=".5"/><path d="M0-18 5-5 18 0 5 5 0 18-5 5-18 0-5-5Z" fill="#d9b45a" fill-opacity=".9"/></g></svg>');
document.head.append(el('style',{textContent:`.card.back,.zone.stapel{background:url("${WERK}") center/100% 100% no-repeat}`}));
const stil=el('style');document.head.append(stil);
document.head.append(el('style',{textContent:`body.hatmatte #mine{background:linear-gradient(#0004,#0004),var(--matte) center/cover no-repeat!important}
body.hatmatte #mine .board{background-color:#0002}
.mattenbild{width:min(420px,80vw);aspect-ratio:16/9;border-radius:14px;background:#0006 center/cover no-repeat;display:flex;align-items:center;justify-content:center;opacity:.95}
.dateiknopf{display:flex;align-items:center;justify-content:center;min-height:48px;padding:8px 18px;border-radius:12px;background:var(--blau,#0a84ff);color:#fff;font-weight:600;cursor:pointer}`}));
const lesen=()=>{try{return localStorage.getItem(SCHL)||''}catch{return''}};
function anwenden(bild){
  document.body.classList.toggle('hatmatte',!!bild);
  stil.textContent=bild?`body{--matte:url("${bild}")}`:'';
}
/* Foto verkleinern, damit es schnell lädt und in den Speicher passt */
async function verkleinern(datei,max=1100,grenze=250000){
  const url=URL.createObjectURL(datei);
  try{
    const img=await new Promise((ok,nein)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=nein;i.src=url});
    const f=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),c=el('canvas');
    c.width=Math.round(img.naturalWidth*f);c.height=Math.round(img.naturalHeight*f);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    let q=.8,d=c.toDataURL('image/jpeg',q);while(d.length>grenze&&q>.35)d=c.toDataURL('image/jpeg',q-=.1);
    return d;
  }finally{URL.revokeObjectURL(url)}
}
function fenster(hinweis=''){
  const bild=lesen(),vor=el('div',{className:'mattenbild',textContent:bild?'':'Noch kein eigenes Bild'});
  if(bild)vor.style.backgroundImage=`url("${bild}")`;
  const wahl=el('input',{type:'file',accept:'image/*',id:'mattendatei',hidden:true,onchange:async()=>{
    const d=wahl.files[0];if(!d)return;
    let neu;try{neu=await verkleinern(d)}catch{return fenster('Dieses Bild kann ich nicht öffnen. Nimm ein anderes (JPG oder PNG).')}
    anwenden(neu);zeigen(neu);
    try{localStorage.setItem(SCHL,neu);fenster()}catch{fenster('Der Speicher ist voll: Das Bild gilt nur, bis du die Seite neu lädst.')}
  }});
  show(el('b',{textContent:'Meine Spielmatte'}),vor,el('label',{className:'dateiknopf'},'Bild auswählen',wahl),
    ...(document.body.classList.contains('hatmatte')?[el('button',{textContent:'Eigenes Bild entfernen',onclick:()=>{try{localStorage.removeItem(SCHL)}catch{}anwenden('');zeigen('');fenster()}})]:[]),
    el('div',{className:'klein',textContent:hinweis||'Die Mitspieler im Raum sehen deine Matte.'}));
}
anwenden(lesen());

/* ---------- Matten der Mitspieler ---------- */
const fremde=new Map(),gefragt=new Set(),stilFremd=el('style');document.head.append(stilFremd);
let meine=lesen(); // gilt auch, wenn der Speicher voll ist
const gueltig=b=>typeof b==='string'&&b.length<400000&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(b);
const senden=(frage)=>{if(S&&S.code)send({t:'extra',a:'matte',von:S.pid,bild:meine,frage:!!frage})};
function zeigen(b){meine=b;senden()}
function malen(){
  stilFremd.textContent=[...fremde].map(([pid,b])=>`#opps .seat[data-pid="${CSS.escape(pid)}"]{background:linear-gradient(#0005,#0005),url("${b}") center/cover no-repeat!important}`).join('\n');
}
const altExtra=window.onExtra;
window.onExtra=m=>{
  if(m.a!=='matte')return altExtra?.(m);
  const von=str(m.von,12);if(!von||von===S.pid)return;
  gueltig(m.bild)?fremde.set(von,m.bild):fremde.delete(von);malen();
  if(m.frage)senden();
};
/* jedem neuen (oder neu verbundenen) Mitspieler die eigene Matte schicken und seine erbitten */
setInterval(()=>{
  if(!S||!S.code){gefragt.clear();return}
  const neu=players.filter(p=>p.pid!==S.pid&&p.online&&!gefragt.has(p.pid));
  for(const p of players)if(!p.online)gefragt.delete(p.pid);
  if(!neu.length)return;
  neu.forEach(p=>gefragt.add(p.pid));senden(true);
},1500);
$('bar').insertBefore(el('button',{id:'mattenknopf',textContent:'🖼 Spielmatte',onclick:()=>fenster()}),$('info'));
$('lobby').querySelector('small').before(el('button',{id:'mattenlobby',textContent:'🖼 Meine Spielmatte',onclick:()=>fenster()}));
})();
