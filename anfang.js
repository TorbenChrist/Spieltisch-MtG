'use strict';
/* Wer fängt an? Sobald alle ihre Hand behalten haben, würfelt der Gastgeber für jeden einen W20. Gleichstand wird neu gewürfelt. */
(()=>{
const w20=()=>{const a=new Uint32Array(1);do crypto.getRandomValues(a);while(a[0]>=4294967280);return a[0]%20+1};
function wuerfle(){
  const wer=[...(S.zuschauer?[]:[S.pid]),...players.filter(p=>p.online&&p.pid!==S.pid&&!p.name.startsWith('👀')).map(p=>p.pid)];
  if(wer.length<2)return;
  const runden=[];let offen=wer;
  while(offen.length>1){
    const r=offen.map(pid=>[pid,w20()]);runden.push(r);
    const hoch=Math.max(...r.map(x=>x[1]));offen=r.filter(x=>x[1]===hoch).map(x=>x[0]);
  }
  tisch().aktiv=offen[0];verteilen();
  const x={t:'extra',von:S.pid,a:'anfang',runden,sieger:offen[0]};send(x);window.onExtra(x);
  render();
}
window.wuerfle=wuerfle;
const altLos=losgehts;
losgehts=function(...a){
  const r=altLos.apply(this,a);
  if(S.isHost&&!S.gewuerfelt){S.gewuerfelt=true;setTimeout(wuerfle,0)}
  return r;
};
const altNeu=newGame;
newGame=function(...a){const r=altNeu.apply(this,a);S.gewuerfelt=false;return r};

let feld,uhr;
function zeigen(runden,sieger){
  feld?.remove();clearInterval(uhr);
  const name=pid=>pid===S.pid?S.name:spielerName(pid);
  const erste=runden[0],zahlen=erste.map(()=>el('div',{className:'awzahl',textContent:'?'}));
  const unter=el('h2',{textContent:'Es wird gewürfelt …'});
  const zu=el('button',{id:'anfang-ok',className:'main',textContent:'Los geht’s',onclick:()=>feld.remove()});
  feld=el('div',{id:'anfang'},el('div',{className:'awkasten'},el('h2',{textContent:'🎲 Wer fängt an?'}),
    el('div',{className:'awreihe'},...erste.map(([pid],i)=>el('div',{className:'awspieler'},zahlen[i],el('div',{textContent:name(pid)})))),unter,zu));
  document.body.append(feld);
  let n=0;const dieses=feld;
  uhr=setInterval(()=>{
    if(++n<14){zahlen.forEach(z=>z.textContent=1+Math.floor(Math.random()*20));return}
    clearInterval(uhr);
    // bei Gleichstand zählt für die Beteiligten der letzte Wurf
    erste.forEach(([pid],i)=>{const w=runden.map(r=>r.find(x=>x[0]===pid)?.[1]).filter(Boolean);zahlen[i].textContent=w.join(' → ');zahlen[i].parentNode.classList.toggle('sieger',pid===sieger)});
    unter.textContent=sieger===S.pid?'Du fängst an!':name(sieger)+' fängt an!';
    note('Das Spiel beginnt. '+(sieger===S.pid?'Du fängst an.':name(sieger)+' fängt an.'));
    setTimeout(()=>dieses.remove(),8000);
  },100);
}
const altExtra=window.onExtra;
window.onExtra=function(m){
  if(m.a!=='anfang')return altExtra?.apply(this,arguments);
  const runden=(Array.isArray(m.runden)?m.runden:[]).slice(0,20).map(r=>r.slice(0,8).map(([p,z])=>[str(p,12),num(z,1,20)]));
  if(runden[0]?.length){tisch().aktiv=str(m.sieger,12);zeigen(runden,str(m.sieger,12));render()}
};
document.head.append(el('style',{textContent:`
#anfang{position:fixed;inset:0;z-index:60;background:#000b;display:flex;align-items:center;justify-content:center}
.awkasten{background:#1c1c1e;border:1px solid #ffffff2a;border-radius:18px;padding:18px 22px;text-align:center;max-width:92vw}
.awreihe{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}
.awzahl{min-width:72px;height:72px;padding:0 8px;border-radius:16px;background:#fff;color:#111;font-size:30px;font-weight:800;display:flex;align-items:center;justify-content:center;margin:0 auto 6px}
.awspieler.sieger .awzahl{background:#ffd60a;box-shadow:0 0 0 4px #ffd60a66}`}));
})();
