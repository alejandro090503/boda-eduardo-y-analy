/* ELYSIUM AUDIO v2 — el invitado entra y escucha la cancion.
   - Primer gesto (sobre, idioma, boton, cualquier toque): la cancion arranca SI O SI.
     Si el boton de musica de la plantilla la pausa en ese mismo toque, se reanuda.
   - Despues del primer arranque ya no se fuerza nada: el boton de pausa funciona normal.
   - Si el archivo de la cancion falla (404, host caido, HTML en vez de mp3) se usa una de respaldo. */
(function(){
  if(window.__elyAudio2) return; window.__elyAudio2=1;
  var FALLBACK='./assets/cancion.mp3?r=3';
  var forced=false, gestured=false;
  function A(){ return document.querySelector('audio'); }
  function toFallback(a){
    if(!a || a.getAttribute('data-ely-fb')) return;
    a.setAttribute('data-ely-fb','1');
    try{ a.src=FALLBACK; a.load(); if(gestured){ var p=a.play(); if(p&&p.catch) p.catch(function(){}); } }catch(e){}
  }
  function hook(a){
    if(!a || a.__elyHook) return; a.__elyHook=1;
    a.addEventListener('error',function(){ toFallback(a); });
    var ss=a.querySelectorAll('source');
    for(var i=0;i<ss.length;i++){ ss[i].addEventListener('error',function(){ toFallback(a); }); }
    if(a.networkState===3 || (!ss.length && !a.getAttribute('src'))) toFallback(a);
  }
  function kick(a){
    try{ a.muted=false; if(a.volume<0.2) a.volume=0.6; }catch(e){}
    if(a.paused && a.currentTime===0 && a.readyState===0){ try{ a.preload='auto'; a.load(); }catch(e){} }
    var p; try{ p=a.play(); }catch(e){ return; }
    if(p && p.catch) p.catch(function(){});
  }
  function onGesture(){
    var a=A(); if(!a) return;
    hook(a); gestured=true;
    if(forced) return;
    if(a.paused) kick(a);
    setTimeout(function(){
      var b=A();
      if(!forced && b && b.paused) kick(b);
      forced=true;
    },150);
  }
  hook(A());
  ['pointerdown','touchend','click','keydown'].forEach(function(ev){
    document.addEventListener(ev,onGesture,{capture:true,passive:true});
  });
})();
