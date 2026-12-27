// Oriel (sample): the salon's facts in one place, so prices, people and looks agree on every page.
// Everything here is made up for a sample site.
(function () {
  var LEVELS = [
    { id: 'stylist', name: 'Stylist', note: 'two to five years on the floor' },
    { id: 'senior', name: 'Senior', note: 'six years or more, and a speciality' },
    { id: 'director', name: 'Director', note: 'leads the team and the training' }
  ];

  // p: prices in £ for [stylist, senior, director]; one number means the same price at every level; null = not offered.
  // tool: which line drawing the price card shows.
  var SERVICES = [
    { name: 'Cutting', items: [
      { id: 'cut-long', n: 'Cut and finish, long or thick hair', d: 'Wash, cut, blow-dry and how to do it at home', min: 60, p: [58, 68, 82], tool: 'scissors' },
      { id: 'cut-short', n: 'Cut and finish, short hair', d: 'Above the collar: clippers, scissors or both', min: 45, p: [46, 54, 66], tool: 'scissors' },
      { id: 'restyle', n: 'Restyle', d: 'A big change, with a longer talk first and a check-in a week later', min: 90, p: [72, 84, 98], tool: 'comb' },
      { id: 'young', n: 'Young person\u2019s cut', d: 'Up to 14 years old, with a grown-up nearby', min: 30, p: [28, 32, 38], tool: 'scissors' },
      { id: 'fringe', n: 'Fringe or neckline tidy', d: 'Between cuts, for anyone who had their last cut here', min: 10, p: [0], tool: 'comb' }
    ] },
    { name: 'Colour', items: [
      { id: 'consult', n: 'Colour consultation and patch test', d: 'Fifteen minutes, at least 48 hours before any colour', min: 15, p: [0], tool: 'bowl' },
      { id: 'gloss', n: 'Gloss or toner', d: 'Shine and a shift of tone, no lift; lasts six to eight weeks', min: 45, p: [42, 48, 56], tool: 'bowl' },
      { id: 'roots', n: 'Root colour', d: 'Regrowth up to an inch, matched to your lengths', min: 90, p: [64, 72, 84], tool: 'bowl' },
      { id: 'full', n: 'Full head colour', d: 'One shade from roots to ends, with a gloss to finish', min: 120, p: [82, 94, 110], tool: 'bowl' },
      { id: 'balayage', n: 'Hand-painted balayage', d: 'Lightness painted where the sun would put it; grows out softly', min: 180, p: [140, 165, 195], tool: 'foils' },
      { id: 'correction', n: 'Colour correction', d: 'Price set at a free consultation; often over two visits', min: 240, p: [null, 180, 210], tool: 'foils' }
    ] },
    { name: 'Curls', items: [
      { id: 'curl-cut', n: 'Curl cut', d: 'Cut dry, curl by curl, so the shape is right when it springs up', min: 75, p: [66, 76, 90], tool: 'diffuser' },
      { id: 'curl-care', n: 'Hydrate and define', d: 'A deep treatment, then styled with a diffuser or air-dried', min: 60, p: [48, 55, 64], tool: 'diffuser' },
      { id: 'silk', n: 'Silk press', d: 'Smooth and swinging for a week or two, with heat protection', min: 120, p: [70, 80, 94], tool: 'dryer' }
    ] },
    { name: 'Care', items: [
      { id: 'blowdry', n: 'Wash and blow-dry', d: 'Smooth, bouncy or set with rollers', min: 45, p: [34, 38, 45], tool: 'dryer' },
      { id: 'bond', n: 'Bond repair treatment', d: 'Added to any service, for hair that has been lightened', min: 15, p: [25], tool: 'bottle' },
      { id: 'scalp', n: 'Scalp ritual and wash', d: 'A slow massage, a clarifying wash and a cool rinse', min: 30, p: [32], tool: 'bottle' }
    ] },
    { name: 'Occasions', items: [
      { id: 'trial', n: 'Wedding hair trial', d: 'Bring the dress neckline and any pins; we take notes for the day', min: 90, p: [85, 95, 115], tool: 'pins' },
      { id: 'wedding', n: 'Wedding morning', d: 'At the salon from 7am, or at your venue within ten miles', min: 120, p: [140, 160, 190], tool: 'pins' },
      { id: 'updo', n: 'Occasion up-do', d: 'A chignon, a braid or soft pinned waves', min: 60, p: [60, 70, 82], tool: 'pins' }
    ] }
  ];

  // days: 2 = Tuesday ... 6 = Saturday (the salon is closed on Sunday and Monday)
  var STYLISTS = [
    { id: 'ines', name: 'Ines Calloway', level: 'director', title: 'Creative director', years: 19, days: [2, 3, 4, 5], tags: ['blonde', 'colour', 'long hair'],
      say: 'I paint colour where the light would land, so it still looks good in month four.',
      look: { view: 'front', style: 'waves', hair: ['#5a3a26', '#9a6a3c', '#d6a864'], skin: '#e9c3a5', garment: '#2a1c1b', bg: '#e6d3c1', seed: 11 } },
    { id: 'tomasz', name: 'Tomasz Rehn', level: 'director', title: 'Director, cutting', years: 16, days: [3, 4, 5, 6], tags: ['short hair', 'precision cuts', 'barbering'],
      say: 'A good short cut is built for the way your hair grows, not for the photo.',
      look: { view: 'front', style: 'crop', hair: ['#2f2420', '#3e3029', '#544238'], skin: '#d9ab8b', garment: '#5c6b5a', bg: '#e8dccd', seed: 5 } },
    { id: 'adaeze', name: 'Adaeze Obi', level: 'senior', title: 'Senior, curls and texture', years: 11, days: [2, 4, 5, 6], tags: ['curls', 'coils', 'silk press'],
      say: 'Curls are cut where they sit. I cut yours dry and we talk about your routine.',
      look: { view: 'front', style: 'coils', hair: ['#24140e', '#3a2016', '#5a3020'], skin: '#8a5a3e', garment: '#c18a4e', bg: '#ead8c6', seed: 3 } },
    { id: 'mireille', name: 'Mireille Ford', level: 'senior', title: 'Senior, colour', years: 13, days: [2, 3, 4, 5], tags: ['grey blending', 'colour correction', 'colour'],
      say: 'Going grey, or undoing a box dye, is a plan over a few visits. I write it down with you.',
      look: { view: 'front', style: 'lob', hair: ['#7a746e', '#aaa49d', '#d6d1ca'], skin: '#efcfb6', garment: '#7a2c4b', bg: '#e9dccf', seed: 9 } },
    { id: 'kit', name: 'Kit Halloran', level: 'senior', title: 'Senior, cutting', years: 8, days: [3, 4, 5, 6], tags: ['bobs', 'fringes', 'short hair'],
      say: 'Bobs and fringes are all about the last millimetre. Bring a photo if you have one.',
      look: { view: 'front', style: 'bob', fringe: true, hair: ['#3a1f17', '#5a2e1f', '#7a3e27'], skin: '#f0d0b8', garment: '#3d4a5c', bg: '#eadccd', seed: 4 } },
    { id: 'priya', name: 'Priya Sandhu', level: 'stylist', title: 'Stylist, occasions', years: 5, days: [4, 5, 6], tags: ['bridal', 'up-dos', 'long hair'],
      say: 'For weddings I do a trial, take notes and photos, and the morning goes to plan.',
      look: { view: 'front', style: 'chignon', hair: ['#1e1410', '#2c1c15', '#3e281d'], skin: '#b98262', garment: '#efe2d3', bg: '#e4d2c0', seed: 8 } },
    { id: 'noor', name: 'Noor Haddad', level: 'stylist', title: 'Stylist', years: 3, days: [2, 3, 4, 5, 6], tags: ['blow-dries', 'gloss', 'first colour', 'long hair'],
      say: 'If it\u2019s your first colour, start with a gloss. It washes out and you\u2019ll know.',
      look: { view: 'front', style: 'straight', hair: ['#1f1612', '#33241c', '#5a3a2a'], skin: '#d8a888', garment: '#8a5a3e', bg: '#ecdfd2', seed: 12 } }
  ];

  // The colour book: back views, so the hair is the subject and nobody's face is borrowed.
  var LOOKS = [
    { id: 'honey', name: 'Honey over brunette', service: 'balayage', by: 'ines', weeks: 'Gloss every 8 weeks, repaint in 4 to 5 months',
      formula: [['Roots', 'Natural brunette, untouched'], ['Mid-lengths', 'Hand-painted, lifted to a warm caramel'], ['Ends', 'Honey gloss, toned soft gold']],
      look: { view: 'back', style: 'waves', hair: ['#4c3022', '#8f6038', '#dcae6a'], skin: '#e6bf9f', garment: '#efe5da', bg: '#d9c6b4', seed: 21 } },
    { id: 'copper', name: 'Copper, all over', service: 'full', by: 'mireille', weeks: 'Gloss every 6 weeks; copper fades fastest',
      formula: [['Roots', 'Permanent copper, one level lighter'], ['Mid-lengths', 'The same, refreshed'], ['Ends', 'Copper gloss for shine']],
      look: { view: 'back', style: 'straight', hair: ['#7a3218', '#b0532a', '#d6824a'], skin: '#f0d4bd', garment: '#2f3b33', bg: '#e3d3c2', seed: 33 } },
    { id: 'silver', name: 'Soft silver blend', service: 'roots', by: 'mireille', weeks: 'Blend every 10 to 12 weeks as the grey grows',
      formula: [['Roots', 'Natural grey, kept'], ['Mid-lengths', 'Fine lowlights to blend the line'], ['Ends', 'Cool toner, no yellow']],
      look: { view: 'back', style: 'lob', hair: ['#7c7670', '#aaa49e', '#dcd8d1'], skin: '#efd2bc', garment: '#7a2c4b', bg: '#e2d6ca', seed: 44 } },
    { id: 'espresso', name: 'Espresso gloss bob', service: 'gloss', by: 'kit', weeks: 'Cut every 6 weeks to keep the line sharp',
      formula: [['Roots', 'Natural dark brown'], ['Mid-lengths', 'Clear gloss'], ['Ends', 'Cut blunt, one length']],
      look: { view: 'back', style: 'bob', hair: ['#24160f', '#3b2519', '#5c3a26'], skin: '#d9a685', garment: '#c18a4e', bg: '#e6d6c4', seed: 55 } },
    { id: 'auburn', name: 'Rich auburn coils', service: 'curl-cut', by: 'adaeze', weeks: 'Curl cut every 12 weeks, gloss as you like',
      formula: [['Roots', 'Natural, untouched'], ['Mid-lengths', 'Demi-permanent auburn'], ['Ends', 'Cut dry, curl by curl']],
      look: { view: 'back', style: 'coils', hair: ['#2e1610', '#6a2c1c', '#a24c2a'], skin: '#8a5a3e', garment: '#e9dccd', bg: '#dccbb9', seed: 66 } },
    { id: 'chignon', name: 'Warm blonde chignon', service: 'updo', by: 'priya', weeks: 'One day; book a trial a month before',
      formula: [['Roots', 'Smoothed back'], ['Mid-lengths', 'Combed into the twist'], ['Ends', 'Pinned low, with a sprig']],
      look: { view: 'back', style: 'chignon', hair: ['#9a7448', '#c79c62', '#e6c58c'], skin: '#efd0b8', garment: '#f3ece4', bg: '#d8c3ae', accent: '#7a2c4b', seed: 77 } }
  ];

  function service(id) { for (var i = 0; i < SERVICES.length; i++) for (var j = 0; j < SERVICES[i].items.length; j++) if (SERVICES[i].items[j].id === id) return SERVICES[i].items[j]; return null; }
  function stylist(id) { for (var i = 0; i < STYLISTS.length; i++) if (STYLISTS[i].id === id) return STYLISTS[i]; return null; }
  function priceAt(s, lvl) { var i = ['stylist', 'senior', 'director'].indexOf(lvl); return s.p.length === 1 ? s.p[0] : s.p[i]; }
  function fmtPrice(v) { return v === null || v === undefined ? '\u2014' : v === 0 ? 'Free' : '\u00a3' + v; }
  function fmtMin(m) { var h = Math.floor(m / 60), r = m % 60; return h ? h + (r ? ' h ' + r + ' min' : ' h') : m + ' min'; }

  window.ORIEL = { LEVELS: LEVELS, SERVICES: SERVICES, STYLISTS: STYLISTS, LOOKS: LOOKS, service: service, stylist: stylist, priceAt: priceAt, fmtPrice: fmtPrice, fmtMin: fmtMin };
})();
