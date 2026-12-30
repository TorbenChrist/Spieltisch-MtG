'use strict';
/* Vorausrechnen für die Roboter-Stufe „Experte“: Kämpfe samt Gegenangriff und den Mana-Einsatz durchspielen.
   Kreaturen sind hier {id,p,t,kw:Set,wert,nichtBlockbar}. */
window.VORAUS=(()=>{
const hat=(x,k)=>x.kw.has(k);
const darfBlocken=(a,b)=>!a.nichtBlockbar&&!(hat(a,'Flying')&&!hat(b,'Flying')&&!hat(b,'Reach'))&&!(a.minP>b.p);
/* ein Kampf: ein Angreifer gegen seine Blocker */
function kampf(a,bl){
  const schlag=a.p*(hat(a,'Double strike')?2:1);
  if(!bl.length)return{aTot:false,tote:[],durch:schlag};
  const zuerst=x=>hat(x,'First strike')||hat(x,'Double strike');
  let rest=schlag;const tote=[];
  for(const b of [...bl].sort((x,y)=>y.wert-x.wert)){
    const noetig=hat(a,'Deathtouch')?1:Math.max(1,b.t);
    if(rest>=noetig){rest-=noetig;if(!hat(b,'Indestructible'))tote.push(b)}
  }
  const zurueck=bl.filter(b=>!(zuerst(a)&&!zuerst(b)&&tote.includes(b)));
  const aTot=!hat(a,'Indestructible')&&(zurueck.reduce((s,b)=>s+b.p,0)>=a.t||zurueck.some(b=>hat(b,'Deathtouch')&&b.p>0));
  return{aTot,tote,durch:hat(a,'Trample')?rest:0};
}
const gewicht=leben=>1+12/Math.max(4,leben);
/* so blockt ein guter Verteidiger */
function bloecke(angreifer,blocker,leben){
  const frei=new Set(blocker),plan=new Map();
  for(const a of [...angreifer].sort((x,y)=>y.p+y.wert-x.p-x.wert)){
    const k=[...frei].filter(b=>darfBlocken(a,b)).sort((x,y)=>y.p+y.t-x.p-x.t).slice(0,8);
    const wahlen=hat(a,'Menace')?[[]]:[[],...k.map(b=>[b])];
    for(let i=0;i<k.length;i++)for(let j=i+1;j<k.length;j++)wahlen.push([k[i],k[j]]);
    let best=null;
    for(const w of wahlen){const r=kampf(a,w),g=(r.aTot?a.wert:0)-r.tote.reduce((s,b)=>s+b.wert,0)-r.durch*gewicht(leben);
      if(!best||g>best.g)best={g,w}}
    plan.set(a,best.w);best.w.forEach(b=>frei.delete(b));
  }
  // droht die Niederlage, wird auch geopfert
  const schaden=()=>angreifer.reduce((s,a)=>s+kampf(a,plan.get(a)).durch,0);
  for(const a of [...angreifer].sort((x,y)=>y.p-x.p)){
    if(schaden()<leben)break;
    if(plan.get(a).length)continue;
    const k=[...frei].filter(b=>darfBlocken(a,b)).sort((x,y)=>x.wert-y.wert).slice(0,hat(a,'Menace')?2:1);
    if(k.length===(hat(a,'Menace')?2:1)){plan.set(a,k);k.forEach(b=>frei.delete(b))}
  }
  return plan;
}
function ergebnis(angreifer,blocker,leben){
  const plan=bloecke(angreifer,blocker,leben);let durch=0,verlust=0,gewinn=0;const weg=new Set();
  for(const a of angreifer){const r=kampf(a,plan.get(a));durch+=r.durch;
    if(r.aTot){verlust+=a.wert;weg.add(a)}
    for(const b of r.tote){gewinn+=b.wert;weg.add(b)}}
  return{plan,durch,verlust,gewinn,weg};
}
/* Angriff bewerten: Schaden, Verluste auf beiden Seiten und der Gegenschlag danach */
function bewerte(wahl,o){
  const r=ergebnis(wahl,o.blocker,o.leben);
  let s=r.durch*gewicht(o.leben)+r.gewinn-r.verlust;
  if(r.durch>=o.leben)return 10000-wahl.length;
  const wache=o.meine.filter(c=>!r.weg.has(c)&&(!wahl.includes(c)||hat(c,'Vigilance')));
  for(const g of o.gegner){
    const k=g.kreaturen.filter(c=>!r.weg.has(c));
    const zurueck=ergebnis(k,wache,o.meinLeben);
    if(zurueck.durch>=o.meinLeben)s-=5000+zurueck.durch;
    else s-=zurueck.durch*gewicht(o.meinLeben)*0.25;
  }
  return s;
}
/* beste Angreifer finden: von „keiner“ und „alle“ aus jeweils einzeln dazu- oder wegnehmen */
function angriff(darf,o){
  let best={s:-Infinity,wahl:[]};
  for(const start of [[],[...darf]]){
    let wahl=start,s=bewerte(wahl,o);
    for(let runde=0;runde<40;runde++){
      let neu=null;
      for(const c of darf.slice(0,30)){
        const w=wahl.includes(c)?wahl.filter(x=>x!==c):[...wahl,c],v=bewerte(w,o);
        if(v>s){s=v;neu=w}
      }
      if(!neu)break;wahl=neu;
    }
    if(s>best.s)best={s,wahl};
  }
  return best;
}
/* die Kartenfolge finden, die das Mana am besten nutzt; liefert die Indizes */
function mana(karten,frei){
  const n=Math.min(karten.length,14);let best={s:0,w:[]};
  for(let m=1;m<1<<n;m++){
    let k=0,s=0;const w=[];
    for(let i=0;i<n;i++)if(m>>i&1){k+=karten[i].kosten;s+=karten[i].nutzen;w.push(i)}
    if(k<=frei&&s>best.s)best={s,w};
  }
  return best.w;
}
return{kampf,bloecke,ergebnis,bewerte,angriff,mana};
})();
