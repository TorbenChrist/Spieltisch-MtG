/* Kartenmenü: oben nur, was man mit dieser Karte wirklich tun kann. Alles zum Nachhelfen steckt hinter „Von Hand korrigieren“. */
(()=>{
const KORREKTUR=/^(Ohne Kosten aufs Feld|Aufs Feld|Verdeckt ausspielen|Marke [+−]1|Verdecken|Auf die Hand|In den Friedhof|Ins Exil|In die Kommandozone|Oben auf die Bibliothek|Unter die Bibliothek|Allen zeigen|Spielstein entfernen|Abnehmen|Wahl ändern|Sporenmarken:|Auslöser auf den Stapel)/;
const altMenu=menu;
menu=function(c,zone,after){
  altMenu(c,zone,after);
  // beim Durchsuchen der Bibliothek ist Verschieben gerade der Zweck
  if(zone==='lib')return;
  const liste=$('box').querySelector('.menu')?.children[1];if(!liste)return;
  const text=c.down?'':(face(c)?.oracle_text??data(c)?.oracle_text??''),typ=c.down?'':typeOf(c);
  const tappbar=c.tapped||c.lock||/\bLand\b/.test(typ)||text.includes('{T}')||c.schatz||(c.token&&c.name==='Schatz');
  const weg=[],hand=Z().hand,i=hand.findIndex(x=>x.id===c.id);
  for(const b of [...liste.children]){
    const t=b.textContent;
    if(zone==='hand'&&((/nach links/.test(t)&&i===0)||(/nach rechts/.test(t)&&i===hand.length-1))){b.remove();continue}
    if(t==='Verdeckt ausspielen'&&/\b(Morph|Megamorph|Disguise)\b/.test(text))continue;
    // der Kommandeur darf aus Friedhof und Exil zurück, das ist ein echter Zug
    if(t==='In die Kommandozone'&&(zone==='grave'||zone==='exile'))continue;
    if(KORREKTUR.test(t)||(!tappbar&&/^(Tappen|Sperren)/.test(t)))weg.push(b);
    else if(t==='Ausspielen'&&/\bLand\b/.test(typ)&&!/Creature/.test(typ))b.textContent='Land ausspielen';
  }
  if(!weg.length)return;
  const fach=el('div',{className:'korrektur'});fach.style.display='none';fach.append(...weg);
  liste.append(el('button',{className:'korrekturknopf',textContent:'Von Hand korrigieren …',onclick:()=>{fach.style.display=fach.style.display==='none'?'flex':'none'}}),fach);
};
document.head.append(el('style',{textContent:`.korrektur{flex-direction:column;gap:6px}.menu button.korrekturknopf{background:none;color:var(--grau,#aaa);font-weight:500;font-size:13px;min-height:36px}`}));
})();
