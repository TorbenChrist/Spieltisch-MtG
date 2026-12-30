/* Große Ansicht: die aktuelle Stärke liegt an der Stelle der aufgedruckten, Marken klein darüber. */
(()=>{
document.head.append(el('style',{textContent:`.pt,.ptmarke{position:absolute;pointer-events:none;z-index:6;display:block}
.pt{right:2.5%;bottom:3.5%;width:32%}.ptmarke{right:2.5%;bottom:16%;width:36%}
.card.big.mitstand>.badge,.card.big.mitstand>.zaehler{display:none}
#pstand{position:fixed;z-index:9;display:none;pointer-events:none}
@media (max-width:600px),(max-height:500px){#pstand{display:none!important}}`}));
const schild=(cls,text,farbe,b=60)=>{
  const s=el('span',{className:cls});
  s.innerHTML=`<svg viewBox="0 0 ${b} 30" width="100%" style="display:block"><rect x="1" y="1" width="${b-2}" height="28" rx="12" fill="#141416" stroke="#fff" stroke-opacity=".75"/><text x="${b/2}" y="${b>60?20.5:23}" text-anchor="middle" font-family="-apple-system,system-ui,sans-serif" font-weight="800" font-size="${b>60?15:23}" fill="${farbe}">${text}</text></svg>`;
  return s;
};
function zeichen(id){
  if(!S||!id)return[];
  for(const {pid,f} of felder()){
    const c=f.find(x=>x.id===id);if(!c)continue;
    if(c.down&&pid!==S.pid)return[];
    const l=[],m=c.marken||0;
    if(istKreatur(c)){
      const g=werte(c,pid),o=grundwerte(c);
      l.push(schild('pt',`${+g.p}/${+g.t}`,g.p>o.p||g.t>o.t?'#30d158':g.p<o.p||g.t<o.t?'#ff6961':'#fff'));
      if(m)l.push(schild('ptmarke',`${m>0?'+1/+1':'−1/−1'} ×${Math.abs(+m)}`,m>0?'#30d158':'#ff6961',76));
    }else if(m)l.push(schild('pt',`×${+m}`,'#ffd60a'));
    if(c.sporen&&!m)l.push(schild('ptmarke',`Sporen ×${+c.sporen}`,'#c9a7ff',90));
    return l;
  }
  return[];
}
const altGross=bigCard;
bigCard=function(c){const e=altGross(c),l=zeichen(c.id),auf=e.querySelector(':scope>.badge');
  // auch außerhalb des Feldes (Hand, Friedhof …) deckt die große Zahl die aufgedruckte ab
  if(!l.length&&auf)l.push(schild('pt',auf.textContent,'#fff'));
  if(l.length){e.style.position='relative';e.classList.add('mitstand');e.append(...l)}return e};
/* Lupe über Karten in Fenstern */
const lupe=$('lupe'),fuellen=ev=>{const k=ev.target.closest?.('.card');if(k)lupe.replaceChildren(...zeichen(k.dataset.id))};
$('box').addEventListener('pointerover',fuellen);$('box').addEventListener('click',fuellen,true);
/* Maus über einer Karte auf dem Feld */
const kasten=el('div',{id:'pstand'});document.body.append(kasten);
const bild=$('preview'),weg=()=>{if(bild.style.display!=='block')kasten.style.display='none'};
new MutationObserver(weg).observe(bild,{attributes:true,attributeFilter:['style']});
const altKarte=cardEl;
cardEl=function(c){
  const e=altKarte(c);
  e.addEventListener('pointerenter',ev=>{
    kasten.style.display='none';
    if(ev.pointerType!=='mouse'||bild.style.display!=='block')return;
    const l=zeichen(c.id);if(!l.length)return;
    kasten.replaceChildren(...l);
    const setzen=()=>{if(bild.style.display!=='block')return;const r=bild.getBoundingClientRect();
      Object.assign(kasten.style,{display:'block',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})};
    bild.complete&&bild.naturalWidth?setzen():bild.addEventListener('load',setzen,{once:true});
  });
  return e;
};
})();
