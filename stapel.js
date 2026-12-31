'use strict';
/* Stapel und Priorität. Der Raum (Host) führt den Stapel, jedes Gerät führt nur die eigenen Karten aus. */
const tisch=()=>S.tisch||(S.tisch={stapel:[],prio:'',passt:0,aktiv:''});
const da=()=>players.filter(p=>p.online&&!p.name.startsWith('👀')&&!window.istRaus?.(p.pid));
const mehrere=()=>da().length>1;
const amZug=()=>!mehrere()||!tisch().aktiv||tisch().aktiv===S.pid;
const itemIn=x=>({gegen:x&&x.gegen?{id:str(x.gegen.id,12),von:str(x.gegen.von,12),card:x.gegen.card?cardIn(x.gegen.card):null}:null,id:str(x&&x.id,12),von:str(x&&x.von,12),name:str(x&&x.name,60),art:['zauber','faehigkeit','zugende'].includes(x&&x.art)?x.art:'faehigkeit',
  text:str(x&&x.text,500),ziel:str(x&&x.ziel,12),card:x&&x.card?cardIn(x.card):null});

/* ---------- Raum ---------- */
function nach(pid){
  const alle=players,i=alle.findIndex(p=>p.pid===pid);
  for(let n=1;n<=alle.length;n++){const p=alle[(i+n)%alle.length];if(p.online&&!p.name.startsWith('👀')&&!window.istRaus?.(p.pid))return p.pid}
  return S.pid;
}
function rundruf(m){send(m);stapelEmpfang(m)}
const verteilen=()=>{save();rundruf({t:'tisch',T:tisch()})};
function neutralisieren(id){
  const T=tisch(),i=T.stapel.findIndex(x=>x.id===id);if(i<0)return;
  const [it]=T.stapel.splice(i,1);rundruf({t:'neutralisiert',item:it});
}
function aufloesen(){
  const T=tisch(),it=T.stapel.pop();T.passt=0;if(!it)return;
  if(it.art==='zugende'){T.aktiv=nach(it.von);T.prio='';rundruf({t:'neuerzug',aktiv:T.aktiv});return}
  // Trickserei und Geschmolzener Einfluss wirken erst beim Besitzer des Ziels
  const z=it.ziel&&T.stapel.find(x=>x.id===it.ziel),besonders=z&&/Trickserei|Einfluss|Trickery|Influence/.test(it.name);
  rundruf({t:'verrechnet',item:besonders?{...it,gegen:{id:z.id,von:z.von,card:z.card}}:it});
  if(it.ziel&&!besonders)neutralisieren(it.ziel);
  T.prio=T.stapel.length?(players.some(p=>p.pid===T.aktiv&&p.online)?T.aktiv:nach(T.aktiv)):'';
}
function weiter(){const T=tisch();if(T.passt>=da().length)aufloesen();else T.prio=nach(T.prio)}
window.stapelHost=(m,pid)=>{
  const T=tisch();if(!T.aktiv||!players.some(p=>p.pid===T.aktiv))T.aktiv=da()[0]?.pid||S.pid;
  if(m.a==='wirken'){const it=itemIn(m.item);if(!it.id||T.stapel.length>60)return;it.von=pid;T.stapel.push(it);T.prio=pid;T.passt=0}
  else if(m.a==='passen'){if(T.prio!==pid||T.stapel.at(-1)?.id!==str(m.top,12))return;T.passt++;weiter()}
  else if(m.a==='entfernen'){const it=T.stapel.find(x=>x.id===str(m.id,12));if(!it||it.von!==pid)return;neutralisieren(it.id);T.passt=0;T.prio=T.stapel.length?T.aktiv:''}
  else if(m.a==='zugende'){if(T.aktiv!==pid||T.stapel.length)return;T.stapel.push(itemIn({id:uid(),von:pid,name:'Zugende',art:'zugende'}));T.prio=pid;T.passt=0}
  else if(m.a==='neutralisieren')neutralisieren(str(m.id,12));
  else return;
  verteilen();
};
window.tischAn=conn=>{const T=tisch();if(!T.aktiv)T.aktiv=da()[0]?.pid||S.pid;tx(conn,{t:'tisch',T,neu:true});rundruf({t:'tisch',T})};
// wer nicht da ist, passt
setInterval(()=>{if(!S||!S.isHost||!S.code)return;const T=tisch();if(T.stapel.length&&!da().some(p=>p.pid===T.prio)){weiter();verteilen()}},1500);

/* ---------- Jedes Gerät ---------- */
function anfragen(m){if(S.isHost)stapelHost(m,S.pid);else tx(host,{t:'stapel',...m})}
window.stapelEmpfang=m=>{
  if(!S)return;
  if(m.t==='tisch'){
    const T=m.T||{};
    if(!S.isHost)S.tisch={stapel:list(T.stapel,itemIn,60),prio:str(T.prio,12),passt:num(T.passt,0,99),aktiv:str(T.aktiv,12)};
    if(m.neu)aufraeumenStapel();
    save();render();pruefePrio();
  }
  if(m.t==='verrechnet')ausfuehren(itemIn(m.item));
  if(m.t==='neutralisiert'){
    const it=itemIn(m.item);
    if(it.von===S.pid){
      const c=(Z().stapel||[]).find(x=>x.id===it.card?.id);
      if(c){move(c,c.cmd&&confirm(`${karteName(c)} wurde neutralisiert. Zurück in die Kommandozone? (Abbrechen = Friedhof)`)?'cz':'grave');say(`: ${it.name} wird neutralisiert.`);changed()}
      delete (S.wirkungen||{})[it.id];
    }
  }
  if(m.t==='neuerzug'){
    S.tisch.aktiv=str(m.aktiv,12);meine().forEach(c=>delete c.kurz);S.pool={};
    if(S.tisch.aktiv===S.pid){S.kampfbeginn=false;say('ist am Zug.')}
    window.neuerZug?.(S.tisch.aktiv===S.pid);
    changed();
  }
};
function ausfuehren(it){
  if(it.von!==S.pid){if(it.art==='zauber'&&it.card)note(`${spielerName(it.von)}: ${it.name} wird verrechnet.`);return}
  if(it.art==='zauber'){
    const c=(Z().stapel||[]).find(x=>x.id===it.card?.id);if(!c)return;
    const zauber=data(c)&&/Instant|Sorcery/.test(typeOf(c));
    say(`: ${it.name} wird verrechnet.`);
    if(zauber)window.zauberWirkt?.(c,it);
    landen(c,zauber);
    if(it.gegen)window.gegenzauber?.(c,it.gegen);
  }else{
    const w=(S.wirkungen||{})[it.id];delete (S.wirkungen||{})[it.id];
    if(w)wirkung(w);
    say(`: ${it.name} wird verrechnet.${w?'':' Wirkung bitte selbst ausführen.'}`);
  }
  // Zurücknehmen darf keine Karte wieder auf den Stapel legen
  undo=undo.filter(j=>!(JSON.parse(j)[0].stapel||[]).length);
  changed();
}

function landen(c,zauber){
  const exil=c.exil;delete c.exil;
  if(!zauber){if(c.wohin){c.x=c.wohin.x;c.y=c.wohin.y}else delete c.x}
  delete c.wohin;move(c,zauber?(exil?'exile':'grave'):'field');
}
/* Nach dem Wiederverbinden: was nicht mehr auf dem Stapel liegt, ist inzwischen verrechnet */
function aufraeumenStapel(){
  const weg=(Z().stapel||[]).filter(c=>!tisch().stapel.some(x=>x.card?.id===c.id));
  for(const c of weg)landen(c,data(c)&&/Instant|Sorcery/.test(typeOf(c)));
  if(weg.length)changed();
}

/* Kann ich gerade reagieren? */
function reicht(cost){
  const frei=sources().sort((a,b)=>a.colors.length-b.colors.length);
  for(const p of cost.pips){const i=frei.findIndex(u=>u.colors.some(x=>p.includes(x)));if(i<0)return false;frei.splice(i,1)}
  return frei.length>=cost.generic;
}
const spontan=c=>/Instant/.test(typeOf(c))||(data(c)?.keywords||[]).includes('Flash');
const kannAntworten=()=>Z().hand.some(c=>data(c)&&spontan(c)&&reicht(costOf(c,'hand')))||
  meine().some(c=>!c.down&&faehigkeiten(c).some(f=>!(f.tappt&&c.tapped)&&reicht(alsKosten(f.kosten))));
let passTimer=0;
/* „Alle meine verrechnen“: passt selbst weiter, solange oben nur Eigenes liegt. Die Mitspieler können wie immer reagieren. */
let alleMeine=false;
const gefragt=()=>$('modal').style.display==='flex'||!!$('abwurf');
function pruefePrio(){
  clearTimeout(passTimer);
  const T=tisch(),top=T.stapel.at(-1);
  if(!top||top.von!==S.pid)alleMeine=false;
  if(!top||T.prio!==S.pid)return;
  if(alleMeine){ // erst weiter, wenn eine Wahl (Fenster) erledigt ist
    const lauf=()=>{if(!alleMeine)return;if(gefragt())return void(passTimer=setTimeout(lauf,400));if(tisch().stapel.at(-1)?.id===top.id&&tisch().prio===S.pid)passen(top.id)};
    passTimer=setTimeout(lauf,350);return;
  }
  if(S.auto===false||S.halten)return;
  if(top.von!==S.pid&&kannAntworten())return;
  passTimer=setTimeout(()=>passen(top.id),!mehrere()?0:top.von===S.pid?300:900);
}
function passen(id){anfragen({a:'passen',top:id})}

/* ---------- Anzeige ---------- */
window.stapelZeigen=()=>{
  const T=tisch(),box=$('stapel'),wer=pid=>pid===S.pid?'du':spielerName(pid);
  $('halten').classList.toggle('main',!!S.halten);
  $('auto').textContent='Auto-Passen: '+(S.auto===false?'aus':'an');
  $('ende').disabled=!amZug();
  $('zug').textContent=mehrere()&&T.aktiv?(T.aktiv===S.pid?'▶ Du bist am Zug':'▶ '+spielerName(T.aktiv)+' ist am Zug'):'';
  box.style.display=T.stapel.length?'flex':'none';
  if(!T.stapel.length)return box.replaceChildren();
  const top=T.stapel.at(-1),ich=T.prio===S.pid;
  box.replaceChildren(el('b',{textContent:'Stapel (oben wird zuerst verrechnet)'}),
    ...[...T.stapel].reverse().map((it,i)=>{
      const e=el('div',{className:'eintrag'+(i?'':' oben')});
      if(it.card){const b=cardEl({...it.card,tapped:false});b.querySelector('.badge')?.remove();b.onclick=()=>show(el('div',{className:'menu'},bigCard(it.card),details(it.card)));e.append(b)}
      const t=el('div',{},el('b',{textContent:it.name}),el('br'),el('small',{textContent:(it.art==='faehigkeit'?'Fähigkeit · ':'')+'von '+wer(it.von)+(it.ziel?' · Ziel: '+(T.stapel.find(x=>x.id===it.ziel)?.name||'weg'):'')}));
      if(it.text)t.append(el('div',{className:'klein',textContent:it.art==='faehigkeit'?(window.deZeile?.(it.card,it.text)??it.text):it.text}));
      if(it.von===S.pid&&it.art!=='zugende')t.append(knopf('Entfernen',()=>anfragen({a:'entfernen',id:it.id})));
      e.append(t);return e}),
    ich?knopf(top.art==='zugende'&&top.von!==S.pid?'Passen (Zug endet)':'Passen',()=>{alleMeine=false;S.halten=false;passen(top.id);render()},{className:'main',id:'passen'})
       :el('i',{textContent:spielerName(T.prio)+' überlegt …'}));
  const meineOben=[...T.stapel].reverse().findIndex(x=>x.von!==S.pid||x.art==='zugende'),anzahl=meineOben<0?T.stapel.length:meineOben;
  if(alleMeine)box.append(knopf('Anhalten',()=>{alleMeine=false;clearTimeout(passTimer);stapelZeigen()},{id:'alle'}));
  else if(ich&&anzahl>1)box.append(knopf(`Alle meine verrechnen (${anzahl})`,()=>{alleMeine=true;S.halten=false;pruefePrio();stapelZeigen()},{id:'alle'}));
};
$('halten').onclick=()=>{S.halten=!S.halten;save();render();if(!S.halten)pruefePrio()};
$('auto').onclick=()=>{S.auto=S.auto===false;save();render();pruefePrio()};
$('ende').onclick=()=>{
  if(!amZug())return;
  if(tisch().stapel.length)return show(el('div',{textContent:'Erst den Stapel verrechnen.'}));
  if(window.endSegment?.()||window.handGrenze?.())return;
  anfragen({a:'zugende'});
};

/* ---------- Ausspielen und Fähigkeiten ---------- */
function nurWennErlaubt(c,sofort,weiter){
  if(sofort||(amZug()&&!tisch().stapel.length))return weiter();
  show(el('b',{textContent:`${karteName(c)} geht gerade nicht`}),
    el('div',{textContent:amZug()?'Erst muss der Stapel leer sein.':'Das geht nur in deinem eigenen Zug.'}),
    knopf('Trotzdem',()=>{close();weiter()}));
}
function stapeln(item,wirk){
  if(wirk)(S.wirkungen||={})[item.id]=wirk;
  S.halten=false;anfragen({a:'wirken',item});
}
/* Zauber geht auf den Stapel; „Neutralisiere …“ fragt nach dem Ziel */
function zaubern(c,weiter){
  const fremde=tisch().stapel.filter(x=>x.art!=='zugende'&&x.von!==S.pid);
  if(!/Counter target/.test(texte(c))||!fremde.length)return weiter('');
  show(el('b',{textContent:'Was soll neutralisiert werden?'}),...[...fremde].reverse().map(x=>knopf(`${x.name} (${spielerName(x.von)})`,()=>{close();weiter(x.id)})));
}
/* „Kosten: Wirkung“, ohne Mana-Fähigkeiten */
function faehigkeiten(c){
  if(c.down)return[];
  const out=[];
  for(const z of texte(c).split('\n')){
    const eq=z.match(/^(?:Equip|Reconfigure) ((?:\{[^}]+\})+)/);
    if(eq){out.push({kosten:eq[1],text:z,anlegen:true,tappt:false});continue}
    const m=z.match(/^((?:\{[^}]+\}|Sacrifice |Tap |Discard |Pay )[^:"]*): (.+)$/);
    if(!m||/^Add /.test(m[2]))continue;
    out.push({kosten:(m[1].match(/\{(?!T\})[^}]+\}/g)||[]).join(''),tappt:m[1].includes('{T}'),sonst:m[1].replace(/\{[^}]+\}|,/g,'').trim(),text:z,wirkt:m[2]});
  }
  return out;
}
function wirkung(w){
  if(window.WIRK?.[w.typ])return window.WIRK[w.typ](w);
  if(w.typ==='bonus')for(const q of meine().filter(istKreatur))if(w.alle||grundwerte(q).typen.includes('Goblin')){
    q.kurz||={p:0,t:0,kw:[]};q.kurz.p+=w.p;q.kurz.t+=w.t;if(w.eile)q.kurz.kw.push('Haste')}
  if(w.typ==='goblins')goblins(meine().filter(q=>grundwerte(q).typen.includes('Goblin')).length);
  if(w.typ==='anlegen'){const c=meine().find(x=>x.id===w.quelle),z=meine().find(x=>x.id===w.ziel);if(c&&z){c.an=z.id;c.tapped=false}}
}
function aktivieren(c,f){
  const item={id:uid(),art:'faehigkeit',name:karteName(c),text:f.text,card:{id:c.id,deck:c.deck,k:c.k,seite:c.seite||0}};
  const los=wirk=>bezahlen(alsKosten(f.kosten),()=>{if(f.tappt){c.tapped=true;c.float=false}stapeln(item,wirk);say(`aktiviert ${item.name}.`)});
  const start=()=>window.faehigkeit(c,f,los);
  if(f.tappt&&(c.tapped||(c.neu&&istKreatur(c)&&!werte(c,S.pid).kw.has('Haste'))))
    return show(el('b',{textContent:c.tapped?'Schon getappt':'Neu im Spiel, noch ohne Eile'}),knopf('Trotzdem',()=>{close();start()}));
  start();
}
