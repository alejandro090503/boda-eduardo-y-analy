function T(a){return a;}
/* ── RSVP — Panel Celestial / QR (versión de X pases) ── */
(function(){
  var PANEL_API='https://panel-invitados-qr.vercel.app/api/confirmar';
  var RSVP_URL='https://boda-eduardo-y-analy.vercel.app';
  /* La fecha límite la manda el panel (se amplía desde ahí). Este respaldo
     (15 dic 2026, hora de Yucatán) solo se usa si el panel no responde:
     nunca se congela al cargar. */
  var RESPALDO=new Date('2026-12-15T23:59:59-06:00').getTime();
  var QR_LIB='https://cdn.jsdelivr.net/npm/qrcode@1.5.1/build/qrcode.min.js';
  var frozen=false,fechaLista=false,anulada=false,respondido=false;
  var ROJO='#A3201B';

  /* WhatsApp y Messenger cortan la URL en el primer espacio o "&". El panel
     manda un token base64url en ?i= ("nombre|pases|menores") que llega intacto.
     Se conserva ?para=&pases= por si se envió algún link así. */
  function decodeInvite(tok){
    try{
      var b64=tok.replace(/-/g,'+').replace(/_/g,'/');
      while(b64.length%4)b64+='=';
      var bin=atob(b64),bytes=new Uint8Array(bin.length);
      for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
      var pr=new TextDecoder().decode(bytes).split('|');
      return {para:(pr[0]||'').trim(),pases:parseInt(pr[1],10)||1};
    }catch(e){return null;}
  }
  var qs=new URLSearchParams(window.location.search);
  var urlPara='',rawP=1,tok=qs.get('i');
  if(tok){var dec=decodeInvite(tok);if(dec&&dec.para){urlPara=dec.para;rawP=dec.pases;}}
  if(!urlPara){urlPara=(qs.get('para')||'').trim();rawP=parseInt(qs.get('pases'),10);}
  /* Tope: lo que la familia asignó en el panel. Lo que se ocupa arranca en 1. */
  var pasesAsignados=(isNaN(rawP)||rawP<1||rawP>20)?1:rawP;
  var pasesAUsar=1;

  var holaEl=document.getElementById('rsvpHola');
  var pasesWrap=document.getElementById('pasesWrap');
  var numEl=document.getElementById('pasesNum');
  var bandeja=document.getElementById('rsvpBandeja');
  var gracias=document.getElementById('rsvpGracias');
  var gTitle=document.getElementById('rsvpGraciasTitle');
  var gSub=document.getElementById('rsvpGraciasSub');
  var editarBtn=document.getElementById('rsvpEditarBtn');
  var fieldsEl=document.getElementById('rsvpFields');
  var contWrap=document.getElementById('rsvpContadorWrap');
  var contBox=document.getElementById('rsvpContador');
  var contNota=document.getElementById('rsvpContadorNota');
  var contValor=document.getElementById('rsvpContadorValor');
  var contPie=document.getElementById('rsvpContadorPie');
  var btnMenos=document.getElementById('rsvpMenos');
  var btnMas=document.getElementById('rsvpMas');
  var btnYes=document.getElementById('btnYes');
  var btnNo=document.getElementById('btnNo');
  var btn=document.getElementById('rsvpBtn');
  var btnText=document.getElementById('rsvpBtnText');
  var fb=document.getElementById('rsvpFeedback');
  var estado=null,bloqueado=false,savedNames=[],ultimosQrs=null;
  var msgWrap=document.getElementById('rsvpMsgWrap');
  var msgEl=document.getElementById('rsvpMensaje');
  var llegada='',llBtns=document.querySelectorAll('#rsvpLlegada [data-dia]');
  llBtns.forEach(function(b){b.addEventListener('click',function(){llegada=b.dataset.dia;llBtns.forEach(function(x){x.classList.toggle('on',x===b)})})});
  function cerrado(){return frozen||!fechaLista||anulada||bloqueado;}
  function fijarFecha(iso,desdePanel){
    var lim=desdePanel?(iso?new Date(iso).getTime():null):RESPALDO;
    if(lim!==null&&isNaN(lim))lim=RESPALDO;
    fechaLista=true;
    frozen=lim!==null&&Date.now()>lim;
  }

  var ultimoFb=null,btnModo='confirmar';
  var BTN={confirmar:['Confirmar asistencia','Confirm attendance'],actualizar:['Actualizar respuesta','Update response'],enviando:['Enviando...','Sending...'],cerradas:['Confirmaciones cerradas','Responses closed'],limite:['Fecha l\u00edmite alcanzada','Deadline reached']};
  function pintaBtn(m){if(m)btnModo=m;btnText.textContent=T(BTN[btnModo][0],BTN[btnModo][1]);}
  function setFb(msg,col){ultimoFb=[msg,col];fb.textContent=(msg&&msg.push)?T(msg[0],msg[1]):(msg||'');fb.style.color=col||'var(--text)';}

  /* ---- Códigos QR (el panel los entrega cuando la familia los genera) ---- */
  var qrSec=document.getElementById('mqrSec'),qrTrack=document.getElementById('mqrTrack'),qrDots=document.getElementById('mqrDots');
  var qrCards=[],qrIdx=0,qrGen=0;
  function conQrLib(cb){
    if(window.QRCode)return cb();
    var sc=document.getElementById('qrcode-lib');
    if(!sc){sc=document.createElement('script');sc.id='qrcode-lib';sc.src=QR_LIB;document.head.appendChild(sc);}
    sc.addEventListener('load',function(){if(window.QRCode)cb();});
  }
  function qrIrA(i,suave){
    var c=qrCards[i];if(!c)return;
    qrTrack.scrollTo({left:c.offsetLeft-(qrTrack.clientWidth-c.clientWidth)/2,behavior:suave===false?'auto':'smooth'});
  }
  function qrMarcar(){
    if(!qrCards.length)return;
    var centro=qrTrack.scrollLeft+qrTrack.clientWidth/2,mejor=0,dist=Infinity;
    qrCards.forEach(function(c,i){var d=Math.abs(c.offsetLeft+c.clientWidth/2-centro);if(d<dist){dist=d;mejor=i;}});
    qrIdx=mejor;
    qrCards.forEach(function(c,i){c.classList.toggle('is-active',i===mejor);});
    Array.prototype.forEach.call(qrDots.children,function(d,k){d.classList.toggle('is-active',k===mejor);});
    document.getElementById('mqrCount').textContent=T('Pase ','Pass ')+(mejor+1)+T(' de ',' of ')+qrCards.length;
    document.getElementById('mqrPrev').disabled=mejor===0;
    document.getElementById('mqrNext').disabled=mejor===qrCards.length-1;
  }
  (function(){
    var raf=0;
    qrTrack.addEventListener('scroll',function(){if(raf)return;raf=requestAnimationFrame(function(){raf=0;qrMarcar();});},{passive:true});
    document.getElementById('mqrPrev').addEventListener('click',function(){qrIrA(Math.max(0,qrIdx-1));});
    document.getElementById('mqrNext').addEventListener('click',function(){qrIrA(Math.min(qrCards.length-1,qrIdx+1));});
  })();
  function ocultaQrs(){qrGen++;ultimosQrs=null;qrSec.style.display='none';}
  function pintaQrs(qrs,pendientes){
    var g=++qrGen;ultimosQrs=[qrs,pendientes];
    document.getElementById('mqrTitle').textContent=T('Tus códigos de acceso','Your access codes');
    var hint=document.getElementById('mqrHint'),car=document.getElementById('mqrCarousel'),foot=document.getElementById('mqrFoot');
    qrTrack.innerHTML='';qrDots.innerHTML='';qrCards=[];
    if(!qrs||!qrs.length){
      if(!pendientes){qrSec.style.display='none';return;}
      hint.textContent=T('Tus códigos de acceso aparecerán aquí cuando se acerque el evento. Vuelve a abrir tu invitación unos días antes.','Your access codes will appear here closer to the event. Open your invitation again a few days before.');
      car.style.display='none';foot.style.display='none';qrSec.style.display='block';return;
    }
    hint.textContent=qrs.length===1?T('Presenta este código en la entrada.','Show this code at the entrance.'):T('Presenta un código por persona en la entrada.','Show one code per person at the entrance.');
    car.style.display='';foot.style.display='';qrSec.style.display='block';
    var single=qrs.length<2;car.classList.toggle('is-single',single);foot.classList.toggle('is-single',single);
    conQrLib(function(){
      if(g!==qrGen)return;
      qrTrack.innerHTML='';qrDots.innerHTML='';qrCards=[];
      qrs.forEach(function(q,i){
        var card=document.createElement('div');card.className='mqr-card';
        var img=document.createElement('img');img.className='mqr-img';img.alt=T('Código QR de ','QR code for ')+q.nombre_persona;img.width=150;img.height=150;card.appendChild(img);
        var nm=document.createElement('p');nm.className='mqr-name';nm.textContent=q.nombre_persona;card.appendChild(nm);
        if(q.mesa){var me=document.createElement('p');me.className='mqr-mesa';me.textContent=T('Mesa ','Table ')+q.mesa;card.appendChild(me);}
        var cod=document.createElement('p');cod.className='mqr-code';cod.textContent=T('Código de respaldo','Backup code');
        var sp=document.createElement('span');sp.textContent=q.codigo;cod.appendChild(sp);card.appendChild(cod);
        var dl=document.createElement('a');dl.className='mqr-dl';dl.textContent=T('Descargar','Download');dl.download='Pase Boda Eduardo y Analy - '+q.nombre_persona+'.png';card.appendChild(dl);
        window.QRCode.toDataURL(q.codigo,{width:480,margin:2,errorCorrectionLevel:'M',color:{dark:'#4A2C17',light:'#FFFFFF'}},function(err,url){if(err)return;img.src=url;dl.href=url;});
        card.addEventListener('click',function(e){if(i!==qrIdx&&e.target!==dl)qrIrA(i);});
        qrTrack.appendChild(card);qrCards.push(card);
        var dot=document.createElement('button');dot.type='button';dot.setAttribute('aria-label',(i+1)+'');
        dot.addEventListener('click',function(){qrIrA(i);});qrDots.appendChild(dot);
      });
      qrIdx=0;requestAnimationFrame(function(){qrIrA(0,false);qrMarcar();});
    });
  }

  function pintaEncabezado(){
    if(urlPara)holaEl.textContent=T('\u00a1Hola, ','Hi, ')+urlPara+'!';
    numEl.textContent=pasesAsignados;
    pasesWrap.style.display=urlPara?'block':'none';
  }

  function renderFields(){
    Array.prototype.forEach.call(fieldsEl.querySelectorAll('input'),function(inp,i){savedNames[i]=inp.value;});
    fieldsEl.innerHTML='';
    for(var i=0;i<pasesAUsar;i++){
      var inp=document.createElement('input');
      inp.type='text';
      inp.placeholder=pasesAUsar===1?T('Tu nombre completo','Your full name'):T('Nombre completo del invitado ','Full name of guest ')+(i+1);
      inp.setAttribute('aria-label',inp.placeholder);
      inp.autocomplete='off';inp.maxLength=60;inp.disabled=cerrado();
      /* Sin prellenar con el nombre de la invitación: "Familia X" no es una persona */
      inp.value=savedNames[i]||'';
      (function(idx){inp.addEventListener('input',function(){savedNames[idx]=this.value;this.classList.remove('rsvp-input-falta');});})(i);
      fieldsEl.appendChild(inp);
    }
  }

  function pintaContador(){
    var cerradoAhora=cerrado();
    contValor.textContent=pasesAUsar;
    btnMenos.disabled=cerradoAhora||pasesAUsar<=1;
    btnMas.disabled=cerradoAhora||pasesAUsar>=pasesAsignados;
    contNota.textContent=pasesAsignados===1
      ?T('Tienes 1 pase reservado para ti.','You have 1 pass reserved for you.')
      :T('Tienes '+pasesAsignados+' pases reservados. Confirma el nombre y número de pases que vayas a ocupar.','You have '+pasesAsignados+' passes reserved. Confirm the name and number of passes you will use.');
    var multi=pasesAsignados>1;
    contBox.style.display=multi?'flex':'none';
    contPie.style.display=multi?'block':'none';
    contPie.textContent=pasesAUsar>=pasesAsignados?T('Estás usando todos tus pases','You are using all your passes'):pasesAUsar+T(' de ',' of ')+pasesAsignados+T(' pases',' passes');
  }
  function setPases(n){
    n=Math.max(1,Math.min(pasesAsignados,n));
    if(n===pasesAUsar)return;
    pasesAUsar=n;pintaContador();renderFields();setFb('');
  }
  btnMenos.addEventListener('click',function(){if(!cerrado())setPases(pasesAUsar-1);});
  btnMas.addEventListener('click',function(){if(!cerrado())setPases(pasesAUsar+1);});

  function select(e){
    estado=e;
    btnYes.classList.toggle('on',e==='confirmado');
    btnNo.classList.toggle('on',e==='declino');
    if(e==='confirmado'){
      contWrap.style.display='block';pintaContador();renderFields();fieldsEl.style.display='block';
    }else{
      contWrap.style.display='none';fieldsEl.style.display='none';
    }
  }
  btnYes.addEventListener('click',function(){if(!cerrado()){select('confirmado');setFb('');}});
  btnNo.addEventListener('click',function(){if(!cerrado()){select('declino');setFb('');}});

  var ultimoGracias=null;
  function mostrarGracias(e,nombres,qrs,pendientes){
    ultimoGracias=[e,nombres];
    if(e==='confirmado')pintaQrs(qrs||[],pendientes);else ocultaQrs();
    if(e==='confirmado'){
      gTitle.textContent=T('\u00a1Gracias por confirmar!','Thank you for confirming!');
      gSub.textContent=nombres.length===1
        ?T('Te esperamos, ','We look forward to seeing you, ')+nombres[0]+'.'
        :T('Confirmamos '+nombres.length+' lugares: ','We confirmed '+nombres.length+' seats: ')+nombres.join(', ')+'.';
    }else{
      gTitle.textContent=T('Gracias por avisarnos','Thank you for letting us know');
      gSub.textContent=T('Lamentamos que no puedas acompa\u00f1arnos. Te vamos a extra\u00f1ar.','We are sorry you can\u2019t join us. We will miss you.');
    }
    bandeja.style.display='none';
    gracias.style.display='block';
    editarBtn.disabled=cerrado();
    editarBtn.style.display=(bloqueado||anulada)?'none':'';
    setFb('');
  }
  editarBtn.addEventListener('click',function(){
    if(cerrado())return;
    gracias.style.display='none';qrSec.style.display='none';bandeja.style.display='block';setFb('');
  });

  function cierra(msg){
    btn.disabled=true;btnYes.disabled=true;btnNo.disabled=true;btnMenos.disabled=true;btnMas.disabled=true;
    Array.prototype.forEach.call(fieldsEl.querySelectorAll('input'),function(inp){inp.disabled=true;});
    msgEl.disabled=true;
    if(msg)setFb(msg,ROJO);
  }
  function anular(msg){anulada=true;editarBtn.style.display='none';pasesWrap.style.display='none';pintaBtn('confirmar');cierra(msg);}
  function abre(){
    btn.disabled=false;btnYes.disabled=false;btnNo.disabled=false;msgEl.disabled=false;
    msgWrap.style.display='block';editarBtn.disabled=false;
    pintaBtn(respondido?'actualizar':'confirmar');
    if(estado==='confirmado'){pintaContador();renderFields();}
  }
  function cierraPorBloqueo(){
    bloqueado=true;editarBtn.style.display='none';
    pintaBtn('cerradas');
    cierra(['Las confirmaciones de esta invitaci\u00f3n ya est\u00e1n cerradas. Si necesitas un cambio, contacta a la familia.','Responses for this invitation are closed. If you need a change, please contact the family.']);
  }
  /* Abre o cierra según la fecha del panel (también reabre si la ampliaron) */
  function applyFreeze(){
    if(anulada||bloqueado)return;
    if(frozen){
      editarBtn.disabled=true;pintaBtn('limite');
      cierra('');setFb(['El periodo de confirmaci\u00f3n ya cerr\u00f3.','The response period has closed.'],'var(--gold-deep)');
      return;
    }
    if(urlPara&&fechaLista)abre();
  }


  window.refrescarRsvpIdioma=function(){
    pintaEncabezado();pintaBtn();
    if(contWrap.style.display==='block')pintaContador();
    Array.prototype.forEach.call(fieldsEl.querySelectorAll('input'),function(inp,i){
      inp.placeholder=pasesAUsar===1?T('Tu nombre completo','Your full name'):T('Nombre completo del invitado ','Full name of guest ')+(i+1);
      inp.setAttribute('aria-label',inp.placeholder);});
    var fbPrev=ultimoFb;
    if(ultimoGracias){var g=gracias.style.display,q=ultimosQrs,qsd=qrSec.style.display;mostrarGracias(ultimoGracias[0],ultimoGracias[1],q?q[0]:[],q?q[1]:false);gracias.style.display=g;bandeja.style.display=(g==='block')?'none':'block';qrSec.style.display=(g==='block')?qsd:'none';}
    if(fbPrev)setFb(fbPrev[0],fbPrev[1]);
  };
  pintaEncabezado();pintaBtn();
  btn.disabled=true;btnYes.disabled=true;btnNo.disabled=true;

  if(urlPara){
    fetch(PANEL_API+'?nombre='+encodeURIComponent(urlPara)+'&url_boda='+encodeURIComponent(RSVP_URL))
      .then(function(r){return r.json();})
      .then(function(resp){
        var boda=resp&&resp.boda;
        fijarFecha(boda?boda.fecha_limite_rsvp:null,!!boda);
        var d=resp&&resp.invitado;
        /* Si el panel no la tiene (o la borraron) no se deja confirmar */
        if(!d){
          anular(['Esta invitaci\u00f3n ya no est\u00e1 disponible. Contacta a la familia.','This invitation is no longer available. Please contact the family.']);
          return;
        }
        if(d.mensaje){var mm=/^Llega: ([^·]+?)(?: · |$)/.exec(d.mensaje);if(mm){llegada=mm[1];llBtns.forEach(function(x){x.classList.toggle('on',x.dataset.dia===llegada)})}msgEl.value=d.mensaje.replace(/^Llega: [^·]+?(?: · |$)/,'')}
        if(typeof d.pases==='number'&&d.pases>0&&d.pases<=20)pasesAsignados=d.pases;
        if(pasesAUsar>pasesAsignados)pasesAUsar=pasesAsignados;
        pintaEncabezado();
        respondido=d.estado==='confirmado'||d.estado==='declino';
        if(respondido){
          if(d.nombres_confirmados&&d.nombres_confirmados.length)savedNames=d.nombres_confirmados.slice();
          /* El contador arranca en cuántos pases había ocupado antes */
          pasesAUsar=Math.min(pasesAsignados,Math.max(1,savedNames.length));
          select(d.estado);
          var qrs=resp.qrs||[];
          var pend=d.estado==='confirmado'&&!qrs.length&&!(boda&&boda.qrs_generados_en);
          mostrarGracias(d.estado,d.nombres_confirmados||[],qrs,pend);
        }
        applyFreeze();
      })
      .catch(function(){
        fijarFecha(null,false);
        setFb(['No pudimos cargar tu invitaci\u00f3n. Recarga la p\u00e1gina.','We could not load your invitation. Please reload the page.'],ROJO);
        applyFreeze();
      });
  }else{
    /* Sin link personalizado no hay invitación que actualizar */
    cierra(['Abre el enlace personalizado que te enviaron para confirmar tu asistencia.','Open the personal link you received to confirm your attendance.']);
  }

  btn.addEventListener('click',function(){
    if(cerrado()||!urlPara||btn.disabled)return;
    if(!estado){setFb(['Por favor elige si podr\u00e1s acompa\u00f1arnos.','Please choose whether you can join us.'],ROJO);return;}
    var nombres=[];
    if(estado==='confirmado'){
      var inputs=fieldsEl.querySelectorAll('input');
      for(var i=0;i<inputs.length;i++){var v=inputs[i].value.trim();if(v)nombres.push(v);}
      if(!nombres.length){setFb(['Escribe al menos un nombre.','Please write at least one name.'],ROJO);return;}
      /* Dos personas en un solo campo ("Ana & Luis") se guardaban como UNA */
      for(var d=0;d<inputs.length;d++){
        if(/[&\/+,]|\sand\s/i.test(inputs[d].value.trim())){
          inputs[d].classList.add('rsvp-input-falta');
          setFb(['Escribe un solo nombre por campo. Si asisten m\u00e1s personas, sube el contador y escribe cada nombre en su campo.','Write one name per field. If more people are coming, raise the counter and write each name in its own field.'],ROJO);
          inputs[d].focus({preventScroll:true});return;
        }
      }
      if(nombres.length<pasesAUsar){
        var faltan=pasesAUsar-nombres.length,primero=null;
        for(var k=0;k<inputs.length;k++){
          var vacio=!inputs[k].value.trim();
          inputs[k].classList.toggle('rsvp-input-falta',vacio);
          if(vacio&&!primero)primero=inputs[k];
        }
        setFb(['Elegiste '+pasesAUsar+' pases pero escribiste '+nombres.length+' nombre'+(nombres.length===1?'':'s')+'. Escribe '+(faltan===1?'el nombre que falta':'los '+faltan+' nombres que faltan')+' o baja el contador a los pases que vas a utilizar.','You chose '+pasesAUsar+' passes but wrote '+nombres.length+' name'+(nombres.length===1?'':'s')+'. Write '+(faltan===1?'the missing name':'the '+faltan+' missing names')+' or lower the counter to the passes you will use.'],ROJO);
        if(primero)primero.focus({preventScroll:true});
        return;
      }
    }
    btn.disabled=true;pintaBtn('enviando');setFb('');
    fetch(PANEL_API,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        nombre:urlPara,
        url_boda:RSVP_URL,
        estado:estado,
        pases_confirmados:estado==='confirmado'?nombres.length:0,
        nombres_confirmados:estado==='confirmado'?nombres:[],
        mensaje:(llegada?'Llega: '+llegada+(msgEl.value.trim()?' · ':''):'')+msgEl.value
      })
    })
    .then(function(r){return r.json().catch(function(){return null;}).then(function(d){return {ok:r.ok,d:d};});})
    .then(function(res){
      btn.disabled=false;
      /* Solo se da por registrada si el panel la guardó de verdad */
      if(res.ok&&res.d&&res.d.ok){
        respondido=true;
        pintaBtn('actualizar');
        savedNames=nombres.slice();
        mostrarGracias(estado,nombres,res.d.qrs||[],!!res.d.qrs_pendientes);
        return;
      }
      pintaBtn(respondido?'actualizar':'confirmar');
      var err=res.d&&res.d.error;
      if(err==='rsvp_cerrado'){frozen=true;applyFreeze();return;}
      if(err==='invitacion_no_disponible'){anular(['Esta invitaci\u00f3n ya no est\u00e1 disponible. Contacta a la familia.','This invitation is no longer available. Please contact the family.']);return;}
      if(err==='respuestas_cerradas'){cierraPorBloqueo();return;}
      setFb(
        err==='no_match'
          ?['No pudimos identificar tu invitaci\u00f3n. Abre el enlace personalizado que te enviaron; ese es el \u00fanico que registra tu confirmaci\u00f3n.','We could not identify your invitation. Open the personal link you received; it is the only one that records your response.']
          :err==='invitacion_borrada'
            ?['Esta invitaci\u00f3n ya no est\u00e1 activa. Contacta a la familia para que te env\u00eden un enlace nuevo.','This invitation is no longer active. Please contact the family for a new link.']
            :['Hubo un problema al enviar. Int\u00e9ntalo de nuevo.','There was a problem sending your response. Please try again.'],
        ROJO);
    })
    .catch(function(){
      btn.disabled=false;pintaBtn(respondido?'actualizar':'confirmar');
      setFb(['Sin conexi\u00f3n. Verifica tu internet e int\u00e9ntalo de nuevo.','No connection. Check your internet and try again.'],ROJO);
    });
  });
})();
