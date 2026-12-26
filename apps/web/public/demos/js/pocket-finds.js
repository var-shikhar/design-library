// Pocket finds: a made-up natural-history museum's family-day page that is also a scavenger hunt.
// Six small specimens, drawn here as flat paper-cut shapes, hide in the content: a beetle in the headline's "o",
// a curl of fossil in a paragraph indent, a feather behind the ticket, an acorn on the timeline, a key in a picture
// caption and a shell on the map. Each wriggles once when the pointer comes near; a click (or Tab and Enter) lifts
// it along an arc into the satchel in the corner, the counter ticks and the satchel bulges with the find peeking
// out. The satchel or the counter opens a specimen drawer: found things on labelled cards, missing ones as pencil
// outlines. Six of six stamps "Junior curator" and pins a gold rosette on the headline.
// Our own code, words and drawings. Nothing moves until the visitor points, scrolls, clicks or presses a key.
(function () {
  var reduce = DEMO.reduce;
  if (DEMO.v && DEMO.v.mode === 'dark') document.body.classList.add('is-dark');
  var $ = function (id) { return document.getElementById(id); };
  var sc = $('sc'), tally = $('tally'), nEl = $('n'), pocket = $('pocket'), plbl = $('plbl'), drawer = $('drawer'), cells = $('cells'), lens = $('lens');
  var NS = 'http://www.w3.org/2000/svg';

  // ---- the six finds, drawn in code (each: viewBox, coloured art, and a pencil outline of its shape)
  function spiral() {
    var d = '', a = 1.2, b = .19;
    for (var t = 0; t <= 15.2; t += .25) { var r = a * Math.exp(b * t), x = 20 + r * Math.cos(t), y = 20 + r * Math.sin(t); d += (t ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
    return d;
  }
  function ribs() {
    var d = '';
    for (var i = 0; i < 22; i++) { var t = 9 + i * .29, r = 1.2 * Math.exp(.19 * t), r2 = 1.2 * Math.exp(.19 * (t + 6.28)); r2 = Math.min(r2, 16.5);
      d += 'M' + (20 + r * Math.cos(t)).toFixed(1) + ' ' + (20 + r * Math.sin(t)).toFixed(1) + 'L' + (20 + r2 * Math.cos(t)).toFixed(1) + ' ' + (20 + r2 * Math.sin(t)).toFixed(1); }
    return d;
  }
  var ART = {
    beetle: { vb: '0 0 40 40', ghost: '<ellipse class="ghost" cx="20" cy="22" rx="9.5" ry="14"/>',
      art: '<g stroke="var(--fg)" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M13 17l-6-3M12 23H5M13 29l-6 4M27 17l6-3M28 23h7M27 29l6 4"/><path d="M18 7Q15 2 11 3M22 7q3-5 7-4"/></g>' +
        '<circle cx="20" cy="9" r="3.6" fill="var(--fg)"/><ellipse cx="20" cy="14.5" rx="5.6" ry="3.4" fill="var(--fg)"/>' +
        '<ellipse cx="20" cy="25" rx="8.2" ry="10.4" fill="var(--acc)" stroke="var(--fg)" stroke-width="1.4"/><path d="M20 15v20.4" stroke="var(--fg)" stroke-width="1.3"/>' +
        '<circle cx="16.4" cy="22" r="1.6" fill="var(--gold)"/><circle cx="23.6" cy="22" r="1.6" fill="var(--gold)"/><circle cx="16.8" cy="28.6" r="1.2" fill="var(--gold)"/><circle cx="23.2" cy="28.6" r="1.2" fill="var(--gold)"/>' },
    fossil: { vb: '0 0 40 40', ghost: '<circle class="ghost" cx="20" cy="20" r="17"/>',
      art: '<circle cx="20" cy="20" r="16.8" fill="#cdb889" stroke="var(--fg)" stroke-width="1.4"/><path d="' + ribs() + '" stroke="#8d7346" stroke-width="1"/><path d="' + spiral() + '" fill="none" stroke="var(--fg)" stroke-width="1.5" stroke-linecap="round"/>' },
    feather: { vb: '0 0 40 88', ghost: '<path class="ghost" d="M19 5C33 18 33 50 21 74 9 52 7 20 19 5z"/>',
      art: '<path d="M19 5C33 18 33 50 21 74 9 52 7 20 19 5z" fill="var(--moss)" stroke="var(--fg)" stroke-width="1.3"/>' +
        '<path d="M28 30l-6 3 7 1zM12 44l7 1-6 3zM27 50l-5 2 4 2z" fill="var(--paper)"/>' +
        '<path d="M19.5 9C21 30 22 55 21 86" fill="none" stroke="var(--fg)" stroke-width="1.6" stroke-linecap="round"/>' +
        '<g stroke="color-mix(in srgb,var(--paper) 60%,transparent)" stroke-width=".8"><path d="M20 20l7-4M20 26l8-3M21 38l7-2M21 58l5-3M20 22l-7-3M20 32l-8-2M21 52l-6-2"/></g>' },
    acorn: { vb: '0 0 40 48', ghost: '<path class="ghost" d="M7 21q0-11 13-11t13 11q-2 2-3 2-1 22-10 24-9-2-10-24-1 0-3-2z"/>',
      art: '<path d="M10 22q0 21 10 24 10-3 10-24z" fill="var(--gold)" stroke="var(--fg)" stroke-width="1.4"/><path d="M15 26q0 12 4 16" fill="none" stroke="color-mix(in srgb,#fff 55%,transparent)" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M6.5 22q0-12 13.5-12t13.5 12z" fill="#7a4a24" stroke="var(--fg)" stroke-width="1.4"/><g fill="#a8713f"><circle cx="12" cy="18" r="1.1"/><circle cx="16" cy="15" r="1.1"/><circle cx="20" cy="14" r="1.1"/><circle cx="24" cy="15" r="1.1"/><circle cx="28" cy="18" r="1.1"/><circle cx="16" cy="19.5" r="1.1"/><circle cx="20" cy="18.5" r="1.1"/><circle cx="24" cy="19.5" r="1.1"/></g>' +
        '<path d="M20 10q1-5 5-7" fill="none" stroke="var(--fg)" stroke-width="1.8" stroke-linecap="round"/>' },
    shell: { vb: '0 0 40 40', ghost: '<path class="ghost" d="M20 35C12 30 3 22 4 15 10 5 30 5 36 15 37 22 28 30 20 35z"/>',
      art: '<path d="M14 32l-5 5h22l-5-5z" fill="#d98a66" stroke="var(--fg)" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<path d="M20 35C12 30 3 22 4 15 10 5 30 5 36 15 37 22 28 30 20 35z" fill="#eeac86" stroke="var(--fg)" stroke-width="1.4"/>' +
        '<g stroke="#b5643f" stroke-width="1.1" fill="none"><path d="M20 34L7 15M20 34L11 11M20 34L15.5 8.5M20 34V8M20 34L24.5 8.5M20 34L29 11M20 34L33 15"/></g>' },
    key: { vb: '0 0 40 40', ghost: '<path class="ghost" d="M5 12a8 8 0 1 1 13 6l17 17-4 3-3-3-2 2-3-3 2-2-10-10A8 8 0 0 1 5 12z"/>',
      art: '<circle cx="12" cy="12" r="7" fill="none" stroke="var(--fg)" stroke-width="5.2"/><circle cx="12" cy="12" r="7" fill="none" stroke="var(--gold)" stroke-width="3"/>' +
        '<path d="M17 17l16 16" stroke="var(--fg)" stroke-width="5.2" stroke-linecap="round"/><path d="M17 17l16 16" stroke="var(--gold)" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M27 27l-3.5 3.5M31 31l-3.5 3.5" stroke="var(--fg)" stroke-width="5" stroke-linecap="round"/><path d="M27 27l-3.5 3.5M31 31l-3.5 3.5" stroke="var(--gold)" stroke-width="2.8" stroke-linecap="round"/>' },
  };
  var INFO = {
    beetle: ['Ground beetle', 'in the headline'], fossil: ['Ammonite curl', 'in a paragraph'], feather: ['Jay feather', 'behind the ticket'],
    acorn: ['Oak acorn', 'on the timeline'], shell: ['Pond scallop', 'on the map'], key: ['Cabinet key', 'in a caption'],
  };
  var ORDER = ['beetle', 'fossil', 'feather', 'acorn', 'key', 'shell'];
  function svg(id, extra) { var a = ART[id]; return '<svg viewBox="' + a.vb + '" aria-hidden="true"' + (extra || '') + '>' + a.ghost + '<g class="art">' + a.art + '</g></svg>'; }

  // ---- the hiding places
  var finds = [].slice.call(document.querySelectorAll('.find'));
  finds.forEach(function (f) {
    f.innerHTML = svg(f.dataset.id);
    f.addEventListener('click', function () { collect(f); });
    f.addEventListener('focus', function () { if (!f.classList.contains('got')) wiggle(f); });
  });

  // the beetle sits inside the counter of the headline's "o", wherever the font puts it
  var meas = document.createElement('canvas').getContext('2d');
  function placeBeetle() {
    var h1 = $('hl'), o = $('oh'), bl = $('bl'), be = o.querySelector('.find');
    var cs = getComputedStyle(h1);
    meas.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    var m = meas.measureText('o'), asc = m.actualBoundingBoxAscent || parseFloat(cs.fontSize) * .5, desc = m.actualBoundingBoxDescent || 0;
    var ro = o.getBoundingClientRect(), rb = bl.getBoundingClientRect();
    var base = rb.top - ro.top, cy = base - (asc - desc) / 2, size = Math.max(16, (asc + desc) * .56);
    be.style.left = (ro.width / 2) + 'px'; be.style.top = cy + 'px'; be.style.width = be.style.height = size + 'px';
  }
  var h1Font = getComputedStyle($('hl')).fontFamily.split(',')[0].replace(/["']/g, '');
  DEMO.fonts(['500 100px "' + h1Font + '"', 'italic 500 40px Fraunces', '500 12px "Space Grotesk"']).then(placeBeetle);
  placeBeetle(); addEventListener('resize', placeBeetle);

  // ---- the diorama in the hero: an arched museum window onto a paper-cut meadow
  (function diorama() {
    var s = '<defs><clipPath id="arch"><path d="M48 470V200A152 152 0 0 1 352 200V470Z"/></clipPath></defs>';
    s += '<g clip-path="url(#arch)">';
    s += '<rect x="0" y="0" width="400" height="500" fill="color-mix(in srgb,var(--paper) 70%,var(--gold))"/>';
    s += '<g class="ly" data-d="4"><circle cx="252" cy="176" r="46" fill="var(--gold)"/><circle cx="252" cy="176" r="62" fill="none" stroke="var(--gold)" stroke-width="1.5" stroke-dasharray="3 6" opacity=".6"/></g>';
    s += '<g class="ly" data-d="8"><path class="cut" d="M20 330C80 270 130 262 190 300S300 250 380 290V500H20Z" fill="var(--moss2)"/></g>';
    s += '<g class="ly" data-d="14"><path class="cut" d="M20 372C90 330 150 360 210 350S330 318 390 352V500H20Z" fill="var(--moss)"/>';
    for (var i = 0; i < 7; i++) { var x = 70 + i * 42, y = 352 - Math.sin(i * 1.3) * 10; s += '<path d="M' + x + ' ' + (y + 6) + 'v-16" stroke="color-mix(in srgb,var(--moss) 60%,var(--fg))" stroke-width="2"/><circle cx="' + x + '" cy="' + (y - 16) + '" r="' + (8 + (i % 3) * 3) + '" fill="color-mix(in srgb,var(--moss) 70%,var(--fg))" class="cut"/>'; }
    s += '</g>';
    s += '<g class="ly" data-d="22"><path class="cut" d="M20 420C100 396 170 430 240 410S340 400 390 418V500H20Z" fill="color-mix(in srgb,var(--moss) 55%,var(--fg))"/></g>';
    // ferns and a mushroom in front
    function frond(x, y, h, ang, col) {
      var d = '<g transform="translate(' + x + ' ' + y + ') rotate(' + ang + ')" class="cut"><path d="M0 0C2 -' + (h * .5) + ' 0 -' + (h * .8) + ' -4 -' + h + '" stroke="' + col + '" stroke-width="2.4" fill="none"/>';
      for (var k = 1; k < 9; k++) { var t = k / 9, py = -h * t, w = (1 - t) * h * .32 + 4; d += '<path d="M' + (-t * 3).toFixed(1) + ' ' + py.toFixed(1) + 'q' + (w * .6).toFixed(1) + ' -' + (w * .5).toFixed(1) + ' ' + w.toFixed(1) + ' -' + (w * .2).toFixed(1) + 'q-' + (w * .5).toFixed(1) + ' ' + (w * .35).toFixed(1) + ' -' + w.toFixed(1) + ' ' + (w * .2).toFixed(1) + 'zM' + (-t * 3).toFixed(1) + ' ' + py.toFixed(1) + 'q-' + (w * .6).toFixed(1) + ' -' + (w * .5).toFixed(1) + ' -' + w.toFixed(1) + ' -' + (w * .2).toFixed(1) + 'q' + (w * .5).toFixed(1) + ' ' + (w * .35).toFixed(1) + ' ' + w.toFixed(1) + ' ' + (w * .2).toFixed(1) + 'z" fill="' + col + '"/>'; }
      return d + '</g>';
    }
    s += '<g class="ly" data-d="34">' + frond(84, 480, 130, -14, 'color-mix(in srgb,var(--moss) 40%,var(--fg))') + frond(118, 486, 96, 10, 'var(--moss)') + frond(330, 486, 120, 16, 'color-mix(in srgb,var(--moss) 40%,var(--fg))') +
      '<g class="cut"><path d="M258 470v-38" stroke="var(--card)" stroke-width="12" stroke-linecap="round"/><path d="M226 436q32-48 64 0z" fill="var(--acc)"/><circle cx="246" cy="424" r="4" fill="var(--card)"/><circle cx="264" cy="416" r="3" fill="var(--card)"/><circle cx="276" cy="428" r="3.4" fill="var(--card)"/></g></g>';
    s += '</g>';
    // the window frame and plinth
    s += '<path class="cut" d="M48 470V200A152 152 0 0 1 352 200V470" fill="none" stroke="var(--acc)" stroke-width="14"/>';
    s += '<path d="M64 470V202A136 136 0 0 1 336 202V470" fill="none" stroke="var(--fg)" stroke-width="1.2" stroke-dasharray="2 4" opacity=".5"/>';
    s += '<rect class="cut" x="26" y="466" width="348" height="26" rx="3" fill="var(--fg)"/>';
    s += '<text x="200" y="483.5" text-anchor="middle" fill="var(--paper)" font-family="Space Grotesk, monospace" font-size="9.5" letter-spacing="2.4">CASE 14 · THE HOLLOW LANE MEADOW</text>';
    s += '<g class="ly" data-d="46"><g class="cut"><path d="M360 230c18-4 30 8 28 24-14 2-26-8-28-24z" fill="var(--moss)"/><path d="M361 231l24 22" stroke="color-mix(in srgb,var(--moss) 50%,var(--fg))" stroke-width="1.4"/></g>' +
      '<g class="cut"><path d="M30 300c-16-8-30 0-30 16 14 4 26-4 30-16z" fill="var(--gold)"/></g></g>';
    $('dioSvg').innerHTML = s;
  })();
  var layers = [].slice.call(document.querySelectorAll('#dioSvg .ly')).map(function (g) { return { el: g, d: +g.dataset.d, x: 0, y: 0 }; });

  // ---- the moth room plate and the map of the grounds
  (function plate() {
    var s = '<rect width="640" height="400" fill="color-mix(in srgb,var(--fg) 82%,#16283a)"/>';
    for (var r = 0; r < 5; r++) for (var c = 0; c < 8; c++) s += '<rect x="' + (14 + c * 78) + '" y="' + (14 + r * 60) + '" width="70" height="52" rx="3" fill="none" stroke="color-mix(in srgb,var(--paper) 14%,transparent)" stroke-width="1.5"/><circle cx="' + (49 + c * 78) + '" cy="' + (58 + r * 60) + '" r="2.2" fill="color-mix(in srgb,var(--paper) 22%,transparent)"/>';
    s += '<defs><radialGradient id="beam" cx=".5" cy=".42" r=".55"><stop offset="0" stop-color="#fff3c8" stop-opacity=".55"/><stop offset=".6" stop-color="#fff3c8" stop-opacity=".12"/><stop offset="1" stop-color="#fff3c8" stop-opacity="0"/></radialGradient></defs>';
    s += '<path d="M560 420L360 60 220 110z" fill="url(#beam)"/><ellipse cx="320" cy="170" rx="190" ry="140" fill="url(#beam)"/>';
    s += '<g transform="translate(320 176)" style="filter:drop-shadow(0 4px 0 rgba(0,0,0,.35))">';
    s += '<path d="M0 -6C-40 -80 -150 -96 -170 -50 -150 -6 -60 10 0 4z" fill="var(--moss2)"/><path d="M0 -6C40 -80 150 -96 170 -50 150 -6 60 10 0 4z" fill="var(--moss2)"/>';
    s += '<path d="M0 4C-30 20 -110 40 -112 84 -70 96 -20 50 0 14z" fill="var(--moss)"/><path d="M0 4C30 20 110 40 112 84 70 96 20 50 0 14z" fill="var(--moss)"/>';
    s += '<circle cx="-92" cy="-44" r="20" fill="var(--gold)"/><circle cx="-92" cy="-44" r="9" fill="color-mix(in srgb,var(--fg) 82%,#16283a)"/><circle cx="92" cy="-44" r="20" fill="var(--gold)"/><circle cx="92" cy="-44" r="9" fill="color-mix(in srgb,var(--fg) 82%,#16283a)"/>';
    s += '<path d="M-150 -52Q-92 -20 -30 -12M150 -52Q92 -20 30 -12" stroke="color-mix(in srgb,var(--paper) 50%,transparent)" stroke-width="1.5" fill="none"/>';
    s += '<ellipse cx="0" cy="12" rx="9" ry="44" fill="var(--paper)"/><path d="M-4 -30Q-20 -64 -36 -70M4 -30Q20 -64 36 -70" stroke="var(--paper)" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>';
    for (var k = 0; k < 9; k++) { var x = 30 + k * 72; s += '<path d="M' + x + ' 400v-' + (40 + (k % 3) * 18) + '" stroke="color-mix(in srgb,var(--moss) 60%,#000)" stroke-width="3"/><circle cx="' + x + '" cy="' + (360 - (k % 3) * 18) + '" r="' + (11 + (k % 2) * 4) + '" fill="' + (k % 2 ? 'var(--acc)' : 'var(--gold)') + '"/>'; }
    $('plateSvg').innerHTML = s;
  })();
  (function map() {
    var s = '<rect width="600" height="400" fill="var(--card)"/>';
    for (var i = 0; i < 12; i++) s += '<path d="M' + (i * 52) + ' 0v400" stroke="var(--line)" stroke-width="1"/>';
    s += '<path d="M0 330C120 320 180 360 300 330S470 250 600 270" fill="none" stroke="var(--fg)" stroke-width="2.4" stroke-dasharray="7 6" opacity=".6"/>';
    s += '<path d="M300 400V300C300 230 380 180 450 150" fill="none" stroke="var(--fg)" stroke-width="2.4" stroke-dasharray="7 6" opacity=".6"/>';
    s += '<ellipse cx="262" cy="262" rx="70" ry="40" fill="color-mix(in srgb,var(--moss2) 55%,#7fb4c4)" stroke="var(--fg)" stroke-width="1.6"/><path d="M226 258q12-6 24 0M262 274q12-6 24 0" stroke="var(--card)" stroke-width="1.6" fill="none"/>';
    s += '<g style="filter:drop-shadow(0 2px 0 color-mix(in srgb,var(--fg) 30%,transparent))"><rect x="400" y="60" width="140" height="80" fill="var(--acc)" stroke="var(--fg)" stroke-width="1.6"/><path d="M390 62l80-40 80 40z" fill="var(--fg)"/><rect x="456" y="104" width="28" height="36" fill="var(--card)"/></g>';
    s += '<rect x="80" y="70" width="90" height="56" fill="var(--gold)" stroke="var(--fg)" stroke-width="1.6"/>';
    for (var t = 0; t < 9; t++) { var tx = 40 + (t * 67) % 520, ty = t % 2 ? 190 : 160 + (t % 3) * 70; if (tx > 380 && ty < 160) continue; s += '<circle cx="' + tx + '" cy="' + (ty + 20) + '" r="' + (13 + t % 3 * 4) + '" fill="var(--moss)" stroke="var(--fg)" stroke-width="1.2"/>'; }
    s += '<g font-family="Space Grotesk, monospace" font-size="11" letter-spacing="1.6" fill="var(--fg)"><text x="470" y="164" text-anchor="middle">SEED HOUSE</text><text x="125" y="146" text-anchor="middle">CAFE</text><text x="262" y="320" text-anchor="middle">POND</text><text x="318" y="392">GATE</text></g>';
    s += '<g transform="translate(560 350)"><circle r="18" fill="none" stroke="var(--fg)" stroke-width="1.4"/><path d="M0 -14l5 14H-5z" fill="var(--acc)"/><text y="-22" text-anchor="middle" font-family="Space Grotesk, monospace" font-size="10" fill="var(--fg)">N</text></g>';
    $('mapSvg').innerHTML = s;
  })();
  $('rosette').innerHTML = '<svg viewBox="0 0 40 52"><path d="M12 26l-6 24 9-5 5 7 2-24zM28 26l6 24-9-5-5 7-2-24z" fill="var(--acc)"/><g transform="translate(20 20)">' +
    (function () { var d = ''; for (var i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2; d += (i ? 'L' : 'M') + (Math.cos(a) * (i % 2 ? 15 : 18)).toFixed(1) + ' ' + (Math.sin(a) * (i % 2 ? 15 : 18)).toFixed(1); } return '<path d="' + d + 'z" fill="var(--gold)" stroke="var(--fg)" stroke-width="1.4"/>'; })() +
    '<circle r="9" fill="var(--paper)" stroke="var(--fg)" stroke-width="1.2"/><path d="M0 -5l1.5 3.4 3.6.4-2.7 2.4.8 3.6L0 3l-3.2 1.8.8-3.6L-5.1-.2l3.6-.4z" fill="var(--acc)"/></g></svg>';
  $('stamp').innerHTML = '<svg viewBox="0 0 120 120"><defs><path id="ring" d="M60 60m-43 0a43 43 0 1 1 86 0a43 43 0 1 1-86 0"/></defs><g fill="none" stroke="#b3301f" stroke-width="2.4"><circle cx="60" cy="60" r="56"/><circle cx="60" cy="60" r="33"/></g>' +
    '<text font-family="Space Grotesk, monospace" font-size="11.5" font-weight="700" letter-spacing="3" fill="#b3301f"><textPath href="#ring">JUNIOR CURATOR · FAMILY DAY ·</textPath></text>' +
    '<text x="60" y="58" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-size="17" fill="#b3301f">six of</text><text x="60" y="76" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-size="17" fill="#b3301f">six</text></svg>';

  // ---- the satchel: a strap, the finds peeking out of its mouth, the bag and its flap
  var SLOTS = [[22, 30, 32, -24], [42, 18, 34, -8], [72, 22, 32, 12], [92, 32, 30, 26], [32, 26, 28, -14], [58, 14, 34, 2]];
  (function satchel() {
    var s = '<path d="M28 52C22 12 98 12 92 52" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linecap="round"/><g id="slots"></g>' +
      '<g class="bod" id="bod"><g class="bag"><path d="M14 50H106Q112 50 111 58L106 106Q105 114 96 114H24Q15 114 14 106L9 58Q8 50 14 50Z" fill="var(--acc)" stroke="var(--fg)" stroke-width="2.5"/>' +
      '<path d="M18 60L22 104Q23 108 27 108H93Q97 108 98 104L102 60" fill="none" stroke="color-mix(in srgb,var(--paper) 65%,transparent)" stroke-width="1.3" stroke-dasharray="3 3"/>' +
      '<path d="M11 50H109Q109 78 60 84Q11 78 11 50Z" fill="color-mix(in srgb,var(--acc) 75%,var(--fg))" stroke="var(--fg)" stroke-width="2.5"/>' +
      '<rect x="51" y="72" width="18" height="15" rx="3" fill="var(--gold)" stroke="var(--fg)" stroke-width="2"/><rect x="57" y="76" width="6" height="7" rx="1.5" fill="color-mix(in srgb,var(--acc) 75%,var(--fg))"/></g></g>';
    $('pocketSvg').innerHTML = s;
  })();
  var slotsG = $('slots'), bod = $('bod');

  // ---- the specimen drawer
  var cellEls = {};
  ORDER.forEach(function (id) {
    var c = document.createElement('div'); c.className = 'cell miss';
    c.innerHTML = svg(id) + '<span class="nm">? ? ?</span><span class="wh">Still hiding</span>';
    cells.appendChild(c); cellEls[id] = c;
  });

  // ---- state
  var found = [], lastFocus = null;
  function setCount() {
    var n = found.length; nEl.textContent = n; tally.style.setProperty('--p', (n / 6 * 100) + '%');
    $('dt').innerHTML = n === 6 ? 'All six, <em>well spotted</em>' : 'Your specimen drawer · <em>' + n + ' of 6</em>';
    bod.style.transform = 'scale(' + (1 + n * .035) + ',' + (1 + n * .022) + ')';
  }
  function wiggle(f) { if (reduce) return; f.classList.remove('near'); void f.offsetWidth; f.classList.add('near'); }

  function collect(f) {
    if (f.classList.contains('got')) return;
    var id = f.dataset.id;
    f.classList.add('got'); f.classList.remove('near'); f.setAttribute('aria-disabled', 'true'); f.setAttribute('aria-label', INFO[id][0] + ', found');
    var slot = SLOTS[found.length];
    var r = f.getBoundingClientRect(), pr = pocket.getBoundingClientRect(), k = pr.width / 120;
    var tw = slot[2] * k, tx = pr.left + slot[0] * k - tw / 2, ty = pr.top + slot[1] * k - tw / 2;
    var w = Math.max(r.width, 24), h = r.height * (w / r.width);
    var fly = document.createElement('div'); fly.className = 'fly'; fly.innerHTML = svg(id);
    fly.style.width = w + 'px'; fly.style.height = h + 'px';
    document.body.appendChild(fly);
    var x0 = r.left + r.width / 2, y0 = r.top + r.height / 2, x1 = tx + tw / 2, y1 = ty + tw / 2;
    var cx = (x0 + x1) / 2 - 40, cy = Math.min(y0, y1) - 160, t0 = performance.now(), dur = reduce ? 1 : 760, spin = (Math.random() < .5 ? -1 : 1) * 360;
    function step(t) {
      var p = Math.min(1, (t - t0) / dur), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      var x = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * cx + e * e * x1, y = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * cy + e * e * y1;
      var sc2 = 1 + Math.sin(p * Math.PI) * .5 - p * (1 - tw / w) ;
      fly.style.transform = 'translate(' + (x - w / 2) + 'px,' + (y - h / 2) + 'px) rotate(' + (spin * e) + 'deg) scale(' + Math.max(.2, sc2) + ')';
      if (p < 1) requestAnimationFrame(step); else land(id, fly, slot);
    }
    requestAnimationFrame(step);
  }
  function land(id, fly, slot) {
    fly.remove();
    found.push(id);
    var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'slot');
    var a = ART[id], vb = a.vb.split(' ').map(Number), sz = slot[2], hh = sz * vb[3] / vb[2];
    g.innerHTML = '<g transform="translate(' + slot[0] + ' ' + slot[1] + ') rotate(' + slot[3] + ')"><svg x="' + (-sz / 2) + '" y="' + (-hh / 2) + '" width="' + sz + '" height="' + hh + '" viewBox="' + a.vb + '" overflow="visible"><g class="art">' + a.art + '</g></svg></g>';
    slotsG.appendChild(g); void g.getBoundingClientRect(); g.classList.add('on');
    pocket.classList.remove('gulp'); void pocket.offsetWidth; pocket.classList.add('gulp');
    tally.classList.add('pop'); setTimeout(function () { tally.classList.remove('pop'); }, 260);
    var c = cellEls[id]; c.classList.remove('miss'); c.querySelector('.nm').textContent = INFO[id][0]; c.querySelector('.wh').textContent = 'Found ' + INFO[id][1];
    setCount();
    plbl.textContent = found.length === 6 ? 'All six found' : found.length + ' of 6 in your satchel';
    pocket.classList.add('say'); clearTimeout(land.t); land.t = setTimeout(function () { pocket.classList.remove('say'); }, 1800);
    if (found.length === 6) { document.body.classList.add('done'); setTimeout(function () { openDrawer(true); }, reduce ? 0 : 650); }
  }

  function openDrawer(won) {
    lastFocus = document.activeElement;
    drawer.classList.add('open'); if (won || found.length === 6) drawer.classList.add('won');
    [].forEach.call(cells.children, function (c, i) { if (!c.classList.contains('miss')) { c.classList.remove('fresh'); void c.offsetWidth; if (!reduce) { c.style.animationDelay = (i * 50) + 'ms'; c.classList.add('fresh'); } } });
    $('close').focus({ preventScroll: true });
  }
  function closeDrawer() { if (!drawer.classList.contains('open')) return; drawer.classList.remove('open'); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }
  tally.addEventListener('click', function () { openDrawer(false); });
  pocket.addEventListener('click', function () { openDrawer(false); });
  $('close').addEventListener('click', closeDrawer);
  drawer.addEventListener('click', function (e) { if (e.target === drawer) closeDrawer(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });

  // ---- the lens: the pointer becomes a magnifier; finds wriggle once when it comes within 40px
  var px = -1e4, py = -1e4, mouse = false;
  function sense() {
    var hot = false;
    finds.forEach(function (f) {
      if (f.classList.contains('got')) return;
      var r = f.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, rad = Math.max(r.width, r.height) / 2;
      var d = Math.hypot(px - cx, py - cy) - rad;
      if (d < 40 && !f._near) { f._near = true; wiggle(f); }
      else if (d > 70) f._near = false;
      if (d < 8) hot = true;
    });
    lens.classList.toggle('hot', hot);
  }
  addEventListener('pointermove', function (e) {
    px = e.clientX; py = e.clientY;
    mouse = e.pointerType === 'mouse';
    document.body.classList.toggle('lensing', mouse && !drawer.classList.contains('open'));
    lens.style.transform = 'translate(' + px + 'px,' + py + 'px)';
    sense(); wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { document.body.classList.remove('lensing'); });
  sc.addEventListener('scroll', function () { if (mouse) sense(); }, { passive: true });
  var obs = new MutationObserver(function () { if (drawer.classList.contains('open')) document.body.classList.remove('lensing'); });
  obs.observe(drawer, { attributes: true, attributeFilter: ['class'] });

  // ---- the diorama leans with the pointer; the loop runs only until the layers settle
  var running = false;
  function wake() { if (!running && !reduce) { running = true; requestAnimationFrame(loop); } }
  function loop() {
    var dio = $('dio').getBoundingClientRect(), moving = false;
    var nx = dio.width ? Math.max(-1, Math.min(1, (px - (dio.left + dio.width / 2)) / (innerWidth / 2))) : 0;
    var ny = dio.height ? Math.max(-1, Math.min(1, (py - (dio.top + dio.height / 2)) / (innerHeight / 2))) : 0;
    if (px < -1e3) { nx = 0; ny = 0; }
    layers.forEach(function (l) {
      var tx = -nx * l.d * .5, ty = -ny * l.d * .25;
      l.x += (tx - l.x) * .1; l.y += (ty - l.y) * .1;
      if (Math.abs(tx - l.x) > .05 || Math.abs(ty - l.y) > .05) moving = true;
      l.el.setAttribute('transform', 'translate(' + l.x.toFixed(2) + ' ' + l.y.toFixed(2) + ')');
    });
    if (moving) requestAnimationFrame(loop); else running = false;
  }
  setCount();
})();
