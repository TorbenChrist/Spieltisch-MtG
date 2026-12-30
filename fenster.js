/* Auswahlfenster zeigen, welche Karte sie auslöst: Bild, was zu tun ist und warum (Kartentext). */
(()=>{
let quelle=null; // Karte, deren Zauber, Fähigkeit oder Effekt gerade läuft
const kurz=c=>c&&c.k&&c.deck?{id:c.id,deck:c.deck,k:c.k,seite:c.seite||0}:null;
window.quelleJetzt=()=>quelle;
window.mitQuelle=(c,f)=>{const vorher=quelle;quelle=kurz(c)||vorher;try{return f()}finally{quelle=vorher}};

const altShow=show;
show=function(...kids){
  altShow(...kids);
  const box=$('box'),q=quelle;box.classList.remove('mitquelle');
  if(!q||box.querySelector('.card.big')||!data(q))return;
  // Klicks im Fenster gehören weiter zu dieser Karte, auch in Folgefenstern
  for(const e of box.querySelectorAll('*'))if(e.onclick){const f=e.onclick;e.onclick=function(ev){return mitQuelle(q,()=>f.call(this,ev))}}
  const inhalt=el('div',{className:'quellinhalt'},...box.childNodes);
  const bild=bigCard(q),text=details(q);
  if(text)text.querySelector?.('details')?.remove();
  box.append(el('div',{className:'quellfeld'},el('div',{className:'klein',textContent:'Ausgelöst durch'}),el('b',{textContent:info(q).name}),bild,
    el('div',{className:'quelltext'},text||'')),inhalt);
  box.classList.add('mitquelle');
};
/* wie viele Karten darf oder muss ich wählen */
const altWaehle=waehle;
waehle=function(titel,karten,fertig,opt={}){
  altWaehle(titel,karten,fertig,opt);
  if(!karten.length)return;
  const max=opt.max??1,min=opt.min??1,k=n=>n===1?'1 Karte':n+' Karten';
  const text=min===0?(max>=karten.length&&max>1?'Du darfst beliebig viele wählen (auch keine).':`Du darfst bis zu ${k(max)} wählen (auch keine).`)
    :min===max?`Du musst genau ${k(max)} wählen.`:`Wähle mindestens ${min} und höchstens ${k(max)}.`;
  $('box').querySelector('.grid')?.before(el('div',{className:'auftrag',textContent:'👉 '+text}));
};
const altSuche=suche;
suche=function(titel,filter,fertig,opt){altSuche(/Bibliothek/.test(titel)?titel:titel+' (aus deiner Bibliothek)',filter,fertig,opt)};

/* Hier beginnt jeweils die Wirkung einer Karte */
const altAusfuehren=ausfuehren;
ausfuehren=function(it){return mitQuelle(it.card,()=>altAusfuehren(it))};
const altErlaubt=nurWennErlaubt;
nurWennErlaubt=function(c,sofort,weiter){return mitQuelle(c,()=>altErlaubt(c,sofort,()=>mitQuelle(c,weiter)))};
const altAktivieren=aktivieren;
aktivieren=function(c,f){return mitQuelle(c,()=>altAktivieren(c,f))};
const altPlay=play;
play=function(c,zone,spot){return mitQuelle(c,()=>altPlay(c,zone,spot))};
const altKam=kamIns;
kamIns=function(c){return mitQuelle(c,()=>altKam(c))};
/* Lupe: in jedem Fenster wird die Karte unter Maus oder Finger groß zum Lesen */
const lupe=el('div',{id:'lupe'});document.body.append(lupe);
const lupeWeg=()=>lupe.style.display='none';
function vergroessern(ev){
  const k=ev.target.closest?.('.card');
  if(!k||!k.style.backgroundImage){if(ev.type==='click')lupeWeg();return}
  // am Handy ist die Karte im Menü schon groß, die Lupe würde nur die Knöpfe verdecken
  if(k.closest('.menu')&&matchMedia('(max-width:600px),(max-height:500px)').matches)return;
  lupe.style.backgroundImage=k.style.backgroundImage;
  // auf die Seite, auf der die angezeigte Karte nicht liegt
  const r=k.getBoundingClientRect(),rechts=r.left+r.width/2<innerWidth/2;
  lupe.style.left=rechts?'auto':'10px';lupe.style.right=rechts?'10px':'auto';lupe.style.display='block';
}
$('box').addEventListener('pointerover',vergroessern);
$('box').addEventListener('click',vergroessern,true);
$('box').addEventListener('pointerleave',ev=>{if(ev.pointerType==='mouse')lupeWeg()});
const altClose=close;
close=function(){lupeWeg();altClose()};
// auch neue Fenster ohne Schließen beginnen ohne Lupe
new MutationObserver(lupeWeg).observe($('box'),{childList:true});
if(typeof kamIns3==='function'){const alt=kamIns3;kamIns3=function(c){return mitQuelle(c,()=>alt(c))}}
})();
