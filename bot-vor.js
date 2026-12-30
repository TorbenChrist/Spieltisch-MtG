/* Läuft zuerst: In einem Roboter-Fenster bekommt das Spiel einen eigenen Speicher und stellt keine Rückfragen. */
window.BOT=(()=>{const q=new URLSearchParams(location.search);return q.get('bot')?{name:q.get('bot'),stufe:q.get('stufe'),code:q.get('code'),deck:q.get('deck'),wesen:q.get('wesen')||''}:null})();
if(window.BOT){
  const vor='bot:'+BOT.code+':'+BOT.name+':',P=Storage.prototype,lies=P.getItem,schreib=P.setItem,weg=P.removeItem;
  P.getItem=function(k){return lies.call(this,vor+k)};
  P.setItem=function(k,v){return schreib.call(this,vor+k,v)};
  P.removeItem=function(k){return weg.call(this,vor+k)};
  window.confirm=()=>true;window.alert=()=>{};window.prompt=()=>null;
  window.AudioContext=window.webkitAudioContext=undefined;
}
