/* Anzeige in der Mitte: wer am Zug ist und in welcher Phase. Der Raum (Host) merkt sich die Phase. */
(()=>{
const FOLGE=['Enttappen','Versorgung','Ziehen','Hauptphase 1','Kampf','Hauptphase 2','Ende'];
const STELLE={neu:1,ziehen:2,haupt1:3,blocker:4,haupt2:5,ende:6};
const balken=el('div',{id:'phase'});$('opps').after(balken);
const ichBinDran=()=>{const T=tisch();return !T.aktiv||T.aktiv===S.pid};
const melden=p=>anfragen({a:'phase',p});

/* ---------- Raum ---------- */
const altHost=window.stapelHost;
window.stapelHost=(m,pid)=>{
  const T=tisch();
  if(m.a==='phase'){
    if((!T.aktiv||pid===T.aktiv)&&m.p in STELLE&&T.phase!==m.p){T.phase=m.p;verteilen()}
    return;
  }
  if(m.a==='zugende'&&T.aktiv===pid&&!T.stapel.length)T.phase='ende';
  altHost(m,pid);
  // Zugende zurückgenommen oder neutralisiert: wir sind wieder in der zweiten Hauptphase
  if((m.a==='entfernen'||m.a==='neutralisieren')&&T.phase==='ende'&&!T.stapel.some(x=>x.art==='zugende')){T.phase='haupt2';verteilen()}
};
const altAufloesen=aufloesen;
aufloesen=function(){
  const T=tisch(),oben=T.stapel.at(-1);
  if(oben?.art==='zugende'){T.phase='neu';T.zug=(T.zug||1)+1}
  altAufloesen();
  // Versorgungssegment abgearbeitet
  if(oben&&oben.art!=='zugende'&&T.phase==='neu'&&!T.stapel.length)T.phase='haupt1';
};

/* ---------- Jedes Gerät ---------- */
const altEmpfang=window.stapelEmpfang;
window.stapelEmpfang=m=>{
  altEmpfang(m);
  if(!S)return;
  if(m.t==='tisch'&&!S.isHost){const T=m.T||{};S.tisch.phase=str(T.phase,10);S.tisch.zug=num(T.zug,1,9999);zeigen()}
  // neuer Zug ohne Auslöser: nach kurzem Moment beginnt die Hauptphase
  if(m.t==='neuerzug'&&str(m.aktiv,12)===S.pid)setTimeout(()=>{if(S.code&&!S.zieht&&tisch().phase==='neu'&&!tisch().stapel.length&&ichBinDran())melden('haupt1')},900);
};
/* Zug beenden, ohne gezogen zu haben: das Ziehen ist Pflicht und wird nachgeholt */
$('ende').addEventListener('click',()=>{if(S&&S.zieht&&ichBinDran()){const c=ziehSegment();if(c){(S.gezogen||=[]).push(c.id);say('zieht eine Karte.')}changed()}},true);
/* Endsegment mit Auslösern */
const altEnd=window.endSegment;
window.endSegment=(...a)=>{const r=altEnd?.(...a);if(r)melden('ende');return r};

let geplant=false;
function abgleichen(){
  geplant=false;if(!S||!S.code||!ichBinDran())return;
  const p=tisch().phase;
  // Auto-Passen wieder eingeschaltet: das offene Enttappen und Ziehen nachholen
  if(S.zieht&&S.auto!==false){Z().field.forEach(c=>{if(!c.lock)c.tapped=c.float=false});const c=ziehSegment();if(c)(S.gezogen||=[]).push(c.id);changed();return}
  if(S.zieht&&p!=='ziehen'&&!tisch().stapel.length)return melden('ziehen');
  if(!S.zieht&&p==='ziehen')return melden('haupt1');
  if(S.angriff&&p!=='blocker')melden('blocker');
  else if(!S.angriff&&p==='blocker')melden('haupt2');
}
function zeigen(){
  if(!S||!S.code){balken.replaceChildren();return}
  const T=tisch(),jetzt=STELLE[T.phase]??3,ich=ichBinDran();
  balken.classList.toggle('ich',ich);
  balken.replaceChildren(
    el('b',{className:'wer',textContent:`${ich?'Du bist':spielerName(T.aktiv)+' ist'} am Zug · Zug ${T.zug||1}`}),
    ...FOLGE.map((n,i)=>el('span',{className:i===jetzt?'jetzt':'',textContent:i===4&&T.phase==='blocker'?'⚔ Kampf: Blocker':n})));
}
const altRender=render;
render=function(){
  altRender();zeigen();
  if(S&&S.code){const d=$('draw');d.disabled=!(S.zieht&&ichBinDran());d.title=S.auto===false?'Einmal im eigenen Zug':'Wird mit Auto-Passen von selbst gezogen'}
  if(!geplant){geplant=true;setTimeout(abgleichen,0)}
};
})();
