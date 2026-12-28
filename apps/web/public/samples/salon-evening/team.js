document.addEventListener('DOMContentLoaded',function(){
  var bs=[].slice.call(document.querySelectorAll('.filter button')),ps=[].slice.call(document.querySelectorAll('.person')),live=document.getElementById('team-live');
  bs.forEach(function(b){b.addEventListener('click',function(){var t=b.dataset.t;bs.forEach(function(x){x.setAttribute('aria-pressed',x===b)});var n=[];
    ps.forEach(function(p){var ok=t==='all'||p.dataset.tags.split('|').indexOf(t)>-1;p.classList.toggle('dim',!ok);if(ok)n.push(p.querySelector('h3').textContent.split(' ')[0])});
    live.textContent=t==='all'?'Showing all eleven.':(n.length?'Good with '+t+': '+n.join(', ')+'.':'Nobody listed for that yet; choose Any stylist when you book.')})});
});
