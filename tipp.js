'use strict';
/* „Tipp“: zeigt mit Bildern und Pfeilen, womit man jetzt gegnerische Kreaturen loswerden kann. */
(()=>{
const TUT={destroy:'vernichten',exile:'ins Exil schicken',schaden:'mit Schaden töten',minus:'durch −X/−X töten',misch:'in die Bibliothek mischen'};
const text=c=>{try{return data(c)||c.token?texte(c):''}catch(e){return''}};
const werteVon=(c,pid)=>{try{return werte(c,pid)}catch(e){return{p:0,t:0,kw:new Set()}}};
const kreaturen=pid=>(pid===S.pid?Z().field:others[pid]?.field||[]).filter(c=>!c.down&&istKreatur(c));
const gegner=()=>players.filter(p=>p.pid!==S.pid&&(others[p.pid]?.life??0)>0&&!window.istRaus?.(p.pid));
const gefahr=(c,pid)=>{const w=werteVon(c,pid),t=text(c);return w.p*7+w.t+(/whenever|double|twice|get \+/i.test(t)?20:0)+(/Legendary/.test(c.token?'':typeOf(c))?15:0)+w.kw.size*3};
const goblins=()=>kreaturen(S.pid).filter(c=>{try{return istGoblin(c)}catch(e){return false}}).length;
const freiesMana=()=>sources().filter(u=>!u.c?.tapped).length;

/* Was kann ein Text gegen Kreaturen? */
function wirkungenVon(t,quelle){
  const out=[],menge=s=>/goblins? you control/i.test(s)?goblins():/creatures you control/i.test(s)?kreaturen(S.pid).length:/its power|power of/i.test(s)&&quelle?werteVon(quelle,S.pid).p:null;
  let m;
  for(const satz of t.replace(/\([^)]*\)/g,'').split(/(?<=\.)\s+|\n/)){
    if(m=satz.match(/\b(destroy|exile) (?:up to one )?(?:another )?target ([^.,]*?\b(?:creature|permanent)s?\b)([^.]*)/i)){
      if(!/noncreature/i.test(m[2])&&!/\bcard\b|you control(?! ?n)/i.test(m[2]+m[3]))out.push({art:m[1].toLowerCase(),wahl:m[2]+m[3]});
    }else if(/owner of target permanent shuffles it/i.test(satz))out.push({art:'misch',wahl:''});
    else if(m=satz.match(/deals? (\d+|X) damage (?:divided[^.]*?)?to (any (?:other )?target|(?:up to \w+ )?target [^.]*?creature)([^.]*)/i)){
      const eq=m[3].match(/equal to (.+)/i);out.push({art:'schaden',n:m[1]==='X'?'X':+m[1],wahl:m[2]+(eq?'':m[3])});
    }else if(m=satz.match(/deals? damage to (any target|target creature)[^.]* equal to ([^.]+)/i))out.push({art:'schaden',n:menge(m[2]),wahl:m[1]});
    else if(m=satz.match(/deals? damage equal to ([^.]+?) to (any (?:other )?target|target [^.]*creature[^.]*)/i))out.push({art:'schaden',n:menge(m[1]),wahl:m[2]});
    else if(m=satz.match(/target creature[^.]* gets [-−](\d+)\/[-−](\d+)/i))out.push({art:'minus',n:+m[2],wahl:''});
    else if(m=satz.match(/\b(destroy|exile) (?:all|each) (?:other )?((?:[\w-]+ )?creatures)([^.]*)/i))out.push({art:m[1].toLowerCase(),alle:true,wahl:m[2]+m[3]});
    else if(m=satz.match(/deals? (\d+|X) damage to each (?:other )?((?:[\w-]+ )?creature)([^.]*)/i))out.push({art:'schaden',n:m[1]==='X'?'X':+m[1],alle:true,wahl:m[2]+m[3]});
  }
  return out;
}
function trifft(w,c,pid){
  const k=werteVon(c,pid),t=text(c);
  if(!w.alle&&(k.kw.has('Hexproof')||k.kw.has('Shroud')||/(^|\n|, )(hexproof|shroud)\b(?! from)/i.test(t)))return false;
  if((w.art==='destroy'||w.art==='schaden')&&(k.kw.has('Indestructible')||/(^|\n|, )indestructible\b/i.test(t)))return false;
  if(/with flying/i.test(w.wahl)&&!k.kw.has('Flying'))return false;
  if(/\btapped\b/i.test(w.wahl)&&!/untapped/i.test(w.wahl)&&!c.tapped)return false;
  if(/no counters/i.test(w.wahl)&&(c.marken||0))return false;
  if(w.art==='schaden'||w.art==='minus')return w.n!=null&&k.t<=w.n;
  return true;
}
const bedingung=w=>/non|with (?!flying)|attacking|blocking|power|mana value|color/i.test(w.wahl)?' Beachte die Bedingung auf der Karte.':'';

/* alle Möglichkeiten sammeln */
function moeglichkeiten(){
  const feinde=gegner().flatMap(p=>kreaturen(p.pid).map(c=>({c,pid:p.pid,g:gefahr(c,p.pid)}))).sort((a,b)=>b.g-a.g);
  const jetzt=[],spaeter=[];
  const pruefen=(c,w,woher,geht,hinweis)=>{
    if(w.n==='X'){const rest=freiesMana()-1;w={...w,n:Math.max(0,rest)}}
    const ziele=feinde.filter(z=>trifft(w,z.c,z.pid));if(!ziele.length)return;
    (geht?jetzt:spaeter).push({c,w,woher,ziele,hinweis,g:w.alle?ziele.reduce((s,z)=>s+z.g,0)-kreaturen(S.pid).filter(q=>trifft(w,q,S.pid)).reduce((s,q)=>s+gefahr(q,S.pid),0):ziele[0].g});
  };
  const amZug=tisch().aktiv===S.pid;
  for(const c of [...Z().hand,...(Z().cz||[])]){
    if(!data(c))continue;
    const spontan=/Instant/.test(typeOf(c))||(data(c).keywords||[]).includes('Flash');
    let geht=false;try{geht=reicht(costOf(c,Z().hand.includes(c)?'hand':'cz'))}catch(e){}
    const zeit=spontan||amZug,dauer=!/Instant|Sorcery/.test(typeOf(c));
    for(const w of wirkungenVon(text(c),c)){
      // bei bleibenden Karten zählen nur Effekte beim Ausspielen
      if(dauer&&!/enters/i.test(text(c)))continue;
      pruefen(c,w,'hand',geht&&zeit,!geht?'Dafür fehlt noch Mana.':!zeit?'Erst in deinem Zug möglich.':'');
    }
  }
  for(const c of Z().field){
    let fs=[];try{fs=faehigkeiten(c)}catch(e){}
    for(const f of fs){
      if(f.anlegen)continue;
      let geht=false;try{geht=reicht(alsKosten(f.kosten))}catch(e){}
      const krank=f.tappt&&c.neu&&istKreatur(c)&&!werteVon(c,S.pid).kw.has('Haste'),belegt=f.tappt&&c.tapped,opfer=/Sacrifice a/i.test(f.sonst||''),
        tappen=(f.sonst||'').match(/Tap (two|three|four|five|\d+) untapped (Goblin)?/i),noetig=tappen?({two:2,three:3,four:4,five:5}[tappen[1].toLowerCase()]||+tappen[1]):0,
        zuwenig=!!tappen&&noetig>kreaturen(S.pid).filter(q=>!q.tapped&&(!tappen[2]||istGoblin(q))).length;
      for(const w of wirkungenVon(f.wirkt||'',c))
        pruefen(c,w,'feld',geht&&!krank&&!belegt&&(!opfer||kreaturen(S.pid).length>0)&&!zuwenig,zuwenig?`Dafür brauchst du ${noetig} ungetappte ${tappen[2]?'Goblins':'Kreaturen'}.`:belegt?'Ist schon getappt.':krank?'Erst ab deinem nächsten Zug.':!geht?'Dafür fehlt noch Mana.':opfer?'Du musst dafür opfern.':'');
    }
  }
  const sortiert=l=>l.filter(x=>x.g>0).sort((a,b)=>b.g-a.g);
  return{jetzt:sortiert(jetzt),spaeter:sortiert(spaeter),feinde};
}
/* lohnt ein Angriff? */
function angriffsTipp(){
  if(tisch().aktiv!==S.pid||!window.VORAUS)return null;
  const sim=(c,pid)=>{const w=werteVon(c,pid);return{id:c.id,c,pid,p:w.p,t:w.t,kw:w.kw,wert:w.p+w.t+w.kw.size+gefahr(c,pid)/15,nichtBlockbar:/can't be blocked(?! by)/i.test(text(c))}};
  const meine=kreaturen(S.pid).map(c=>sim(c,S.pid));
  const darf=meine.filter(x=>!x.c.tapped&&x.p>0&&!x.kw.has('Defender')&&(!x.c.neu||x.kw.has('Haste')));
  if(!darf.length)return null;
  const alle=gegner().map(p=>({pid:p.pid,kreaturen:kreaturen(p.pid).map(c=>sim(c,p.pid))}));
  let best=null;
  for(const g of alle){
    const o={blocker:g.kreaturen.filter(x=>!x.c.tapped),leben:others[g.pid].life,meine,meinLeben:S.life,gegner:alle};
    const r=VORAUS.angriff(darf,o),nichts=VORAUS.bewerte([],{...o,blocker:[]});
    if(r.wahl.length&&r.s>nichts&&(!best||r.s-nichts>best.s)){const e=VORAUS.ergebnis(r.wahl,o.blocker,o.leben);best={s:r.s-nichts,pid:g.pid,wahl:r.wahl,e,toedlich:e.durch>=o.leben}}
  }
  return best;
}

/* ---------- Anzeige ---------- */
const bild=(c,marke)=>{
  const u=imgUrl(c),name=karteName(c),k=el('div',{className:'tippkarte'+(marke?' '+marke:''),title:name},el('div',{className:'tippbild'}),el('small',{textContent:name}));
  if(u)k.firstChild.style.backgroundImage=`url("${u}")`;else k.firstChild.textContent=name;
  k.onclick=()=>k.classList.toggle('gross');return k;
};
const pfeil=t=>el('div',{className:'tipppfeil'},el('span',{textContent:'➜'}),el('small',{textContent:t}));
function zeile(x){
  const w=x.w,z=x.ziele[0],wem=spielerName(z.pid),wie=x.woher==='feld'?'Fähigkeit nutzen':'ausspielen';
  const satz=w.alle?`${karteName(x.c)} ${wie}: trifft ${x.ziele.length} gegnerische Kreaturen${kreaturen(S.pid).some(q=>trifft(w,q,S.pid))?', aber auch deine eigenen':''}.`
    :`${karteName(x.c)} ${wie} und ${karteName(z.c)} von ${wem} ${TUT[w.art]}.`;
  return el('div',{className:'tippzeile'},
    el('div',{className:'tippfluss'},bild(x.c,'meine'),pfeil(TUT[w.art]),...(w.alle?x.ziele.slice(0,4):x.ziele.slice(0,3)).map((q,i)=>bild(q.c,w.alle||!i?'ziel':'auch'))),
    el('p',{textContent:satz+(!w.alle&&x.ziele.length>1?' Die blassen gehen auch.':'')+bedingung(w)+(x.hinweis?' '+x.hinweis:'')}));
}
function angriffZeile(a){
  const reihen=a.wahl.slice(0,6).map(x=>{const bl=a.e.plan.get(x)||[];
    return el('div',{className:'tippfluss'},bild(x.c,'meine'),pfeil(bl.length?'wird geblockt von':'trifft'),
      ...(bl.length?bl.map(b=>bild(b.c,a.e.weg.has(b)?'ziel':'')):[el('div',{className:'tippspieler',textContent:spielerName(a.pid)})]))});
  const tot=[...a.e.weg].filter(q=>q.pid===a.pid).length;
  return el('div',{className:'tippzeile'},...reihen,el('p',{textContent:a.toedlich?`Greif ${spielerName(a.pid)} so an, dann gewinnst du gegen ihn, wenn nichts dazwischenkommt.`
    :`Greif ${spielerName(a.pid)} mit ${a.wahl.length} Kreatur${a.wahl.length>1?'en':''} an: etwa ${a.e.durch} Schaden${tot?`, und wenn er so blockt, verliert er ${tot} (rot)`:''}.`}));
}
function tipp(){
  const m=moeglichkeiten(),a=angriffsTipp(),teile=[el('b',{textContent:'💡 Tipp'})];
  const titel=t=>el('h4',{textContent:t});
  if(a?.toedlich)teile.push(titel('🏆 Du kannst gewinnen'),angriffZeile(a));
  if(m.jetzt.length)teile.push(titel('Das geht jetzt'),...m.jetzt.slice(0,3).map(zeile));
  if(a&&!a.toedlich)teile.push(titel('Mit einem Angriff'),angriffZeile(a));
  if(m.spaeter.length)teile.push(titel('Geht noch nicht'),...m.spaeter.slice(0,2).map(zeile));
  if(teile.length===1)teile.push(el('p',{textContent:!m.feinde.length?'Deine Gegner haben gerade keine Kreaturen.':'Gerade sehe ich keine Möglichkeit, eine Kreatur loszuwerden. Spiel dein Land und bau dein Feld aus.'}));
  show(el('div',{className:'tippfenster'},...teile));
}
window.tipp=tipp;
$('kampf').after(el('button',{id:'tipp',textContent:'💡 Tipp',title:'Was kann ich gerade tun?',onclick:tipp}));
document.head.append(el('style',{textContent:`
.tippfenster{width:min(640px,86vw);text-align:left}
.tippfenster h4{margin:14px 0 6px}
.tippzeile{background:#ffffff0d;border:1px solid #ffffff1f;border-radius:12px;padding:8px;margin-bottom:8px}
.tippzeile p{margin:6px 2px 0;font-size:14px}
.tippfluss{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px}
.tippkarte{width:74px;text-align:center;cursor:zoom-in}
.tippkarte small{display:block;font-size:10px;line-height:1.2;margin-top:2px}
.tippbild{width:74px;height:103px;border-radius:5px;background:#333 center/cover;font-size:10px;display:flex;align-items:center;justify-content:center;border:2px solid transparent;box-sizing:border-box}
.tippkarte.meine .tippbild{border-color:#30d158}.tippkarte.ziel .tippbild{border-color:#ff453a}.tippkarte.auch{opacity:.5}
.tippkarte.gross{width:220px;opacity:1;cursor:zoom-out}.tippkarte.gross .tippbild{width:220px;height:307px}
.tipppfeil{display:flex;flex-direction:column;align-items:center;min-width:64px;max-width:90px;text-align:center}
.tipppfeil span{font-size:34px;line-height:1;color:#ffd60a}.tipppfeil small{font-size:10px}
.tippspieler{padding:14px 10px;border:2px solid #ff453a;border-radius:10px;font-weight:600}`}));
})();
