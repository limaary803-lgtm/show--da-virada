(function(){
  var q=new URLSearchParams(location.search);
  // The public URL opens the shared convoy; only ?teste=1 opens independent practice.
  if(q.get('teste')==='1'){
    document.querySelector('.registration-card h1').textContent='Painel de teste';
    document.querySelector('.registration-card > p').textContent='Escolha uma moto e experimente o percurso sem alterar o evento.';
    document.getElementById('entry-handle-wrap').hidden=true;document.getElementById('entry-handle').required=false;
  } else {
    ['atv','repsol93'].forEach(function(id){var o=document.querySelector('#entry-bike option[value="'+id+'"]');if(o)o.remove()});
  }
  var ready=false,retry=document.getElementById('boot-retry'),message=document.getElementById('join-status'),button=document.getElementById('join-button');
  var timer=setTimeout(function(){if(!ready){message.textContent='O carregamento está demorando. Aguarde ou tente novamente.';retry.hidden=false;}},15000);
  retry.onclick=function(){location.reload()};
  window.roleBootReady=function(){ready=true;clearTimeout(timer);retry.hidden=true};
  window.roleBootFailed=function(error){if(ready)return;clearTimeout(timer);button.disabled=true;message.textContent='Não foi possível iniciar o jogo. Toque em Tentar novamente.';document.getElementById('garage-status').textContent='Prévia aguardando inicialização';retry.hidden=false;console.error('Inicialização do Rolê',error)};
  window.addEventListener('error',function(e){if(e.error&&!ready)window.roleBootFailed(e.error)});
  if(!Object.hasOwn)Object.hasOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};
  if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{value:function(i){i=Math.trunc(i)||0;if(i<0)i+=this.length;return this[i]}});
  if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(){while(this.firstChild)this.removeChild(this.firstChild);this.append.apply(this,arguments)};
})();