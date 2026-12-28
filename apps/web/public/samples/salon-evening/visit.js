document.addEventListener('DOMContentLoaded',function(){
  var $=function(id){return document.getElementById(id)},dw=new Date().getDay(),row=document.querySelector('.hours tr[data-d="'+dw+'"]');if(row)row.classList.add('today');
  // route draws as the map scrolls into view (scroll-linked, reversible)
  var map=$('map'),fade=map.querySelector('.route-fade'),paths=[].slice.call(map.querySelectorAll('.route-draw'));
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){var r0=map.getBoundingClientRect();
    if(r0.top>innerHeight*.6){document.documentElement.classList.add('js-route');
      var upd=function(){var r=map.getBoundingClientRect(),p=Math.min(1,Math.max(0,(innerHeight-r.top)/(innerHeight*.7)));paths.forEach(function(pt){pt.style.setProperty('--dash',(900*(1-p)).toFixed(0))});if(fade)fade.style.opacity=Math.max(0,(p-.5)*2).toFixed(2)};
      addEventListener('scroll',function(){requestAnimationFrame(upd)},{passive:true});upd()}}
  var f=$('c-form');f.addEventListener('submit',function(e){e.preventDefault();
    var ok=MF.check(f,[{el:$('c-name'),ok:function(){return $('c-name').value.trim().length>1}},{el:$('c-email'),ok:function(){return MF.email($('c-email').value)}},{el:$('c-topic'),ok:function(){return!!$('c-topic').value}},{el:$('c-msg'),ok:function(){return $('c-msg').value.trim().length>=10}}]);
    if(!ok)return;$('cc-name').textContent=$('c-name').value.trim().split(' ')[0];$('cc-email').textContent=$('c-email').value;$('cc-sum').textContent='About: '+$('c-topic').value+'. “'+$('c-msg').value.trim().slice(0,160)+'”';
    f.hidden=true;var c=$('c-confirm');c.classList.add('show');c.focus({preventScroll:true});window.scrollTo({top:c.getBoundingClientRect().top+scrollY-110,behavior:'instant'})});
});
