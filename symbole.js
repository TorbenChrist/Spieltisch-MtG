/* Kleine Zeichen für die Standardfähigkeiten, links auf jeder Kreatur (eigene, einfache Formen) */
(()=>{
const S_=d=>`<path d="${d}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,F=d=>`<path d="${d}" fill="#fff"/>`;
const Z_={
  'Flying':['#2f7fd6',F('M2 15C6 6 14 4 22 4c-2 3-4 4-7 4 2 1 3 1 5 1-2 3-5 4-8 4 1 1 2 1 4 1-3 4-8 5-14 1z')],
  'Trample':['#2e7d32',F('M12 9.500c3.600 0 6.200 3 6.200 5.600 0 2-1.700 2.700-3.200 2.300-1.100-.3-1.900-.6-3-.6s-1.900.3-3 .6c-1.500.4-3.200-.3-3.200-2.300 0-2.600 2.600-5.600 6.200-5.600z')
    +'<g fill="#fff"><ellipse cx="4.6" cy="9.6" rx="2.1" ry="2.8" transform="rotate(-28 4.6 9.6)"/><ellipse cx="9" cy="5" rx="2.2" ry="3" transform="rotate(-8 9 5)"/><ellipse cx="15" cy="5" rx="2.2" ry="3" transform="rotate(8 15 5)"/><ellipse cx="19.4" cy="9.6" rx="2.1" ry="2.8" transform="rotate(28 19.4 9.6)"/></g>'
    +S_('M3 21.500l4-2 2.500 2.500 3-3 2.500 3 2.500-2.500 3.500 2').replace('2.4','1.6')], // Stampfspur mit Bodenrissen
  'Haste':['#d9661a',F('M9 9h5v6l6 2c1.500.5 2 1.500 2 3H9z')+F('M8.500 14C5 13.500 2.500 11 1.500 7c2 1 3.500 1.200 5 1C5 7 4 5.500 3.500 3.500c3 2.500 6 3.500 6 7.500z')+S_('M9 22.500h13').replace('2.4','1.6')], // Flügelschuh
  'Deathtouch':['#3b2b45',F('M12 2a9 8 0 0 0-9 8c0 3 2 5 4 6v4h10v-4c2-1 4-3 4-6a9 8 0 0 0-9-8z')+'<circle cx="8.5" cy="11" r="2.3" fill="#3b2b45"/><circle cx="15.5" cy="11" r="2.3" fill="#3b2b45"/>'],
  'Lifelink':['#c2185b',F('M12 21C4 15 2 11 3 7.500C5 3 10 3 12 7c2-4 7-4 9 .5 1 3.500-1 7.500-9 13.500z')],
  'Vigilance':['#b08900',S_('M2 12c5-8 15-8 20 0-5 8-15 8-20 0z')+'<circle cx="12" cy="12" r="3.5" fill="#fff"/>'],
  'First strike':['#8d5524',S_('M5 19 18 6M18 6h-6M18 6v6M4 15l5 5')],
  'Double strike':['#a32626',S_('M3 18 14 7M14 7H9M14 7v5M10 21l11-11M21 10h-5M21 10v5')],
  'Reach':['#5d7a1f',S_('M12 21V4M6 10l6-6 6 6M7 21l5-5 5 5')],
  'Hexproof':['#00838f',F('M12 2 4 5v7c0 5 4 8 8 10 4-2 8-5 8-10V5z')],
  'Indestructible':['#546e7a',F('M7 3h10l5 6-10 12L2 9z')],
  'Menace':['#6a1b9a',S_('M5 8a3 3 0 1 0 .1 0M19 8a3 3 0 1 0 .1 0M2 20c1-6 5-6 6 0M16 20c1-6 5-6 6 0')],
  'Infect':['#4e8a00',F('M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z')],
  'Intimidate':['#263238',F('M3 6c6-3 12-3 18 0 0 8-4 14-9 15C7 20 3 14 3 6z')+S_('').replace('#fff','#263238')+'<path d="M6.500 10l4 1.500M17.500 10l-4 1.500" stroke="#263238" stroke-width="2.6" stroke-linecap="round"/>'],
  'Protection':['#37474f',S_('M12 2 4 5v7c0 5 4 8 8 10 4-2 8-5 8-10V5zM12 8v8M8 12h8')],
  'Defender':['#795548',S_('M3 6h18v12H3zM3 12h18M9 6v6M15 12v6')],
  'Forestwalk':['#1b5e20','<g fill="#fff"><circle cx="12" cy="7" r="4.7"/><circle cx="7.3" cy="9.8" r="3.9"/><circle cx="16.7" cy="9.8" r="3.9"/><circle cx="9.3" cy="13" r="3.4"/><circle cx="14.7" cy="13" r="3.4"/><path d="M10.6 12h2.8c-.3 4 .2 7 2.6 9.5H8c2.400-2.500 2.900-5.500 2.600-9.500z"/></g>'],
};
window.faehigkeitsZeichen=(e,kw)=>{
  e.querySelector(':scope>.faehig')?.remove();
  const l=Object.keys(Z_).filter(k=>kw.has(k));if(!l.length)return;
  const box=el('span',{className:'faehig'});
  for(const k of l){
    const i=el('i',{title:KW[k]});i.dataset.kw=k;i.style.background=Z_[k][0];
    i.innerHTML=`<svg viewBox="0 0 24 24" aria-label="${KW[k]}">${Z_[k][1]}</svg>`;box.append(i);
  }
  e.append(box);
};
})();
