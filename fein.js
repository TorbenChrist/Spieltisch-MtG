'use strict';
/* Feinschliff: Stapelfenster auf flachen Schirmen, größere Trefferflächen am Finger, Ablagen am iPhone quer, keine Weichzeichner über dem 3D-Tisch. */
(()=>{
if(window.BOT)return;
document.head.append(el('style',{textContent:`
/* Passen bleibt immer sichtbar */
@media (max-width:600px),(max-height:500px){
  html body #stapel>#passen,html body #stapel>#gelesen,html body #stapel>#alle{position:sticky;bottom:0;z-index:2;flex:none}
  html body #stapel>#passen~#alle{position:static}
}
@media (max-height:500px){
  html body #stapel{max-height:64vh;top:40px}
  html body #stapel .eintrag .klein{max-height:30px;overflow:auto}
}
/* größere Trefferfläche, ohne die Knöpfe größer zu zeichnen */
@media (pointer:coarse){
  #myhead>button{position:relative;overflow:visible;z-index:5}
  #myhead>button::after{content:'';position:absolute;inset:-9px -6px}
}
/* iPhone quer: Ablagen lesbar, Handkarten größer */
@media (max-height:500px) and (min-width:601px){
  html body #mine .rail{width:128px!important;grid-template-columns:1fr 1fr!important;--zb:60px!important}
  html body #mine .rail .zone{width:auto!important;font-size:9px!important;letter-spacing:-.3px}
  html body #hand{min-height:84px}
}
/* Weichzeichner kostet über dem gekippten Tisch viele Bilder je Sekunde */
body.d3 #stapel,body.d3 #zahlfeld,body.d3 #hinweis,body.d3 #phase,body.d3 #bar{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
body.d3 #stapel,body.d3 #zahlfeld,body.d3 #hinweis{background:#15161ff5!important}
body.d3 #phase,body.d3 #bar{background-color:#14151df2!important}
`}));
})();
