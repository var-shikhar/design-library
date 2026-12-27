// The Orrin Tessel GT, our own made-up car, drawn side-on in SVG (viewBox 0 0 1000 340). One drawing serves the
// hero, the paint configurator and the gallery, so the car looks the same everywhere. Our own shapes and code.
window.TESSEL = (function () {
  var BODY = 'M58,252 C46,246 42,226 50,212 C58,200 80,194 120,188 L300,170 C340,166 372,160 404,150 C470,110 540,88 622,86 C700,86 760,100 822,128 C866,146 916,156 950,166 C962,172 966,190 962,214 L958,246 C956,256 950,262 940,262 L852,262 A62,62 0 0 0 728,262 L272,262 A62,62 0 0 0 148,262 L72,262 C64,262 60,258 58,252 Z';
  var GLASS = 'M428,151 C488,113 548,97 620,96 C690,96 742,108 798,134 C788,140 774,142 758,142 L444,156 C434,157 428,156 428,151 Z';
  var PAINTS = [
    { k: 'ember', n: 'EMBER', m: 'Ember orange, metallic', hi: '#ff9d5e', base: '#e2531f', lo: '#6e1e07', sw: 'linear-gradient(150deg,#ffb07a 0%,#e2531f 45%,#6e1e07 100%)',
      specs: [['Paint', 'Ember metallic, three coats'], ['Wheels', '21-inch Aero, graphite'], ['Cabin', 'Charcoal wool, cognac leather']] },
    { k: 'glace', n: 'GLACE', m: 'Glacier white, pearl', hi: '#ffffff', base: '#e4e7e9', lo: '#8b9399', sw: 'linear-gradient(150deg,#ffffff 0%,#e4e7e9 50%,#8b9399 100%)',
      specs: [['Paint', 'Glacier pearl, four coats'], ['Wheels', '21-inch Aero, silver'], ['Cabin', 'Stone wool, navy leather']] },
    { k: 'onyx', n: 'ONYX', m: 'Onyx graphite, satin', hi: '#666b72', base: '#25272b', lo: '#060707', sw: 'linear-gradient(150deg,#73787f 0%,#25272b 50%,#060707 100%)',
      specs: [['Paint', 'Onyx satin, hand-polished'], ['Wheels', '21-inch Forged, black'], ['Cabin', 'Black wool, ember stitching']] },
    { k: 'fjord', n: 'FJORD', m: 'Fjord blue, metallic', hi: '#6b93cc', base: '#1f416f', lo: '#08152b', sw: 'linear-gradient(150deg,#7fa3d6 0%,#1f416f 50%,#08152b 100%)',
      specs: [['Paint', 'Fjord metallic, three coats'], ['Wheels', '21-inch Aero, graphite'], ['Cabin', 'Grey wool, tan leather']] },
    { k: 'moss', n: 'MOSS', m: 'Moss green, solid', hi: '#8fae86', base: '#3e5b40', lo: '#132015', sw: 'linear-gradient(150deg,#9dbb93 0%,#3e5b40 50%,#132015 100%)',
      specs: [['Paint', 'Moss solid, two coats and clear'], ['Wheels', '21-inch Forged, bronze'], ['Cabin', 'Oat wool, dark brown leather']] },
  ];
  function wheel(cx, cy, p, id) {
    var h = '<circle cx="' + cx + '" cy="' + cy + '" r="53" fill="#0b0b0c"/><circle cx="' + cx + '" cy="' + cy + '" r="52" fill="none" stroke="#2a2b2e" stroke-width="2"/>';
    h += '<circle cx="' + cx + '" cy="' + cy + '" r="39" fill="url(#' + id + 'rim)"/>';
    for (var i = 0; i < 5; i++) {
      var a = i / 5 * Math.PI * 2 - Math.PI / 2, a1 = a - .2, a2 = a + .2, r1 = 9, r2 = 37;
      h += '<path d="M' + (cx + Math.cos(a1) * r1).toFixed(1) + ',' + (cy + Math.sin(a1) * r1).toFixed(1) + ' L' + (cx + Math.cos(a - .11) * r2).toFixed(1) + ',' + (cy + Math.sin(a - .11) * r2).toFixed(1) + ' L' + (cx + Math.cos(a + .11) * r2).toFixed(1) + ',' + (cy + Math.sin(a + .11) * r2).toFixed(1) + ' L' + (cx + Math.cos(a2) * r1).toFixed(1) + ',' + (cy + Math.sin(a2) * r1).toFixed(1) + ' Z" fill="#141518" opacity=".85"/>';
    }
    h += '<path d="M' + (cx + 22) + ',' + (cy - 26) + ' A34,34 0 0 1 ' + (cx + 33) + ',' + (cy + 8) + '" fill="none" stroke="#ff5b1f" stroke-width="7" stroke-linecap="round"/>';
    h += '<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="#1b1c1f" stroke="#55585e" stroke-width="1.5"/>';
    return h;
  }
  // The whole car in one paint. id: a unique prefix for the gradients. opts.shadow (default true), opts.wheels
  // (default true; false leaves them out so a caller can draw and turn them itself with wheel()).
  function svg(id, p, opts) {
    opts = opts || {};
    var h = '<defs>' +
      '<linearGradient id="' + id + 'paint" x1="0" y1="86" x2="0" y2="262" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="' + p.hi + '"/><stop offset=".42" stop-color="' + p.base + '"/><stop offset=".7" stop-color="' + p.base + '"/><stop offset="1" stop-color="' + p.lo + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'sheen" x1="0" y1="0" x2="1000" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".35" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="' + id + 'glass" x1="0" y1="96" x2="0" y2="156" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a414a"/><stop offset=".6" stop-color="#101317"/><stop offset="1" stop-color="#1c2026"/></linearGradient>' +
      '<radialGradient id="' + id + 'rim" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#d9dcdf"/><stop offset=".6" stop-color="#7d8389"/><stop offset="1" stop-color="#3b3f44"/></radialGradient>' +
      '<radialGradient id="' + id + 'shadow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="' + id + 'clip"><path d="' + BODY + '"/></clipPath>' +
      '</defs>';
    if (opts.shadow !== false) h += '<ellipse cx="500" cy="318" rx="480" ry="18" fill="url(#' + id + 'shadow)"/>';
    h += '<path d="' + BODY + '" fill="url(#' + id + 'paint)"/>';
    h += '<g clip-path="url(#' + id + 'clip)">' +
      '<path d="' + BODY + '" fill="url(#' + id + 'sheen)"/>' +
      '<path d="M40,250 L970,250 L970,270 L40,270 Z" fill="#000" opacity=".35"/>' +
      '<path d="M90,207 C300,188 600,178 960,186" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="2"/>' +
      '<path d="M100,228 C320,214 640,210 958,214" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="10"/>' +
      '<path d="M454,158 C452,200 454,230 462,258 M706,145 C716,182 718,222 714,258" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.6"/>' +
      '<rect x="604" y="184" width="46" height="5" rx="2.5" fill="#000" opacity=".4"/>' +
      '</g>';
    h += '<path d="' + GLASS + '" fill="url(#' + id + 'glass)"/>';
    h += '<path d="M436,150 C496,116 552,104 618,103" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2"/>';
    h += '<path d="M640,97 L632,146" stroke="#0c0d0f" stroke-width="7"/>';
    h += '<path d="M424,160 L452,152 L456,166 L430,170 Z" fill="' + p.base + '" stroke="#000" stroke-opacity=".3"/>';
    h += '<path d="M58,210 C80,202 120,195 172,190 L170,198 C122,203 88,209 62,216 Z" fill="#f4f7ff"/>';
    h += '<path d="M60,214 C90,210 126,206 170,202" stroke="#ff5b1f" stroke-width="1.5" opacity=".7"/>';
    h += '<path d="M930,170 L963,180 L963,191 L928,181 Z" fill="#ff2d2a"/>';
    h += '<text x="500" y="241" font-family="Space Grotesk, monospace" font-size="11" font-weight="600" letter-spacing="3" fill="#fff" opacity=".45">TESSEL GT</text>';
    if (opts.wheels !== false) h += wheel(210, 268, p, id) + wheel(790, 268, p, id);
    return h;
  }
  return { BODY: BODY, GLASS: GLASS, PAINTS: PAINTS, svg: svg, wheel: wheel };
})();
