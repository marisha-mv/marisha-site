/* Funnel Map. Answers + website go to /api/funnel-map, which streams progress as NDJSON
   and returns the finished map (saved under a private id and emailed). A saved map opens
   from its email link with ?id=<id>. ?example=1 shows the example map. */
(function () {
  var app = document.getElementById('app');
  var qs = new URLSearchParams(location.search);
  var state = { url: '', answers: { after: [] }, i: 0, firstName: '', email: '' };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var href = function (u) { return /^https:\/\//i.test(String(u || '')) ? esc(u) : '#'; }; // only https links from a map
  var cap = function (t) { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); };
  var money = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  var utm = {}; try { qs.forEach(function (v, k) { if (/^utm_/.test(k)) utm[k] = v.slice(0, 200); }); } catch (e) {}
  var started = false, finished = false, exitSent = false;
  function ev(name, params) { try { gtag('event', name, params || {}); } catch (e) {} }
  /* GA4: where people leave (once, when the tab is hidden or closed before the map arrives). */
  function exitBeacon() {
    if (!started || finished || exitSent) return; exitSent = true;
    var q = QUESTIONS[state.i] || {};
    ev('map_exit', { step: state.i + 1, steps: QUESTIONS.length, q_id: q.id || (q.proof ? 'proof' : q.auth ? 'about' : state.stage || ''), stage: state.stage || 'quiz', transport_type: 'beacon' });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') exitBeacon(); });
  window.addEventListener('pagehide', exitBeacon);

  var CROFT = { img: '/img/clients/ben_croft.jpg', big: '+$2.4M in 90 days', line: 'Found 3 leaks we didn’t know existed. Fixed them in weeks.', who: 'Ben Croft, Founder, WBECS Group' };
  var PASCAL = { img: '/img/clients/alex_pascal.jpg', big: '1.2% → 2.8%', line: 'conversion. Same traffic, different results.', who: 'Alex Pascal, CEO, Coaching.com' };

  var QUESTIONS = [
    { id: 'sells', ask: 'What do you mainly sell?', opts: [['course', 'An online course or program'], ['coaching', 'Coaching or consulting'], ['service', 'A done-for-you service'], ['membership', 'A membership or community'], ['product', 'A physical product'], ['software', 'Software or an app'], ['nothing_yet', 'Nothing yet']] },
    { id: 'price', ask: 'What does your main offer cost?', help: 'The price most buyers pay. A rough number is fine.', input: true },
    { id: 'howBuy', ask: 'How do most people buy today?', opts: [['site', 'Straight from my website'], ['webinar', 'After a webinar or challenge'], ['call', 'On a sales call'], ['dms', 'Through DMs or social'], ['referral', 'Referrals and word of mouth']] },
    { proof: PASCAL, kick: 'My client, after we mapped his funnel' },
    { id: 'before', ask: 'Before they buy, what do you give them first?', help: 'The step that gets their email or their attention.', opts: [['free_guide', 'A guide or checklist'], ['quiz', 'A quiz or assessment'], ['webinar', 'A webinar or class'], ['call', 'A call with me or my team'], ['nothing', 'Nothing, they go straight to the offer']] },
    { id: 'after', multi: true, ask: 'What can people buy after the first sale?', help: 'Pick all that apply.', opts: [['bump', 'An add-on at checkout'], ['upsell', 'An offer right after checkout'], ['next_program', 'A next program'], ['membership', 'A membership'], ['high_ticket', 'A high-ticket program'], ['nothing', 'Nothing yet']] },
    { id: 'emails', ask: 'What happens after someone gives you their email?', opts: [['sequence', 'A follow-up email sequence'], ['newsletter', 'Just my newsletter'], ['none', 'Nothing, honestly']] },
    { auth: true },
    { proof: CROFT, kick: 'My client, after we fixed the steps he was missing' },
    { id: 'revenue', ask: 'Roughly, what does the business bring in a month?', help: 'So I can compare you with businesses your size. Only I see this.', opts: [['under_10k', 'Under $10K'], ['10k_80k', '$10K to $80K'], ['80k_250k', '$80K to $250K'], ['250k_plus', '$250K+']] },
    { id: 'video', ask: 'How do you feel about being on camera?', help: 'This decides between a live webinar, a recorded video or a quiz.', opts: [['live', 'I love going live'], ['recorded', 'Recorded is fine'], ['no_camera', 'I’d rather not']] },
    { id: 'note', ask: 'Anything else I should know?', help: 'Optional. Your best client result, a product you’re planning, a competitor you watch.', text: true }
  ];
  var ASKED = QUESTIONS.filter(function (q) { return q.id; }).length;

  // ---------------------------------------------------------------- landing
  var form = document.getElementById('urlform');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = document.getElementById('url').value.trim();
    if (!/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(v)) { document.getElementById('url').classList.add('bad'); document.getElementById('urlerr').textContent = 'Type your website address, like yourbusiness.com'; return; }
    state.url = v; state.i = 0; started = true; state.stage = 'quiz'; ev('map_start', { utm_source: utm.utm_source || '' }); renderQ();
  });

  function askedSoFar(i) { return QUESTIONS.slice(0, i).filter(function (q) { return q.id; }).length; }
  function shell(inner, i) {
    var pct = Math.round(askedSoFar(i) / (ASKED + 1) * 100);
    return '<section class="screen"><div class="prog"><i style="width:' + pct + '%"></i></div><div class="qmeta"><button class="back" type="button" data-back>← Back</button><span>' + Math.min(askedSoFar(i) + 1, ASKED) + ' of ' + ASKED + '</span></div>' + inner + '</section>';
  }
  function renderQ() {
    var q = QUESTIONS[state.i];
    if (!q) return renderGate();
    var h;
    if (q.proof) {
      h = '<p class="tlabel">' + esc(q.kick) + '</p><div class="pitem"><img src="' + q.proof.img + '" alt=""><div><b>' + esc(q.proof.big) + '</b><span>' + esc(q.proof.line) + '</span><em><i>MY CLIENT</i> · ' + esc(q.proof.who) + '</em></div></div><p class="help" style="margin-top:20px">More traffic rarely fixes a funnel. The money is usually in the steps that are missing.</p><button class="btn" type="button" data-next style="margin-top:24px">Keep going</button>';
    } else if (q.auth) {
      h = '<h2 class="qtext">Halfway. Here’s what I’m drawing.</h2><div class="me"><img src="/img/close-480.jpg" alt=""><p>The same 5 stages I map for every client: <b>get seen, get their email, first sale, bigger first order, come back</b>. The last questions decide which funnel fits you.</p></div><button class="btn" type="button" data-next style="margin-top:24px">Keep going</button>';
    } else if (q.input) {
      h = '<h2 class="qtext">' + esc(q.ask) + '</h2><p class="help">' + esc(q.help) + '</p><div style="margin-top:22px;display:flex;gap:10px;align-items:center"><span style="font-weight:800;font-size:22px">$</span><input id="qin" type="text" inputmode="decimal" placeholder="497" value="' + esc(state.answers.price || '') + '"></div><button class="btn" type="button" data-save style="margin-top:20px">Next</button><button class="skip" type="button" data-skip>I’m not selling yet</button>';
    } else if (q.text) {
      h = '<h2 class="qtext">' + esc(q.ask) + '</h2><p class="help">' + esc(q.help) + '</p><textarea id="qin" rows="4" style="margin-top:20px" maxlength="600">' + esc(state.answers.note || '') + '</textarea><button class="btn" type="button" data-save style="margin-top:16px">Next</button><button class="skip" type="button" data-skip>Skip</button>';
    } else {
      var cur = state.answers[q.id];
      h = '<h2 class="qtext">' + esc(q.ask) + '</h2>' + (q.help ? '<p class="help">' + esc(q.help) + '</p>' : '') + '<div class="opts" role="group">' + q.opts.map(function (o) {
        var on = q.multi ? (cur || []).indexOf(o[0]) > -1 : cur === o[0];
        return '<button type="button" class="opt' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-opt="' + o[0] + '">' + esc(o[1]) + '</button>';
      }).join('') + '</div>' + (q.multi ? '<button class="btn" type="button" data-next style="margin-top:20px">Next</button>' : '');
    }
    app.className = ''; app.innerHTML = shell(h, state.i); window.scrollTo(0, 0);
  }
  app.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    var q = QUESTIONS[state.i];
    if (t.hasAttribute('data-back')) { if (state.i === 0) return location.reload(); state.i--; return renderQ(); }
    if (t.hasAttribute('data-opt')) {
      var v = t.getAttribute('data-opt');
      if (q.multi) {
        var a = state.answers[q.id] || [];
        if (v === 'nothing') a = a.indexOf('nothing') > -1 ? [] : ['nothing'];
        else { a = a.filter(function (x) { return x !== 'nothing'; }); a = a.indexOf(v) > -1 ? a.filter(function (x) { return x !== v; }) : a.concat(v); }
        state.answers[q.id] = a; return renderQ();
      }
      state.answers[q.id] = v; ev('map_answer', { q_id: q.id, q_index: state.i + 1, value: v }); state.i++; return setTimeout(renderQ, 120);
    }
    if (t.hasAttribute('data-save')) { var val = document.getElementById('qin').value.trim(); state.answers[q.id] = val; ev('map_answer', { q_id: q.id, q_index: state.i + 1, value: q.id === 'note' ? (val ? 'typed' : '') : val }); state.i++; return renderQ(); }
    if (t.hasAttribute('data-skip')) { state.answers[q.id] = ''; ev('map_answer', { q_id: q.id, q_index: state.i + 1, value: 'skipped' }); state.i++; return renderQ(); }
    if (t.hasAttribute('data-next')) { if (q && q.multi) ev('map_answer', { q_id: q.id, q_index: state.i + 1, value: (state.answers[q.id] || []).join(',') }); state.i++; return renderQ(); }
  });

  // ------------------------------------------------------------------- gate
  function renderGate() {
    state.stage = 'gate'; ev('map_gate_view');
    app.innerHTML = '<section class="screen"><div class="prog"><i style="width:96%"></i></div><h2 class="qtext">Where should I send your map?</h2><p class="help">It takes 2 to 4 minutes to build. I’ll show it here and email you a copy to keep.</p>' +
      '<form class="gate" id="gate" novalidate><label>First name<input id="fn" autocomplete="given-name" required></label><label>Email<input id="em" type="email" autocomplete="email" required></label><input class="hp" tabindex="-1" autocomplete="off" aria-hidden="true" name="website_hp" id="hp"><p class="err" id="gerr" role="alert"></p><button class="btn" type="submit">Build my funnel map</button><p class="fine">You’ll also get my newsletter. Unsubscribe anytime.</p></form></section>';
    window.scrollTo(0, 0);
    document.getElementById('gate').addEventListener('submit', function (e) {
      e.preventDefault();
      var fn = document.getElementById('fn').value.trim(), em = document.getElementById('em').value.trim();
      if (!fn || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { document.getElementById('gerr').textContent = 'Add your first name and a working email.'; return; }
      state.firstName = fn; state.email = em; state.hp = document.getElementById('hp').value;
      try { sessionStorage.setItem('rra_applicant_name', fn); sessionStorage.setItem('rra_applicant_email', em); } catch (x) {}
      ev('map_submit', { revenue: state.answers.revenue || '' }); build();
    });
  }

  // ------------------------------------------------------------------ build
  // Each loader line is driven by a progress event streamed from /api/funnel-map.
  var STEPS = [['site', 'Reading your website'], ['crawl', 'Walking through your funnel pages like a buyer'], ['research', 'Finding your competitors and their prices'], ['map', 'Drawing your funnel and your offer ladder'], ['save', 'Saving your map and emailing you a copy']];
  function setStep(key, detail, done) {
    var li = app.querySelector('.loader li[data-k="' + key + '"]'); if (!li) return;
    var all = app.querySelectorAll('.loader li'), seen = false;
    for (var j = 0; j < all.length; j++) { if (all[j] === li) seen = true; else if (!seen && all[j].className !== 'done' && !(key === 'research' && all[j].getAttribute('data-k') === 'crawl')) { all[j].className = 'done'; all[j].querySelector('i').textContent = '✓'; } }
    li.className = done ? 'done' : 'on'; if (done) li.querySelector('i').textContent = '✓';
    if (detail) li.querySelector('small').textContent = detail;
  }
  function build() {
    state.stage = 'build';
    var host = (state.url || '').replace(/^https?:\/\//, '').split('/')[0];
    app.className = '';
    app.innerHTML = '<section class="screen"><h2 class="qtext">Building your funnel map</h2><p class="help">This takes 2 to 4 minutes. Keep this page open. I’m opening ' + esc(host) + ' in a real browser, walking your funnel pages and researching your market as you watch.</p><ul class="loader">' + STEPS.map(function (s) { return '<li data-k="' + s[0] + '"><i></i><span>' + esc(s[1]) + '<small></small></span></li>'; }).join('') + '</ul></section>';
    window.scrollTo(0, 0);
    setStep('site', 'Reading ' + host);
    var body = JSON.stringify({ url: state.url, firstName: state.firstName, email: state.email, website_hp: state.hp || '', answers: state.answers, utm: utm });
    var t0 = Date.now(), gotResult = false;
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, credentials: 'omit' }).then(function (r) {
      if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { throw new Error(j.message || 'Something went wrong. Please try again.'); });
      if (!r.body || !r.body.getReader) return r.text().then(function (t) { t.split('\n').forEach(handle); });
      var reader = r.body.getReader(), dec = new TextDecoder(), buf = '';
      return (function pump() {
        return reader.read().then(function (x) {
          if (x.done) { if (buf.trim()) handle(buf); return; }
          buf += dec.decode(x.value, { stream: true });
          var lines = buf.split('\n'); buf = lines.pop(); lines.forEach(handle); return pump();
        });
      })();
    }).then(function () { if (!gotResult && state.stage === 'build') fail('Your map didn’t finish building. Please try again.'); })
      .catch(function (e) { fail(e && e.message ? e.message : 'Something went wrong. Please try again.'); });

    function handle(line) {
      if (!line || !line.trim()) return; var e; try { e = JSON.parse(line); } catch (x) { return; }
      if (e.type === 'progress') {
        if (e.step === 'site_done') setStep('site', e.detail, true);
        else if (e.step === 'crawl') setStep('crawl', e.detail);
        else if (e.step === 'crawl_done') setStep('crawl', e.detail, true);
        else if (e.step === 'research') setStep('research', e.detail);
        else if (e.step === 'research_done') setStep('research', e.detail, true);
        else if (e.step === 'map') setStep('map', 'Using what I found on your site and in your market');
      } else if (e.type === 'result') {
        gotResult = true; setStep('map', '', true); setStep('save', e.emailed ? 'Sent to ' + state.email : '', true);
        finished = true; state.stage = 'result';
        ev('map_result', { secs: Math.round((Date.now() - t0) / 1000), emailed: !!e.emailed, segment: (e.map.meta && e.map.meta.segment) || '' });
        if (e.id) try { history.replaceState(null, '', '?id=' + e.id); } catch (x) {}
        setTimeout(function () { renderResults(e.map); }, 500);
      } else if (e.type === 'error') { gotResult = true; fail(e.message); }
    }
  }
  function fail(msg) {
    state.stage = 'error'; ev('map_error', { message: String(msg).slice(0, 90) });
    app.className = '';
    app.innerHTML = '<section class="screen"><h2 class="qtext">That didn’t work this time.</h2><p class="help">' + esc(msg) + '</p><button class="btn" type="button" id="retry">Try again</button><a class="skip" href="./">Start over</a></section>';
    document.getElementById('retry').addEventListener('click', function () { ev('map_retry'); build(); });
  }

  // ----------------------------------------------------------------- results
  var KIND = { free: 'Starter step', entry: 'Entry offer', bump: 'Order bump', core: 'Main offer', upsell: 'Upsell', downsell: 'Downsell', continuity: 'Monthly', premium: 'Premium' };
  var DROP = '<svg viewBox="0 0 10 13" aria-hidden="true"><path d="M5 0C5 0 0 6 0 8.5A5 5 0 0 0 10 8.5C10 6 5 0 5 0Z" fill="currentColor"/></svg>';
  function perLabel(r) { return r.per === 'month' ? '/mo' : r.per === 'year' ? '/yr' : ''; }
  function total(rows) { return rows.reduce(function (s, r) { return s + r.price * r.share / 100; }, 0); }

  function renderResults(m) {
    var seg = (m.meta && m.meta.segment) || ((state.answers.revenue === '80k_250k' || state.answers.revenue === '250k_plus') ? 'audit' : (state.answers.revenue ? 'diy' : 'audit'));
    var top = m.leaks[0];
    /* Carry the map's headline into the booking page (no personal data in the URL). */
    try { sessionStorage.setItem('map_booking', JSON.stringify({ business: m.business || '', top: (m.leaks || []).slice(0, 3).map(function (l) { return l.title; }), id: (m.meta && m.meta.id) || '' })); } catch (x) {}
    var nowV = total(m.value.now), nextV = total(m.value.next), maxV = Math.max(nextV, nowV, 1);
    var haveCount = m.ladder.filter(function (r) { return r.status !== 'new'; }).length;
    var paid = m.ladder.filter(function (r) { return r.price > 0; });
    var maxP = Math.max.apply(null, paid.map(function (r) { return r.price; }).concat(1));
    var h = '';

    h += '<header class="rhead screen"><p class="eyebrow">Your funnel map' + (state.firstName ? ', ' + esc(state.firstName) : '') + '</p><h1>' + esc(m.business) + '</h1><p class="one">' + esc(m.thesis) + '</p>' + (m.meta && m.meta.id ? '<span class="example">Saved ' + esc(m.meta.date || '') + '. Bookmark this page to come back to it.</span>' : '<span class="example">Example map: made-up business, real competitor facts (checked Dec 2026). <a href="./">Map your own funnel</a></span>') + '';
    if (top) h += '<div class="bigleak"><svg class="drop" viewBox="0 0 10 13" aria-hidden="true" style="color:var(--leak)"><path d="M5 0C5 0 0 6 0 8.5A5 5 0 0 0 10 8.5C10 6 5 0 5 0Z" fill="currentColor"/></svg><div><small>Your biggest leak</small><b>' + esc(top.title) + '</b><span>' + esc(top.stage) + ' · Fix: ' + esc(top.fix) + '</span></div></div>';
    h += '</header>';

    // 1. funnel map
    h += '<section class="sec"><h2>Your funnel, today vs new</h2><p class="lead">Your funnel type: <b>' + esc(m.funnelType.name) + '</b>. ' + esc(m.funnelType.what) + '</p>';
    h += '<div class="legend"><span><i class="sw have"></i>Works</span><span><i class="sw weak"></i>Leaking</span><span><i class="sw missing"></i>Missing</span><span><i class="sw new"></i>New step to build</span></div>';
    h += '<div class="fmap"><div class="fhead"><span>Stage</span><span>Today</span><span></span><span>Your new funnel</span></div>';
    m.stages.forEach(function (s, i) {
      var leak = s.leak && s.leak.size !== 'none' ? '<span class="chip ' + esc(s.leak.size) + '">' + DROP + 'Leak · ' + esc(s.leak.size) + '</span><span class="why">' + esc(s.leak.line) + '</span>' : '';
      h += '<div class="frow"><div class="fstage"><span class="n">' + (i + 1) + '</span><b>' + esc(s.name) + '</b></div>';
      h += '<div class="ftoday ' + s.status + '"><span>' + esc(s.now) + '</span>' + leak + '</div><div class="farrow" aria-hidden="true">→</div>';
      h += '<div class="fnew">' + s.steps.map(function (st) {
        return '<div class="step ' + st.status + '" title="' + esc(st.why) + '"><b>' + esc(st.name) + '</b><span class="p">' + esc(st.price) + '</span><span class="t">' + (st.status === 'new' ? 'New' : st.status === 'change' ? 'Change' : 'You have this') + '</span></div>';
      }).join('') + '</div></div>';
    });
    h += '</div></section>';

    // 2. ladder
    h += '<section class="sec"><h2>Your offer ladder</h2><p class="lead">Every offer a buyer can climb, cheapest at the bottom. Dashed steps are the ones you’re missing.</p>';
    h += '<div class="lcount"><div><small>Today</small><b>' + haveCount + '</b> <span>offer' + (haveCount === 1 ? '' : 's') + '</span></div><div style="background:var(--hl-soft);border-color:var(--hl)"><small>Your new ladder</small><b>' + m.ladder.length + '</b> <span>steps</span></div></div>';
    h += '<div class="ladder">' + m.ladder.slice().reverse().map(function (r) {
      var w = r.price > 0 ? 46 + 54 * Math.log(r.price + 1) / Math.log(maxP + 1) : 40;
      return '<div class="rung ' + r.status + '"><div class="rbar" style="width:' + w.toFixed(1) + '%"><span class="nm"><b>' + esc(r.name) + '</b><small>' + esc(KIND[r.kind] || r.kind) + (r.status === 'new' ? ' · new' : r.status === 'change' ? ' · change' : ' · you have this') + '</small></span><span class="pr">' + (r.price > 0 ? money(r.price) + perLabel(r) : '$0') + (r.status === 'change' && r.fromPrice ? '<s>was ' + money(r.fromPrice) + '</s>' : '') + '</span></div><p class="rwhy">' + esc(r.why) + '</p></div>';
    }).join('') + '</div></section>';

    // 3. value
    var cols = ['s0', 's1', 's2', 's3', 's4', 's5'];
    h += '<section class="sec"><h2>What one customer is worth</h2><p class="lead">' + esc(cap(m.value.period || 'In the first 30 days')) + '. Same traffic, same ads.</p>';
    h += '<div class="vhead"><span class="from">' + money(nowV) + '</span><span class="arr">→</span><span class="to">' + money(nextV) + '</span><span class="x">+' + money(nextV - nowV) + ' · ' + (nextV / nowV).toFixed(1) + '×</span></div>';
    h += '<div class="vbars"><div class="vrow"><small>Today</small><div class="vtrack"><div class="vseg grey" style="width:' + (nowV / maxV * 100).toFixed(1) + '%">' + money(nowV) + '</div></div></div>';
    h += '<div class="vrow"><small>With the new funnel</small><div class="vtrack">' + m.value.next.map(function (r, i) {
      var v = r.price * r.share / 100; return '<div class="vseg ' + cols[Math.min(i, 5)] + '" style="width:' + (v / maxV * 100).toFixed(2) + '%" title="' + esc(r.item) + ': ' + money(v) + '">' + (v / maxV > (window.innerWidth < 600 ? .22 : .12) ? money(v) : '') + '</div>';
    }).join('') + '</div></div></div>';
    h += '<div class="vkey">' + m.value.next.map(function (r, i) { return '<span><i class="vseg ' + cols[Math.min(i, 5)] + '" style="padding:0;border:0"></i>' + esc(r.item) + ' · ' + money(r.price) + ' × ' + r.share + '%</span>'; }).join('') + '</div>';
    h += '<p class="note">' + esc(m.value.note) + '</p></section>';

    // 4. leaks
    h += '<section class="sec"><h2>Fix these first</h2><div class="leaks">' + m.leaks.map(function (l) {
      return '<div class="lk" id="fix-' + l.rank + '"><div class="r"><b>#' + l.rank + '</b><span class="chip ' + esc(l.size) + '">' + DROP + esc(l.size) + '</span></div><span class="st">' + esc(l.stage) + '</span><h3>' + esc(l.title) + '</h3><p class="fx">' + esc(l.fix) + '</p><p class="im">' + esc(l.impact) + '</p></div>';
    }).join('') + '</div></section>';

    // 5. CTA by segment
    if (seg === 'audit') {
      h += '<section class="cta"><p class="eyebrow">For businesses past $1M a year</p><h2>This is the map. The audit puts a number on every leak.</h2><p>On a 15-minute call I’ll walk your map with you and tell you which leak I’d fix first. If there’s a fit, my Revenue Recovery Audit finds the dollar figure behind each one.</p><p class="offer">The audit is $10,000. If I don’t find at least $100,000 a year, you don’t pay.</p><a class="btn" href="/apply/thank-you/?book=1&utm_source=funnel_map" data-cta="call">Book a 15-minute call with me</a></section>';
    } else {
      h += '<section class="cta"><p class="eyebrow">Build it yourself</p><h2>Build the first missing step this week.</h2><p>My Claude skills write the pages, emails and upsell scripts for each step on your map.</p><a class="btn" href="/skill-stack/?utm_source=funnel_map" data-cta="skills">Get My Brain: my Claude skills ($19)</a><a class="alt" href="/apply/?utm_source=funnel_map" data-cta="apply">When you pass $1M a year, apply for the audit here</a></section>';
    }
    h += '<div class="tcards" style="margin-top:18px"><div class="tcard"><div class="who"><img src="/img/clients/ben_croft.jpg" alt="Ben Croft" width="48" height="48"><span><b>Ben Croft</b><small>My client · Founder, WBECS Group</small></span></div><p class="res">+$2.4M in 90 days</p></div><div class="tcard"><div class="who"><img src="/img/clients/rajiv_talreja.jpg" alt="Rajiv Talreja" width="48" height="48"><span><b>Rajiv Talreja</b><small>My client · Founder, Quantum Leap</small></span></div><p class="res">+$1.8M in year one</p></div></div>';

    // 6. details
    h += '<section class="sec"><h2 style="font-size:22px">The details</h2>';
    h += '<details><summary>Why this funnel: ' + esc(m.funnelType.name) + '</summary><div class="in"><ul>' + m.funnelType.why.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul><p style="margin-top:8px"><b>Test second:</b> ' + esc(m.funnelType.second.name) + '. ' + esc(m.funnelType.second.why) + '</p>' + (m.funnelType.example.url ? '<p style="margin-top:8px"><b>Study this one:</b> <a class="small-a" href="' + href(m.funnelType.example.url) + '" target="_blank" rel="noopener">' + esc(m.funnelType.example.name) + '</a>. ' + esc(m.funnelType.example.look) + '</p>' : '') + '</div></details>';
    // Research gaps never show as "not found" or "hit a limit" (also cleans maps saved before the fix).
    var NF = /^\s*(not found|n\/a|unknown|none found|not checked( yet)?)\b|search limit|research (hit|was|skipped)|not checked yet/i;
    var ok = function (x) { return x && !NF.test(x); };
    var comps = (m.competitors || []).filter(function (c) { return c.name && (ok(c.entry) || ok(c.first) || ok(c.ladder)); });
    if (comps.length) {
      h += '<details><summary>Your competitors’ ladders</summary><div class="in comp">' + comps.map(function (c) {
        var rows = [];
        if (ok(c.entry)) rows.push('Entry: ' + esc(c.entry));
        if (ok(c.first)) rows.push('First offer: ' + esc(c.first));
        if (ok(c.ladder)) rows.push('Then: ' + esc(c.ladder));
        if (ok(c.learn)) rows.push('<i>Learn: ' + esc(c.learn) + '</i>');
        return '<div><b>' + (c.url ? '<a class="small-a" href="' + href(c.url) + '" target="_blank" rel="noopener">' + esc(c.name) + '</a>' : esc(c.name)) + '</b>' + rows.join('<br>') + '</div>';
      }).join('') + '</div></details>';
    }
    var mk = m.market || {}, gp = m.gap || {};
    var mline = [mk.line, mk.stage, mk.awareness].filter(ok).map(esc).join(' ');
    var cols = [['Everyone does', gp.everyone], ['Nobody does well', gp.nobody], ['You have', gp.you]].map(function (c) { return [c[0], (c[1] || []).filter(ok)]; }).filter(function (c) { return c[1].length; });
    if (mline || ok(mk.size) || cols.length || ok(gp.line)) {
      h += '<details><summary>Your market and your gap</summary><div class="in">' + (mline ? '<p>' + mline + '</p>' : '') + (ok(mk.size) ? '<p style="margin-top:6px">Market size: ' + esc(mk.size) + '</p>' : '') + (cols.length ? '<div class="gap3" style="margin-top:10px">' + cols.map(function (c) { return '<div><h4>' + c[0] + '</h4><ul>' + c[1].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div>' : '') + (ok(gp.line) ? '<p style="margin-top:10px"><b>Your line:</b> ' + esc(gp.line) + '</p>' : '') + '</div></details>';
    }
    h += '<details><summary>A headline to start with</summary><div class="in"><p style="font-family:var(--head);font-weight:900;font-size:22px;color:var(--ink)">' + esc(m.copy.headline) + '</p><p>' + esc(m.copy.sub) + '</p></div></details>';
    h += '<details><summary>Do this week</summary><div class="in"><ol>' + m.thisWeek.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div></details>';
    h += '<details><summary>What I assumed</summary><div class="in"><ul>' + (m.assumptions || []).filter(ok).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></details>';
    h += '<details><summary>Sources</summary><div class="in"><ul>' + m.sources.map(function (s) { return '<li><a class="small-a" href="' + href(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a></li>'; }).join('') + '</ul></div></details></section>';

    app.className = 'wide'; app.innerHTML = h; window.scrollTo(0, 0);
    var ctas = app.querySelectorAll('[data-cta]'); for (var c = 0; c < ctas.length; c++) ctas[c].addEventListener('click', function () { ev('map_cta_click', { cta: this.getAttribute('data-cta'), segment: seg }); });
  }

  var API = 'https://marisha-email-api.vercel.app/api/funnel-map';
  var ID_RE = /^[A-Za-z0-9_-]{22}$/;
  function jumpToHash() { var t = location.hash && document.getElementById(location.hash.slice(1)); if (t) { t.scrollIntoView(); t.classList.add('flash'); } }
  function renderMissing() {
    app.className = ''; app.innerHTML = '<section class="screen"><p class="eyebrow">Your funnel map</p><h1>I can\u2019t find that map.</h1><p class="lead" style="margin:12px 0 20px">The link may be cut short. Open it again from your email, or build a new map.</p><a class="btn" href="./">Build my funnel map</a></section>';
  }
  if (ID_RE.test(qs.get('id') || '')) {
    app.innerHTML = '<section class="screen"><p class="eyebrow">Your funnel map</p><h1>Opening your map\u2026</h1></section>';
    fetch(API + '?id=' + encodeURIComponent(qs.get('id')), { credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (!j || !j.map) return renderMissing(); renderResults(j.map); jumpToHash(); })
      .catch(renderMissing);
  } else if (qs.get('id')) renderMissing();
  else if (qs.get('example') === '1' && window.EXAMPLE_MAP) { renderResults(window.EXAMPLE_MAP); jumpToHash(); ev('map_example_view'); }
})();
