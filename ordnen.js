'use strict';
/* Goblin-Anwerber: erst vorauswählen, dann die Reihenfolge festlegen. Danach sehen die Gegner,
   welche Karten es sind (nicht die Reihenfolge), und bestätigen. Bis dahin geht es nicht weiter. */
(()=>{
const ohneSchliessen=()=>{for(const b of $('box').querySelectorAll('button'))if(b.textContent==='Schließen')b.remove()};

function ordnen(wahl,fertig,zurueck){
  if(window.BOT||wahl.length<2)return fertig(wahl);
  const liste=el('div',{className:'ordnen'});
  const tausche=(i,j)=>{if(j<0||j>=wahl.length)return;const [c]=wahl.splice(i,1);wahl.splice(j,0,c);zeichne()};
  function zeichne(){
    liste.replaceChildren(...wahl.map((c,i)=>el('div',{className:'platz'},
      el('b',{textContent:i?`${i+1}.`:'1. ganz oben'}),
      cardEl({...c,tapped:false}),
      el('div',{className:'pfeile'},
        knopf('◀',()=>tausche(i,i-1),{disabled:!i,title:'früher ziehen'}),
        knopf('⏫',()=>tausche(i,0),{disabled:!i,title:'ganz nach oben'}),
        knopf('▶',()=>tausche(i,i+1),{disabled:i===wahl.length-1,title:'später ziehen'})))));
  }
  zeichne();
  show(el('b',{textContent:'Reihenfolge festlegen'}),el('div',{className:'auftrag',textContent:'👉 Karte 1 ziehst du zuerst. Verschiebe mit ◀ ▶, ⏫ setzt ganz nach oben.'}),liste,
    el('div',{},knopf('Zurück zur Auswahl',()=>{close();zurueck(wahl)}),knopf('Reihenfolge bestätigen',()=>{close();fertig(wahl)},{className:'main',id:'ordnenok'})));
  ohneSchliessen();
}

WIRK.anwerber=function anwerben(vorher=[]){
  const q=window.quelleJetzt?.();
  const weiter=f=>window.mitQuelle?mitQuelle(q,f):f();
  suche('Goblins vorauswählen (sortiert wird danach)',goblinKarte,w=>weiter(()=>ordnen(w,folge=>{
    shuffle();for(const c of [...folge].reverse())move(c,'lib',true);
    say(`legt ${folge.length} Goblins oben auf die Bibliothek.`);changed();zeigen(folge);
  },alt=>weiter(()=>anwerben(alt)))),{max:99,alle:true,knopftext:'Weiter: Reihenfolge'});
  ohneSchliessen();
  // schon Gewähltes wieder anhaken; die Zahlen wären hier irreführend
  const karten=[...$('box').querySelectorAll('.pick .card')];
  for(const c of Array.isArray(vorher)?vorher:[])karten.find(e=>e.dataset.id===String(c.id))?.click();
  $('box').querySelector('.grid')?.classList.add('vorauswahl');
};

/* ---------- Gegner sehen die Auswahl und bestätigen ---------- */
let offen=null,takt=0,warteschlange=[],gesehen=new Set();
window.warteOffen=()=>!!offen;
const feld=el('div',{id:'offen'});document.body.append(feld);
const ruf=m=>send({t:'extra',von:S.pid,...m});
const meins=()=>offen&&offen.von===S.pid;
const fehlen=()=>offen.wer.filter(p=>!offen.ok.includes(p)&&da().some(x=>x.pid===p));

function zeigen(karten){
  const wer=da().map(p=>p.pid).filter(p=>p!==S.pid);
  if(!wer.length||!karten.length)return;
  offen={id:uid(),von:S.pid,name:S.name,wer,ok:[],karten:karten.map(c=>({id:c.id,deck:c.deck,k:c.k}))};
  offen.reihe=karten.map(c=>info(c).name);
  // alphabetisch, damit die Reihenfolge geheim bleibt
  offen.karten.sort((a,b)=>info(a).name.localeCompare(info(b).name));
  pruefen();takt=setInterval(pruefen,1500);
}
function pruefen(){
  if(!offen)return;
  if(!S||!S.code)return ende();
  if(meins()){
    if(!fehlen().length){ruf({a:'zu',id:offen.id});return ende()}
    const {reihe,...m}=offen;ruf({a:'offen',...m});
  }else if(!da().some(p=>p.pid===offen.von))return ende();
  malen();
}
function ende(){
  offen=null;clearInterval(takt);takt=0;malen();
  const w=warteschlange;warteschlange=[];
  setTimeout(()=>{for(const m of w)anfragen(m);if(S&&S.code)render()},0);
}
let stand='';
function malen(){
  if(!offen||window.BOT){feld.style.display='none';stand='';return}
  feld.style.display='flex';
  const neu=JSON.stringify([offen.id,offen.ok]);if(neu===stand)return;stand=neu;
  const fertig=meins()||offen.ok.includes(S.pid)||gesehen.has(offen.id);
  const gross=c=>{const g=el('div',{className:'gross',onclick:()=>g.remove()},bigCard(c),details(c)||'');feld.append(g)};
  feld.replaceChildren(
    el('h2',{textContent:meins()?'Deine Gegner sehen jetzt deine Auswahl':`${offen.name} legt ${offen.karten.length} Goblin(s) oben auf die Bibliothek`}),
    el('div',{className:'klein',textContent:meins()?'Die Reihenfolge sehen sie nicht.':'Die Reihenfolge bleibt geheim. Karte antippen zum Lesen.'}),
    el('div',{className:'karten'},...offen.karten.map(c=>{const e=cardEl({...c,tapped:false});e.onclick=()=>gross(c);return e})),
    ...(meins()&&offen.reihe?[el('div',{className:'klein',textContent:'Deine Reihenfolge: '+offen.reihe.map((n,i)=>`${i+1}. ${n}`).join(' · ')})]:[]),
    fertig?el('div',{className:'warte',textContent:'Warte auf '+(fehlen().map(spielerName).join(', ')||'die anderen')+' …'})
      :el('button',{id:'gesehenok',className:'main',textContent:'✔ Gesehen',onclick:()=>{gesehen.add(offen.id);ruf({a:'gesehen',id:offen.id});malen2()}}));
}
const malen2=()=>{stand='';malen()};

const altExtra=window.onExtra;
window.onExtra=m=>{
  if(!['offen','gesehen','zu'].includes(m.a))return altExtra(m);
  if(!S||!S.code||m.von===S.pid)return;
  const id=str(m.id,12);
  if(m.a==='offen'){
    const pids=l=>(Array.isArray(l)?l:[]).slice(0,8).map(p=>str(p,12));
    const wer=pids(m.wer);if(!wer.includes(S.pid))return;
    const ok=pids(m.ok);
    offen={id,von:str(m.von,12),name:str(m.name,20),wer,ok,karten:(Array.isArray(m.karten)?m.karten:[]).slice(0,60).map(cardIn)};
    if(!takt)takt=setInterval(pruefen,1500);
    // Roboter bestätigen sofort; verlorene Bestätigungen werden wiederholt
    if(!ok.includes(S.pid)&&(window.BOT||gesehen.has(id)))ruf({a:'gesehen',id});
    malen();
  }else if(m.a==='gesehen'){
    if(!offen||offen.id!==id)return;
    const p=str(m.von,12);if(!offen.ok.includes(p))offen.ok.push(p);
    meins()?pruefen():malen();
  }else if(offen&&offen.id===id)ende();
};
/* solange bestätigt wird, geht nichts an den Stapel (weitergeben, wirken, Zugende) */
const altAnfragen=anfragen;
anfragen=function(m){if(offen){warteschlange.push(m);return}altAnfragen(m)};

document.head.append(el('style',{textContent:`
.grid.vorauswahl .pick b{display:none}
.ordnen{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:8px 0;max-height:56vh;overflow:auto}
.ordnen .platz{display:flex;flex-direction:column;align-items:center;gap:4px;width:112px}
.ordnen .card{width:100px;height:140px;flex:none}
.ordnen .pfeile{display:flex;gap:3px}
.ordnen .pfeile button{padding:6px 9px;min-width:34px;margin:0}
@media (max-width:600px){.ordnen{gap:8px;max-height:52vh}.ordnen .platz{width:90px}.ordnen .card{width:86px;height:120px}
.ordnen .pfeile{gap:1px}.ordnen .pfeile button{padding:6px 0;min-width:29px;font-size:13px}}
#offen{display:none;position:fixed;inset:0;z-index:45;background:#000e;flex-direction:column;align-items:center;gap:10px;padding:max(16px,env(safe-area-inset-top)) 12px 24px;overflow:auto;text-align:center}
#offen h2{margin:0;font-size:20px}
#offen .karten{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
#offen .karten .card{width:110px;height:154px;flex:none}
#offen>button{font-size:18px;padding:12px 28px}
#offen .warte{font-weight:700;color:#e8b84b}
#offen .gross{position:fixed;inset:0;background:#000f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;overflow:auto;padding:16px}
#offen .gross .card{width:min(80vw,360px);height:auto;aspect-ratio:63/88;flex:none}`}));
})();
