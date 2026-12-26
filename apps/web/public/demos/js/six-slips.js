// Same moment, six slips: a made-up pier weather kiosk prints the day's weather on paper slips. The visitor picks the
// weather, turns a brass dial through six forms (sea report, rhyme, haiku, receipt, postcard, child's note) and presses
// Print: the slip feeds out of the slot line by line, tears off with a jolt and lands in a fanned row of up to six,
// so one moment can be compared in many forms. Clicking a slip lifts it to the front. Our own code, art and words.
(function () {
  var reduce = DEMO.reduce;
  var W = 28; // characters per slip line
  var SCENES = [
    { id: 'sun', n: 'Sun', time: '07:40' },
    { id: 'fog', n: 'Fog', time: '06:15' },
    { id: 'squall', n: 'Squall', time: '16:05' },
    { id: 'night', n: 'Still night', time: '23:30' },
  ];
  var FORMS = [
    { id: 'sea', n: 'Sea report', s: 'SEA', dv: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~' },
    { id: 'rhyme', n: 'Two-line rhyme', s: 'RHYME', dv: '*·*·*·*·*·*·*·*·*·*·*·*·*·*' },
    { id: 'haiku', n: 'Haiku', s: 'HAIKU', dv: '.   .   .   .   .   .   .' },
    { id: 'bill', n: 'Receipt', s: 'BILL', dv: '- - - - - - - - - - - - - -' },
    { id: 'card', n: 'Postcard', s: 'CARD', dv: '/ / / \\ \\ \\ / / / \\ \\ \\ / /' },
    { id: 'kid', n: "Child's note", s: 'KID', dv: '^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^' },
  ];
  // Our own words: four moments, each in six forms. Receipts are [item, price] rows; the total is added.
  var TEXT = {
    sun: {
      sea: ['Gull Point to Lantern Bay:', 'south-west 3, dropping 2.', 'Fair. Visibility good,', 'sometimes very good.', 'Sea smooth. Chips likely.'],
      rhyme: ['The sun sat down upon', 'the pier,', 'and liked it so it', 'stayed right here.'],
      haiku: ['warm boards underfoot', 'a gull stares at my ice cream', 'the tide barely breathes'],
      bill: [['Sunshine, full', 0], ['Breeze, light', 0], ['Deckchair, 1 hr', 2.5], ['Sun cream, borrowed', 0]],
      card: ['Dear Nan,', 'sky as blue as your teapot.', 'Paddled up to my knees.', 'Wish you were here. Love, J'],
      kid: ['the sun is out', 'i have my hat on', 'the sea is sparkly', 'THE END'],
    },
    fog: {
      sea: ['Gull Point to Lantern Bay:', 'variable 2, then calm.', 'Fog. Visibility poor,', 'pier end not seen.', 'Foghorn every minute.'],
      rhyme: ['The fog came in and took', 'the bay;', "it didn't say how long", "it'd stay."],
      haiku: ['the pier ends in white', 'a bell, a gull, then a bell', 'the kiosk hums on'],
      bill: [['Fog, thick', 0], ['View, pier end', 0], ['Foghorn, x 60', 0], ['Tea, extra hot', 1.8]],
      card: ['Dear Sam,', "can't see the sea, but I", 'can hear it. The pier just', 'stops in white. Spooky. x'],
      kid: ['the sea is lost', 'a cloud fell down', 'we are inside it', 'THE END'],
    },
    squall: {
      sea: ['Gull Point to Lantern Bay:', 'north-west 7, gale 8 later.', 'Squally showers.', 'Visibility moderate.', 'Sea rough. Hats: hold on.'],
      rhyme: ['The wind ran down the pier', 'and stole', 'three hats, a map and', 'one bread roll.'],
      haiku: ['rain sideways, then up', 'the gulls give up, walk home', 'deckchairs fold themselves'],
      bill: [['Rain, sideways', 0], ['Wind, gusting 8', 0], ['Hat, lost at sea', 12], ['Umbrella, inside out', 6]],
      card: ['Dear all,', 'it rained upwards today.', 'Lost my hat to the sea.', 'Having a lovely time. P'],
      kid: ['the wind is shouting', 'my hat flew away', 'the sea is cross', 'THE END'],
    },
    night: {
      sea: ['Gull Point to Lantern Bay:', 'calm, or nearly calm.', 'Clear. Visibility good,', 'stars very good.', 'Sea flat. Moon on it.'],
      rhyme: ['The moon came down to', 'see the pier,', 'and found its twin was', 'floating here.'],
      haiku: ['the sea holds its breath', 'a boat light, a falling star', 'the pier creaks goodnight'],
      bill: [['Moon, half', 0], ['Stars, too many', 0], ['Sea, very flat', 0], ['Cocoa, large', 2.2]],
      card: ['Dear Kit,', 'the sea is so still the', 'moon has a twin in it.', "Couldn't sleep. Glad. x"],
      kid: ['the sea is sleeping', 'the moon is awake', 'i am awake too', 'THE END'],
    },
  };
  var ICON = {
    sun: '<circle cx="21" cy="16" r="7" fill="currentColor"/><g stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M21 2v4M21 26v4M7 16h4M31 16h4M11 6l3 3M28 23l3 3M11 26l3-3M28 9l3-3"/></g>',
    fog: '<circle cx="27" cy="11" r="6" fill="currentColor" opacity=".35"/><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 15c4-3 8 3 12 0s8 3 12 0 6 1 8 0"/><path d="M5 21c4-3 8 3 12 0s8 3 12 0 6 1 8 0"/><path d="M8 27c4-3 8 3 12 0s8 3 12 0"/></g>',
    squall: '<path d="M10 18a6 6 0 0 1 1-12 8 8 0 0 1 15 1 5.5 5.5 0 0 1 4 11z" fill="currentColor"/><g stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 22l-3 7M19 22l-3 7M26 22l-3 7"/></g>',
    night: '<path d="M24 4a12 12 0 1 0 10 18A10 10 0 0 1 24 4z" fill="currentColor"/><g fill="currentColor"><circle cx="8" cy="7" r="1.4"/><circle cx="12" cy="25" r="1.1"/><circle cx="36" cy="6" r="1.2"/></g>',
  };
  var DAYS = { sun: 'SAT 14 JUN', fog: 'SUN 15 JUN', squall: 'MON 16 JUN', night: 'MON 16 JUN' };

  var scene = 0, form = 1, busy = false, serial = 41, slips = [], lifted = null, nextId = 0;
  var scenesEl = document.getElementById('scenes'), icon = document.getElementById('icon'), readout = document.getElementById('readout');
  var dial = document.getElementById('dial'), dialw = document.getElementById('dialw'), printBtn = document.getElementById('print');
  var slotEl = document.getElementById('slot'), led = document.getElementById('led'), table = document.getElementById('table'), countEl = document.getElementById('count');

  function pad(a, b) { var d = Math.max(1, W - a.length - b.length - 2); return a + ' ' + new Array(d + 1).join('.') + ' ' + b; }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function slipHTML(si, fi, no) {
    var s = SCENES[si], f = FORMS[fi], body = TEXT[s.id][f.id], lines;
    if (f.id === 'bill') {
      var tot = 0; lines = body.map(function (r) { tot += r[1]; return esc(pad(r[0], '£' + r[1].toFixed(2))); });
      lines.push(esc(FORMS[3].dv)); lines.push('<b class="tot">' + esc(pad('TOTAL', '£' + tot.toFixed(2))) + '</b>');
    } else lines = body.map(esc);
    var title = f.n.toUpperCase();
    return '<div class="paper"><span class="hd">' + esc(pad('TIDE & TELL', 'PIER No.4')) + '</span>' +
      '<span class="hd" style="font-weight:400">' + esc(pad(DAYS[s.id] + '  ' + s.time, s.n.toUpperCase())) + '</span>' +
      '<span class="ttl">' + esc(title) + '</span>' +
      '<span class="dv">' + esc(f.dv) + '</span><span class="bd">' + lines.join('\n') + '</span><span class="dv">' + esc(f.dv) + '</span>' +
      '<span class="ft">' + esc(pad('slip ' + ('000' + no).slice(-4), 'tear here')) + '</span></div>';
  }
  // a torn zigzag top and bottom edge
  function zig(el) {
    var p = el.querySelector('.paper'), w = p.offsetWidth, h = p.offsetHeight, t = 7, n = Math.round(w / 9), pts = [], i;
    for (i = 0; i <= n; i++) pts.push((i / n * w).toFixed(1) + 'px ' + (i % 2 ? 0 : t * .6) + 'px');
    for (i = n; i >= 0; i--) pts.push((i / n * w).toFixed(1) + 'px ' + (h - (i % 2 ? 0 : t * .6)) + 'px');
    p.style.clipPath = 'polygon(' + pts.join(',') + ')';
  }

  // ---- scene chips and kiosk screen ----
  SCENES.forEach(function (s, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.setAttribute('role', 'radio');
    b.innerHTML = '<svg viewBox="0 0 42 32" aria-hidden="true">' + ICON[s.id] + '</svg>' + s.n;
    b.addEventListener('click', function () { setScene(i); });
    scenesEl.appendChild(b);
  });
  var chips = [].slice.call(scenesEl.querySelectorAll('.chip'));
  function screen() {
    icon.innerHTML = ICON[SCENES[scene].id];
    readout.innerHTML = '<b>' + SCENES[scene].n + '</b>' + FORMS[form].n;
  }
  var sky = document.getElementById('sky');
  function setScene(i) {
    scene = (i + SCENES.length) % SCENES.length;
    [].forEach.call(sky.querySelectorAll(':scope > g'), function (g) { g.classList.toggle('on', g.getAttribute('data-s') === SCENES[scene].id); });
    chips.forEach(function (c, k) { c.classList.toggle('on', k === scene); c.setAttribute('aria-checked', k === scene); });
    screen();
  }

  // ---- the dial: six notches, turned by drag, arrow keys, wheel or a click on a label ----
  var ANG = [-125, -75, -25, 25, 75, 125], labels = [], dialAngle = ANG[form];
  FORMS.forEach(function (f, i) {
    var a = ANG[i] * Math.PI / 180, cx = 59, cy = 56;
    var t = document.createElement('i'); t.className = 'tk';
    t.style.left = (cx + Math.sin(a) * 36) + 'px'; t.style.top = (cy - Math.cos(a) * 36) + 'px'; t.style.transform = 'rotate(' + ANG[i] + 'deg)';
    var l = document.createElement('span'); l.className = 'nl'; l.textContent = f.s;
    l.style.left = (cx + Math.sin(a) * 50) + 'px'; l.style.top = (cy - Math.cos(a) * 47) + 'px';
    l.addEventListener('click', function () { setForm(i); });
    dialw.appendChild(t); dialw.appendChild(l); labels.push(l);
  });
  function setForm(i, keepAngle) {
    form = Math.max(0, Math.min(FORMS.length - 1, i));
    if (!keepAngle) dialAngle = ANG[form];
    dial.style.transform = 'rotate(' + dialAngle + 'deg)';
    dial.setAttribute('aria-valuenow', form + 1); dial.setAttribute('aria-valuetext', FORMS[form].n);
    labels.forEach(function (l, k) { l.classList.toggle('on', k === form); });
    screen();
  }
  var dragging = false;
  function angleAt(e) { var r = dial.getBoundingClientRect(); return Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI; }
  dial.addEventListener('pointerdown', function (e) { dragging = true; dial.classList.add('drag'); dial.setPointerCapture(e.pointerId); e.preventDefault(); });
  dial.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var a = Math.max(-140, Math.min(140, angleAt(e))), best = 0;
    ANG.forEach(function (v, k) { if (Math.abs(v - a) < Math.abs(ANG[best] - a)) best = k; });
    dialAngle = a; setForm(best, true);
  });
  function endDrag() { if (!dragging) return; dragging = false; dial.classList.remove('drag'); setForm(form); }
  dial.addEventListener('pointerup', endDrag); dial.addEventListener('pointercancel', endDrag);
  var wheelAcc = 0;
  document.getElementById('kiosk').addEventListener('wheel', function (e) {
    wheelAcc += e.deltaY; if (Math.abs(wheelAcc) < 60) return;
    setForm(form + (wheelAcc > 0 ? 1 : -1)); wheelAcc = 0;
  }, { passive: true });
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { setForm(form + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { setForm(form - 1); e.preventDefault(); }
    else if (/^[1-4]$/.test(e.key)) setScene(+e.key - 1);
    else if (e.key === 'Escape') lift(null);
    else if ((e.key === 'Enter' || e.key === 'p' || e.key === 'P') && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) { e.preventDefault(); print(); }
  });

  // ---- the counter: a fanned row, newest first, up to six ----
  var TILT = [-4, 3, -2.5, 4, -3, 2], DROP = [6, -4, 10, 0, 8, -6];
  function sw() { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sw')); }
  function sizes() {
    var tw = table.clientWidth, th = table.clientHeight;
    var w = Math.max(132, Math.min(222, tw / 3.1, th / 1.3));
    document.documentElement.style.setProperty('--sw', w.toFixed(0) + 'px');
  }
  function place(s, i, n) {
    var tw = table.clientWidth, th = table.clientHeight, w = sw(), h = s.el.offsetHeight || w * 1.3;
    if (s === lifted) {
      var k = Math.min(1.4, (th - 10) / h, (tw - 10) / w);
      return 'translate(' + ((tw - w) / 2).toFixed(1) + 'px,' + ((th - h) / 2).toFixed(1) + 'px) scale(' + k.toFixed(3) + ')';
    }
    // oldest on the left, newest on the right and on top; a seventh pushes the oldest off the left end
    var step = Math.min(w * .78, (tw - w - 12) / 5), j = i - Math.max(0, n - 6), x = 4 + j * step;
    var y = Math.max(0, (th - h) * .42) + DROP[s.id % 6];
    if (j < 0) return 'translate(' + (x - 30).toFixed(1) + 'px,' + (y + 60).toFixed(1) + 'px) rotate(-14deg)';
    return 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + TILT[s.id % 6] + 'deg)';
  }
  function layout() {
    var n = slips.length;
    slips.forEach(function (s, i) { s.el.style.zIndex = 10 + i; s.el.style.transform = place(s, i, n); });
    countEl.textContent = Math.min(6, n) + ' of 6';
    table.classList.toggle('lifted', !!lifted);
  }
  function lift(s) { lifted = lifted === s ? null : s; slips.forEach(function (x) { x.el.classList.toggle('lift', x === lifted); x.el.classList.toggle('move', !reduce); }); layout(); }
  function makeSlip(si, fi) {
    var el = document.createElement('div'); el.className = 'slip'; el.innerHTML = slipHTML(si, fi, serial++);
    var s = { el: el, id: nextId++, scene: si, form: fi };
    el.addEventListener('click', function (e) { e.stopPropagation(); if (slips.indexOf(s) >= 0) lift(s); });
    return s;
  }
  table.addEventListener('click', function () { if (lifted) lift(null); });

  // ---- printing ----
  function print() {
    if (busy) return; busy = true;
    if (lifted) lift(null);
    printBtn.classList.add('down'); led.classList.add('on');
    var s = makeSlip(scene, form), slot = slotEl.getBoundingClientRect(), w = sw();
    var feed = document.createElement('div'); feed.className = 'feed'; document.body.appendChild(feed);
    feed.appendChild(s.el); zig(s.el);
    var h = s.el.offsetHeight, top = Math.max(4, slot.top + slot.height * .45 - h - 14);
    feed.style.cssText = 'left:' + (slot.left + slot.width / 2 - w / 2) + 'px;top:' + top + 'px;width:' + (w + 20) + 'px;height:' + (slot.top + slot.height * .45 - top) + 'px';
    var travel = slot.top + slot.height * .45 - top, lineH = parseFloat(getComputedStyle(s.el.querySelector('.paper')).lineHeight) || 14;
    var steps = Math.ceil(travel / lineH), stepMs = 95, t0 = performance.now();
    function frame(t) {
      var e = t - t0, k = Math.floor(e / stepMs), f = Math.min(1, (e % stepMs) / (stepMs * .45));
      f = 1 - Math.pow(1 - f, 3);
      var off = Math.min(travel, (k + f) * lineH), jx = (k % 2 ? .6 : -.6) * (off < travel ? 1 : 0);
      s.el.style.transform = 'translate(' + jx + 'px,' + (travel - off).toFixed(1) + 'px)';
      if (off < travel && !reduce) return requestAnimationFrame(frame);
      tear();
    }
    function tear() {
      printBtn.classList.remove('down'); led.classList.remove('on');
      s.el.style.transform = '';
      if (!reduce) s.el.classList.add('tear');
      setTimeout(fly, reduce ? 0 : 280);
    }
    function fly() {
      var r = s.el.getBoundingClientRect(), tr = table.getBoundingClientRect();
      s.el.classList.remove('tear');
      table.appendChild(s.el); feed.remove();
      s.el.style.transform = 'translate(' + (r.left - tr.left) + 'px,' + (r.top - tr.top) + 'px) rotate(-1deg)';
      s.el.offsetWidth; // apply the start before moving
      slips.push(s);
      slips.forEach(function (x) { x.el.classList.toggle('move', !reduce); });
      layout();
      var old = slips.slice(0, Math.max(0, slips.length - 6));
      old.forEach(function (o) { o.el.classList.add('gone'); });
      setTimeout(function () { old.forEach(function (o) { o.el.remove(); }); slips = slips.slice(-6); busy = false; }, reduce ? 0 : 820);
    }
    if (reduce) frame(t0 + 1e9); else requestAnimationFrame(frame);
  }
  printBtn.addEventListener('click', print);

  // ---- start: three slips of the same sunny morning already on the counter ----
  sizes();
  [0, 2, 3].forEach(function (fi) { var s = makeSlip(0, fi); table.appendChild(s.el); zig(s.el); slips.push(s); });
  setScene(0); setForm(1);
  layout();
  addEventListener('resize', function () { sizes(); slips.forEach(function (s) { zig(s.el); }); layout(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { slips.forEach(function (s) { zig(s.el); }); layout(); });
})();
