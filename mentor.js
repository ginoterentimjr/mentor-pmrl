(function(){
"use strict";
var API=window.MENTOR_API||"";
function $(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
var raiz=document.querySelector("[data-mentor]"),entrada=document.querySelector("[data-entrada]");
var lista=raiz.querySelector("[data-mentor-lista]"),form=raiz.querySelector("[data-mentor-form]"),campo=form.querySelector("textarea"),
    botao=form.querySelector("button[type=submit]"),chips=raiz.querySelector("[data-mentor-chips]"),status=raiz.querySelector("[data-mentor-status]"),
    limpar=raiz.querySelector("[data-mentor-limpar]"),STATUS="on-line · GNDIA";
var K="mentorpmrl:pessoa";
function ler(){try{return JSON.parse(localStorage.getItem(K)||"null")}catch(e){return null}}
function gravar(p){try{localStorage.setItem(K,JSON.stringify(p))}catch(e){}}
function novoId(){var a=new Uint8Array(12);(window.crypto||window.msCrypto).getRandomValues(a);return Array.prototype.map.call(a,function(x){return ("0"+x.toString(36)).slice(-2)}).join("").slice(0,24)}
function chamar(d){return fetch(API,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(d),redirect:"follow"}).then(function(r){return r.json()})}
function esc(t){return String(t==null?"":t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}
function formatar(t){
  var blocos=esc(t).split(/\n{2,}/),out=[],li=/^\s*([-•]|\d+[.)])\s+/;
  blocos.forEach(function(b){
    var ls=b.split("\n"),txt=[],itens=[],ord=false;
    function fechaTxt(){if(txt.length){out.push("<p>"+txt.join("<br>")+"</p>");txt=[]}}
    function fechaLista(){if(itens.length){out.push((ord?"<ol>":"<ul>")+itens.map(function(x){return "<li>"+x+"</li>"}).join("")+(ord?"</ol>":"</ul>"));itens=[]}}
    ls.forEach(function(l){if(li.test(l)){fechaTxt();if(!itens.length)ord=/^\s*\d/.test(l);itens.push(l.replace(li,""))}else{fechaLista();txt.push(l)}});
    fechaTxt();fechaLista();
  });
  return out.join("").replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");
}
var ERRO={config:"O mentor ainda está sendo configurado. Tente de novo em alguns minutos.",
  limite:"Você chegou ao limite de mensagens de hoje. A conversa continua amanhã.",
  api:"O mentor não respondeu agora. Tente de novo em alguns segundos.",identidade:"Escreva o seu nome para começar.",
  servico:"O serviço não respondeu. Tente de novo em alguns segundos.",rede:"Sem conexão com o serviço. Confira a internet e tente de novo."};
var AVISO_LIMPO="A tela foi limpa. O mentor continua lembrando da conversa.";
function horaAgora(){return new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}
function hhmm(h){var m=/(\d{2}:\d{2})/.exec(h||"");return m?m[1]:horaAgora()}
function rolar(){lista.scrollTop=lista.scrollHeight}
function balao(papel,texto,hora){
  var d=document.createElement("div");d.className="zap__msg zap__msg--"+(papel==="mentor"?"mentor":"pessoa");
  d.innerHTML='<div class="zap__txt">'+(papel==="mentor"?formatar(texto):"<p>"+esc(texto).replace(/\n/g,"<br>")+"</p>")+'</div>'+
    '<div class="zap__meta">'+(papel==="mentor"?'<button type="button" class="zap__copiar" data-copiar>Copiar</button>':'')+'<span>'+esc(hora||horaAgora())+'</span>'+
    (papel!=="mentor"?'<span class="zap__visto" aria-label="enviada">✓✓</span>':'')+'</div>';
  if(papel==="mentor"){d.querySelector("[data-copiar]").addEventListener("click",function(ev){var b=ev.currentTarget;try{navigator.clipboard.writeText(texto).then(function(){b.textContent="Copiado";setTimeout(function(){b.textContent="Copiar"},1800)})}catch(e){}})}
  lista.appendChild(d);rolar();return d;
}
function aviso(t){var d=document.createElement("div");d.className="zap__aviso";d.innerHTML=t;lista.appendChild(d);rolar();return d}
function digitando(on){
  var el=lista.querySelector(".zap__digitando");
  if(on&&!el){el=document.createElement("div");el.className="zap__msg zap__msg--mentor zap__digitando";el.innerHTML='<span></span><span></span><span></span>';lista.appendChild(el);rolar()}
  if(!on&&el)el.remove();status.textContent=on?"digitando…":STATUS;
}
var p=ler(),hist=[],ocupado=false;
var regua=document.querySelector("[data-regua]");
/* ditado por voz: o navegador transcreve a fala no campo; a pessoa confere e envia */
(function(){
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition,mic=form.querySelector("[data-mentor-mic]");
  if(!SR||!mic)return;
  mic.hidden=false;
  var rec=null,base="",ouvindo=false,aviso=null;
  function parar(){if(rec){try{rec.stop()}catch(e){}}}
  function estado(on){ouvindo=on;form.classList.toggle("zap__barra--ouvindo",on);
    mic.setAttribute("aria-label",on?"Parar de ouvir":"Falar em vez de escrever");
    if(on&&!aviso){aviso=document.createElement("div");aviso.className="zap__ouvindo";aviso.textContent="Ouvindo… fale com calma e toque no microfone para terminar. Depois confira o texto e envie.";form.parentNode.insertBefore(aviso,form)}
    if(!on&&aviso){aviso.remove();aviso=null}}
  mic.addEventListener("click",function(){
    if(ouvindo){parar();return}
    rec=new SR();rec.lang="pt-BR";rec.interimResults=true;rec.continuous=true;
    base=campo.value?campo.value.replace(/\s*$/," "):"";
    rec.onresult=function(ev){var fim="",meio="";for(var i=0;i<ev.results.length;i++){var r=ev.results[i];if(r.isFinal)fim+=r[0].transcript;else meio+=r[0].transcript}
      campo.value=(base+fim+meio).replace(/\s+/g," ").replace(/^\s/,"");campo.dispatchEvent(new Event("input"))};
    rec.onerror=function(ev){if(ev.error==="not-allowed"||ev.error==="service-not-allowed"){campo.placeholder="Permita o microfone neste site para falar, ou escreva aqui."}};
    rec.onend=function(){estado(false);rec=null;campo.focus()};
    try{rec.start();estado(true)}catch(e){estado(false)}
  });
  form.addEventListener("submit",function(){if(ouvindo)parar()},true);
})();
function atualizarRegua(){
  var inicio=hist.some(function(m){return m.papel!=="mentor"});
  $("[data-chip-inicio]",chips).forEach(function(b){b.hidden=inicio});
  if(!regua)return;
  var agora=0,nivel=0;
  hist.forEach(function(m){if(m.papel!=="mentor")return;var t=String(m.texto||"").replace(/\*/g,"");
    var re=/Analisando o PMRL (\d)|Resultado:\s*PMRL (\d)/gi,a;
    while((a=re.exec(t))){if(a[1]){agora=+a[1];nivel=0}else{nivel=+a[2];agora=0}}});
  var fichaPos=-1,resPos=-1;hist.forEach(function(m,i){if(m.papel!=="mentor")return;var tx=String(m.texto||"");
    if(/Resultado:\s*\**\s*PMRL \d/i.test(tx.replace(/\*/g,"")))resPos=i;
    if(/Decis(õ|o)es avaliadas/i.test(tx))fichaPos=i;});
  var bf=lista.querySelector("[data-ver-ficha]");
  var mostrar=nivel&&resPos>fichaPos&&!ocupado&&hist.length&&hist[hist.length-1].papel==="mentor";
  if(mostrar&&!bf){bf=document.createElement("div");bf.className="zap__ficha";bf.setAttribute("data-ver-ficha","");
    bf.innerHTML='<button type="button">Ver a ficha final</button>';
    bf.querySelector("button").addEventListener("click",function(){bf.remove();falar("Ver a ficha final")});
    lista.appendChild(bf);rolar()}
  if(!mostrar&&bf)bf.remove();
  var alvo=nivel||agora;
  $(".regua__n",regua).forEach(function(el){var n=+el.getAttribute("data-n");
    el.classList.toggle("ok",n<alvo);el.classList.toggle("agora",!nivel&&n===agora);el.classList.toggle("nivel",n===nivel);
    if(n===alvo&&regua.getAttribute("data-alvo")!==String(alvo)){el.classList.remove("chegou");void el.offsetWidth;el.classList.add("chegou")}});
  regua.setAttribute("data-alvo",String(alvo));
  regua.style.setProperty("--rp",alvo||0);regua.classList.toggle("regua--ativa",!!alvo);
  var leg=regua.querySelector("[data-regua-leg]");
  leg.innerHTML=nivel?"Nível<b>PMRL "+nivel+"</b>":(agora?"Analisando<b>PMRL "+agora+"</b>":"Os nove níveis");
}

function ocupar(on){ocupado=on;botao.disabled=on;$("button",chips).forEach(function(b){b.disabled=on})}
function falar(texto,abrindo){
  if(ocupado||!p)return;
  if(!abrindo){hist.push({papel:"pessoa",texto:texto});balao("pessoa",texto);atualizarRegua()}
  ocupar(true);digitando(true);
  chamar({acao:"mentor",id:p.id,nome:p.nome,mensagens:hist.slice(-30)}).then(function(r){
    digitando(false);ocupar(false);
    if(!r||!r.ok){aviso(ERRO[(r&&r.erro)||"servico"]||ERRO.servico);if(!abrindo)hist.pop();return}
    hist.push({papel:"mentor",texto:r.resposta});balao("mentor",r.resposta,hhmm(r.hora));atualizarRegua();
  }).catch(function(){digitando(false);ocupar(false);aviso(ERRO.rede);if(!abrindo)hist.pop()});
}
function marca(m){return (m.papel||"")+"|"+String(m.texto||"").slice(0,120)}
function iniciar(){
  entrada.hidden=true;raiz.hidden=false;
  if(!API){aviso("O mentor está sendo preparado e abre na aula de 7 de dezembro.");form.hidden=true;chips.hidden=true;return}
  aviso("Carregando a conversa…");
  chamar({acao:"historico",id:p.id}).then(function(r){
    lista.innerHTML="";
    if(r&&r.ok&&r.mensagens&&r.mensagens.length){
      var mk=null,desde=-1;try{mk=localStorage.getItem(K+":limpo")}catch(e){}
      if(mk){for(var i=r.mensagens.length-1;i>=0;i--){if(marca(r.mensagens[i])===mk){desde=i;break}}}
      if(desde>=0)aviso(AVISO_LIMPO);
      r.mensagens.forEach(function(m,i){hist.push({papel:m.papel,texto:m.texto});if(i>desde)balao(m.papel,m.texto,hhmm(m.hora))});atualizarRegua();
    }else falar("",true);
  }).catch(function(){lista.innerHTML="";aviso(ERRO.rede)});
}
entrada.addEventListener("submit",function(ev){ev.preventDefault();var n=entrada.querySelector("input").value.replace(/\s+/g," ").trim();if(!n)return;p={id:novoId(),nome:n.slice(0,80)};gravar(p);iniciar()});
if(p&&p.id&&p.nome)iniciar();else{raiz.hidden=true;entrada.hidden=false;entrada.querySelector("input").focus()}
limpar.addEventListener("click",function(){
  if(!hist.length||ocupado)return;
  if(!window.confirm("Limpar a conversa da tela? O mentor continua lembrando do que vocês conversaram."))return;
  try{localStorage.setItem(K+":limpo",marca(hist[hist.length-1]))}catch(e){}
  lista.innerHTML="";aviso(AVISO_LIMPO);
});
form.addEventListener("submit",function(ev){ev.preventDefault();var t=campo.value.trim();if(!t||ocupado)return;campo.value="";ajustar();falar(t)});
campo.addEventListener("keydown",function(ev){if(ev.key==="Enter"&&!ev.shiftKey){ev.preventDefault();form.requestSubmit?form.requestSubmit():form.dispatchEvent(new Event("submit"))}});
function ajustar(){campo.style.height="auto";campo.style.height=Math.min(campo.scrollHeight,140)+"px"}
campo.addEventListener("input",ajustar);
$("[data-chip]",chips).forEach(function(b){b.addEventListener("click",function(){falar(b.getAttribute("data-chip"))})});
})();
