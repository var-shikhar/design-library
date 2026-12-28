document.addEventListener('DOMContentLoaded',function(){
  var bs=[].slice.call(document.querySelectorAll('.levels button')),cells=[].slice.call(document.querySelectorAll('.price-cell')),live=document.getElementById('lvl-live');
  var names=['Stylist','Senior','Master'],reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  bs.forEach(function(b){b.addEventListener('click',function(){var l=+b.dataset.l;bs.forEach(function(x){x.setAttribute('aria-pressed',x===b)});
    cells.forEach(function(c,i){var v=c.dataset.p.split(',')[l];if(reduce){c.textContent='£'+v;return}
      setTimeout(function(){c.classList.add('swap');setTimeout(function(){c.textContent='£'+v;c.classList.remove('swap')},200)},i*18)});
    live.textContent='Showing '+names[l]+' prices.'})});
});
