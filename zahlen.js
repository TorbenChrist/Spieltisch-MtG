/* Mana-Zeichen auf Ländern und Artefakten, und Zauber bezahlen, indem man die Quellen selbst antippt.
   Eigene, einfache Zeichen in den Manafarben. */
(()=>{
const P=d=>`<path d="${d}" fill="#14100c"/>`;
const M={
  W:['#f6ecc4','Weiß','<circle cx="12" cy="12" r="4.6" fill="#14100c"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100" stroke="#14100c" stroke-width="2.2" stroke-linecap="round"/>'],
  U:['#7cc4f0','Blau',P('M12 3c3.500 5 6.500 8 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 11 8.500 8 12 3z')],
  B:['#b7aaa6','Schwarz',P('M12 3.500a8 7.500 0 0 0-8 7.500c0 2.500 1.500 4 3.500 5v4h9v-4c2-1 3.500-2.500 3.500-5a8 7.500 0 0 0-8-7.500z')+'<circle cx="9" cy="11.500" r="2.200" fill="#b7aaa6"/><circle cx="15" cy="11.500" r="2.200" fill="#b7aaa6"/>'],
  R:['#f39068','Rot',P('M12.500 2.500c1 4.500 6.500 6.500 6.500 12a7 7 0 0 1-14 0c0-2.500 1-4.500 2.500-5.500 0 2 1 3 2.200 3.200C9 8.500 10 5 12.500 2.500z')],
  G:['#8fce8a','Grün','<g fill="#14100c"><circle cx="12" cy="7" r="4.7"/><circle cx="7.3" cy="9.8" r="3.9"/><circle cx="16.7" cy="9.8" r="3.9"/><circle cx="9.3" cy="13" r="3.4"/><circle cx="14.7" cy="13" r="3.4"/><path d="M10.6 12h2.8c-.3 4 .2 7 2.6 9.5h-2.6L12 20l-1.4 1.5H8c2.400-2.500 2.900-5.500 2.600-9.500z"/></g>'], // Laubbaum mit runder Krone
  C:['#cfd0d2','Farblos',P('M12 3.500 19.500 12 12 20.500 4.500 12z')],
};
const REIHE='WUBRGC';
const zeichen=(f,cls='')=>{
  const [farbe,name,pfad]=M[f]||M.C,e=el('i',{className:'ms '+cls,title:name});
  e.style.background=farbe;e.dataset.f=f;e.innerHTML=`<svg viewBox="0 0 24 24">${pfad}</svg>`;return e;
};
const zahl=(n,cls='')=>el('i',{className:'ms zahl '+cls,textContent:n});

/* ---------- Übersicht: wie viel Mana ist frei, und in welchen Farben ---------- */
window.manaStand=()=>{
  const f=Object.fromEntries([...REIHE].map(x=>[x,0]));let n=0;
  try{for(const u of sources()){n++;for(const x of new Set(u.colors))if(x in f)f[x]++}}catch{}
  return{n,f};
};
window.manaAnzeige=m=>{
  if(!m)return null;
  const box=el('div',{className:'manastand',title:'Freies Mana. Die Zahl je Farbe sagt, wie viel davon diese Farbe haben kann; Mehrfarbquellen zählen bei jeder ihrer Farben.'},el('b',{textContent:`Mana frei: ${m.n}`}));
  for(const x of REIHE)if(m.f[x])box.append(el('span',{},zeichen(x),String(m.f[x])));
  return box;
};
/* ---------- Zeichen auf den Karten ---------- */
function marken(){
  const bretter=[[$('myboard'),Z().field],...[...$('opps').querySelectorAll('.board')].map(b=>[b,b.feld||[]])];
  for(const [brett,feld] of bretter){
    const nachId=new Map(feld.map(c=>[c.id,c]));
    for(const e of brett.querySelectorAll(':scope>.card')){
      const c=nachId.get(e.dataset.id);if(!c||c.down)continue;
      const t=typeOf(c);if(/Creature/.test(t)||c.token&&!/Land|Artifact/.test(t))continue;
      const y=yields(c);if(!y||!y.n)continue;
      const farben=[...new Set(y.colors)].sort((a,b)=>REIHE.indexOf(a)-REIHE.indexOf(b));
      const leiste=el('span',{className:'manaleiste'});
      if(farben.length===1&&y.n<=3)for(let i=0;i<y.n;i++)leiste.append(zeichen(farben[0]));
      else{if(y.n>1)leiste.append(el('b',{textContent:y.n+'×'}));farben.forEach(f=>leiste.append(zeichen(f)))}
      leiste.title=(y.n>1?y.n+' Mana: ':'1 Mana: ')+farben.map(f=>M[f]?.[1]).join(' oder ');
      for(const a of feld)if(a.an===c.id&&/^(Wild Growth|Utopia Sprawl)$/.test(data(a)?.name||'')){
        const f=data(a).name==='Wild Growth'?'G':a.wahl||'G';leiste.append(el('b',{textContent:'+'}),zeichen(f))}
      e.append(leiste);
      if(Z_&&Z_.ids.has(c.id)&&feld===Z().field)e.classList.add('zahlt');
    }
  }
}

/* ---------- Selbst bezahlen ---------- */
let Z_=null; // {c,cost,ids,alt,ok,halten}
const einheiten=()=>sources().filter(u=>u.pool||Z_.ids.has(u.card.id));
/* welche Farbkosten sind gedeckt, wie viel vom Rest */
function stand(units,cost){
  const wer=new Array(units.length).fill(-1);
  const suche=(p,gesehen)=>units.some((u,i)=>{
    if(gesehen.has(i)||!u.colors.some(x=>cost.pips[p].includes(x)))return false;gesehen.add(i);
    if(wer[i]<0||suche(wer[i],gesehen)){wer[i]=p;return true}return false});
  const farbig=cost.pips.map((_,p)=>suche(p,new Set()));
  const rest=units.length-farbig.filter(Boolean).length;
  return{farbig,generisch:Math.min(cost.generic,rest),fertig:farbig.every(Boolean)&&rest>=cost.generic};
}
function zeig(){
  let f=$('zahlfeld');
  if(!Z_){f?.remove();document.body.classList.remove('zahlen');return}
  const {c,cost}=Z_,s=stand(einheiten(),cost);
  if(!f){f=el('div',{id:'zahlfeld'});document.body.append(f)}
  document.body.classList.add('zahlen');
  const karte=cardEl({...c,tapped:false});karte.classList.add('zahlkarte');karte.onpointerenter=null;
  const kosten=el('div',{className:'kosten'});
  if(cost.generic)kosten.append(zahl(cost.generic,s.generisch>=cost.generic?'gedeckt':''));
  cost.pips.forEach((p,i)=>{const z=p.length>1?el('span',{className:'oder'},...p.filter(x=>M[x]).map(x=>zeichen(x))):zeichen(p[0]);if(s.farbig[i])z.classList.add('gedeckt');kosten.append(z)});
  const bezahlt=s.farbig.filter(Boolean).length+s.generisch;
  f.replaceChildren(karte,el('div',{className:'zahlseite'},
    el('b',{textContent:info(c).name}),
    el('div',{className:'klein',textContent:s.fertig?'Alles bezahlt.':'Tippe deine Länder und Manaquellen an.'}),
    kosten,
    el('div',{className:'stand',textContent:`${bezahlt} von ${cost.total} Mana`}),
    el('button',{id:'wirken',textContent:'✔ Wirken',disabled:!s.fertig,onclick:wirken}),
    el('button',{id:'zahlabbruch',textContent:'Abbrechen',onclick:abbrechen}),
    el('button',{id:'ohnemana',textContent:'ohne Mana wirken',onclick:()=>{const ok=Z_.ok;ruecknahme();ende();ok(false)}})));
}
/* angetippte Quellen wieder so stellen wie vorher */
function ruecknahme(){
  for(const [id,v] of Z_.alt){const c=Z().field.find(k=>k.id===id);if(c){c.tapped=v.tapped;c.float=v.float}}
}
function ende(){const h=Z_.halten;Z_=null;S.halten=h;zeig()}
function abbrechen(){if(!Z_)return;ruecknahme();ende();changed()}
function wirken(){
  const {cost,ids,ok}=Z_;if(!stand(einheiten(),cost).fertig)return;
  ruecknahme();
  // nur das Angetippte (und der Vorrat) darf bezahlt werden
  const alle=sources,wahl=new Set(ids);let geklappt;
  sources=()=>alle().filter(u=>u.pool||wahl.has(u.card.id));
  try{
    // vorher schon von Hand getappt: zählt, muss aber nicht noch einmal getappt werden
    geklappt=pay(cost);
  }finally{sources=alle}
  if(!geklappt){note('Das Mana passt nicht zu den Kosten.');return abbrechen()}
  ende();ok(true);
}
window.zahlStart=(c,cost,ok)=>{
  if(Z_)abbrechen();
  Z_={c,cost,ok,ids:new Set(),alt:new Map(),halten:S.halten};S.halten=true;
  // was schon von Hand getappt wurde und noch nicht verbraucht ist, zählt sofort mit
  for(const k of Z().field)if(k.tapped&&k.float&&yields(k)){Z_.ids.add(k.id);Z_.alt.set(k.id,{tapped:true,float:true})}
  render();
};
/* Antippen auf dem Feld, während bezahlt wird */
window.zahlTipp=k=>{
  if(!Z_)return false;
  let c=k;
  if(!Z_.ids.has(c.id)&&c.tapped){ // im getappten Haufen liegt obenauf vielleicht ein schon verbrauchtes Land
    const n=data(c)?.name,o=Z().field.find(x=>Z_.ids.has(x.id)&&data(x)?.name===n);if(o)c=o;
  }
  if(Z_.ids.has(c.id)){const v=Z_.alt.get(c.id);c.tapped=false;c.float=false;Z_.ids.delete(c.id);if(!v.float)Z_.alt.delete(c.id)}
  else if(!c.tapped&&yields(c)){Z_.ids.add(c.id);if(!Z_.alt.has(c.id))Z_.alt.set(c.id,{tapped:false,float:false});c.tapped=true;c.float=true}
  else if(!c.tapped)menu(c,'field'); // z. B. Schatz oder Opferaltar
  else note('Das ist schon getappt.');
  changed();return true;
};
const altRender=render;
render=function(){
  if(Z_){const wo=[...Z().hand,...Z().cz,...Z().lib,...Z().grave,...Z().exile];if(!S.code||!wo.some(x=>x.id===Z_.c.id)){S.halten=Z_.halten;Z_=null;zeig()}}
  altRender();
  document.querySelector('#mine .rail>.manastand')?.remove();
  if(S&&S.code){document.querySelector('#mine .rail')?.append(manaAnzeige(manaStand()));marken();zeig();if(Z_)$('hand').querySelector(`.card[data-id="${CSS.escape(Z_.c.id)}"]`)?.classList.add('zahlt')}
};
/* Schalter: Mana automatisch tappen (merkt sich das Gerät) */
const merken=v=>{try{localStorage.setItem('mtg-autotappen',v?'1':'')}catch{}};
try{window.autoTappen=localStorage.getItem('mtg-autotappen')==='1'}catch{window.autoTappen=false}
const schalter=()=>{const b=$('autotapp');b.textContent='Auto-Tappen: '+(window.autoTappen?'an':'aus');b.classList.toggle('an',window.autoTappen)};
$('autotapp').onclick=()=>{window.autoTappen=!window.autoTappen;merken(window.autoTappen);schalter();note(window.autoTappen?'Mana wird jetzt automatisch getappt.':'Du tappst dein Mana selbst.')};
schalter();
/* Knöpfe der Leiste beenden das Bezahlen zuerst */
$('bar').addEventListener('click',()=>abbrechen(),true);
})();
