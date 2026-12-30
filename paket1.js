'use strict';
/* Chat, automatisches Blocken, fester Platz für den Stapel, schlankere Leiste, Hand ruht, spielbare Karten leuchten */
(()=>{
const lies=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const schreib=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const breit=matchMedia('(min-width:700px) and (min-height:600px)');
const nameVon=pid=>pid===S.pid?S.name:spielerName(pid);

/* ---------- Chat ---------- */
const zeilen=[];let neu=0;
const liste=el('div',{id:'chatliste'}),eingabe=el('input',{id:'chattext',placeholder:'Nachricht …',maxLength:200,autocomplete:'off'});
const knopfChat=$('reden'),reaktion=knopfChat.onclick;
const marke=()=>knopfChat.textContent=neu?`💬 Chat (${neu})`:'💬 Chat';
const zeigen=()=>{liste.replaceChildren(...zeilen.map(z=>el('div',{className:z.ich?'ich':''},el('b',{textContent:z.wer+': '}),z.text)));liste.scrollTop=liste.scrollHeight};
function auf(){feld.style.display='flex';neu=0;marke();zeigen();if(breit.matches)eingabe.focus()}
function senden(){
  const text=eingabe.value.trim();if(!text||!S?.code)return;eingabe.value='';
  const x={t:'extra',von:S.pid,a:'chat',text};send(x);window.onExtra(x);
}
const feld=el('div',{id:'chat'},el('div',{className:'chatkopf'},el('b',{textContent:'Chat'}),el('span',{},
    el('button',{textContent:'😀 Reaktion',onclick:()=>reaktion()}),el('button',{id:'chatzu',textContent:'✕',onclick:()=>feld.style.display='none'}))),
  liste,el('div',{className:'chatunten'},eingabe,el('button',{id:'chatsenden',className:'main',textContent:'➤',onclick:senden})));
feld.style.display='none';document.body.append(feld);
eingabe.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')senden()});
knopfChat.onclick=()=>feld.style.display==='none'?auf():feld.style.display='none';
marke();
const altExtra=window.onExtra;
window.onExtra=function(m){
  if(m.a!=='chat')return altExtra?.apply(this,arguments);
  const von=str(m.von,12),text=str(m.text,200);if(!text)return;
  zeilen.push({wer:nameVon(von),text,ich:von===S.pid});if(zeilen.length>100)zeilen.shift();
  if(feld.style.display!=='none')return zeigen();
  if(von!==S.pid){neu++;marke();
    const b=el('div',{className:'chatblase',textContent:`💬 ${nameVon(von)}: ${text}`,onclick:()=>{b.remove();auf()}});document.body.append(b);setTimeout(()=>b.remove(),6000)}
};
const altLeave=leave;leave=function(...a){zeilen.length=0;neu=0;marke();feld.style.display='none';return altLeave.apply(this,a)};

/* ---------- Automatisch blocken ---------- */
let auto=!window.BOT&&lies('mtg-autoblock',false),uhr=0;
const autoText=()=>auto?'🛡 Auto-Block: an':'🛡 Auto-Block: aus';
const autoKnopf=el('button',{id:'autoblock',textContent:autoText(),onclick:()=>{auto=!auto;schreib('mtg-autoblock',auto);autoKnopf.textContent=autoText();if(S?.verteidigung){S.verteidigung.auto=false;abwehr()}}});
$('autotapp').after(autoKnopf);
function vorschlag(v){
  if(!window.VORAUS)return;
  const a=v.angreifer.map(x=>({id:x.id,p:x.p,t:x.t,kw:new Set(x.kw),minP:x.minP,wert:x.p+x.t+x.kw.length+2,nichtBlockbar:['Intimidate','Fear','Shadow'].some(k=>x.kw.includes(k))||!!x.berg}));
  const b=Z().field.filter(c=>istKreatur(c)&&!c.tapped).map(c=>{const w=werte(c,S.pid);return{id:c.id,p:w.p,t:w.t,kw:w.kw,wert:w.p+w.t+w.kw.size+(c.cmd?8:0)}});
  v.block={};
  for(const [x,bl] of VORAUS.bloecke(a,b,S.life))for(const q of bl)v.block[q.id]=x.id;
}
window.blockVorschlag=vorschlag;
const stopp=()=>{clearInterval(uhr);uhr=0;$('autolauf')?.remove()};
const altAbwehr=abwehr;
abwehr=function(){
  const v=S.verteidigung;stopp();
  if(!v||window.BOT)return altAbwehr.apply(this,arguments);
  let frisch=false;
  if(auto&&!v.auto){v.auto=frisch=true;try{vorschlag(v)}catch(e){console.error(e)}}
  altAbwehr.apply(this,arguments);
  const k=$('verrechnen');if(!k)return;
  const haken=el('input',{type:'checkbox',checked:auto,onchange:()=>autoKnopf.onclick()});
  k.before(el('label',{className:'autohaken'},haken,' 🛡 Automatisch blocken'));
  if(!frisch||k.disabled||Z().hand.some(c=>data(c)&&spontan(c)&&reicht(costOf(c,'hand'))))return;
  let rest=6;const t=el('span',{textContent:`Wird in ${rest} s verrechnet. `}),lauf=el('div',{id:'autolauf'},t,el('button',{textContent:'✋ Anhalten',onclick:stopp}));
  k.before(lauf);
  uhr=setInterval(()=>{
    if(!lauf.isConnected||getComputedStyle($('modal')).display==='none'||S.verteidigung!==v)return stopp();
    if(--rest>0)t.textContent=`Wird in ${rest} s verrechnet. `;else{stopp();$('verrechnen')?.click()}
  },1000);
};
$('box').addEventListener('pointerdown',e=>{if(uhr&&!e.target.closest('#autolauf,#verrechnen'))stopp()},true);

/* ---------- Stapel, Hand und spielbare Karten ---------- */
let handAuf='';
function nachbessern(){
  if(!S||!S.code)return;
  const st=$('stapel'),ph=$('phase');
  if(st&&breit.matches&&!st.style.left){const unten=ph?.getBoundingClientRect().top||0;st.style.top='8px';st.style.bottom='auto';st.style.transform='none';st.style.maxHeight=Math.max(190,unten-14)+'px';st.style.overflowY='auto'}
  const T=tisch(),dran=!mehrere()||!T.aktiv||T.aktiv===S.pid,runde=(T.zug||0)+'|'+T.aktiv;
  let kann=false;
  for(const e of $('hand').querySelectorAll('.card')){
    const c=Z().hand.find(x=>String(x.id)===e.dataset.id);let ok=false;
    if(c&&data(c)){
      const spontan=/Instant/.test(typeOf(c))||(data(c).keywords||[]).includes('Flash'),zeit=spontan||dran&&!T.stapel.length;
      try{ok=/\bLand\b/.test(typeOf(c))?dran&&!S.land&&!T.stapel.length:zeit&&reicht(costOf(c,'hand'))}catch{}
      if(ok&&spontan)kann=true;
    }
    e.classList.toggle('spielbar',ok);
  }
  document.body.classList.toggle('handruhe',!dran&&!kann&&!S.verteidigung&&!S.start&&handAuf!==runde);
}
addEventListener('click',e=>{if(e.target.closest('#handgriff')&&document.body.classList.contains('handruhe')){const T=tisch();handAuf=(T.zug||0)+'|'+T.aktiv;document.body.classList.remove('handruhe')}},true);
const altRender=render;render=function(...a){const r=altRender.apply(this,a);nachbessern();return r};

document.head.append(el('style',{textContent:`
@media (min-width:700px) and (min-height:600px){
  #bar:not(.offen) :is(#mattenknopf,#leistenort,#wuerfel,#robo,#handlos){display:none}
  body.ablagen #mine .rail{grid-template-rows:var(--zh,126px) var(--zh,126px);grid-auto-rows:auto}
}
body.handfrei.handruhe #hand,body.handfrei.handruhe #handecke{display:none!important}
body.handfrei.handruhe #handgriff{cursor:pointer;outline:1px solid #ffd60a}
body.handfrei.handruhe #handgriff::after{content:" · du bist nicht dran, antippen zum Zeigen"}
#hand .card.spielbar{outline:3px solid #30d158;outline-offset:-1px;box-shadow:0 0 10px #30d158aa}
#chat{position:fixed;right:8px;bottom:120px;z-index:46;width:min(320px,calc(100vw - 16px));height:min(380px,55vh);flex-direction:column;background:#1c1c1ef2;border:1px solid #ffffff33;border-radius:16px;padding:8px;gap:6px;box-shadow:0 12px 32px #000a}
.chatkopf,.chatunten{display:flex;justify-content:space-between;align-items:center;gap:6px}
#chatliste{flex:1;overflow-y:auto;font-size:14px;line-height:1.35}#chatliste div{padding:2px 0;overflow-wrap:anywhere}#chatliste .ich b{color:#0a84ff}
#chattext{flex:1;min-width:0;font-size:16px}
.chatblase{position:fixed;right:8px;bottom:130px;z-index:47;max-width:min(320px,80vw);background:#0a84ff;color:#fff;border-radius:16px;padding:9px 14px;font-weight:600;cursor:pointer}
@media (max-width:600px),(max-height:500px){#bar:not(.offen) #autoblock{display:none}}
.autohaken{display:block;margin:8px 0;font-weight:600}#autolauf{margin:6px 0;color:#ffd60a}`}));
})();
