(function(){
  var d=document,root=d.documentElement;root.classList.add('js');
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.addEventListener('DOMContentLoaded',function(){
    // menu
    var mb=d.querySelector('.menu-btn'),nav=d.getElementById('nav');
    if(mb&&nav){mb.addEventListener('click',function(){var o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o)});
      d.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open')){nav.classList.remove('open');mb.setAttribute('aria-expanded','false');mb.focus()}})}
    // reveals: only things below the fold at load are hidden first
    var items=[].slice.call(d.querySelectorAll('.rv,.rule'));
    if(!reduce&&'IntersectionObserver' in window){
      var vh=window.innerHeight;
      var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
      items.forEach(function(el,i){var r=el.getBoundingClientRect();if(r.top<vh){el.classList.add('in','now')}else{el.style.transitionDelay=(i%4)*70+'ms';io.observe(el)}});
    } else items.forEach(function(el){el.classList.add('in')});
    // the brass light: follows pointer or tap over lit areas
    function setPos(el,e,x,y){var r=el.getBoundingClientRect();el.style.setProperty(x,((e.clientX-r.left)/r.width*100).toFixed(1)+'%');el.style.setProperty(y,((e.clientY-r.top)/r.height*100).toFixed(1)+'%')}
    var lit=[].slice.call(d.querySelectorAll('[data-light],.closing'));
    var mirrors=[].slice.call(d.querySelectorAll('[data-mirror]'));
    var frames=[].slice.call(d.querySelectorAll('[data-lit],.person,.vcard'));
    var pending=null;
    function onMove(e){pending=e;if(onMove.f)return;onMove.f=requestAnimationFrame(function(){onMove.f=0;var ev=pending;
      lit.forEach(function(el){setPos(el,ev,'--lx','--ly')});
      mirrors.forEach(function(el){setPos(el,ev,'--mx','--my');if(!reduce&&!el.hasAttribute('data-journey')){var r=el.getBoundingClientRect();var t=Math.max(-1,Math.min(1,(ev.clientX-(r.left+r.width/2))/(r.width*1.5)));el.style.setProperty('--tilt',(t*7).toFixed(2)+'deg')}});
      frames.forEach(function(el){var r=el.getBoundingClientRect();if(ev.clientY>r.top-200&&ev.clientY<r.bottom+200)setPos(el,ev,'--px','--py')});
    })}
    d.addEventListener('pointermove',onMove,{passive:true});d.addEventListener('pointerdown',onMove,{passive:true});
    // journey: the reflection changes from before to after as you scroll the steps
    var j=d.querySelector('[data-journey]');
    if(j&&!reduce){root.classList.add('js-journey');
      var after=j.querySelector('.reflect-after'),before=j.querySelector('.reflect-before'),steps=[].slice.call(d.querySelectorAll('.steps-j li')),list=d.querySelector('.steps-j'),pol=j.querySelector('.polish');
      function upd(){var r=list.getBoundingClientRect(),vh=window.innerHeight;var p=Math.min(1,Math.max(0,(vh*.55-r.top)/(r.height-vh*.25)));
        after.style.clipPath='inset(0 0 '+((1-p)*100).toFixed(1)+'% 0)';before.style.opacity=(1-p*0.9).toFixed(2);if(pol){var bb=after.getBBox();pol.setAttribute('y',(bb.y+p*bb.height-1.5).toFixed(1));pol.setAttribute('opacity',p>0.02&&p<0.98?'.85':'0')}
        var best=0,bd=1e9;steps.forEach(function(s,i){var sr=s.getBoundingClientRect();var dd=Math.abs(sr.top+sr.height/2-vh*.5);if(dd<bd){bd=dd;best=i}});
        steps.forEach(function(s,i){s.classList.toggle('on',i===best)})}
      window.addEventListener('scroll',function(){requestAnimationFrame(upd)},{passive:true});window.addEventListener('resize',upd);upd();}
    // reading line + contents on long pages
    var rl=d.querySelector('.readline'),toc=[].slice.call(d.querySelectorAll('.toc a'));
    if(rl||toc.length){function rd(){var h=d.body.scrollHeight-window.innerHeight;if(rl)rl.style.setProperty('--read',h>0?(window.scrollY/h).toFixed(3):0);
      var cur=null;toc.forEach(function(a){var s=d.getElementById(a.getAttribute('href').slice(1));if(s&&s.getBoundingClientRect().top<window.innerHeight*.4)cur=a});
      toc.forEach(function(a){a.classList.toggle('on',a===cur)})}
      window.addEventListener('scroll',function(){requestAnimationFrame(rd)},{passive:true});rd();}
  });
  // shared form helper
  window.MF={
    check:function(form,rules){var first=null;rules.forEach(function(r){var f=r.el.closest('.field');var ok=r.ok();if(f)f.classList.toggle('invalid',!ok);if(r.el.setAttribute)r.el.setAttribute('aria-invalid',!ok);if(!ok&&!first)first=r.el});
      if(first){var t=first.matches&&first.matches('input,select,textarea,button')?first:(first.querySelector('input:not([disabled]),button')||first);t.focus();return false}return true},
    email:function(v){return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())},
    ref:function(p){var s='';for(var i=0;i<5;i++)s+='ACDEFHJKMNPRTWXY3479'[Math.floor(Math.random()*20)];return p+'-'+s},
    esc:function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  };
})();
