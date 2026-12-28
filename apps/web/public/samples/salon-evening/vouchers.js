document.addEventListener('DOMContentLoaded',function(){
  var $=function(id){return document.getElementById(id)},f=$('v-form'),card=$('vcard');
  function amt(){var r=f.querySelector('input[name=amt]:checked');if(!r)return 0;return r.value==='other'?+$('v-other').value:+r.value}
  function upd(){var r=f.querySelector('input[name=amt]:checked');$('v-other-w').hidden=!(r&&r.value==='other');var a=amt();$('vc-amt').textContent=a?'£'+a:'£—';
    $('vc-to').textContent=$('v-to').value.trim()?'For '+$('v-to').value.trim():'For someone lovely';$('vc-note').textContent=$('v-note').value.trim()||'Your note appears here.'}
  f.addEventListener('input',upd);f.addEventListener('change',upd);upd();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){card.addEventListener('pointermove',function(e){var r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.setProperty('--rx',(x*10).toFixed(1)+'deg');card.style.setProperty('--ry',(-y*10).toFixed(1)+'deg')});
    card.addEventListener('pointerleave',function(){card.style.setProperty('--rx','0deg');card.style.setProperty('--ry','0deg')})}
  f.addEventListener('submit',function(e){e.preventDefault();var grp=f.querySelector('.chips');
    var ok=MF.check(f,[{el:grp,ok:function(){var a=amt();return a>=25&&a<=500}},{el:$('v-to'),ok:function(){return $('v-to').value.trim().length>0}},{el:$('v-to-email'),ok:function(){return MF.email($('v-to-email').value)}},
      {el:$('v-from'),ok:function(){return $('v-from').value.trim().length>1}},{el:$('v-email'),ok:function(){return MF.email($('v-email').value)}}]);
    if(!ok)return;$('vc-ref').textContent='Voucher code '+MF.ref('GIFT');
    $('vc-sum').innerHTML='£'+amt()+' for <b>'+MF.esc($('v-to').value)+'</b> ('+MF.esc($('v-to-email').value)+'), from '+MF.esc($('v-from').value)+'. Receipt to '+MF.esc($('v-email').value)+'.';
    $('v-area').hidden=true;var c=$('v-confirm');c.classList.add('show');c.focus({preventScroll:true});window.scrollTo({top:c.getBoundingClientRect().top+scrollY-110,behavior:'instant'})});
});
