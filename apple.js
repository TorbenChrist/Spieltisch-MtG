/* Aussehen im Apple-Stil: Systemschrift, Milchglas, weiche Rundungen, klare Farben. Nur Optik. */
(()=>{
document.head.append(el('meta',{name:'theme-color',content:'#000000'}));
document.head.append(el('style',{textContent:`
:root{color-scheme:dark;--glas:rgba(30,30,32,.72);--flaeche:rgba(120,120,128,.26);--flaeche2:rgba(120,120,128,.40);--linie:rgba(255,255,255,.10);--blau:#0a84ff;--gruen:#30d158;--rot:#ff453a;--gelb:#ffd60a;--grau:rgba(235,235,245,.62)}
body,button,input,select{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro Display",Inter,"Segoe UI",system-ui,sans-serif;letter-spacing:-.01em}
body{background:radial-gradient(120% 80% at 50% 0%,#1c1c22,#000 70%) fixed #000;color:#fff;-webkit-font-smoothing:antialiased}
button,input,select{border:0;border-radius:12px;background:var(--flaeche);color:#fff}
button{background:var(--flaeche);border:0;border-radius:12px;font-weight:600;transition:transform .08s,filter .15s,background .15s}
button:hover:not(:disabled){filter:brightness(1.2)}button:active:not(:disabled){transform:scale(.96)}
button:disabled{opacity:.38;cursor:default}
button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid var(--blau);outline-offset:1px}
button.main,#bar #ende:not(:disabled){background:var(--blau);border:0;color:#fff;font-weight:600}
button.alarm{background:var(--rot)}@keyframes blink{to{background:#ff7a72}}
select{background:#2c2c2e}

/* Startseite */
#lobby{gap:14px;padding:24px 18px}
#lobby h2{font-size:34px;font-weight:800;letter-spacing:-.03em;margin:8px 0 2px}
#lobby input,#lobby select,#lobby button{min-height:50px;font-size:17px}
#lobby input,#lobby select{background:#1c1c1e;border:1px solid var(--linie)}
#lobby label{color:var(--grau);font-size:13px}#lobby input[type=file]{width:100%;padding:11px;margin-top:6px}
#lobby input[type=file]::file-selector-button{border:0;border-radius:9px;background:var(--flaeche2);color:#fff;padding:5px 12px;margin-right:10px;font:inherit;font-size:15px}
#lobby select{margin-top:6px}#msg{color:var(--gelb)!important}#lobby small{color:var(--grau);text-align:center}

/* Leisten */
#bar{background:var(--glas);border-top:1px solid var(--linie);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px);gap:6px}
#info{color:var(--grau)}#info b{color:#fff}#warn{color:var(--gelb)}
#hand{background:var(--glas);border-top:1px solid var(--linie)}
#sortier{background:#2c2c2e;border-radius:14px}
#phase{background:var(--glas);border:1px solid var(--linie);border-radius:999px;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px)}
#phase.ich{border-color:rgba(255,214,10,.55)}#phase .wer{color:#fff;font-weight:700}#phase.ich .wer{color:var(--gelb)}
#phase span{border-radius:999px}#phase span.jetzt{background:#fff;color:#000;font-weight:700}

/* Spielfelder */
.seat{--mat:#16261f;background:linear-gradient(180deg,#ffffff0d,#0000 45%),var(--mat);border:1px solid var(--linie);border-radius:18px;box-shadow:0 8px 24px #0006}
.seat.big{background-color:var(--mat)}
.seat[data-farbe=R]{--mat:#33191a}.seat[data-farbe=G]{--mat:#14291c}.seat[data-farbe=U]{--mat:#11253d}.seat[data-farbe=B]{--mat:#211d29}.seat[data-farbe=W]{--mat:#3a3427}.seat[data-farbe=M]{--mat:#342b16}
.seat.dran{border-color:var(--gelb);box-shadow:0 0 0 1px var(--gelb),0 0 24px rgba(255,214,10,.22)}
.head button{border-radius:999px}
.board{border:0;border-radius:14px;background:linear-gradient(#0000 calc(50% - .5px),var(--linie) 50%,#0000 calc(50% + .5px)),#0003}
.board::before,.board::after{font-size:clamp(11px,1.3vw,15px);font-weight:600;letter-spacing:.08em;text-transform:none;opacity:.22}
.zone{border:1px solid var(--linie);border-radius:10px;background-color:#0005}
.zone span{background:rgba(0,0,0,.72);font-weight:600}.zone.stapel{border:1px solid var(--linie)}
.manastand{background:#0006;border-radius:12px}
.card{border-radius:6%;border-color:#000a}
.badge,.lock,.anzahl{background:rgba(20,20,22,.88);border-radius:999px}
.anzahl{border:1px solid #fff6}
.badge.mehr{background:#248a3d}.badge.weniger,.zaehler b.weniger{background:#d70015}.zaehler b{background:#248a3d;border-radius:999px}
.gewaehlt{outline-color:var(--blau)}.card.zahlt{outline-color:var(--gelb)}

/* Fenster */
#modal{background:rgba(0,0,0,.55);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
#box{background:rgba(36,36,38,.94);border:1px solid var(--linie);border-radius:24px;padding:16px;box-shadow:0 30px 80px #000c}
.menu>div>button{min-height:46px}
.quellfeld{background:#1c1c1e;border:1px solid var(--linie);border-radius:18px}.auftrag{color:var(--gelb);font-weight:700}
#zahlfeld,#hinweis,#stapel{background:var(--glas);border:1px solid var(--linie);border-radius:22px;-webkit-backdrop-filter:saturate(180%) blur(24px);backdrop-filter:saturate(180%) blur(24px);box-shadow:0 20px 60px #000b}
#stapel{border-color:rgba(255,214,10,.45)}.eintrag{border-color:var(--linie);border-radius:14px}.eintrag.oben{border-color:var(--gelb)}
#wirken,#gelesen{background:var(--gruen);color:#00250b;border:0;border-radius:14px}#wirken:disabled{background:var(--flaeche);color:var(--grau)}
.hinweistext .kopf{color:var(--gelb)}
#lupe{box-shadow:0 20px 60px #000c,0 0 0 1px #fff3}
.standleiste{background:rgba(28,28,30,.94);box-shadow:0 0 0 1px #fff3;border-radius:14px}
#start{background:rgba(0,0,0,.93)}#start h2{font-weight:800;letter-spacing:-.03em;font-size:28px}
.startknoepfe button{border-radius:999px}
#sieg{background:rgba(0,0,0,.72);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}#sieg button{border-radius:999px}
::-webkit-scrollbar{width:6px;height:6px}::-webkit-scrollbar-thumb{background:#ffffff33;border-radius:9px}::-webkit-scrollbar-track{background:transparent}
`}));
})();
