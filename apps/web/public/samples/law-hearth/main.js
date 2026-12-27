// Ashcombe & Rye (sample). One script for every page; each part runs only where its markup exists.
// Nothing moves by itself: every change answers typing, a click, a key or a tap, and reduced motion shows end states
// at once. No storage and no network: the pages run in a sandbox, and forms are handled here (nothing is sent).
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var params = new URLSearchParams(location.search);

  // ---- header: the phone menu
  var menuBtn = $('.menu-btn'), nav = $('#nav');
  if (menuBtn && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? 'Close' : 'Menu';
    };
    menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    });
  }

  // ---- every page: quiet motion that answers scroll and pointer only (nothing runs until the visitor scrolls).
  // 1. Our line drawings draw themselves stroke by stroke as they are scrolled into view, then their colour washes
  //    in; scroll back up and they undraw. Drawings already on screen when a page opens are shown whole.
  // 2. Lists that are steps (the free call, the complaint steps, each guide's key points) mark each step as it
  //    passes the reading line, and unmark it on the way back.
  // 3. Long pages with a side index (fees, privacy, terms, complaints) mark the part you are reading.
  (function () {
    var arts = $$('svg.art').filter(function (svg) { return !svg.closest('.next-card'); }).map(function (svg) {
      var lines = $$('.ln', svg).filter(function (el) { return !el.getAttribute('stroke-dasharray'); });
      lines.forEach(function (el) { el.setAttribute('pathLength', '1'); });
      var fills = $$('.wash,.tint', svg).map(function (el) { return { el: el, base: +(el.getAttribute('opacity') || 1) }; });
      return { svg: svg, lines: lines, fills: fills, p: -1 };
    });
    var steps = $$('.call-steps li, .doc-steps li, .guide .keys li');
    var spies = $$('.fee-index, .doc nav').map(function (nav) {
      var links = $$('a[href^="#"]', nav);
      var targets = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
      return { links: links, targets: targets, cur: -1 };
    }).filter(function (s) { return s.links.length && s.targets.every(Boolean); });
    var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var paint = function (a, p) {
      if (Math.abs(p - a.p) < 0.004) return;
      a.p = p;
      a.lines.forEach(function (el) {
        el.style.strokeDasharray = '1 2';
        el.style.strokeDashoffset = String(1 - p);
        el.style.strokeOpacity = p > 0.01 ? '' : '0';
      });
      var w = clamp((p - 0.35) / 0.65);
      a.fills.forEach(function (f) { f.el.style.opacity = String(f.base * w); });
    };
    if (reduce) steps.forEach(function (li) { li.classList.add('passed'); });
    var ticking = false;
    var update = function () {
      ticking = false;
      var vh = window.innerHeight;
      if (!reduce) {
        arts.forEach(function (a) {
          var r = a.svg.getBoundingClientRect();
          if (!r.height) return;
          paint(a, clamp((vh * 0.94 - r.top) / (r.height * 0.6 + vh * 0.18)));
        });
        steps.forEach(function (li) { li.classList.toggle('passed', li.getBoundingClientRect().top < vh * 0.7); });
      }
      spies.forEach(function (s) {
        var cur = 0;
        s.targets.forEach(function (t, i) { if (t.getBoundingClientRect().top < vh * 0.35) cur = i; });
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = s.targets.length - 1;
        if (cur === s.cur) return;
        s.cur = cur;
        s.links.forEach(function (a, i) { if (i === cur) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
      });
    };
    var ask = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    update();
  })();

  // ---- home: a note to Bea (our own idea). The visitor completes a short note: the closest line from a plain list
  // and, if they like, a few words of their own, how soon it needs sorting and what they want most. Nothing answers
  // while they write; only when they fold the note up (a tap) does a calm card open with the path that would follow:
  // today, the call (who rings and when), what we start with on the call, and the fixed price. A few keywords on this
  // page read their own words when they chose "not sure". Nothing is sent anywhere.
  var note = $('#bea-note');
  if (note) {
    var A = function (s) { return new RegExp(s, 'gi'); };
    var Q = '[\u2019\']?';
    var LISTEN = [
      { area: 'family', w: 2, re: A('\\b(separat\\w*|split(?:ting)? up|splitting|break(?:ing)? up|broken up|divorc\\w*|marriage|married|husband|wife|my ex|ex-?partner|relationship|custody|living apart|move out|moved out)\\b') },
      { area: 'family', w: 1, kid: 1, re: A('\\b(child(?:ren)?|kids?|son|daughter|maintenance|who they live with|contact with)\\b') },
      { area: 'family', w: 1, re: A('\\b(my partner|partner and i|we own a house together)\\b') },
      { area: 'homes', w: 2, buy: 1, re: A('\\b(buy(?:ing)? (?:a |our |my |the )?(?:first )?(?:house|home|flat|property)|first home|first-time buyer|offer (?:has been |was |got )?accepted|mortgage offer)\\b') },
      { area: 'homes', w: 2, sell: 1, re: A('\\b(sell(?:ing)? (?:a |our |my |the )?(?:house|home|flat|property)|sale of (?:our|my|the) (?:house|home|flat))\\b') },
      { area: 'homes', w: 1, re: A('\\b(mortgage|remortgag\\w*|conveyanc\\w*|completion|exchange of contracts|leasehold|freehold|deeds|searches|stamp duty|moving house|move house|chain)\\b') },
      { area: 'homes', w: .5, re: A('\\b(house|flat|home|property)\\b') },
      { area: 'wills', w: 2, death: 1, re: A('\\b(died|dies|death|passed away|funeral|executor|probate|estate|inherit\\w*|bereave\\w*|lost my)\\b') },
      { area: 'wills', w: 2, re: A('\\b((?:make|making|write|writing|update|updating|change|changing) (?:a |my |our )?wills?|a will|my will|our wills|wills|power of attorney|lasting power|lpa|guardian\\w*)\\b') },
      { area: 'work', w: 2, settle: 1, re: A('\\b(settlement agreement|settlement|exit package|protected conversation)\\b') },
      { area: 'work', w: 2, re: A('\\b(dismiss\\w*|sacked|fired|redundan\\w*|let go|grievance|disciplinary|tribunal|discriminat\\w*|harass\\w*|bull(?:y|ied|ying)|maternity|paternity|flexible working|notice period|constructive)\\b') },
      { area: 'work', w: 1, boss: 1, re: A('\\b(my staff|an employee|employees|my team|staff handbook|handbook|hire|hiring|contract of employment|employment contract)\\b') },
      { area: 'work', w: 1, re: A('\\b(job|work|employer|boss|manager|colleague\\w*|hr)\\b') },
      { area: 'business', w: 2, debt: 1, re: A('\\b(won' + Q + 't pay|not paid|hasn' + Q + 't paid|unpaid|invoice\\w*|owes? (?:me|us)|debt)\\b') },
      { area: 'business', w: 2, re: A('\\b(terms and conditions|t&cs?|shareholder\\w*|business partner|supplier|my business|our business|my company|our company|freelanc\\w*|sole trader|commercial lease)\\b') },
      { area: 'business', w: 1, re: A('\\b(business|company|customer|client|contract|agreement|shop)\\b') },
    ];
    var ANS = {
      start: { c: 'Bea', k: 'Wherever you start', h: 'A kind voice, then a plan', who: 'Bea, who answers our phone, finds the right person for you.', step: 'A free 30-minute call, by phone, video or in person.', know: 'You don\u2019t need to prepare anything. Just tell us what\u2019s happened.', more: 'See everything we help with', link: 'help.html' },
      family: { c: 'Clare', k: 'It sounds like this is about', h: 'Separating, and what comes next', who: 'Clare, Priya or Sam in our family team.', step: 'A free call, then if you like a first meeting: \u00a3250 + VAT, with your options in writing.', know: 'You don\u2019t have to move out of the family home to start a divorce, and moving out doesn\u2019t mean giving up your share.', more: 'How we help with separation', link: 'help.html#family' },
      familyKids: { c: 'Priya', k: 'It sounds like this is about', h: 'Separating, with children to think about', who: 'Priya, who looks after arrangements for children, or Clare.', step: 'A free call, then if you like a first meeting: \u00a3250 + VAT, with your options in writing.', know: 'Most families agree arrangements for the children without going to court. Mediators and courts all start from what\u2019s best for them.', more: 'How we help with separation', link: 'help.html#family' },
      homes: { c: 'Lucy', k: 'It sounds like this is about', h: 'Buying or selling a home', who: 'Lucy or Owen in Kestlebury, or Jordan in Fernley.', step: 'A written quote within a day. Buying a freehold home up to \u00a3350,000 is \u00a31,050 + VAT.', know: 'Searches, the Land Registry fee and Stamp Duty come on top of our fee. We list every one in your quote.', more: 'How we help with homes', link: 'help.html#homes' },
      homesBuy: { c: 'Lucy', k: 'It sounds like this is about', h: 'Buying your home', who: 'Lucy, who looks after most first-time buyers, or Jordan in Fernley.', step: 'A written quote within a day. Buying a freehold home up to \u00a3350,000 is \u00a31,050 + VAT.', know: 'Tell the estate agent our details and we\u2019ll order the searches on day one. Most purchases take 10 to 14 weeks.', more: 'How we help with homes', link: 'help.html#homes' },
      homesSell: { c: 'Lucy', k: 'It sounds like this is about', h: 'Selling your home', who: 'Lucy or Owen in Kestlebury, or Jordan in Fernley.', step: 'A written quote within a day. Selling a home is \u00a3895 + VAT, including paying off your mortgage.', know: 'Finding your deeds, guarantees and any building certificates early can save weeks later.', more: 'How we help with homes', link: 'help.html#homes' },
      wills: { c: 'Gareth', k: 'It sounds like this is about', h: 'Making a will', who: 'Gareth or Anita in our wills team.', step: 'Two meetings, one at home if you prefer. A single will is \u00a3220 + VAT.', know: 'Marriage cancels an existing will in England and Wales, and an unmarried partner may inherit nothing without one.', more: 'How we help with wills', link: 'help.html#wills' },
      willsDeath: { c: 'Anita', k: 'We\u2019re sorry. It sounds like', h: 'Someone you love has died', who: 'Anita, who will visit you at home if that\u2019s easier, or Gareth.', step: 'A free call when you\u2019re ready. Applying for the grant of probate is \u00a31,200 + VAT.', know: 'Nothing about the estate needs doing in the first few weeks. Register the death and look after yourself first.', more: 'How we help after a death', link: 'help.html#wills' },
      work: { c: 'Martin', k: 'It sounds like this is about', h: 'A problem at work', who: 'Martin or Elif in our work team.', step: 'A free call; then, if you need it, an hour\u2019s advice for \u00a3195 + VAT.', know: 'Many work claims must start within three months less one day. If that might be you, call us this week.', more: 'How we help with work problems', link: 'help.html#work' },
      workSettle: { c: 'Elif', k: 'It sounds like this is about', h: 'A settlement agreement', who: 'Elif, who reviews most of our settlement agreements, or Martin.', step: 'One call to go through it clause by clause: \u00a3450 + VAT, usually paid by your employer.', know: 'Don\u2019t sign it, or resign, until you\u2019ve had advice. It isn\u2019t valid without it.', more: 'How we help with work problems', link: 'help.html#work' },
      workBoss: { c: 'Martin', k: 'It sounds like this is about', h: 'Getting it right as an employer', who: 'Martin, who advises small employers, or Elif.', step: 'A free call. Contracts are \u00a3350 + VAT; our advice line is \u00a395 + VAT a month.', know: 'A fair process matters as much as the decision. Talk to us before a hard conversation, not after.', more: 'How we help employers', link: 'help.html#work' },
      business: { c: 'Rosa', k: 'It sounds like this is about', h: 'A contract for your business', who: 'Rosa, who looks after small businesses.', step: 'A free call. Reviewing a contract up to 20 pages is \u00a3350 + VAT; your terms are \u00a3750 + VAT.', know: 'Don\u2019t sign a contract you\u2019re unsure about. A quick call first is cheaper than a dispute later.', more: 'How we help businesses', link: 'help.html#business' },
      businessDebt: { c: 'Rosa', k: 'It sounds like this is about', h: 'Getting an unpaid invoice paid', who: 'Rosa, who looks after small businesses.', step: 'A letter before action for \u00a3180 + VAT is often all it takes.', know: 'Even without a signed contract, emails and invoices can show what was agreed. Keep them together.', more: 'How we help businesses', link: 'help.html#business' },
    };
    var analyse = function (text) {
      var hits = [], score = { family: 0, homes: 0, wills: 0, work: 0, business: 0 }, flags = {};
      LISTEN.forEach(function (l) {
        l.re.lastIndex = 0;
        var m;
        while ((m = l.re.exec(text))) {
          hits.push({ s: m.index, e: m.index + m[0].length, w: m[0] });
          score[l.area] += l.w;
          ['kid', 'buy', 'sell', 'death', 'settle', 'boss', 'debt'].forEach(function (f) { if (l[f]) flags[f] = true; });
          if (!m[0].length) l.re.lastIndex++;
        }
      });
      hits.sort(function (a, b) { return a.s - b.s || b.e - a.e; });
      var kept = [], end = -1;
      hits.forEach(function (h) { if (h.s >= end) { kept.push(h); end = h.e; } });
      var best = 'start', top = 0;
      Object.keys(score).forEach(function (k) { if (score[k] > top) { top = score[k]; best = k; } });
      if (top < 1) best = 'start';
      return { hits: kept, area: best, flags: flags };
    };

    var card = $('#next-card'), about = $('#n-about'), words = $('#n-words'), aboutErr = $('#n-about-err');
    var F2 = function (id) { return document.getElementById(id); };
    var pick = function (n) { var el = note.querySelector('[name="' + n + '"]:checked'); return el ? el.value : ''; };
    var areaOf = function (key) { return key === 'start' ? '' : key.replace(/(Kids|Buy|Sell|Death|Settle|Boss|Debt)$/, ''); };
    var refine = function (r) {
      var key = r.area, f = r.flags;
      if (key === 'family' && f.kid) key = 'familyKids';
      if (key === 'homes') key = f.sell && !f.buy ? 'homesSell' : f.buy ? 'homesBuy' : 'homes';
      if (key === 'wills' && f.death) key = 'willsDeath';
      if (key === 'work') key = f.settle ? 'workSettle' : f.boss ? 'workBoss' : 'work';
      if (key === 'business' && f.debt) key = 'businessDebt';
      return key;
    };
    var vigs = $$('#next-card [data-v]');
    var vigLines = vigs.map(function (v) { var l = $$('.ln', v); l.forEach(function (el) { el.setAttribute('pathLength', '1'); }); return l; });
    var drawVig = function (area) {
      vigs.forEach(function (v, i) {
        var on = v.getAttribute('data-v') === (area || 'start');
        v.classList.toggle('on', on);
        if (!on || reduce) return;
        // the drawing draws itself once, as the answer to the fold
        vigLines[i].forEach(function (el) { el.style.transition = 'none'; el.style.strokeDasharray = '1 2'; el.style.strokeDashoffset = '1'; });
        void v.getBoundingClientRect();
        vigLines[i].forEach(function (el, j) { el.style.transition = 'stroke-dashoffset .9s ease ' + (0.15 + j * 0.03) + 's'; el.style.strokeDashoffset = '0'; });
      });
    };
    var short = function (t) { t = t.replace(/\s+/g, ' ').trim(); return t.length > 140 ? t.slice(0, 137).replace(/\s+\S*$/, '') + '\u2026' : t; };
    var fill = function () {
      var chosen = about.value, own = words.value.trim(), key = chosen;
      if (!chosen || chosen === 'unsure') key = own ? refine(analyse(own)) : 'start';
      var a = ANS[key] || ANS.start, when = pick('when'), want = pick('want'), area = areaOf(key);
      F2('nc-k').textContent = key === 'willsDeath' ? 'We\u2019re so sorry. What would happen next' : 'Your note, folded. What would happen next';
      F2('nc-h').textContent = a.h;
      F2('nc-1').innerHTML = own
        ? 'You wrote: <q>' + esc(short(own)) + '</q> She passes your note to ' + esc(a.c === 'Bea' ? 'the right person' : a.c) + ', so you won\u2019t have to explain it twice.'
        : (key === 'start' ? 'She finds the right person for you, so you won\u2019t have to explain it twice.' : 'She passes it to ' + esc(a.c) + ', so you won\u2019t have to explain it twice.');
      F2('nc-when2').textContent = when === 'soon' ? 'Within a few hours' : when === 'plan' ? 'When it suits you' : 'Within a working day';
      F2('nc-2h').textContent = (a.c === 'Bea' ? 'Bea' : a.c) + ' rings you';
      F2('nc-2').textContent = a.who + ' The call comes from 01632 960 214, and we ask first whether it\u2019s safe to leave you a message.' +
        (when === 'soon' ? ' If it can\u2019t wait, ring us now: a person answers from 9:00 to 17:30.' : when === 'plan' ? ' Pick any day in the next two weeks; nothing is urgent.' : '');
      F2('nc-3h').textContent = want === 'cost' ? 'The price comes first' : want === 'stand' ? 'Where you stand, plainly' : 'Mostly, we listen';
      F2('nc-3').textContent = want === 'cost' ? 'Before anything else, we tell you what it would cost and what that covers. No surprises later.'
        : want === 'stand' ? 'We tell you plainly where you stand, what your options are and what usually happens next.'
        : 'Tell it in your own order, for as long as you need within the 30 minutes. There\u2019s no form to get through.';
      F2('nc-4').textContent = a.step + ' Nothing starts until you say yes.';
      F2('nc-know').textContent = a.know;
      var go = F2('nc-go');
      go.href = area ? 'contact.html?area=' + area + '#book' : 'contact.html#book';
      F2('nc-more').innerHTML = '<a href="' + a.link + '">' + esc(a.more) + '</a>';
      drawVig(area);
    };
    var setErr = function (on) {
      aboutErr.classList.toggle('show', on);
      if (on) about.setAttribute('aria-invalid', 'true'); else about.removeAttribute('aria-invalid');
    };
    about.addEventListener('change', function () { if (about.value) setErr(false); });
    words.addEventListener('input', function () { if (words.value.trim()) setErr(false); });
    var openCard = function () {
      fill();
      note.hidden = true;
      card.hidden = false;
      if (!reduce) { card.classList.add('opening'); void card.offsetWidth; requestAnimationFrame(function () { card.classList.remove('opening'); }); }
      $$('.nc-path li', card).forEach(function (li, i) { li.style.transitionDelay = reduce ? '' : (0.12 + i * 0.12) + 's'; });
      F2('nc-h').focus({ preventScroll: true });
      var top = card.getBoundingClientRect().top;
      if (top < 80 || top > window.innerHeight * 0.6) card.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    };
    note.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!about.value && !words.value.trim()) { setErr(true); about.focus(); return; }
      setErr(false);
      if (reduce) { openCard(); return; }
      // the note folds away (answering the tap), then the card opens in its place
      note.classList.add('folding');
      setTimeout(function () { note.classList.remove('folding'); openCard(); }, 460);
    });
    F2('nc-back').addEventListener('click', function () {
      card.hidden = true; note.hidden = false;
      note.scrollIntoView({ block: 'nearest' });
      about.focus();
    });
  }

  // ---- people: the sentence is the filter (our version of the Counted sentence idea). Words pick a team, office
  // chips re-count every team and the small numbers roll to their new values; the grid shows who matches.
  var sentence = $('#sentence');
  if (sentence) {
    var cards = $$('#people .person'), words = $$('#sentence button'), offices = $$('.people-tools .chip'), reset = $('#reset'), shown = $('#shown');
    var state = { team: null, office: 'all' };
    var rolls = $$('#sentence .roll');
    rolls.forEach(function (r) {
      var col = '';
      for (var d = 0; d <= 9; d++) col += '<span>' + d + '</span>';
      r.innerHTML = col;
    });
    var inOffice = function (c) { var o = c.getAttribute('data-office'); return state.office === 'all' || o === state.office || o === 'Both'; };
    var apply = function (first) {
      var counts = {}, n = 0;
      cards.forEach(function (c) {
        var t = c.getAttribute('data-team');
        if (inOffice(c)) counts[t] = (counts[t] || 0) + 1;
        var on = inOffice(c) && (!state.team || t === state.team);
        var was = !c.classList.contains('out');
        c.classList.toggle('out', !on);
        if (on) n++;
        if (on && !was && !reduce) {
          c.style.opacity = '0'; c.style.transform = 'translateY(8px)';
          requestAnimationFrame(function () { requestAnimationFrame(function () { c.style.opacity = ''; c.style.transform = ''; }); });
        }
      });
      rolls.forEach(function (r) {
        var k = counts[r.getAttribute('data-count')] || 0;
        if (first || reduce) { r.style.transition = 'none'; }
        r.style.transform = 'translateY(' + (-1.25 * k) + 'em)';
        if (first) { void r.offsetWidth; r.style.transition = ''; }
      });
      words.forEach(function (w) {
        var t = w.getAttribute('data-team'), k = counts[t] || 0;
        w.setAttribute('aria-pressed', String(state.team === t));
        w.classList.toggle('none', k === 0);
        w.setAttribute('aria-label', w.textContent + ', ' + k + (k === 1 ? ' person' : ' people'));
      });
      offices.forEach(function (o) { o.setAttribute('aria-pressed', String(o.getAttribute('data-office') === state.office)); });
      shown.textContent = n;
      reset.hidden = !state.team && state.office === 'all';
    };
    words.forEach(function (w) { w.addEventListener('click', function () { var t = w.getAttribute('data-team'); state.team = state.team === t ? null : t; apply(); }); });
    offices.forEach(function (o) { o.addEventListener('click', function () { state.office = o.getAttribute('data-office'); apply(); }); });
    reset.addEventListener('click', function () { state.team = null; state.office = 'all'; apply(); offices[0].focus(); });
    apply(true);
  }

  // ---- fees: the letter about money (our own idea). The lines open as native details; inside "When do I pay?" the
  // visitor picks a fixed fee and the letter works out VAT, the total and each payment, as an answer to that choice.
  var payFee = $('#pay-fee');
  if (payFee) {
    var money = function (n) { return '\u00a3' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
    var payOut = { fee: $('#pay-fee-v'), vat: $('#pay-vat'), total: $('#pay-total'), parts: $('#pay-parts'), note: $('#pay-note') };
    var tick = function (el) { if (reduce) return; el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); };
    var work = function (first) {
      var v = payFee.value.split('|'), fee = +v[0], how = v[1], vat = Math.round(fee * 20) / 100, total = fee + vat;
      payOut.fee.textContent = money(fee); payOut.vat.textContent = money(vat); payOut.total.textContent = money(total);
      var parts;
      if (how === 'once') {
        parts = '<li><b>' + money(total) + '</b>once, on the day you complete, from the money we hold for you</li>';
        payOut.note.textContent = 'Searches, the Land Registry fee and any Stamp Duty come on top, listed one by one in your quote and never marked up.';
      } else if (how === 'employer') {
        parts = '<li><b>' + money(total) + '</b>usually paid by your employer, straight to us, as part of the agreement</li>';
        payOut.note.textContent = 'If your employer won\u2019t pay the whole fee, we tell you the difference before we start.';
      } else {
        var third = Math.floor(total / 3 * 100) / 100, last = Math.round((total - third * 2) * 100) / 100;
        parts = '<li><b>' + money(third) + '</b>when you ask us to start</li><li><b>' + money(third) + '</b>halfway, at the point in your letter</li><li><b>' + money(last) + '</b>when the work is finished</li>';
        payOut.note.textContent = 'Anything paid to someone else, like a court fee, is listed separately in your letter and never marked up.';
      }
      payOut.parts.innerHTML = parts;
      payOut.parts.classList.toggle('one', how !== 'thirds');
      if (!first) [payOut.fee, payOut.vat, payOut.total].forEach(tick);
    };
    payFee.addEventListener('change', function () { work(false); });
    work(true);
  }

  // ---- contact: booking a free call (our version of the What happens next idea). The numbered steps beside the
  // form light up as you fill the part they explain; then a summary to check, then a confirmation with a reference.
  var form = $('#book-form');
  if (form) {
    var steps = $$('#steps li'), mini = $$('#steps-mini li');
    var dayGroup = $('#day-group'), timeGroup = $('#time-group'), summary = $('#summary'), done = $('#done');
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var HOLIDAYS = ['2026-12-25', '2026-12-28', '2027-01-01', '2027-03-26', '2027-03-29', '2027-05-03', '2027-05-31', '2027-08-30', '2027-12-27', '2027-12-28'];
    var iso = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
    var hash = function (s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003; return h; };
    var list = [], d = new Date(); d.setHours(12, 0, 0, 0);
    while (list.length < 10) {
      d.setDate(d.getDate() + 1);
      var dow = d.getDay();
      var xmas = (d.getMonth() === 11 && d.getDate() >= 25) || (d.getMonth() === 0 && d.getDate() === 1); // both offices close 25 Dec to 1 Jan
      if (dow === 0 || dow === 6 || xmas || HOLIDAYS.indexOf(iso(d)) >= 0) continue;
      list.push(new Date(d));
    }
    dayGroup.innerHTML = list.map(function (x) {
      return '<label class="pick"><input type="radio" name="day" value="' + iso(x) + '" data-dow="' + x.getDay() + '"><span>' + DAYS[x.getDay()].slice(0, 3) + '<b>' + x.getDate() + '</b><small>' + MONTHS[x.getMonth()].slice(0, 3) + '</small></span></label>';
    }).join('');
    var dayText = function (v) { var p = v.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return DAYS[x.getDay()] + ' ' + x.getDate() + ' ' + MONTHS[x.getMonth()]; };
    var F = function (id) { return document.getElementById(id); };
    var val = function (n) { var el = form.querySelector('[name="' + n + '"]:checked'); return el ? el.value : ''; };

    var drawTimes = function () {
      var day = val('day'), how = val('how'), prev = val('time');
      if (!day) { timeGroup.innerHTML = ''; return; }
      var dow = +form.querySelector('[name="day"]:checked').getAttribute('data-dow');
      var slots = ['09:30', '10:30', '11:30', '13:30', '14:30', '15:30', '16:30'];
      if (how === 'fernley') slots = ['09:30', '10:30', '11:30', '13:30', '14:30', '15:30'];
      else if (dow === 4 && how !== 'fernley') slots = slots.concat(['17:30', '18:30']);
      timeGroup.innerHTML = slots.map(function (s) {
        var taken = hash(day + s) % 4 === 0;
        return '<label class="pick"><input type="radio" name="time" value="' + s + '"' + (taken ? ' disabled' : '') + (s === prev && !taken ? ' checked' : '') + '><span>' + s + (taken ? '<small>booked</small>' : '') + '</span></label>';
      }).join('');
    };
    var limitDays = function () {
      var fern = val('how') === 'fernley';
      $$('input[name="day"]', dayGroup).forEach(function (r) {
        var dow = +r.getAttribute('data-dow'), off = fern && (dow < 2 || dow > 4);
        r.disabled = off;
        if (off && r.checked) r.checked = false;
      });
      $('#day-l').nextElementSibling.textContent = fern ? 'Fernley is open for meetings Tuesday to Thursday, so other days are crossed out.' : 'The next ten working days. Bank holidays and our Christmas closure (25 December to 1 January) are skipped.';
    };

    var light = function (n) {
      var filled = { 1: !!val('area'), 2: !!(val('how') && val('day') && val('time')), 3: !!(F('name').value.trim() && F('phone').value.trim() && F('email').value.trim() && val('safe')) };
      var set = function (li) { var s = +li.getAttribute('data-step'); li.classList.toggle('lit', s === n); li.classList.toggle('done', s !== n && (filled[s] || s < n && n === 4)); };
      steps.forEach(set); mini.forEach(set);
    };
    $$('fieldset', form).forEach(function (fs) {
      fs.addEventListener('focusin', function () { light(+fs.getAttribute('data-step')); });
    });

    var clearErr = function (id) {
      var e = document.getElementById(id + '-err'); if (!e) return;
      e.classList.remove('show');
      var input = document.getElementById(id);
      if (input) input.removeAttribute('aria-invalid');
      var g = document.getElementById(id + '-group'); if (g) { g.classList.remove('err-on'); g.removeAttribute('aria-invalid'); }
    };
    form.addEventListener('change', function (e) {
      var n = e.target.name;
      if (n === 'how') { limitDays(); drawTimes(); }
      if (n === 'day') drawTimes();
      if (n) clearErr(n);
      var fs = e.target.closest('fieldset'); if (fs) light(+fs.getAttribute('data-step'));
    });
    form.addEventListener('input', function (e) { if (e.target.name && e.target.getAttribute('aria-invalid')) clearErr(e.target.name); });

    var pre = params.get('area');
    if (pre) { var r = form.querySelector('[name="area"][value="' + pre.replace(/[^a-z]/g, '') + '"]'); if (r) { r.checked = true; light(1); } }

    var check = function () {
      var errs = [];
      var need = function (cond, id) {
        var e = document.getElementById(id + '-err');
        if (cond) { clearErr(id); return; }
        e.classList.add('show'); errs.push(id);
        var g = document.getElementById(id + '-group');
        if (g) { g.classList.add('err-on'); g.setAttribute('aria-invalid', 'true'); } else document.getElementById(id).setAttribute('aria-invalid', 'true');
      };
      need(!!val('area'), 'area');
      need(!!val('how'), 'how');
      need(!!val('day'), 'day');
      need(!!val('time'), 'time');
      need(F('name').value.trim().length > 1, 'name');
      need(F('phone').value.replace(/[^0-9]/g, '').length >= 10, 'phone');
      need(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(F('email').value.trim()), 'email');
      need(!!val('safe'), 'safe');
      if (errs.length) {
        var id = errs[0], g = document.getElementById(id + '-group');
        var target = g ? g.querySelector('input:not(:disabled)') : document.getElementById(id);
        if (!target) target = dayGroup.querySelector('input:not(:disabled)');
        target.focus();
        return false;
      }
      return true;
    };

    var AREAS = { family: 'Separation, divorce or children', homes: 'Buying or selling a home', wills: 'A will, probate or power of attorney', work: 'A problem at work', business: 'A business contract', unsure: 'Not sure yet' };
    var TEAMS = { family: 'our family team', homes: 'our homes team', wills: 'our wills and probate team', work: 'our work team', business: 'Rosa, who looks after businesses,', unsure: 'Bea, who will find the right person,' };
    var HOW = { phone: 'By phone', video: 'By video call', kestlebury: 'In person at 11 Tanners Row, Kestlebury', fernley: 'In person at The Old Bank House, Fernley' };
    var showPanel = function (panel) {
      [form, summary, done].forEach(function (p) { p.hidden = p !== panel; });
      panel.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      if (panel !== form) panel.focus({ preventScroll: true });
    };
    var goCheck = function (e) {
      if (e) e.preventDefault();
      if (!check()) return;
      var rows = [['About', AREAS[val('area')]]];
      if (F('note').value.trim()) rows.push(['Your note', F('note').value.trim()]);
      rows.push(['How', HOW[val('how')]], ['When', dayText(val('day')) + ' at ' + val('time')], ['Name', F('name').value.trim()], ['Phone', F('phone').value.trim()], ['Email', F('email').value.trim()],
        ['Messages', val('safe') === 'yes' ? 'Fine to leave a voicemail or text' : 'Please don\u2019t leave messages; we\u2019ll only speak to you']);
      if (F('needs').value.trim()) rows.push(['To help on the call', F('needs').value.trim()]);
      rows.push(['Cost', '<span class="price">Free</span> &middot; up to 30 minutes, no obligation']);
      $('#sum-list').innerHTML = rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + (r[0] === 'Cost' ? r[1] : esc(r[1])) + '</dd>'; }).join('');
      light(4);
      showPanel(summary);
    };
    $('#check').addEventListener('click', goCheck);
    form.addEventListener('submit', goCheck);
    $('#change').addEventListener('click', function () { showPanel(form); light(1); form.querySelector('[name="area"]:checked, [name="area"]').focus({ preventScroll: true }); });
    $('#confirm').addEventListener('click', function () {
      var area = val('area'), how = val('how'), safe = val('safe') === 'yes', when = dayText(val('day')) + ' at ' + val('time');
      $('#ref').textContent = 'Reference AR-' + (1000 + hash(F('name').value + val('day') + val('time')) % 9000);
      $('#done-when').textContent = when + ', ' + HOW[how].charAt(0).toLowerCase() + HOW[how].slice(1) + '. Someone from ' + TEAMS[area] + ' will ' + (how === 'phone' ? 'ring you on ' + F('phone').value.trim() : how === 'video' ? 'meet you on video' : 'meet you there') + '.';
      var next = [
        'Bea will email ' + esc(F('email').value.trim()) + ' within an hour (in office hours) to confirm, with the name of the person you\u2019ll talk to.',
        safe ? 'The day before, you\u2019ll get a short reminder by email and text.' : 'We won\u2019t leave voicemails or send texts. If we miss you, we\u2019ll try once more 15 minutes later, then email.',
        how === 'phone' ? 'We\u2019ll ring from 01632 960 214, so you know it\u2019s us.' : how === 'video' ? 'The video link will be in Bea\u2019s email. It opens in your browser; there\u2019s nothing to install.' : 'The ground-floor quiet room is booked for you. Step-free, with a hearing loop.',
        'To move or cancel, call us or reply to the email at any time before. There\u2019s never a charge.',
        'Have to hand any letters or dates that matter. There\u2019s nothing else to prepare.',
      ];
      $('#next-list').innerHTML = next.map(function (t) { return '<li>' + t + '</li>'; }).join('');
      steps.concat(mini).forEach(function (li) { var s = +li.getAttribute('data-step'); li.classList.toggle('done', s < 4); li.classList.toggle('lit', s === 4); });
      showPanel(done);
    });
    $('#again').addEventListener('click', function () {
      form.reset(); drawTimes(); limitDays();
      steps.concat(mini).forEach(function (li) { li.classList.remove('lit', 'done'); });
      showPanel(form); form.querySelector('[name="area"]').focus({ preventScroll: true });
    });
  }
})();
