/* Schleife: eine Combo einmal vormachen und beliebig oft wiederholen */
(()=>{
let auf=false,laeuft=null,schritte=[],text='',spielt=false;
const stapelLeer=()=>!tisch().stapel.length;
const schluessel=c=>({id:c.id,name:data(c)?.name||info(c).name,stein:!!c.token,getappt:!!c.tapped});
const karteZu=id=>[...Object.values(Z()).filter(Array.isArray).flat(),...Object.values(others).flatMap(s=>[...(s.field||[]),...(s.grave||[]),...(s.exile||[]),...(s.cz||[])])].find(c=>c&&c.id===id);
const merken=s=>{if(!auf||spielt)return;schritte.push({...s,leer:stapelLeer()});zeigen()};

/* ---------- aufnehmen ---------- */
let tippt=false;
const altDrag=drag;
drag=function(e,c,from){
  altDrag(e,c,from);
  const unten=e.onpointerdown;
  e.onpointerdown=ev=>{
    unten(ev);const hoch=e.onpointerup;if(!hoch)return;
    const x=ev.clientX,y=ev.clientY,s={t:'tipp',zone:from,...schluessel(c)};
    e.onpointerup=m=>{
      const still=Math.hypot(m.clientX-x,m.clientY-y)<9;
      if(still){merken(s);tippt=true;try{hoch(m)}finally{tippt=false}}
      else{if(auf)note('Ziehen mit der Maus wird nicht mit aufgenommen.');hoch(m)}
    };
  };
};
const altMenu=menu;
menu=function(c,zone,after){
  // Menü per Rechtsklick oder langem Halten; das Antippen ist schon als Schritt gemerkt
  if(!tippt&&auf&&!spielt&&(zone==='field'||zone==='hand')&&$('modal').style.display!=='flex')merken({t:'menue',zone,...schluessel(c)});
  return altMenu(c,zone,after);
};
const BEREICH='#box,#stack,#zahlfeld,#bar,#myhead,#mine .rail';
const NIE=['ende','reset','leave','undo','schleifeknopf','auto','autotapp','halten','mehr','gegnerklapp','wuerfel','reden','verlauf','ton'];
const gruppe=e=>{let p=e.closest('.grid');while(p&&(p=p.previousElementSibling))if(p.tagName==='B')return p.textContent;return''};
document.addEventListener('click',ev=>{
  if(!auf||spielt||ev.target.closest('#schleife'))return;
  if(!ev.target.closest(BEREICH))return;
  const karte=ev.target.closest('#box .card');
  if(karte&&karte.onclick){const c=karteZu(karte.dataset.id);if(c)merken({t:'wahl',gruppe:gruppe(karte),...schluessel(c)});return}
  const k=ev.target.closest('button');
  if(k&&!NIE.includes(k.id)&&!k.closest('.menue2'))merken({t:'knopf',wo:k.closest('#box,#stack,#zahlfeld,#bar,#myhead,.rail')?.id||'',kid:k.id,wort:k.textContent});
},true);

/* ---------- wiederholen ---------- */
const sichtbar=e=>e&&e.getClientRects().length>0;
/* dieselbe Karte, sonst eine gleichnamige im selben Zustand */
const passt=(s,c)=>c&&(data(c)?.name||info(c).name)===s.name&&!!c.token===s.stein;
function finden(s){
  if(s.t==='knopf'){
    const alle=[...document.querySelectorAll('#box button,#stack button,#zahlfeld button,#bar button,#myhead button,#mine .rail button')].filter(k=>sichtbar(k)||k.closest('#bar'));
    const im=alle.filter(k=>!s.wo||k.closest('#'+s.wo));
    const fest=s.kid&&s.wo!=='box'?im.find(k=>k.id===s.kid):null;
    return fest||im.find(k=>k.textContent===s.wort)||(s.kid?im.find(k=>k.id===s.kid):null);
  }
  if(s.t==='wahl'){
    const k=[...document.querySelectorAll('#box .card')].filter(e=>sichtbar(e)&&e.onclick&&gruppe(e)===s.gruppe).map(e=>({e,c:karteZu(e.dataset.id)})).filter(x=>passt(s,x.c));
    return (k.find(x=>x.c.id===s.id)||k.find(x=>!x.e.classList.contains('gewaehlt')))?.e;
  }
  if($('modal').style.display==='flex')return null;
  const k=Z()[s.zone].filter(c=>passt(s,c)&&!!c.tapped===s.getappt);
  const c=k.find(c=>c.id===s.id)||k.at(-1);if(!c)return null;
  const e=document.querySelector(`${s.zone==='hand'?'#hand':'#myboard'} .card[data-id="${CSS.escape(c.id)}"]`);
  return e&&{e,c};
}
function ausfuehrenSchritt(s,ziel){
  if(s.t==='knopf'||s.t==='wahl')return ziel.click();
  if(s.t==='menue')return menu(ziel.c,s.zone);
  const r=ziel.e.getBoundingClientRect(),o={button:0,bubbles:true,pointerId:1,clientX:r.x+r.width/2,clientY:r.y+r.height/2};
  ziel.e.dispatchEvent(new PointerEvent('pointerdown',o));ziel.e.onpointerup?.(new PointerEvent('pointerup',o));
}
const warte=ms=>new Promise(r=>setTimeout(r,ms));
const benennen=s=>s.t==='knopf'?`Knopf „${s.wort}“`:`Karte „${s.name}“`;
async function start(mal){
  const lauf=laeuft={halt:''};let fertig=0;
  const altNote=note;note=t=>{altNote(t);if(/nichts Passendes|Nicht genug/i.test(t))lauf.halt=t};
  try{
    aussen:for(let i=0;i<mal;i++){
      text=`Durchlauf ${i+1}${mal<200?' von '+mal:''} …`;zeigen();
      for(const s of schritte){
        let ziel=null;
        for(let zeit=0;;){
          if(lauf.halt)break aussen;
          const T=tisch();
          if(T.stapel.some(x=>x.von!==S.pid&&x.art!=='zugende')){lauf.halt='Ein Mitspieler antwortet. Verrechne erst und starte dann neu.';break aussen}
          if(!s.leer||stapelLeer())ziel=finden(s);
          if(ziel)break;
          await warte(120);
          // solange andere überlegen, läuft die Zeit nicht
          if(!T.stapel.length||T.prio===S.pid)zeit+=120;
          if(zeit>5000){
            const meldung=$('modal').style.display==='flex'?$('box').firstElementChild?.textContent.slice(0,120):'';
            lauf.halt=`${benennen(s)} geht gerade nicht.${meldung?' Meldung: '+meldung:''}`;break aussen}
        }
        if(ziel.disabled){lauf.halt=`${benennen(s)} ist gerade gesperrt.`;break aussen}
        spielt=true;try{ausfuehrenSchritt(s,ziel)}finally{spielt=false}
        await warte(220);
      }
      fertig++;
    }
  }catch(e){lauf.halt='Fehler: '+e.message}
  note=altNote;laeuft=null;
  text=`${fertig}× durchgespielt. ${lauf.halt}`;say(`hat eine Schleife ${fertig}× durchgespielt.`);zeigen();
}

/* ---------- Bedienfeld ---------- */
const feld=el('div',{id:'schleife'});feld.style.cssText='display:none;position:fixed;right:10px;top:60px;z-index:30;background:#1d2430;color:#fff;border:2px solid #d9a521;border-radius:12px;padding:10px;width:250px;box-shadow:0 4px 18px #0008;font-size:14px';
document.body.append(feld);
let offen=false,anzahl=5;
function zeigen(){
  feld.style.display=offen?'block':'none';if(!offen)return;
  const b=(t,f)=>el('button',{textContent:t,onclick:f,style:'margin:4px 4px 0 0'});
  const teile=[el('b',{textContent:'🔁 Schleife'})],zeile=t=>el('div',{textContent:t,style:'margin-top:4px'});
  if(laeuft)teile.push(zeile(text),b('⏹ Abbrechen',()=>{if(laeuft)laeuft.halt='Abgebrochen.'}));
  else if(auf)teile.push(zeile(`● Aufnahme läuft: ${schritte.length} Schritte. Spiel die Combo jetzt einmal durch.`),b('⏹ Stopp',()=>{auf=false;text='';zeigen()}));
  else{
    if(schritte.length){
      const n=el('input',{type:'number',min:1,max:199,value:anzahl,onchange:()=>{anzahl=Math.max(1,Math.min(199,+n.value||1))}});n.style.width='60px';
      teile.push(zeile(`Aufgenommen: ${schritte.length} Schritte`),el('div',{},n,' ',b('▶ Wiederholen',()=>{anzahl=Math.max(1,Math.min(199,+n.value||1));start(anzahl)})),b('▶▶ Bis es nicht mehr geht',()=>start(200)));
    }else teile.push(zeile('Nimm deine Combo einmal auf, dann kannst du sie wiederholen.'));
    if(text)teile.push(zeile(text));
    teile.push(el('div',{},b('⏺ Aufnehmen',()=>{close();schritte=[];text='';auf=true;zeigen()}),b('✕',()=>{offen=false;zeigen()})));
  }
  feld.replaceChildren(...teile);
}
const k=el('button',{id:'schleifeknopf',textContent:'🔁 Schleife',onclick:()=>{offen=!offen||auf||!!laeuft;zeigen()}});
$('undo').before(k);
window.schleife={schritte:()=>schritte};
})();
