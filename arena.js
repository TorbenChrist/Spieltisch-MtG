'use strict';
/* Raum als Zuschauer eröffnen: Roboter gegeneinander spielen lassen (oder Freunde spielen lassen) und nur zusehen */
(()=>{
if(window.BOT)return;
const gast=p=>p.name.startsWith('👀');
const ich=()=>!!(S&&S.isHost&&S.zuschauer);
const erster=()=>da()[0]?.pid||S.pid;

/* ---------- Auswahl in der Lobby ---------- */
function waehlen(){
  if(!decks.size)return $('msg').textContent='Bitte zuerst eine Deckdatei hinzufügen.';
  if($('modal').parentNode!==document.body)document.body.append($('modal'));
  const modus=d=>d.json.modus==='standard'?'standard':'commander';
  const arten=[...new Set([...decks.values()].map(modus))];
  const wahl=(werte,v)=>{const s=el('select',{},...werte.map(([w,t])=>el('option',{value:w,textContent:t})));if(v!==undefined)s.value=v;return s};
  const format=wahl(arten.map(a=>[a,a==='standard'?'Standard':'Commander']),arten.includes($('format')?.value)?$('format').value:arten[0]);
  const anzahl=wahl([['2','2 Roboter'],['3','3 Roboter'],['4','4 Roboter'],['5','5 Roboter'],['0','Keine – meine Freunde spielen']],'2');
  const stufe=wahl([['experte','Experte'],['klug','Normal']],'experte');
  const serie=wahl([['0','Ein Spiel zum Zusehen'],['10','10 Spiele – Decks vergleichen'],['20','20 Spiele – Decks vergleichen'],['50','50 Spiele – Decks vergleichen']],'0');
  serie.id='arenaserie';
  const zeilen=el('div',{className:'arenadecks'});
  const fuellen=()=>{
    const passend=[...decks.values()].filter(d=>modus(d)===format.value),n=+anzahl.value;
    const alt=[...zeilen.querySelectorAll('select')].map(s=>s.value);
    zeilen.replaceChildren(...Array.from({length:n||1},(_,i)=>{
      const s=wahl(passend.map(d=>[d.id,d.json.name]),passend.some(d=>d.id===alt[i])?alt[i]:passend[i%passend.length].id);
      return el('label',{},n?`Roboter ${i+1}: `:'Deine Freunde spielen mit: ',n?s:el('b',{textContent:format.value==='standard'?'Standard-Decks':'Commander-Decks'}),...(n?[]:[Object.assign(s,{hidden:true})]));
    }));
  };
  format.onchange=anzahl.onchange=fuellen;fuellen();
  const los=el('button',{id:'arena-los',className:'main',textContent:'👀 Raum eröffnen und zusehen',onclick:()=>{
    const d=[...zeilen.querySelectorAll('select')].map(s=>s.value);
    close();eroeffnen(format.value,+anzahl.value?d.map(x=>[x,stufe.value]):[],d[0]);
    if(+serie.value&&+anzahl.value)window.serieStart?.(+serie.value,+anzahl.value);
  }});
  show(el('b',{textContent:'👀 Als Zuschauer eröffnen'}),el('label',{},'Format: ',format),el('label',{},'Mitspieler: ',anzahl),zeilen,el('label',{},'Stärke: ',stufe),el('label',{},'Art: ',serie),los);
}
function eroeffnen(format,bots,deck){
  if($('format')){$('format').value=format;$('format').onchange?.()}
  $('deck').value=deck;
  const n=$('name'),alt=n.value.trim()||'Spieler';n.value=('👀 '+alt.replace(/^👀 /,'')).slice(0,20);
  S=null;begin(true);n.value=alt;store.set('spieltisch-name',alt);
  if(!S)return;
  S.zuschauer=true;S.warte=false;S.format=format;S.start=false;S.bereit=true;S.life=0;S.raus='schaut zu';
  const z=Z();for(const k of ['lib','hand','field','grave','exile','cz','stapel'])if(z[k])z[k].length=0;
  tisch().aktiv='';save();render();
  window.arenaBots?.(bots);
}
const knopf=el('button',{id:'arena',type:'button',textContent:'👀 Zuschauen: Roboter kämpfen lassen',onclick:waehlen});
$('create').after(knopf);

/* ---------- Wer fängt an, wenn der Gastgeber nicht mitspielt ---------- */
let seit=0;
setInterval(()=>{
  if(!ich()){seit=0;return}
  const leute=players.filter(p=>p.online&&!gast(p)),soll=Math.max(2,window.arenaSoll?.()||0);
  const bereit=!S.gewuerfelt&&leute.length>=soll&&leute.every(p=>{const o=others[p.pid];return o&&(o.bereit||(!o.start&&o.hand>0))&&!o.raus}); // ab der zweiten Runde gibt es keinen Starthand-Bildschirm
  if(!bereit){seit=0;return}
  seit||=Date.now();if(Date.now()-seit<1500)return;
  seit=0;S.gewuerfelt=true;window.wuerfle?.();save();
},500);

/* ---------- Ansicht: nur die Felder der anderen, dazu Pause und Tempo ---------- */
const TEMPO=[['🐢 langsam',2200],['▶ normal',1000],['⏩ schnell',350]];
let stufe=1;
const tempo=el('button',{id:'tempo',onclick:()=>{stufe=(stufe+1)%TEMPO.length;window.BOT_TAKT=TEMPO[stufe][1];tempo.textContent=TEMPO[stufe][0]}});
const pause=el('button',{id:'pause',className:'main',textContent:'⏸ Pause',onclick:()=>{window.BOT_PAUSE=!window.BOT_PAUSE;pause.textContent=window.BOT_PAUSE?'▶ Weiter':'⏸ Pause'}});
tempo.textContent=TEMPO[stufe][0];
const altRender=render;
render=function(...a){
  const r=altRender.apply(this,a),z=!!S?.zuschauer;
  document.body.classList.toggle('zuschauer',z);
  if(z){
    const o=$('opps');o.classList.remove('kacheln','gross');document.body.classList.remove('nurich','gegnerklein','gegnerzu');
    o.querySelectorAll('.seat .rail').forEach(x=>x.remove());o.querySelectorAll('.seat.mitablage').forEach(x=>x.classList.remove('mitablage'));
    window.gegnerAblagen?.();
    const bots=(window.arenaSoll?.()||0)>0;pause.hidden=tempo.hidden=!(bots&&S.isHost);
  }
  // Pause und Tempo gibt es nur im Zuschauerraum, sonst auch nicht im Menü
  if(z&&S.isHost){if(!pause.isConnected&&!$('pause'))$('bar').prepend(pause,tempo)}
  else{pause.remove();tempo.remove();if(window.BOT_PAUSE){window.BOT_PAUSE=false;pause.textContent='⏸ Pause'}}
  return r;
};
/* Zuschauer-Sitze nicht als Gegner zeigen */
const altListe=render;
render=function(...a){const r=altListe.apply(this,a);for(const s of $('opps').querySelectorAll('.seat')){const p=players.find(p=>p.pid===s.dataset.pid);s.classList.toggle('gast',!!p&&gast(p))}return r};

document.head.append(el('style',{textContent:`
#arena{min-height:44px}
.arenadecks{display:flex;flex-direction:column;gap:6px}
#box label select{margin-left:4px;max-width:70vw}
.seat.gast{display:none!important}
body:not(.zuschauer) :is(#pause,#tempo){display:none}
html body.zuschauer #game#game#game[style*="flex"]{display:flex!important;flex-direction:column}
html body.zuschauer #game#game#game :is(#mine,#hand,#handwrap,#draw,#untap,#kampf,#ende,#halten,#auto,#autotapp,#tidy,#mana,#shuffle,#token,#undo,#reset,#tipp,#tippknopf,#schleifeknopf,#handknopf,#blocken,#autoblock,.klappzug){display:none!important}
html body.zuschauer #game#game#game>#bar{order:9;flex:none;flex-direction:row!important;flex-wrap:wrap;width:auto!important;height:auto!important;max-height:30dvh;overflow:auto}
html body.zuschauer #game#game#game>#bar>button{flex:0 0 auto;width:auto}
html body.zuschauer #game#game#game>#opps{display:grid!important;flex:1 1 0!important;min-height:0;height:auto!important;max-height:none!important;grid-template-columns:1fr;grid-auto-rows:minmax(0,1fr);gap:4px;overflow:hidden}
html body.zuschauer #game#game#game>#opps>.seat:not(.big):not(.gast){display:flex!important;flex-direction:column;min-height:0}
html body.zuschauer #game#game#game>#opps>.seat:not(.big) .mat{display:flex!important;flex:1;min-height:0}
html body.zuschauer #stapel#stapel{top:auto!important;left:auto!important;right:8px!important;bottom:calc(110px + env(safe-area-inset-bottom))!important;max-height:42dvh}
@media (min-width:700px){html body.zuschauer #game#game#game>#opps{grid-template-columns:1fr 1fr}}
`}));
})();
