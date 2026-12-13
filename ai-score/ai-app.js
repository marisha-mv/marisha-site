/* The AI Profit Score quiz (variant ai_v3). Questions and scoring live in ai-data.js. */
/* Research webhook (Airtable "AI Responses"). Every completed quiz is POSTed here, fire-and-forget. Empty = disabled. */
var AIS_WEBHOOK_URL = "https://hooks.airtable.com/workflows/v1/genericWebhook/app9Ye9eBp6aTwg0r/wfliQMXewnJL6lpTC/wtrHmL6T3SIH1YKaS";
(function () {
  var A = window.AIS, app = document.getElementById('app');
  var reduced = false; try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var st = { band: '', where: [], areas: [], drivers: [], leaks: [], note: '', commit: '' };
  var consumer = false, reported = false, gateShownAt = 0, finished = false, started = false;
  var utm = {}; try { new URLSearchParams(location.search).forEach(function (v, k) { if (/^utm_/.test(k)) utm[k] = v.slice(0, 200); }); } catch (e) {}
  var sessionId = (function () { try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {} return 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); })();
  function ev(n, p) { try { gtag('event', n, p || {}); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function show(html) { app.innerHTML = '<section class="screen">' + html + '</section>'; window.scrollTo(0, 0); }

  var STEPS = [], pos = 0;
  function build() {
    STEPS = [];
    if (consumer) {
      A.CQ.forEach(function (q) { STEPS.push({ t: 'q', q: q }); });
      STEPS.push({ t: 'loader' });
      return;
    }
    /* 3 info screens only: one matched system after the hours, the matrix explainer, one matched system after the leaks. */
    A.Q.forEach(function (q, i) {
      STEPS.push({ t: 'q', q: q });
      if (q.id === 'hourly') { STEPS.push({ t: 'sys', slot: 0 }); STEPS.push({ t: 'matrix' }); }
      if (q.id === 'leaks') STEPS.push({ t: 'sys', slot: 1 });
    });
    STEPS.push({ t: 'loader' });
  }
  function pct() { return Math.round(pos / STEPS.length * 100); }
  function progress() { return '<div class="prog" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct() + '"><i style="width:' + pct() + '%"></i></div>'; }
  function go(n) { pos = n; render(); }
  function next() { go(pos + 1); }
  function prevQuestion() { for (var n = pos - 1; n >= 0; n--) { if (STEPS[n].t === 'q') return go(n); } }
  var maxStep = -1;
  function render() {
    var s = STEPS[pos];
    if (!s) return result();
    if (pos > maxStep) { maxStep = pos; ev('ai_step', { step: pos + 1, of: STEPS.length, kind: s.t, q: s.q ? s.q.id : s.t }); }
    if (s.t === 'q') return question(s.q);
    if (s.t === 'sys') return sysScreen(s.slot);
    if (s.t === 'stat') return statScreen();
    if (s.t === 'matrix') return matrixScreen();
    if (s.t === 'auth') return authScreen();
    if (s.t === 'loader') return loader();
  }
  function firstQ() { for (var n = 0; n < STEPS.length; n++) if (STEPS[n].t === 'q') return n; return 0; }
  function meta(q) {
    var label = consumer ? 'Your AI today' : 'Part ' + (q.sec + 1) + ' of ' + A.SECTIONS.length + ' · <span class="layer">' + A.SECTIONS[q.sec] + '</span>';
    return '<div class="qmeta"><span>' + label + '</span><button type="button" class="back" id="back"' + (pos === firstQ() ? ' hidden' : '') + '>← Back</button></div>';
  }
  function wireBack() { var b = document.getElementById('back'); if (b) b.addEventListener('click', prevQuestion); }
  function optionsHtml(list, chosen) {
    return list.map(function (op, j) { return '<button type="button" class="opt' + (chosen === op.id ? ' on' : '') + '" data-i="' + j + '">' + esc(op.label) + '</button>'; }).join('');
  }
  function areaOpts() { return A.AREAS.map(function (a) { return { id: a.id, label: a.name, hint: a.hint }; }); }

  function question(q) {
    if (q.type === 'one') return one(q);
    if (q.type === 'many') return many(q);
    if (q.type === 'hours') return hours(q);
    if (q.type === 'text') return text(q);
  }
  function one(q) {
    var list = q.areaOpts ? areaOpts() : (q.repOpts ? A.REP : (q.costOpts ? A.COST : q.opts));
    var opts = optionsHtml(list, st[q.id]);
    if (q.costOpts) {
      var typ = A.typicalCost(st.band);
      opts = list.map(function (op, j) { return '<button type="button" class="opt' + (st[q.id] === op.id ? ' on' : '') + '" data-i="' + j + '">' + esc(op.label) + (op.id === typ ? ' <small class="typ">Typical for your size</small>' : '') + '</button>'; }).join('');
    }
    show(progress() + meta(q) + '<h2 class="qtext" id="qh">' + esc(q.ask) + '</h2>' + (q.help ? '<p class="help">' + esc(q.help) + '</p>' : '') +
      '<div class="opts" role="group" aria-labelledby="qh">' + opts + '</div>');
    wireBack();
    var first = app.querySelector('.opt'); if (first) first.focus({ preventScroll: true });
    app.querySelectorAll('.opt').forEach(function (b) {
      b.addEventListener('click', function () {
        app.querySelectorAll('.opt').forEach(function (o) { o.classList.toggle('on', o === b); });
        st[q.id] = list[+b.getAttribute('data-i')].id;
        ev('ai_answer', { q: q.id, a: st[q.id] });
        setTimeout(next, reduced ? 0 : 140);
      });
    });
  }
  function many(q) {
    var list = q.leakOpts ? A.LEAKS.map(function (l) { return { id: l.id, label: l.label }; }) : areaOpts();
    var noneId = q.id === 'where' ? 'none' : (q.id === 'leaks' ? 'none' : '');
    var noneLabel = q.id === 'where' ? q.none : 'Nothing big right now';
    if (noneId) list = list.concat([{ id: noneId, label: noneLabel, none: true }]);
    var cur = (st[q.id] || []).slice();
    if (q.id === 'where' && st.whereNone) cur = ['none'];
    if (q.id === 'leaks' && st.leaksNone) cur = ['none'];
    function html() {
      return list.map(function (op, j) {
        var on = cur.indexOf(op.id) >= 0;
        var full = !on && !op.none && q.max && cur.filter(function (x) { return x !== 'none'; }).length >= q.max;
        return '<button type="button" class="mopt' + (on ? ' on' : '') + '" data-i="' + j + '" role="checkbox" aria-checked="' + on + '"' + (full ? ' aria-disabled="true"' : '') + '><i aria-hidden="true">' + (on ? '✓' : '') + '</i><span>' + esc(op.label) + (op.hint ? '<small>' + esc(op.hint) + '</small>' : '') + '</span></button>';
      }).join('');
    }
    function ok() { var real = cur.filter(function (x) { return x !== 'none'; }); if (q.exact) return real.length === q.exact; return cur.length > 0; }
    show(progress() + meta(q) + '<h2 class="qtext" id="qh">' + esc(q.ask) + '</h2>' + (q.help ? '<p class="help">' + esc(q.help) + '</p>' : '') +
      '<div class="mopts" role="group" aria-labelledby="qh" id="mo">' + html() + '</div><button type="button" class="btn" id="cont"' + (ok() ? '' : ' disabled') + '>Continue</button>');
    wireBack();
    function wire() {
      document.querySelectorAll('#mo .mopt').forEach(function (b) {
        b.addEventListener('click', function () {
          var op = list[+b.getAttribute('data-i')], k = cur.indexOf(op.id);
          if (op.none) { cur = k >= 0 ? [] : [op.id]; }
          else if (k >= 0) { cur.splice(k, 1); }
          else {
            cur = cur.filter(function (x) { return x !== 'none'; });
            if (q.max && cur.length >= q.max) { if (q.max === 1) cur = []; else return; }
            cur.push(op.id);
          }
          document.getElementById('mo').innerHTML = html(); wire();
          document.getElementById('cont').disabled = !ok();
          var again = document.querySelector('#mo .mopt[data-i="' + b.getAttribute('data-i') + '"]'); if (again) again.focus({ preventScroll: true });
        });
      });
    }
    wire();
    document.getElementById('cont').addEventListener('click', function () {
      if (!ok()) return;
      var real = cur.filter(function (x) { return x !== 'none'; });
      st[q.id] = real;
      ev('ai_answer', { q: q.id, a: real.join('|') || 'none' });
      if (q.id === 'where') st.whereNone = cur.indexOf('none') >= 0;
      if (q.id === 'leaks') st.leaksNone = cur.indexOf('none') >= 0;
      next();
    });
  }
  function hours(q) {
    var h = st.hours;
    function rows() {
      return A.AREAS.map(function (a) {
        return '<div class="hrow"><b id="hl-' + a.id + '">' + esc(a.name) + '</b><small>' + esc(a.hint) + '</small><div class="chips" role="radiogroup" aria-labelledby="hl-' + a.id + '">' +
          A.HOURS.map(function (o) { var on = h[a.id] === o.id; return '<button type="button" class="chip' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-a="' + a.id + '" data-h="' + o.id + '">' + esc(o.label) + '</button>'; }).join('') + '</div></div>';
      }).join('');
    }
    function ok() { return A.AREAS.every(function (a) { return !!h[a.id]; }); }
    show(progress() + meta(q) + '<h2 class="qtext" id="qh">' + esc(q.ask) + '</h2><p class="help">' + esc(q.help) + ' Hours per week.</p><div id="hr">' + rows() + '</div>' +
      '<p class="err" id="herr" role="alert"></p><button type="button" class="btn" id="cont"' + (ok() ? '' : ' disabled') + '>Continue</button>');
    wireBack();
    function wire() {
      document.querySelectorAll('#hr .chip').forEach(function (c) {
        c.addEventListener('click', function () {
          h[c.getAttribute('data-a')] = c.getAttribute('data-h');
          document.querySelectorAll('#hr .chip[data-a="' + c.getAttribute('data-a') + '"]').forEach(function (x) { var on = x === c; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
          document.getElementById('cont').disabled = !ok();
          if (ok()) document.getElementById('herr').textContent = '';
        });
      });
    }
    wire();
    document.getElementById('cont').addEventListener('click', function () { if (ok()) next(); });
  }
  function text(q) {
    show(progress() + meta(q) + '<h2 class="qtext" id="qh">' + esc(q.ask) + '</h2><label for="nt" class="help" style="display:block">' + esc(q.help) + '</label>' +
      '<textarea id="nt" maxlength="500">' + esc(st.note) + '</textarea><button type="button" class="btn" id="cont">Score my business</button><button type="button" class="skip" id="skip">Skip</button>');
    wireBack();
    document.getElementById('cont').addEventListener('click', function () { st.note = document.getElementById('nt').value.trim().slice(0, 500); next(); });
    document.getElementById('skip').addEventListener('click', function () { st.note = ''; next(); });
  }

  function cont(label) {
    var c = document.getElementById('cont'); c.focus({ preventScroll: true }); c.addEventListener('click', next);
  }
  /* Systems we built at Mindvalley, shown right after the section they match. Impact lines are qualitative, no invented numbers. */
  var SYS = {
    content: { name: 'Content Studio + Banner Factory', img: '/img/ai-proof/banner-factory.jpg', alt: 'Mindvalley Content Studio, Banner Factory screen, figures blurred', cap: 'Real screen. Figures blurred.',
      does: 'It runs the whole content team in one place. Its Banner Factory makes ads in batches and keeps only the ones that pass real click and sign-up tests.',
      impact: 'More content out the door, and only proven ads go live.' },
    crm: { name: 'The Mindvalley CRM', img: '/img/ai-proof/crm-companion.jpg', alt: 'The Mindvalley CRM with its AI companion', cap: 'Real screen. Names and totals blurred.',
      does: 'It manages the entire Mindvalley customer base. Every customer gets messages based on their behaviour, their interests and their goals.',
      impact: 'The emails convert better, because every one is personal.' },
    aira: { name: 'Aira and Analyst OS, the AI profit analyst', chat: true,
      does: 'It reads the whole funnel, finds the gaps, then asks:',
      impact: 'You stop guessing. The system makes the next move.' },
    hq: { name: 'My Agent HQ', mine: true, img: '/img/ai-proof/agent-hq-home.jpg', alt: 'My Agent HQ mission control', cap: 'My Agent HQ, as it runs today.',
      does: 'One AI agent for every project I run. Each one recommends the next move and builds it after I approve.',
      impact: 'When I give feedback once, every agent learns it, across every project.' }
  };
  /* Which Mindvalley system to show is driven by their answers, never by position.
     Every one of the 7 areas maps to one of the 4 systems; leaks map too. Never repeats a system.
     Reporting, data and finance go to Aira (the profit analyst). Delivery and product go to my own Agent HQ. */
  var AREA_SYS = { a1: 'content', a2: 'crm', a3: 'crm', a4: 'hq', a5: 'aira', a6: 'aira', a7: 'hq' };
  var LEAK_SYS = { cold: 'crm', conv: 'aira', churn: 'crm', content: 'content', blind: 'aira', me: 'hq', cap: 'hq' };
  var SYS_DEFAULT = ['crm', 'aira', 'content', 'hq'];
  var FOR_YOU = {
    crm: 'An AI follow-up system that reads each lead\'s behaviour and sends the next message for them, so no lead goes cold.',
    content: 'A content engine that drafts posts and emails in your voice and only ships what tests well.',
    aira: 'An analyst that checks your numbers every morning and names the one thing to fix.',
    hq: 'An agent for each workflow that runs it, reports back and learns from your feedback.'
  };
  var FOR_YOU_REF = {
    a3: 'An AI support assistant that answers customers using everything you know about them, and hands only the hard ones to your team.',
    churn: 'An AI system that spots customers going quiet and sends them the right next offer before they leave.'
  };
  var SLOT_NEXT = ['Next: my framework for where AI belongs.', 'Next: where AI could make you money.'];
  function areaName(id) { for (var i = 0; i < A.AREAS.length; i++) if (A.AREAS[i].id === id) return A.AREAS[i].name.toLowerCase(); return ''; }
  function leakLabel(id) { for (var i = 0; i < A.LEAKS.length; i++) if (A.LEAKS[i].id === id) return A.LEAKS[i].label; return ''; }
  function pickSystems(a) {
    var shown = [], out = [];
    function cands(slot) {
      var areas = (a.areas || []).map(function (x) { return { k: AREA_SYS[x], why: 'area', ref: x }; });
      var drv = (a.drivers || []).map(function (x) { return { k: AREA_SYS[x], why: 'driver', ref: x }; });
      var lk = (a.leaks || []).map(function (x) { return { k: LEAK_SYS[x], why: 'leak', ref: x }; });
      if (slot === 0) return areas;
      return lk.concat(drv, areas);
    }
    for (var slot = 0; slot < 2; slot++) {
      var c = cands(slot).filter(function (x) { return x.k && shown.indexOf(x.k) < 0; })[0];
      if (!c) { var d = SYS_DEFAULT.filter(function (k) { return shown.indexOf(k) < 0; })[0]; c = { k: d, why: 'other', ref: '' }; }
      shown.push(c.k); out.push(c);
    }
    return out;
  }
  function reasonLine(c) {
    var mine = SYS[c.k] && SYS[c.k].mine;
    if (mine) {
      if (c.why === 'area') return 'You said ' + areaName(c.ref) + ' eats most of your week. Here\'s how I handle that in my business:';
      if (c.why === 'driver') return 'You said ' + areaName(c.ref) + ' drives your revenue. Here\'s how I run that in my business:';
      if (c.why === 'leak') return 'You said: ' + leakLabel(c.ref).charAt(0).toLowerCase() + leakLabel(c.ref).slice(1) + '. Here\'s how I handle that in my business:';
      return 'Here\'s a system I run my own business on:';
    }
    if (c.why === 'area') return 'You said ' + areaName(c.ref) + ' eats most of your week. Here\'s how we handle that at Mindvalley:';
    if (c.why === 'driver') return 'You said ' + areaName(c.ref) + ' drives your revenue. Here\'s how we make it work harder at Mindvalley:';
    if (c.why === 'leak') return 'You said: ' + leakLabel(c.ref).charAt(0).toLowerCase() + leakLabel(c.ref).slice(1) + '. Here\'s how we catch that at Mindvalley:';
    return 'Here\'s another system we run Mindvalley on:';
  }
  window.__AIS_pickSystems = pickSystems;
  function sysScreen(slot) {
    var c = pickSystems(st)[slot], k = c.k, x = SYS[k];
    x = { mine: x.mine, name: x.name, img: x.img, alt: x.alt, cap: x.cap, chat: x.chat, does: x.does, impact: x.impact, h: reasonLine(c), next: SLOT_NEXT[slot], you: FOR_YOU_REF[c.ref] || FOR_YOU[k] };
    var visual = x.chat
      ? '<div class="chatdemo" aria-label="How it works: an example conversation"><p class="chat-l">How it works</p>' +
        '<div class="bub ai">You need a creative refresh. Should I publish the new ads?</div>' +
        '<div class="bub ai">We should test a new price. Should I run the test?</div>' +
        '<div class="bub me">Yes.</div></div>'
      : '<figure class="sysimg"><img src="' + x.img + '" alt="' + esc(x.alt) + '" width="960" height="600"><figcaption>' + esc(x.cap) + '</figcaption></figure>';
    show(progress() + '<div class="proofscr sys" data-sys="' + k + '" data-why="' + c.why + '"><p class="kick">' + (x.mine ? 'My system' : 'Built at Mindvalley') + '</p><h2 style="margin-top:10px">' + esc(x.h) + '</h2>' +
      '<p class="sysname">' + esc(x.name) + '</p><p class="sysdoes">' + esc(x.does) + '</p>' + visual +
      '<div class="impact"><span>Impact</span><p>' + esc(x.impact) + '</p></div>' +
      '<div class="foryou"><span>What this could look like for you</span><p>' + esc(x.you) + '</p></div>' +
      '<button type="button" class="btn" id="cont">Keep going</button></div>');
    cont();
  }
  function statScreen() {
    show(progress() + '<div class="proofscr"><p class="kick">You are not behind</p><h2 style="margin-top:10px">Almost every business uses AI. Very few make money with it.</h2>' +
      '<div class="stat"><b>More than 3 in 4</b><span>small businesses use AI in some way, but only 14% have built it into how the business actually runs.</span><em>Source: Goldman Sachs 10,000 Small Businesses survey.</em></div>' +
      '<p class="sub">That gap is the difference between AI that keeps you busy and AI that makes you money. Next: where your hours go.</p>' +
      '<button type="button" class="btn" id="cont">Keep going</button></div>');
    cont();
  }
  function matrixScreen() {
    var mini = '<svg viewBox="0 0 320 220" role="img" aria-label="The AI Leverage Matrix: time on one axis, money on the other, four boxes">' +
      '<rect x="40" y="10" width="135" height="95" fill="#FFE45C"/><rect x="180" y="10" width="135" height="95" fill="#F6F5F7"/><rect x="40" y="110" width="135" height="95" fill="#F6F5F7"/><rect x="180" y="110" width="135" height="95" fill="#F6F5F7"/>' +
      '<text x="107" y="55" text-anchor="middle" font-family="Archivo,Inter,sans-serif" font-weight="900" font-size="14" fill="#111014">Build this first</text><text x="107" y="74" text-anchor="middle" font-family="Inter,sans-serif" font-size="11" fill="#4A4750">lots of hours + money</text>' +
      '<text x="247" y="55" text-anchor="middle" font-family="Archivo,Inter,sans-serif" font-weight="900" font-size="14" fill="#111014">Make it smarter</text><text x="247" y="74" text-anchor="middle" font-family="Inter,sans-serif" font-size="11" fill="#4A4750">few hours, drives money</text>' +
      '<text x="107" y="155" text-anchor="middle" font-family="Archivo,Inter,sans-serif" font-weight="900" font-size="14" fill="#111014">Automate it</text><text x="107" y="174" text-anchor="middle" font-family="Inter,sans-serif" font-size="11" fill="#4A4750">lots of hours, little money</text>' +
      '<text x="247" y="155" text-anchor="middle" font-family="Archivo,Inter,sans-serif" font-weight="900" font-size="14" fill="#111014">Leave it</text><text x="247" y="174" text-anchor="middle" font-family="Inter,sans-serif" font-size="11" fill="#4A4750">few hours, little money</text>' +
      '<text x="18" y="110" transform="rotate(-90 18 110)" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="11" fill="#76727C">MONEY</text>' +
      '<text x="177" y="218" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="11" fill="#76727C">TIME (more hours on the left)</text></svg>';
    show(progress() + '<div class="proofscr"><p class="kick">My framework</p><h2 style="margin-top:10px">The AI Leverage Matrix</h2>' +
      '<p class="sub">I only point AI at two things: what your team spends the most time on, and what drives the most money. Every area of your business lands in one of four boxes.</p>' +
      '<div class="mx">' + mini + '</div>' +
      '<button type="button" class="btn" id="cont">Keep going</button></div>');
    cont();
  }
  function authScreen() {
    show(progress() + '<div class="proofscr"><h2 style="margin-top:22px">Nearly there.</h2><p class="sub" style="margin-top:8px">Last part: what you want.</p>' +
      '<div class="auth"><img src="/img/close-480.jpg" alt="Marisha Lakhiani" width="72" height="72"><p>I don\'t believe in AI for the sake of AI. Every system my team builds has to give back hours or move a number. Your report will show you which ones would do that for you.</p></div>' +
      '<button type="button" class="btn" id="cont">Keep going</button></div>');
    cont();
  }

  function loader() {
    var steps = consumer ? ['Reading your answers', 'Working out your score', 'Picking your first steps'] : ['Placing your areas on the matrix', 'Working out your hours', 'Sizing it in dollars', 'Scoring Usage, Impact, Focus and Readiness', 'Picking your first AI systems'];
    show(progress() + '<h2 style="margin-top:22px">' + (consumer ? 'Scoring your AI' : 'Scoring your business') + '</h2><ul class="loader" id="ld">' +
      steps.map(function (t) { return '<li><i aria-hidden="true"></i><span>' + t + '</span></li>'; }).join('') + '</ul><div id="cm"></div>');
    var lis = app.querySelectorAll('#ld li'), k = 0, tick = reduced ? 100 : 1000;
    var askAt = consumer ? -1 : 3;
    function step() {
      if (k > 0) { lis[k - 1].classList.remove('on'); lis[k - 1].classList.add('done'); lis[k - 1].querySelector('i').textContent = '✓'; }
      if (k === askAt && !st.commit) return ask();
      if (k >= lis.length) { pos = STEPS.length; return setTimeout(result, reduced ? 0 : 350); }
      lis[k].classList.add('on'); k++;
      setTimeout(step, tick);
    }
    function ask() {
      var cm = document.getElementById('cm'), opts = [{ id: 'yes', label: 'Yes' }, { id: 'maybe', label: 'Maybe' }, { id: 'no', label: 'Not right now' }];
      cm.innerHTML = '<div class="commit"><h2 id="ch">One quick question while I finish: if I showed you an AI system that gave your team back 10 hours a week, would you want it live in the next 90 days?</h2><div class="opts" role="group" aria-labelledby="ch">' + optionsHtml(opts, '') + '</div></div>';
      var first = cm.querySelector('.opt'); if (first) first.focus({ preventScroll: true });
      cm.querySelectorAll('.opt').forEach(function (b) {
        b.addEventListener('click', function () {
          st.commit = opts[+b.getAttribute('data-i')].id;
          cm.querySelectorAll('.opt').forEach(function (o) { o.classList.toggle('on', o === b); });
          setTimeout(function () { cm.innerHTML = ''; step(); }, reduced ? 0 : 250);
        });
      });
    }
    step();
  }

  function answers() {
    var a = { band: st.band };
    (consumer ? A.CQ : A.Q).forEach(function (q) { if (q.type === 'many') a[q.id] = (st[q.id] || []).slice(); else if (q.type === 'hours') a.hours = st.hours; else if (q.type === 'text') a.note = st.note; else a[q.id] = st[q.id] || ''; });
    a.commit = st.commit;
    return a;
  }
  function snapshot() {
    var a = answers();
    if (consumer) { var cs = A.consumerScore(a); return { a: a, s: cs, n: cs.total, bandName: cs.band.name, seg: 'consumer' }; }
    var s = A.score(a), m = A.money(a);
    return { a: a, s: s, m: m, n: s.total, bandName: s.band.name, seg: A.segment(a) };
  }
  function research(eventName, x, contact) {
    if (!AIS_WEBHOOK_URL) return;
    var a = x.a, p = { event: eventName, timestamp: new Date().toISOString(), session_id: sessionId, variant: A.VARIANT, page: location.pathname, utm: utm,
      consumer: consumer, revenue_band: a.band, answers: {}, score_100: x.n, score_band: x.bandName, segment: x.seg, commit_90d: a.commit || '', open_note: (a.note || '').slice(0, 500) };
    Object.keys(a).forEach(function (k) { if (k !== 'note' && k !== 'band') p.answers[k] = a[k]; });
    if (!consumer) {
      p.sub_scores = { usage: x.s.usage, impact: x.s.impact, focus: x.s.focus, readiness: x.s.readiness };
      p.hours_back_week = x.m.hoursBack; p.time_value_likely = x.m.timeLikely; p.time_value_cons = x.m.timeCons; p.upside_low = x.m.upLow; p.upside_high = x.m.upHigh;
      p.top3 = x.m.top.map(function (r) { return r.id; }); p.quadrants = {}; x.m.matrix.rows.forEach(function (r) { p.quadrants[r.id] = r.quad; });
    }
    if (contact) { for (var k in contact) p[k] = contact[k]; }
    var body = 'payload=' + encodeURIComponent(JSON.stringify(p));
    try { if (navigator.sendBeacon && navigator.sendBeacon(AIS_WEBHOOK_URL, new Blob([body], { type: 'application/x-www-form-urlencoded' }))) return; } catch (e) {}
    try { fetch(AIS_WEBHOOK_URL, { method: 'POST', body: body, keepalive: true, mode: 'no-cors', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }).catch(function () {}); } catch (e) {}
  }

  function ladderHtml(name) { return '<div class="ladder" aria-hidden="true">' + A.SCORE_BANDS.map(function (b) { return '<span class="' + (b.name === name ? 'on' : '') + '">' + b.name + '</span>'; }).join('') + '</div>'; }
  function subsHtml(s) {
    return '<div class="subs">' + s.parts.map(function (p) { return '<div class="sub4"><b>' + p.name + '</b><div class="m"><i style="width:' + Math.max(p.v / 25 * 100, 3) + '%"></i></div><span>' + p.v + '/25</span></div>'; }).join('') + '</div>';
  }
  function result() {
    var x = snapshot();
    ev('ai_complete', { score: x.n, band: x.bandName, segment: x.seg, rev: st.band });
    if (!reported) { reported = true; research('completed', x, null); }
    gateShownAt = Date.now();
    var head, mid, gateLine;
    if (consumer) {
      head = A.bandLine(x.s, x.a, true);
      mid = '<section class="cplan"><p class="kick2">Your personal AI plan</p><h2>3 things I\'d set up first in your shoes</h2><div class="leave">' +
        A.consumerTips(x.a.goal).map(function (t, i) { return '<div><b>Step ' + (i + 1) + '</b>' + esc(t) + '</div>'; }).join('') + '</div></section>';
      gateLine = 'Want this plan in your inbox, with the tools I use to do it? Leave your email. It is optional.';
    } else {
      head = A.headline(x.a, x.s);
      mid = subsHtml(x.s) + '<p class="payoff">Your lowest score is <b>' + x.s.lowest.name + '</b>. That\'s your biggest lever.</p>' +
        '<div class="locked" aria-label="Your AI Leverage Matrix and dollar figures, unlocked with your email"><div class="bars">' +
        (x.m.upHigh > 0 ? '<div class="stat" style="margin-top:0"><b>' + A.moneyFmt(x.m.upLow) + ' to ' + A.moneyFmt(x.m.upHigh) + ' a year</b><span>revenue upside in the areas that drive your money</span></div>' : '') +
        '<div class="stat"' + (x.m.upHigh > 0 ? '' : ' style="margin-top:0"') + '><b>' + A.moneyFmt(x.m.timeCons) + ' to ' + A.moneyFmt(x.m.timeLikely) + ' a year</b><span>of team time AI could carry, plus your top systems on your matrix</span></div></div>' +
        '<div class="lock"><span><svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true" style="vertical-align:-2px;margin-right:6px"><rect x="1" y="6" width="10" height="8" rx="2" fill="#fff"/><path d="M3.5 6V4.5a2.5 2.5 0 0 1 5 0V6" stroke="#fff" stroke-width="1.6" fill="none"/></svg>Unlock your matrix and numbers</span></div></div>';
      gateLine = x.m.upHigh > 0
        ? 'Your answers point to about ' + A.moneyFmt(x.m.upLow) + ' to ' + A.moneyFmt(x.m.upHigh) + ' a year of revenue upside, plus ' + A.moneyFmt(x.m.timeCons) + ' to ' + A.moneyFmt(x.m.timeLikely) + ' of team time AI could carry. Enter your email to see where, on your own AI Leverage Matrix, and the AI systems I\'d build first.'
        : 'Your answers point to about ' + A.moneyFmt(x.m.timeCons) + ' to ' + A.moneyFmt(x.m.timeLikely) + ' a year of team time AI could carry. Enter your email to see where, on your own AI Leverage Matrix, and the AI systems I\'d build first.';
    }
    show('<p class="qmeta" style="margin-top:0"><span>Your AI Profit Score</span><button type="button" class="back" id="back">← Change my answers</button></p>' +
      '<div class="big100"><b>' + x.n + '</b><span>/ 100</span></div><span class="sband">' + esc(x.bandName) + '</span>' + ladderHtml(x.bandName) +
      '<p class="payoff">' + esc(head) + '</p>' + mid +
      '<div class="gate"><h2>' + (consumer ? 'Save your plan' : 'Get your full report') + '</h2><p class="sub">' + gateLine + '</p>' +
      '<form id="gate" novalidate>' +
      '<label for="fn">First name<input id="fn" name="first_name" autocomplete="given-name" required></label>' +
      '<label for="em">Email<input id="em" name="email" type="email" autocomplete="email" inputmode="email" required></label>' +
      '<div class="hp" aria-hidden="true"><label for="cw">Company website<input id="cw" name="company_url" tabindex="-1" autocomplete="off"></label></div>' +
      '<p class="err" id="err" role="alert"></p>' +
      '<button class="btn" type="submit" id="go" style="margin-top:0">' + (consumer ? 'Email me my plan' : 'Show my full report') + '</button>' +
      (consumer ? '<a class="skip nogate" id="nogate" href="/ai-score/report/?d=' + A.encode(x.a) + '">Skip, show me my next step</a>' : '') +
      '<p class="fine">By continuing you agree to receive my marketing emails. Unsubscribe anytime.<br>Your answers are stored to improve this score. If you don\'t leave your email, they stay anonymous.</p>' +
      '</form></div>');
    document.getElementById('back').addEventListener('click', function () { prevQuestion(); });
    document.getElementById('gate').addEventListener('submit', function (e) { e.preventDefault(); submit(x); });
  }
  function submit(x) {
    var f = document.getElementById('gate'), err = document.getElementById('err'), btn = document.getElementById('go');
    var fn = f.first_name.value.trim(), em = f.email.value.trim(), bad = [];
    f.querySelectorAll('input').forEach(function (i) { i.classList.remove('bad'); });
    if (!fn) bad.push(f.first_name);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) bad.push(f.email);
    if (bad.length) { bad.forEach(function (i) { i.classList.add('bad'); }); err.textContent = 'Please fill in the highlighted fields.'; bad[0].focus(); return; }
    err.textContent = ''; btn.disabled = true; btn.textContent = 'Building your report…';
    try { sessionStorage.setItem('ai_report', JSON.stringify({ first_name: fn, email: em, session_id: sessionId, utm: utm, note: (x.a && x.a.note) || '' })); } catch (e) {}
    finished = true;
    research('email_submitted', x, { first_name: fn, email: em });
    var payload = { email: em, first_name: fn, magnet: 'newsletter', utm_source: 'ai_score', utm_medium: 'report', utm_campaign: 'band-' + x.bandName.toLowerCase(),
      utm_content: (utm.utm_source || 'direct') + '|score-' + x.n + '|rev-' + st.band + '|' + x.seg, company_url: f.company_url.value, form_ts: gateShownAt };
    /* The typed note stays out of the link (privacy); the report reads it from this session only. */
    var linkA = {}; for (var lk in x.a) { if (lk !== 'note') linkA[lk] = x.a[lk]; }
    if (x.m && x.m.noteArea) linkA.na = x.m.noteArea;
    var qs = 'd=' + A.encode(linkA);
    /* Report email (marisha-email-api): the report URL rebuilds the report from ?d= alone (no personal data). */
    var isCall = x.seg === 'priority' || x.seg === 'call';
    payload.report_kind = 'ai';
    payload.report_url = 'https://marishalakhiani.com/ai-score/report/?' + qs;
    payload.qualified = isCall;
    if (isCall) payload.booking_url = 'https://calendly.com/weconquermedia/15-min-ai-leverage-call-with-marisha-lakhiani?utm_source=ai_score&utm_medium=email&utm_campaign=band-' + x.bandName.toLowerCase();
    payload.score = x.n;
    payload.band = x.bandName;
    if (x.m && x.m.top && x.m.top.length && A.SYSTEMS[x.m.top[0].id]) payload.top_system = String(A.SYSTEMS[x.m.top[0].id].name).slice(0, 90);
    if (x.m && x.m.top) payload.top_systems = x.m.top.slice(0, 3).filter(function (r) { return A.SYSTEMS[r.id]; }).map(function (r) { return { key: r.id, name: String(A.SYSTEMS[r.id].name).slice(0, 90), line: String(A.SYSTEMS[r.id].does || '').slice(0, 160) }; });
    var done = false;
    function nav() { if (done) return; done = true; location.href = '/ai-score/report/?' + qs; }
    ev('ai_email', { score: x.n, band: x.bandName, segment: x.seg });
    try { fetch('https://marisha-email-api.vercel.app/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true }).then(nav, nav); } catch (e) { nav(); }
    setTimeout(nav, 2500);
  }

  function start(b) {
    st.band = b; consumer = b === A.CONSUMER; build(); started = true; ev('ai_start', { band: b }); go(0);
  }
  /* Abandon signal: where people leave before giving their email. Sent once per visit. */
  var abandonSent = false;
  function abandon() {
    if (!started || finished || abandonSent) return;
    abandonSent = true;
    var s = STEPS[pos];
    try { gtag('event', 'ai_abandon', { step: pos + 1, of: STEPS.length, at: s ? (s.q ? s.q.id : s.t) : 'gate', transport_type: 'beacon' }); } catch (e) {}
  }
  window.addEventListener('pagehide', abandon);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') abandon(); });
  app.querySelectorAll('.band, .nobiz').forEach(function (b) { b.addEventListener('click', function () { start(b.getAttribute('data-band')); }); });
})();
