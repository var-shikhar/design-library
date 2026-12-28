var SVC={"consult": ["Free colour consultation", 20, [0, 0, 0], "colour"], "cuts-0": ["Women\u2019s cut & finish", 60, [48, 58, 72], "cuts"], "cuts-1": ["Men\u2019s cut", 40, [32, 40, 48], "cuts"], "cuts-2": ["Children\u2019s cut (under 12)", 30, [18, 22, 26], "cuts"], "cuts-3": ["Blow-dry & style", 45, [30, 36, 44], "cuts"], "colour-0": ["Balayage", 210, [145, 170, 200], "colour"], "colour-1": ["Half-head highlights", 120, [85, 98, 115], "colour"], "colour-2": ["Full-head colour", 120, [70, 82, 96], "colour"], "colour-3": ["Grey blending", 90, [60, 70, 82], "colour"], "colour-4": ["Colour correction", 240, [180, 210, 240], "colour"], "treat-0": ["Gloss", 30, [28, 32, 38], "treat"], "treat-1": ["Bond repair", 30, [35, 40, 45], "treat"], "treat-2": ["Scalp ritual", 45, [40, 45, 50], "treat"], "bridal-0": ["Occasion up-do", 60, [55, 65, 78], "bridal"], "bridal-1": ["Bridal trial", 90, [85, 95, 120], "bridal"], "bridal-2": ["Bridal morning", 120, [140, 160, 195], "bridal"], "barber-0": ["Skin fade", 45, [28, 28, 28], "barber"], "barber-1": ["Beard shape", 20, [16, 16, 16], "barber"], "barber-2": ["Hot-towel shave", 30, [30, 30, 30], "barber"]};
var STAFF=[['theo','Theo Marlowe',2,[2,3,4,5,6],['cuts','treat','barber']],['priya','Priya Finch',2,[3,4,5,6,0],['cuts','treat','bridal']],['juno','Juno Ashby',2,[2,3,4,5],['cuts','colour','treat','bridal']],
['rosa','Rosa Delgado',1,[2,3,4,5,6],['cuts','colour','treat']],['callum','Callum Reid',1,[4,5,6,0],['cuts','barber']],['ines','Ines Okafor',1,[2,3,4,5],['cuts','treat','bridal']],
['mei','Mei Tanaka',0,[3,4,5,6,0],['cuts','colour','treat']],['sam','Sam Hollis',0,[6,0,2],['cuts']],['lena','Lena Brook',0,[2,3,4,5,6],['cuts','treat','bridal']],
['odette','Odette Vane',2,[2,3,4,5,6],['colour','treat']],['ravi','Ravi Kerr',2,[3,4,5,6,0],['colour','treat']]];
var LV=['Stylist','Senior','Master'],HOURS={0:[11,17],2:[10,21],3:[10,21],4:[10,21],5:[10,21],6:[9,18]};
document.addEventListener('DOMContentLoaded',function(){
  var $=function(id){return document.getElementById(id)},form=$('book-form'),svc=$('svc'),who=$('who'),days=$('days'),times=$('times');
  var q=new URLSearchParams(location.search),state={svc:'',who:'',day:null,time:''};
  var DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function staffFor(cat){return STAFF.filter(function(s){return cat==='colour'&&state.svc==='consult'?s[2]===2&&s[4].indexOf('colour')>-1:s[4].indexOf(cat)>-1})}
  function fmtLen(m){return m>=60?Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':''):m+' min'}
  function price(){var s=SVC[state.svc];if(!s)return null;if(state.who&&state.who!=='any'){var st=STAFF.find(function(x){return x[0]===state.who});return '£'+s[2][st[2]]}
    var a=Math.min.apply(null,s[2]),b=Math.max.apply(null,s[2]);return a===b?'£'+a:'£'+a+'–£'+b}
  function renderWho(){var s=SVC[state.svc];who.innerHTML='';if(!s){who.innerHTML='<p class="hint">Choose a service first.</p>';return}
    var list=staffFor(s[3]);if(state.who&&state.who!=='any'&&!list.some(function(x){return x[0]===state.who}))state.who='';
    var h='<label><input type="radio" name="who" value="any"'+(state.who==='any'?' checked':'')+'><span>Any stylist</span></label>';
    list.forEach(function(x){h+='<label><input type="radio" name="who" value="'+x[0]+'"'+(state.who===x[0]?' checked':'')+'><span>'+x[1]+' · '+LV[x[2]]+'</span></label>'});who.innerHTML=h}
  function worksOn(dw){if(!state.who||state.who==='any')return true;var st=STAFF.find(function(x){return x[0]===state.who});return st[3].indexOf(dw)>-1}
  function renderDays(){var h='',t=new Date();t.setHours(0,0,0,0);for(var i=1;i<=14;i++){var dt=new Date(t);dt.setDate(t.getDate()+i);var dw=dt.getDay(),key=dt.toISOString().slice(0,10);
      var col=SVC[state.svc]&&SVC[state.svc][3]==='colour'&&state.svc!=='consult';var dis=dw===1||!worksOn(dw)||(col&&i<3);if(dis&&state.day===key)state.day=null;
      h+='<label><input type="radio" name="day" value="'+key+'"'+(dis?' disabled':'')+(state.day===key?' checked':'')+'><span><b>'+DN[dw]+'</b>'+dt.getDate()+' '+MN[dt.getMonth()]+'</span></label>'}days.innerHTML=h}
  function renderTimes(){if(!state.day||!SVC[state.svc]){times.innerHTML='<p class="hint">Choose a service and a day first.</p>';return}
    var dt=new Date(state.day+'T12:00:00'),hr=HOURS[dt.getDay()],len=SVC[state.svc][1],h='',seed=state.day.split('-').join('')%97;
    for(var m=hr[0]*60;m+len<=hr[1]*60;m+=30){var busy=((m/30+seed)%5)===0;var tt=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
      if(busy&&state.time===tt)state.time='';h+='<label><input type="radio" name="time" value="'+tt+'"'+(busy?' disabled':'')+(state.time===tt?' checked':'')+'><span>'+tt+'</span></label>'}
    times.innerHTML=h||'<p class="hint">Nothing fits that day; try another.</p>'}
  function sum(){var s=SVC[state.svc];$('s-svc').textContent=s?s[0]:'—';var st=STAFF.find(function(x){return x[0]===state.who});$('s-who').textContent=state.who==='any'?'Any stylist':st?st[1]:'—';
    $('s-when').textContent=state.day?(new Date(state.day+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})+(state.time?', '+state.time:'')):'—';
    $('s-len').textContent=s?fmtLen(s[1]):'—';var p=price();$('s-price').textContent=p||'—';
    var hi=s&&s[2][0]>=100;$('s-dep').textContent=hi?'A 20% deposit is taken for services over £100.':(s?'Pay at the desk after your appointment.':'');
    $('patch-hint').hidden=!(s&&s[3]==='colour'&&state.svc!=='consult')}
  function all(){renderWho();renderDays();renderTimes();sum()}
  svc.addEventListener('change',function(){state.svc=svc.value;all()});
  form.addEventListener('change',function(e){var n=e.target.name;if(n==='who'){state.who=e.target.value;renderDays();renderTimes()}if(n==='day'){state.day=e.target.value;renderTimes()}if(n==='time')state.time=e.target.value;sum();
    var f=e.target.closest('.field');if(f&&f.classList.contains('invalid'))f.classList.remove('invalid')});
  var s0=q.get('s');if(s0){if(SVC[s0])state.svc=s0;else{var k=Object.keys(SVC).find(function(x){return x.indexOf(s0+'-')===0});if(k)state.svc=k}}
  var w0=q.get('with');if(w0&&STAFF.some(function(x){return x[0]===w0})){state.who=w0;if(!state.svc){var st=STAFF.find(function(x){return x[0]===w0});state.svc=Object.keys(SVC).find(function(k){return k!=='consult'&&SVC[k][3]===st[4][0]})}}
  svc.value=state.svc;all();
  form.addEventListener('submit',function(e){e.preventDefault();
    var ok=MF.check(form,[{el:svc,ok:function(){return!!state.svc}},{el:who,ok:function(){return!!state.who}},{el:days,ok:function(){return!!state.day}},{el:times,ok:function(){return!!state.time}},
      {el:$('b-name'),ok:function(){return $('b-name').value.trim().length>1}},{el:$('b-tel'),ok:function(){return $('b-tel').value.replace(/\D/g,'').length>=10}},
      {el:$('b-email'),ok:function(){return MF.email($('b-email').value)}},{el:$('b-rule'),ok:function(){return $('b-rule').checked}}]);
    if(!ok)return;var ref=MF.ref('MF');$('c-ref').textContent='Reference '+ref;
    $('c-sum').innerHTML='<b>'+MF.esc($('s-svc').textContent)+'</b> with '+MF.esc($('s-who').textContent)+' on '+MF.esc($('s-when').textContent)+' ('+MF.esc($('s-len').textContent)+', '+MF.esc($('s-price').textContent)+'). We will text '+MF.esc($('b-tel').value)+' and email '+MF.esc($('b-email').value)+'.';
    $('c-patch').hidden=!(SVC[state.svc][3]==='colour'&&state.svc!=='consult');
    $('book-area').hidden=true;var c=$('book-confirm');c.classList.add('show');c.focus({preventScroll:true});window.scrollTo({top:c.getBoundingClientRect().top+scrollY-110,behavior:'instant'})});
});
