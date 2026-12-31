'use strict';
/* Deals am Tisch (Commander): Angebote der Roboter und Mitspieler annehmen oder ablehnen, selbst welche machen. */
(()=>{
if(window.BOT)return;
const kurz=n=>String(n).replace(/ \((Normal|Experte)[^)]*\)/,'');
const name=pid=>kurz(players.find(p=>p.pid===pid)?.name||'Jemand');
const commander=()=>S?.format!=='standard';
const schicken=(art,an)=>send({t:'extra',von:S.pid,a:'deal',art,an});
const chatten=text=>{const x={t:'extra',von:S.pid,a:'chat',text};send(x);window.onExtra(x)};
const stapel=el('div',{id:'deals'});document.body.append(stapel);

function angebot(von){
  const alt=stapel.querySelector(`[data-von="${CSS.escape(von)}"]`);alt?.remove();
  const karte=el('div',{className:'dealkarte'},el('b',{textContent:`🤝 ${name(von)} bietet dir einen Waffenstillstand an`}),
    el('small',{textContent:'Eine Runde lang greift ihr euch nicht an.'}),
    el('div',{},
      el('button',{className:'main dealja',textContent:'Annehmen',onclick:()=>{karte.remove();schicken('ja',von);chatten(`${name(von)}: Abgemacht.`)}}),
      el('button',{className:'dealnein',textContent:'Ablehnen',onclick:()=>{karte.remove();schicken('nein',von);chatten(`${name(von)}: Nein, danke.`)}})));
  karte.dataset.von=von;stapel.append(karte);setTimeout(()=>karte.remove(),60000);
}
function anbieten(){
  const andere=players.filter(p=>p.pid!==S.pid&&p.online&&!p.name.startsWith('👀')&&!window.istRaus?.(p.pid));
  show(el('b',{textContent:'🤝 Waffenstillstand anbieten'}),el('div',{className:'menu2'},...andere.map(p=>el('button',{className:'dealan',textContent:kurz(p.name),
    onclick:()=>{close();schicken('angebot',p.pid);chatten(`${kurz(p.name)}, Waffenstillstand für eine Runde?`)}}))));
}
const altExtra=window.onExtra;
window.onExtra=function(m){
  if(m.a!=='deal')return altExtra?.apply(this,arguments);
  if(S&&str(m.an,12)===S.pid&&m.art==='angebot')angebot(str(m.von,12));
};
const kopf=document.querySelector('#chat .chatkopf>span');
const knopf=el('button',{id:'dealknopf',textContent:'🤝 Deal',onclick:anbieten});kopf?.prepend(knopf);
const altRender=render;
render=function(...a){const r=altRender.apply(this,a);knopf.style.display=S?.code&&commander()&&players.length>2?'':'none';return r};
const altLeave=leave;leave=function(...a){stapel.replaceChildren();return altLeave(...a)};
document.head.append(el('style',{textContent:`
#deals{position:fixed;left:50%;transform:translateX(-50%);top:max(64px,env(safe-area-inset-top));z-index:47;display:flex;flex-direction:column;gap:6px;width:min(340px,94vw)}
.dealkarte{background:#1c1c1e;border:2px solid #ffd60a;border-radius:16px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;box-shadow:0 10px 28px #000a}
.dealkarte div{display:flex;gap:8px}.dealkarte button{flex:1;min-height:44px}
.menu2{display:flex;flex-direction:column;gap:6px}.menu2 button{min-height:44px}`}));
})();
