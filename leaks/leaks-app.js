/* Leak Scorecard v2 app (variant leaks_v2). Data and scoring live in leaks-data.js. */
/* Research webhook: every completed scorecard is POSTed here (fire-and-forget). Leave empty to disable. Schema: /leaks/README.md */
var LEAKS_WEBHOOK_URL = "https://hooks.airtable.com/workflows/v1/genericWebhook/app9Ye9eBp6aTwg0r/wfl72qiM8QoWMXJAU/wtrruG5j9lZbniJ6Y";
(function () {
  var L = window.LEAKS, app = document.getElementById('app');
  var reduced = false; try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var st = { band: '', model: '', revenue: 0, revenueText: '', target: '', belief: '', answers: new Array(L.Q.length), quals: {}, note: '', commit: '' };
  var gateShownAt = 0, reported = false, started = false, exitSent = false, pendingFix = null;
  var utm = {}; try { new URLSearchParams(location.search).forEach(function (v, k) { if (/^utm_/.test(k)) utm[k] = v.slice(0, 200); }); } catch (e) {}
  var sessionId = (function () { try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {} return 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); })();
  function ev(name, params) { try { gtag('event', name, params || {}); } catch (e) {} }
  /* GA4: one event per answer, so drop-off is visible question by question. */
  function answered(id, n, sc) { ev('leaks_answer', { q_id: id, q_index: n, step: pos + 1, steps: STEPS.length, score: sc || '' }); }
  /* GA4: where people leave (sent once, when the tab is hidden or closed before the result). */
  function exitBeacon() {
    if (!started || reported || exitSent) return; exitSent = true;
    var s = STEPS[pos] || {}, qid = s.t === 'q' ? L.Q[s.i].id : (s.t === 'qual' ? L.QUALS[s.k].id : s.t || '');
    ev('leaks_exit', { step: pos + 1, steps: STEPS.length, step_type: s.t || '', q_id: qid, transport_type: 'beacon' });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') exitBeacon(); });
  window.addEventListener('pagehide', exitBeacon);
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function show(html) { app.innerHTML = '<section class="screen">' + html + '</section>'; window.scrollTo(0, 0); }
  function code() { return st.answers.map(function (d) { return String(d); }).join(''); }

  /* The whole run as one list of steps, so the progress bar is honest about what is left. */
  /* Rebuilt once they say how they sell: questions that don't fit their model are skipped (scored not applicable). */
  var STEPS = [];
  function buildSteps() {
    STEPS = [{ t: 'model' }, { t: 'target' }, { t: 'bandproof' }, { t: 'belief' }];
    L.DISPLAY.forEach(function (i) {
      if (L.skipped(i)) st.answers[i] = L.naIndex(i);
      else STEPS.push({ t: 'q', i: i });
      L.SECTIONS.forEach(function (sec) { if (sec.after === i) STEPS.push({ t: 'section', sec: sec }); });
    });
    L.QUALS.forEach(function (q, k) { STEPS.push({ t: 'qual', k: k }); });
    STEPS.push({ t: 'note' });
    STEPS.push({ t: 'loader' });
  }
  buildSteps();
  var pos = 0;
  function pct() { return Math.round(pos / STEPS.length * 100); }
  function progress() {
    var bar = '<div class="prog" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct() + '"><i style="width:' + pct() + '%"></i></div>';
    if (!pendingFix) return bar;
    var f = pendingFix; pendingFix = null;
    return bar + '<div class="fixbox fixprev" role="note"><small>' + (f.partial ? 'You\'re partly there. Quick fix for your last answer' : 'Quick fix for your last answer') + '</small>' + (f.mirror ? '<p class="mir">' + esc(f.mirror) + '</p>' : '') + '<p><b>' + esc(f.title) + '.</b> ' + esc(f.fix) + '</p></div>';
  }
  function go(n) { pos = n; render(); }
  function next() { go(pos + 1); }
  function prevQuestion() {
    for (var n = pos - 1; n >= 0; n--) { var t = STEPS[n].t; if (t === 'model' || t === 'target' || t === 'belief' || t === 'q' || t === 'qual' || t === 'note') return go(n); }
  }
  function render() {
    var s = STEPS[pos];
    if (!s) return result();
    if (s.t === 'model') return modelStep();
    if (s.t === 'target') return target();
    if (s.t === 'bandproof') return bandProof();
    if (s.t === 'belief') return belief();
    if (s.t === 'q') return question(s.i);
    if (s.t === 'section') return section(s.sec);
    if (s.t === 'qual') return qual(s.k);
    if (s.t === 'note') return note();
    if (s.t === 'loader') return loader();
  }
  function meta(label, canBack) {
    return '<div class="qmeta"><span>' + label + '</span><button type="button" class="back" id="back"' + (canBack ? '' : ' hidden') + '>← Back</button></div>';
  }
  function wireBack() { var b = document.getElementById('back'); if (b) b.addEventListener('click', prevQuestion); }
  function proofItem(it) {
    if (it.audit) return '<div class="pitem audit"><span class="atag">Found in my audit</span><b>' + esc(it.big) + '</b><span>' + esc(it.line) + '</span><em>' + esc(it.company) + ' · money found, not yet a result</em></div>';
    var tag = (it.who === 'Marisha Lakhiani' ? '<span class="tagl">MY RESULT</span>' : (it.who ? '<span class="tagl">MY CLIENT</span> · ' + esc(it.who) : ''));
    var body = '<b>' + esc(it.big) + '</b>' + (it.line ? '<span>' + esc(it.line) + '</span>' : '') + (tag ? '<em>' + tag + '</em>' : '');
    return it.img ? '<div class="pitem face"><img src="' + it.img + '" alt="' + esc(it.who || '') + '" width="64" height="64"><div>' + body + '</div></div>' : '<div class="pitem">' + body + '</div>';
  }
  function cont(label) {
    var c = document.getElementById('cont'); c.focus({ preventScroll: true });
    c.addEventListener('click', next);
  }
  function optionsHtml(list, chosenId) {
    return list.map(function (op, j) {
      if (op.hidden) return '';
      return '<button type="button" class="opt' + (chosenId === op.id ? ' on' : '') + '" data-i="' + j + '" data-id="' + op.id + '">' + esc(op.label) + '</button>';
    }).join('');
  }
  function wireOpts(onPick) {
    var first = app.querySelector('.opt'); if (first) first.focus({ preventScroll: true });
    app.querySelectorAll('.opt').forEach(function (b) {
      b.addEventListener('click', function () {
        app.querySelectorAll('.opt').forEach(function (o) { o.classList.toggle('on', o === b); });
        onPick(+b.getAttribute('data-i'), b);
      });
    });
  }

  function bandProof() {
    var p = L.bandProof(st.band);
    show(progress() + '<div class="proofscr"><p class="kick">My clients at your stage</p>' + proofItem(p.first) +
      '<button type="button" class="btn" id="cont">Let\'s find yours</button></div>');
    cont();
  }
  function modelStep() {
    show(progress() + meta('About your business', false) +
      '<h2 class="qtext" id="qh">How do you mostly sell?</h2>' +
      '<p class="help">So every question fits your business.</p>' +
      '<div class="opts" role="group" aria-labelledby="qh">' + optionsHtml(L.MODELS, st.model) + '</div>');
    wireOpts(function (j) {
      st.model = L.MODELS[j].id; L.setModel(st.model); buildSteps(); answered('model', 0);
      setTimeout(next, reduced ? 0 : 140);
    });
  }
  function target() {
    var list = L.targetsFor(st.band);
    show(progress() + meta('About your goals', true) +
      '<h2 class="qtext" id="qh">What are you aiming for this year?</h2>' +
      '<p class="help">In yearly revenue.</p>' +
      '<div class="opts" role="group" aria-labelledby="qh">' + optionsHtml(list, st.target) + '</div>');
    wireBack();
    wireOpts(function (j) { st.target = list[j].id; answered('target', 0); setTimeout(next, reduced ? 0 : 140); });
  }
  function belief() {
    var chosen = st.belief;
    show(progress() + meta('Your gut feeling', true) +
      '<h2 class="qtext" id="qh">What\'s your biggest business challenge right now?</h2>' +
      '<p class="help">No wrong answer. I\'ll compare it with what your answers actually show.</p>' +
      '<div class="opts" role="group" aria-labelledby="qh">' + optionsHtml(L.BELIEFS, chosen) + '</div>');
    wireBack();
    wireOpts(function (j) { st.belief = L.BELIEFS[j].id; answered('belief', 0); setTimeout(next, reduced ? 0 : 140); });
  }
  function question(i) {
    var q = L.qv(i), layerNo = q.layer + 1;
    var chosen = st.answers[i] == null ? null : q.opts[st.answers[i]].id;
    show(progress() + meta('Layer ' + layerNo + ' of 5 · <span class="layer">' + L.LAYERS[q.layer] + '</span>', true) +
      '<h2 class="qtext" id="qh">' + esc(q.ask) + '</h2>' + (q.help ? '<p class="help">' + esc(q.help) + '</p>' : '') +
      '<div class="opts" role="group" aria-labelledby="qh">' + optionsHtml(q.opts, chosen) + '</div>');
    wireBack();
    wireOpts(function (j) {
      st.answers[i] = j;
      answered(q.id, i + 1, q.opts[j].score);
      var sc = q.opts[j].score;
      pendingFix = L.isLeakScore(sc) ? { title: sc === 'partial' ? q.ptitle : q.title, fix: q.fix, mirror: q.mirror || '', partial: sc === 'partial' } : null;
      setTimeout(next, reduced ? 0 : 160);
    });
  }
  function tracker(doneCount) {
    var bars = '', labels = '';
    L.LAYERS.forEach(function (n, k) { bars += '<span class="' + (k < doneCount ? 'done' : '') + '"></span>'; labels += '<span>' + n + '</span>'; });
    return '<div class="track" aria-hidden="true">' + bars + '</div><div class="track-l" aria-hidden="true">' + labels + '</div>';
  }
  function section(sec) {
    var done = sec.layer + 1;
    var items = (sec.proof === 'other_band_proof' ? [L.bandProof(st.band).second] : sec.items).slice();
    if (sec.audit) { L.AUDITS.forEach(function (a) { if (a.id === sec.audit) items.push(L.auditProof(a)); }); }
    var auth = sec.authority ? '<div class="auth"><img src="/img/close-480.jpg" alt="Marisha Lakhiani" width="72" height="72"><p>I\'ve checked these same 5 layers in every Revenue Recovery Audit. Keep going: the most expensive leaks are usually in the next two layers.</p></div>' : '';
    show(progress() + '<div class="proofscr"><h2 style="margin-top:22px">' + L.LAYERS[sec.layer] + ' checked.</h2><p class="sub" style="margin-top:8px">' + done + ' of 5 layers done.</p>' + tracker(done) + auth +
      '<p class="kick">What these leaks are worth</p>' + items.map(proofItem).join('') +
      '<button type="button" class="btn" id="cont">Keep going</button></div>');
    cont();
  }
  function qual(k) {
    var q = L.QUALS[k];
    show(progress() + meta('Almost done · ' + (k + 1) + ' of 3 about your goals', true) +
      '<h2 class="qtext" id="qh">' + esc(q.ask) + '</h2><div class="opts" role="group" aria-labelledby="qh">' + optionsHtml(q.opts, st.quals[q.id]) + '</div>');
    wireBack();
    wireOpts(function (j) { st.quals[q.id] = q.opts[j].id; answered(q.id, k + 1); setTimeout(next, reduced ? 0 : 140); });
  }
  function note() {
    show(progress() + meta('Last one, and it\'s optional', true) +
      '<h2 class="qtext" id="qh">Two optional extras for a sharper report</h2>' +
      '<label for="rv" class="help" style="display:block">Your revenue last year, if you know it. I\'ll use it instead of the middle of your range.</label>' +
      '<input id="rv" class="rev" inputmode="decimal" autocomplete="off" placeholder="e.g. 1.4M or 850k" value="' + esc(st.revenueText) + '">' +
      '<label for="nt" class="help" style="display:block;margin-top:18px">Anything else you\'d want me to know? What\'s going on in your business right now, in your own words.</label>' +
      '<textarea id="nt" maxlength="500">' + esc(st.note) + '</textarea>' +
      '<button type="button" class="btn" id="cont">Score my business</button><button type="button" class="skip" id="skip">Skip</button>');
    wireBack();
    document.getElementById('cont').addEventListener('click', function () {
      st.note = document.getElementById('nt').value.trim().slice(0, 500);
      st.revenueText = document.getElementById('rv').value.trim().slice(0, 30); st.revenue = L.parseRevenue(st.revenueText);
      next();
    });
    document.getElementById('skip').addEventListener('click', function () { st.note = ''; st.revenue = 0; st.revenueText = ''; next(); });
  }

  function loader() {
    var steps = ['Scoring Acquisition', 'Scoring Conversion', 'Scoring Order value', 'Scoring Lifetime value', 'Scoring Measurement', 'Estimating what it could be worth'];
    show(progress() + '<h2 style="margin-top:22px">Scoring your business</h2><ul class="loader" id="ld">' +
      steps.map(function (t) { return '<li><i aria-hidden="true"></i><span>' + t + '</span></li>'; }).join('') + '</ul><div id="cm"></div>');
    var lis = app.querySelectorAll('#ld li'), k = 0, tick = reduced ? 120 : 1100;
    function step() {
      if (k > 0) { lis[k - 1].classList.remove('on'); lis[k - 1].classList.add('done'); lis[k - 1].querySelector('i').textContent = '✓'; }
      /* Already qualified without it ($1M+, wants help, this month or quarter): don't ask the 90-day question. */
      if (k === 5 && !st.commit && !L.qualified(st.band, st.quals.preferred_fix, st.quals.urgency, '')) return ask();
      if (k >= lis.length) { pos = STEPS.length; return setTimeout(result, reduced ? 0 : 400); }
      lis[k].classList.add('on'); k++;
      setTimeout(step, tick);
    }
    function ask() {
      var cm = document.getElementById('cm');
      cm.innerHTML = '<div class="commit"><h2 id="ch">One quick question while I finish: if I find a leak worth more than $100,000 a year, would you want to fix it in the next 90 days?</h2><div class="opts" role="group" aria-labelledby="ch">' + optionsHtml(L.COMMIT, '') + '</div></div>';
      var first = cm.querySelector('.opt'); if (first) first.focus({ preventScroll: true });
      cm.querySelectorAll('.opt').forEach(function (b) {
        b.addEventListener('click', function () {
          st.commit = L.COMMIT[+b.getAttribute('data-i')].id;
          cm.querySelectorAll('.opt').forEach(function (o) { o.classList.toggle('on', o === b); });
          setTimeout(function () { cm.innerHTML = ''; step(); }, reduced ? 0 : 250);
        });
      });
    }
    step();
  }

  function snapshot() {
    var a = code(), s = L.score(a), n = L.score100(s);
    return { a: a, s: s, n: n, band: L.scoreBand(n), weak: s.weakest, q: L.qualified(st.band, st.quals.preferred_fix, st.quals.urgency, st.commit) };
  }
  function research(eventName, x, contact) {
    if (!LEAKS_WEBHOOK_URL) return;
    var ans = {}, layers = {};
    L.Q.forEach(function (q, i) { ans[q.id] = L.option(i, x.a).id; });
    L.LAYER_IDS.forEach(function (id, k) { var p = x.s.per[k]; layers[id] = { points: p.points, total: p.total, share: Math.round(p.share * 1000) / 1000, open_leaks: p.leaks.length }; });
    var payload = { event: eventName, timestamp: new Date().toISOString(), session_id: sessionId, variant: L.VARIANT, answers: ans,
      layer_scores: layers, total_leaks: x.s.leaks, weakest_layer: x.weak >= 0 ? L.LAYER_IDS[x.weak] : null, utm: utm, page: location.pathname,
      revenue_band: st.band, sales_model: st.model, revenue_exact: st.revenue || '', target_band: st.target, belief_layer: st.belief, goal_12m: st.quals.goal_12m || '', preferred_fix: st.quals.preferred_fix || '', urgency: st.quals.urgency || '',
      open_note: (st.note || '').slice(0, 500), commit_90d: st.commit, score_100: x.n, score_band: x.band, qualified: x.q };
    if (contact) { for (var k in contact) payload[k] = contact[k]; }
    // Airtable's webhook needs a form-encoded body; the JSON goes in one field called payload.
    var body = 'payload=' + encodeURIComponent(JSON.stringify(payload));
    try { if (navigator.sendBeacon && navigator.sendBeacon(LEAKS_WEBHOOK_URL, new Blob([body], { type: 'application/x-www-form-urlencoded' }))) return; } catch (e) {}
    try { fetch(LEAKS_WEBHOOK_URL, { method: 'POST', body: body, keepalive: true, mode: 'no-cors', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }).catch(function () {}); } catch (e) {}
  }
  function payoffHtml(weak) {
    var bel = null; L.BELIEFS.forEach(function (b) { if (b.id === st.belief) bel = b; });
    if (weak < 0) return '<p class="payoff">No open leaks on these checks. Any money left on the table is in the details of your numbers.</p>';
    if (bel && bel.layer === weak) return '<p class="payoff">You said your biggest challenge is ' + esc(bel.say) + ', and your answers agree: <b>' + L.LAYERS[weak] + '</b> is your weakest layer.</p>';
    if (!bel || bel.layer < 0) return '<p class="payoff">You weren\'t sure what your biggest challenge is. Your answers point to: <b>' + L.LAYERS[weak] + '</b>.</p>';
    return '<p class="payoff">You said your biggest challenge is ' + esc(bel.say) + '. Your answers point to: <b>' + L.LAYERS[weak] + '</b>.</p>';
  }
  function barsHtml(s) {
    return '<div class="bars">' + L.LAYERS.map(function (n, k) {
      var p = Math.round(s.per[k].share * 100);
      return '<div class="bar"><b>' + n + '</b><div class="m"><i style="width:' + Math.max(p, 3) + '%"></i></div><span>' + p + '%</span></div>';
    }).join('') + '</div>';
  }

  function result() {
    var x = snapshot();
    ev('leaks_complete', { leaks: x.s.leaks, score: x.n, weakest: x.weak >= 0 ? L.LAYERS[x.weak] : 'none', band: st.band, qualified: x.q });
    if (!reported) { reported = true; research('completed', x, null); }
    var est = L.estimate(st.band, x.s, st.revenue);
    var gateLine = x.s.leaks === 0
      ? 'Enter your email to see your full report: your 5 layer scores, and what an audit looks at that a scorecard can\'t.'
      : (x.weak >= 0 && x.weak !== 4 && est)
      ? 'Enter your email to see what fixing your weakest layer could be worth (an estimate of about <b>' + L.money(est.value) + ' a year</b>, from your answers and ' + (st.revenue ? 'your revenue' : 'revenue range') + ') and exactly what to fix first.'
      : 'Enter your email to see your full report: every open leak, what each one costs you, and exactly what to fix first.';
    gateShownAt = Date.now();
    show('<p class="qmeta" style="margin-top:0"><span>Your results</span><button type="button" class="back" id="back">← Change my answers</button></p>' +
      '<div class="big100"><b>' + x.s.leaks + '</b><span>' + (x.s.leaks === 1 ? 'leak' : 'leaks') + ' found</span></div>' +
      '<p class="scoreline">Leak Score ' + x.n + ' / 100 · <span class="sband">' + esc(x.band) + '</span></p>' +
      payoffHtml(x.weak) +
      '<div class="locked" aria-label="Your layer scores, unlocked with your email">' + barsHtml(x.s) + '<div class="lock"><span><svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true" style="vertical-align:-2px;margin-right:6px"><rect x="1" y="6" width="10" height="8" rx="2" fill="#fff"/><path d="M3.5 6V4.5a2.5 2.5 0 0 1 5 0V6" stroke="#fff" stroke-width="1.6" fill="none"/></svg>Unlock your 5 layer scores</span></div></div>' +
      '<div class="gate"><h2>Get your full leak report</h2><p class="sub">' + gateLine + '</p>' +
      '<form id="gate" novalidate>' +
      '<label for="fn">First name<input id="fn" name="first_name" autocomplete="given-name" required></label>' +
      '<label for="em">Email<input id="em" name="email" type="email" autocomplete="email" inputmode="email" required></label>' +
      '<div class="hp" aria-hidden="true"><label for="cw">Company website<input id="cw" name="company_url" tabindex="-1" autocomplete="off"></label></div>' +
      '<p class="err" id="err" role="alert"></p>' +
      '<button class="btn" type="submit" id="go" style="margin-top:0">Show my full report</button>' +
      '<p class="fine">By continuing you agree to receive my marketing emails. Unsubscribe anytime.<br>Your answers are stored to improve this scorecard. If you don\'t leave your email, they stay anonymous.</p>' +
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
    try { sessionStorage.setItem('leak_report', JSON.stringify({ first_name: fn, email: em })); } catch (e) {}
    var weak = x.weak >= 0 ? L.LAYER_IDS[x.weak] : 'none';
    research('email_submitted', x, { first_name: fn, email: em });
    var payload = { email: em, first_name: fn, magnet: 'newsletter', utm_source: 'leak_scorecard', utm_medium: 'report', utm_campaign: 'weak-' + weak,
      utm_content: (utm.utm_source || 'direct') + '|score-' + x.n + '|rev-' + st.band + (x.q ? '|qualified' : ''), company_url: f.company_url.value, form_ts: gateShownAt };
    var idx = function (list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return i; return 9; };
    var qs = 'a=' + x.a + '&m=' + idx(L.MODELS, st.model) + (st.revenue ? '&r=' + L.roundRevenue(st.revenue) : '') + '&b=' + idx(L.BANDS, st.band) + '&k=' + idx(L.BELIEFS, st.belief) + '&t=' + idx(L.targetsFor(st.band), st.target) +
      '&f=' + idx(L.QUALS[1].opts, st.quals.preferred_fix) + '&u=' + idx(L.QUALS[2].opts, st.quals.urgency) + '&c=' + idx(L.COMMIT, st.commit);
    /* Report email (marisha-email-api): the report URL rebuilds the report from its query string alone (no personal data). */
    var ranked = L.rankedLeaks(x.a, x.s);
    payload.report_kind = 'leaks';
    payload.report_url = 'https://marishalakhiani.com/leaks/report/?' + qs;
    payload.qualified = !!x.q;
    if (x.q) payload.booking_url = 'https://calendly.com/weconquermedia/30min?utm_source=leak_scorecard&utm_medium=email&utm_campaign=weak-' + weak;
    if (x.weak >= 0) payload.weakest_layer = L.LAYERS[x.weak];
    payload.leaks_found = x.s.leaks;
    if (ranked.length) payload.top_fix = String(L.qv(ranked[0]).fix || '').slice(0, 160);
    payload.top_leaks = ranked.slice(0, 3).map(function (i) { return { id: L.Q[i].id, title: String(L.titleFor(i, x.a) || '').slice(0, 120), fix: String(L.qv(i).fix || '').slice(0, 160) }; });
    var done = false;
    function nav() { if (done) return; done = true; location.href = '/leaks/report/?' + qs; }
    ev('leaks_email', { score: x.n, weakest: weak, band: st.band, qualified: x.q });
    try { fetch('https://marisha-email-api.vercel.app/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true }).then(nav, nav); } catch (e) { nav(); }
    setTimeout(nav, 2500);
  }

  var ac = document.getElementById('audits'); if (ac) ac.innerHTML = L.auditCardsHtml();
  app.querySelectorAll('.band').forEach(function (b) {
    b.addEventListener('click', function () { st.band = b.getAttribute('data-band'); started = true; ev('leaks_start', { band: st.band }); go(0); });
  });
})();
