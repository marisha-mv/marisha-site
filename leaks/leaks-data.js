/* Leak Scorecard data (variant leaks_v2), shared by /leaks/ and /leaks/report/.
   Every question and option has a stable id. Option score: "fixed" (1), "partial" (0.5), "leak" (0), "na" (not applicable, counts as fixed).
   An open leak = any answer scored "partial" or "leak". */
(function () {
  var VARIANT = 'leaks_v2';
  var LAYERS = ['Acquisition', 'Conversion', 'Order value', 'Lifetime value', 'Measurement'];
  var LAYER_IDS = ['acquisition', 'conversion', 'order_value', 'lifetime_value', 'measurement'];

  function o(id, label, score, hidden) { return { id: id, label: label, score: score, hidden: !!hidden }; }

  /* Questions keep their index forever (answer codes in report links depend on it). Display order is DISPLAY below.
     ptitle = title used when the answer was only "partly there" (never state a leak as fact for a partial answer).
     vary[model] overrides ask / help / labels / title / ptitle / cost / fix for that way of selling; skip:true = not asked, scored not applicable. */
  var Q = [
    { id: 'acq_customer_cost', mirror: 'Most founders don’t know this one exactly. It’s one of the first numbers I look at in an audit, because every other decision depends on it.', layer: 0,
      title: "You don't know what one paying customer really costs you", ptitle: 'You only roughly know what a customer costs you',
      ask: 'What did your last paying customer cost you to get?',
      help: 'Marketing spend divided by new paying customers.',
      opts: [o('to_the_dollar', 'I know it to the dollar', 'fixed'), o('rough_idea', 'I have a rough idea', 'partial'), o('no_idea', 'No idea', 'leak')],
      cost: "Without it, you can't tell which ads make money and which ones lose it.",
      fix: "Add up last month's marketing spend, divide it by new paying customers, and track that number every month." },
    { id: 'acq_reminder_channels', layer: 1, title: 'You rely on email alone', ptitle: 'You rely on email alone',
      ask: 'Before your last launch or webinar, how did you remind people?',
      opts: [o('email_only', 'Email only', 'leak'), o('email_plus_text', 'Email plus text or WhatsApp', 'fixed'), o('email_text_ads', 'Email, text and retargeting ads', 'fixed'), o('not_sure', 'Not sure', 'leak')],
      cost: 'One channel is easy to miss. A second one reaches the people your emails don\'t.',
      fix: 'Add one more channel on top of email: a text or WhatsApp message, or a retargeting ad.',
      vary: {
        evergreen: { ask: 'When someone signs up but doesn\'t buy yet, how do you reach them again?' },
        ecom: { ask: 'When someone leaves items in their cart, how do you bring them back?' },
        calls: { ask: 'Before a booked sales call, how do you remind people?' },
        other: { ask: 'Before your last offer or launch, how did you remind people?' } } },
    { id: 'conv_inbox_check', layer: 1, title: "You haven't checked that your emails reach the inbox", ptitle: "You haven't checked your inbox placement recently",
      ask: 'When did you last check your emails land in the inbox, not spam?',
      opts: [o('last_30_days', 'In the last 30 days', 'fixed'), o('this_year', 'Sometime this year', 'partial'), o('never', 'Never', 'leak'), o('not_sure', 'Not sure', 'leak')],
      cost: 'Every email that lands in spam is a lead you paid for who never sees your offer.',
      fix: 'Ask your email provider to check your sender settings (SPF, DKIM and DMARC), then send a test to a Gmail and an Outlook inbox.' },
    { id: 'conv_webinar_showup', layer: 1, title: 'Your webinar show-up is low, or you don\'t know it', ptitle: 'Your webinar show-up is low, or you don\'t know it',
      ask: 'At your last webinar, roughly how many sign-ups showed up live?',
      opts: [o('30_plus', 'About a third or more', 'fixed'), o('under_30', 'Less than a third', 'leak'), o('dont_know', "I'm not sure", 'leak'), o('no_webinars', "I don't run webinars", 'na', true)],
      cost: 'Raising your show-up rate brings in more revenue from the same ad spend.',
      fix: 'Put a short video on your confirmation page, and send reminders by text as well as email.',
      vary: {
        calls: { ask: 'Of your last 20 booked sales calls, how many showed up?', labels: ['Most of them', 'Fewer than I\'d like', "I'm not sure"],
          title: 'Your call show-up is low, or you don\'t know it', ptitle: 'Your call show-up is low, or you don\'t know it',
          cost: 'Every no-show is a lead you paid for who never hears your offer.',
          fix: 'Send a reminder the day before and an hour before, by text as well as email, with what they\'ll get from the call.' },
        evergreen: { skip: true }, ecom: { skip: true }, other: { skip: true } } },
    { id: 'conv_followup_emails', mirror: 'This is where a lot of offers quietly lose money. Many people decide after the offer, not during it.', layer: 1,
      title: 'Not enough follow-up after your offer', ptitle: 'Your follow-up stops a little early',
      ask: "After your last offer, how many follow-up emails went to people who didn't buy?",
      opts: [o('zero', '0', 'leak'), o('one_two', '1 or 2', 'leak'), o('three_four', '3 or 4', 'partial'), o('five_plus', '5 or more', 'fixed')],
      cost: "Many people who will buy are sitting in your “didn't buy yet” list, waiting for a reason.",
      fix: 'Write 5 short emails after the offer, each answering one real objection: price, time, “will it work for me”, trust, and the deadline.',
      vary: {
        ecom: { ask: 'When someone looks or adds to cart but doesn\'t buy, how many follow-up emails do they get?', fix: 'Set up 3 to 5 short emails after a visit or abandoned cart: a reminder, a reason to buy, a review, and one real deadline.' },
        calls: { ask: 'After a call where they didn\'t buy, how many follow-ups do they get?', fix: 'Plan 5 short follow-ups after the call, each answering one real objection: price, time, “will it work for me”, trust, and the start date.' } } },
    { id: 'conv_headline_promise', layer: 1, title: "Your headline sells what's inside, not the result", ptitle: 'Your headline promises a vague result',
      ask: 'What does the headline on your main sales page promise?',
      opts: [o('specific_result', 'A specific result, with a number or a timeframe', 'fixed'), o('vague_result', 'A result, but a vague one', 'partial'), o('whats_inside', "What's inside the product", 'leak'), o('not_sure', 'Not sure', 'leak')],
      cost: 'People buy the result, not the contents. A headline that names what they get does the selling for you.',
      fix: 'Rewrite your headline as the result they get, not the information inside.',
      vary: { ecom: { ask: 'What does the headline on your home page or main product page promise?' } } },
    { id: 'conv_page_speed', layer: 1, title: 'Your sales page may be slow', ptitle: 'Your sales page takes a few seconds to load',
      ask: 'Open your sales page on your phone. How fast does it load?',
      opts: [o('90_plus', 'Almost instantly', 'fixed'), o('50_89', 'It takes a few seconds', 'partial'), o('under_50', 'It feels slow', 'leak'), o('never_checked', "I've never checked", 'leak')],
      cost: 'Every second a page takes to load, more people leave before they see your offer.',
      fix: 'Run your sales page through Google PageSpeed Insights and fix the top issues it flags. Image size is usually first.',
      vary: { ecom: { ask: 'Open your store on your phone. How fast do product pages load?' } } },
    { id: 'conv_price_position', layer: 1, title: 'Your price may show up before the value', ptitle: 'Your price shows up halfway down the page',
      ask: 'On your sales page, where does the price first appear?',
      opts: [o('after_value', "After everything they get, and what it's worth", 'fixed'), o('halfway', 'About halfway down', 'partial'), o('near_top', 'Near the top', 'leak'), o('not_sure', 'Not sure', 'leak'), o('na', "Doesn't apply to how I sell", 'na')],
      cost: 'If the price lands before the value, people judge the number, not the offer.',
      fix: "Show everything they get, and what it's worth, before the price appears.",
      vary: { ecom: { skip: true }, calls: { skip: true } } },
    { id: 'conv_deadline', layer: 1, title: "Your deadlines don't give a real reason to decide", ptitle: 'Your deadline had no real reason behind it',
      ask: 'On your last offer, what happened when the deadline passed?',
      opts: [o('closed_real_reason', 'It closed, for a real reason', 'fixed'), o('closed_no_reason', 'It closed, but with no real reason given', 'partial'), o('extended', 'It was extended or reopened', 'leak'), o('no_deadline', 'There was no deadline', 'leak')],
      cost: "Without a real reason to decide now, “I'll think about it” wins.",
      fix: 'Give every deadline a real reason, like a bonus that ends or a start date, and keep it.',
      vary: {
        ecom: { ask: 'On your last sale or promotion, what happened when it ended?', labels: ['It ended, for a real reason', 'It ended, but with no real reason given', 'It was extended or restarted', 'There was no end date'] },
        calls: { ask: 'When you send a proposal, is there a real reason to decide by a date?', labels: ['Yes, a real date and reason', 'A date, but no real reason', 'Dates usually slip', 'No date at all'] } } },
    { id: 'ov_checkout_addon', layer: 2, title: "There's nothing else to add at checkout", ptitle: "There's nothing else to add at checkout",
      ask: 'On your checkout page, what can someone add with one click?',
      opts: [o('fitting_addon', 'An add-on that fits what they are buying', 'fixed'), o('nothing', 'Nothing', 'leak'), o('not_sure', 'Not sure', 'leak')],
      cost: 'Every buyer who leaves with one item is a second sale you were one click away from.',
      fix: 'Add one small add-on at checkout that makes the main purchase work better or faster.',
      vary: { calls: { ask: 'When someone signs on, what can they add straight away?', labels: ['An add-on that fits what they bought', 'Nothing', 'Not sure'], title: 'There\'s nothing else to add when they sign on', ptitle: 'There\'s nothing else to add when they sign on', fix: 'Offer one small add-on at sign-up that makes the main service work better or faster.' } } },
    { id: 'ov_next_offer', layer: 2, title: 'No upsell or downsell after the first purchase', ptitle: 'You offer an upgrade, but no smaller option',
      ask: "After someone buys, what's the very next thing they're offered?",
      opts: [o('upsell_and_downsell', 'A higher offer, then a smaller one if they say no', 'fixed'), o('upsell_only', 'A higher offer only', 'partial'), o('nothing', 'Nothing', 'leak'), o('not_sure', 'Not sure', 'leak')],
      cost: 'The best moment to sell is right after someone says yes. Without a next offer, that moment passes.',
      fix: 'Add one upgrade right after purchase, and a smaller option for anyone who says no.' },
    { id: 'ov_last_price_raise', layer: 2, title: "You haven't raised your prices in over 2 years", ptitle: "You haven't raised your prices in over 2 years",
      ask: 'When did you last raise the price of your main offer?',
      opts: [o('within_2_years', 'In the last 2 years', 'fixed'), o('over_2_years', 'More than 2 years ago', 'leak'), o('never', 'Never', 'leak'), o('not_sure', 'Not sure', 'leak')],
      cost: "Your costs and your results have grown since then. Your price probably hasn't kept up.",
      fix: 'List what has improved since you last set your price, then raise it for new customers first.' },
    { id: 'ltv_emails_last_week', layer: 3, title: 'You barely email your list', ptitle: 'You email your list only once a week',
      ask: "How many emails did you send last week to people who haven't bought yet?",
      opts: [o('zero', '0', 'leak'), o('one', '1', 'partial'), o('two_three', '2 or 3', 'fixed'), o('four_plus', '4 or more', 'fixed')],
      cost: 'Your list is the cheapest audience you own. If you don\'t email it, it earns nothing.',
      fix: 'Email your list 2 or 3 times a week: mostly useful, sometimes an offer.' },
    { id: 'ltv_repeat_buyers', mirror: "You've already paid to win these customers. Selling to them again costs far less than finding new ones.", layer: 3,
      title: 'Few customers buy a second time, or you don\'t know', ptitle: 'Only some customers buy a second time',
      ask: "Of last year's customers, how many have bought from you a second time?",
      opts: [o('most', 'Most of them', 'fixed'), o('some', 'Some', 'partial'), o('hardly_any', 'Hardly any', 'leak'), o('dont_know', "I don't know", 'leak')],
      cost: 'You paid to win every customer once. If they never buy again, you pay that cost on every sale.',
      fix: 'Decide what your customers should buy next, and offer it to them soon after their first purchase.' },
    { id: 'meas_best_customers_source', layer: 4, title: "You can't see which campaign brings your best customers", ptitle: 'Finding your best campaign takes digging',
      ask: 'Which campaign brought in your 5 best customers last month?',
      opts: [o('can_name_it', 'I can name it', 'fixed'), o('could_find_out', 'I could find out', 'partial'), o('no_way_to_tell', 'No way to tell', 'leak')],
      cost: 'Without it, you put more money behind what looks good instead of what actually pays.',
      fix: 'Tag every campaign link with UTM codes, then check where your last 20 customers came from.' },
    { id: 'acq_channels', layer: 0, title: "You don't know where new customers come from", ptitle: 'One channel brings in almost all your customers',
      ask: 'How many channels bring in new customers each month?',
      opts: [o('one', 'One channel does almost everything', 'partial'), o('two', 'Two', 'fixed'), o('three_plus', 'Three or more', 'fixed'), o('not_sure', 'Not sure', 'leak'), o('na', 'Not asked', 'na', true)],
      cost: 'If that one channel gets more expensive or stops working, new customers stop with it.',
      fix: 'Test one more channel this quarter, with a small budget and a clear cost-per-customer target.' },
    { id: 'meas_weekly_numbers', layer: 4, title: "You don't look at your key numbers regularly", ptitle: 'You check your key numbers monthly, not weekly',
      ask: 'How often do you look at your key numbers: leads, sales, and what a customer costs?',
      opts: [o('weekly', 'Every week', 'fixed'), o('monthly', 'Every month', 'partial'), o('rarely', 'Only when something feels off', 'leak'), o('not_sure', "I'm not sure what they'd be", 'leak'), o('na', 'Not asked', 'na', true)],
      cost: 'By the time a monthly number looks wrong, the money has already gone.',
      fix: 'Pick 3 numbers (leads, sales, cost per customer) and look at them every Monday.' }
  ];
  /* The order people see the questions in, grouped by layer. */
  var DISPLAY = [0, 15, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16];
  var LEGACY_LEN = 15;
  /* How they mostly sell. Changes the wording of some questions and skips ones that don't fit. */
  var MODELS = [
    { id: 'webinar', label: 'Webinars or launches' },
    { id: 'evergreen', label: 'An evergreen funnel or sales video' },
    { id: 'ecom', label: 'An online store' },
    { id: 'calls', label: 'Sales calls or proposals' },
    { id: 'other', label: 'Something else' }
  ];
  var MODEL = 'webinar';
  function setModel(id) { for (var i = 0; i < MODELS.length; i++) if (MODELS[i].id === id) { MODEL = id; return; } MODEL = 'webinar'; }
  function model() { return MODEL; }
  /* The question as this person sees it (their way of selling applied). */
  function qv(i) {
    var b = Q[i], v = (b.vary && b.vary[MODEL]) || {}, out = {};
    for (var k in b) if (k !== 'vary') out[k] = b[k];
    ['ask', 'help', 'title', 'ptitle', 'cost', 'fix'].forEach(function (k) { if (v[k] != null) out[k] = v[k]; });
    out.skip = !!v.skip;
    out.opts = b.opts.map(function (op, j) { var c = { id: op.id, label: op.label, score: op.score, hidden: !!op.hidden }; if (v.labels && v.labels[j] != null) c.label = v.labels[j]; return c; });
    return out;
  }
  function naIndex(i) { for (var j = 0; j < Q[i].opts.length; j++) if (Q[i].opts[j].score === 'na') return j; return -1; }
  function skipped(i) { return qv(i).skip; }

  /* Section screens shown after each layer is finished. after = index of the last question in that layer (0-based).
     Only real results already published on the site. Each proof item is used once per run (see bandProof). */
  /* Results FOUND in Marisha's audits (not results achieved). Approved by Marisha to name publicly, 13 Dec 2026.
     Always shown with "found in my audit". line = exact approved wording. */
  var AUDITS = [
    { id: 'augment', company: 'Augment Business School', layer: 3, big: 'Up to $2.2M', line: 'The fix: a second product for the buyers they already had. Worth up to $2.2M in year one.' },
    { id: 'prep_expert', company: 'Prep Expert, Dr. Shaan Patel', layer: 2, big: '$2.35M a year', line: 'The fix: a new pitch and a sibling pack so families buy together. Worth $2.35M a year on the same ad spend.' },
    { id: 'woo', company: 'Well-Oiled Operations', layer: 1, big: '$8.26M a year', line: 'The fix: a show-up system that gets more registrants into the webinar. Part of an $8.26M a year opportunity.' }
  ];
  function auditFor(layer) { for (var i = 0; i < AUDITS.length; i++) if (AUDITS[i].layer === layer) return AUDITS[i]; return null; }
  function auditProof(a) { return { big: a.big, line: a.line, audit: true, company: a.company }; }
  /* Small text cards used on the landing page and the report. */
  function auditCardsHtml() {
    var e = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    return '<p class="tlabel">What my audits found</p><p class="tnote">Money found in the audit, not results achieved yet.</p><div class="acards">' + AUDITS.map(function (a) {
      return '<div class="acard" data-audit="' + a.id + '"><span class="atag">Found in my audit</span><b>' + e(a.company) + '</b><p>' + e(a.line) + '</p></div>';
    }).join('') + '</div>';
  }
  /* Real client quotes as published on the homepage and /apply (exact words). fix = the client's own words about what they changed. */
  var PASCAL = { big: '1.2% \u2192 2.8%', line: 'conversion. \u201cRebuilt our funnel in weeks. Same traffic, different results.\u201d', who: 'Alex Pascal, CEO, Coaching.com', img: '/img/clients/alex_pascal.jpg' };
  var TALREJA = { big: '+$1.8M in year one', line: '\u201cResults from session one.\u201d', who: 'Rajiv Talreja, Founder, Quantum Leap', img: '/img/clients/rajiv_talreja.jpg' };
  /* after = Q index of the last question shown in that layer (see DISPLAY). Each audit and each client appears once per run. */
  var SECTIONS = [
    { after: 15, layer: 0, proof: 'other_band_proof' },
    { after: 8, layer: 1, authority: true, items: [PASCAL], audit: 'woo' },
    { after: 11, layer: 2, items: [
      { big: '1.7% \u2192 12.5%', line: 'my own Black Friday Lifetime offer page, after a real 1,500-spot cap and a live claim tracker', who: 'Marisha Lakhiani', img: '/img/close-480.jpg' } ], audit: 'prep_expert' },
    { after: 13, layer: 3, items: [TALREJA], audit: 'augment' }
  ];
  var CROFT = { big: '+$2.4M in 90 days', line: '\u201cFound 3 leaks we didn\u2019t know existed. Fixed them in weeks.\u201d', who: 'Ben Croft, Founder, WBECS Group', img: '/img/clients/ben_croft.jpg' };
  var GOTZLER = { big: '60% lower', line: 'cost per customer. \u201cAutomated our launch process.\u201d', who: 'Max Gotzler, Founder, Flowgrade', img: '/img/clients/max_gotzler.jpg' };
  /* Report proof: one client result + one audit finding matched to the weakest layer (different from the landing wall). */
  var LAYER_PROOF = [GOTZLER, PASCAL, CROFT, TALREJA, CROFT];
  /* Proof matched to the revenue band picked on the landing page; the other one is shown after Acquisition. */
  function bandProof(band) { return band === 'under_1m' ? { first: GOTZLER, second: CROFT } : { first: CROFT, second: GOTZLER }; }

  var BANDS = [
    { id: 'under_1m', label: 'Under $1M', mid: 500000 },
    { id: '1m_3m', label: '$1M to $3M', mid: 2000000 },
    { id: '3m_10m', label: '$3M to $10M', mid: 6500000 },
    { id: '10m_plus', label: '$10M+', mid: 10000000, floor: true }
  ];
  /* "Biggest challenge" question. ids and layer mapping unchanged from v2.0 (data compatibility); say = how the payoff quotes it back. */
  var BELIEFS = [
    { id: 'acquisition', label: 'Getting enough customers', say: 'getting enough customers', layer: 0 },
    { id: 'conversion', label: 'Turning interest into sales', say: 'turning interest into sales', layer: 1 },
    { id: 'order_value', label: 'Customers don\u2019t spend enough', say: 'customers not spending enough', layer: 2 },
    { id: 'lifetime_value', label: 'Customers don\u2019t come back', say: 'customers not coming back', layer: 3 },
    { id: 'measurement', label: 'I\u2019m not sure where the money goes', say: 'not knowing where the money goes', layer: 4 },
    { id: 'not_sure', label: 'Not sure', layer: -1 }
  ];
  /* "What are you aiming for this year?" Ladders relative to the revenue band picked on the landing page.
     aim = how the report phrases it ("aiming for ..."). hold = profit-focused line instead. */
  var TARGETS = {
    under_1m: [ { id: 'to_1m', label: '$1M', aim: '$1M' }, { id: '1m_3m', label: '$1M to $3M', aim: '$1M to $3M' }, { id: '3m_plus', label: '$3M+', aim: '$3M+' }, { id: 'hold', label: 'Holding steady, more profit', hold: true } ],
    '1m_3m': [ { id: '3m_5m', label: '$3M to $5M', aim: '$3M to $5M' }, { id: '5m_10m', label: '$5M to $10M', aim: '$5M to $10M' }, { id: '10m_plus', label: '$10M+', aim: '$10M+' }, { id: 'hold', label: 'Holding steady, more profit', hold: true } ],
    '3m_10m': [ { id: 'to_10m', label: 'Up to $10M', aim: 'up to $10M' }, { id: '10m_20m', label: '$10M to $20M', aim: '$10M to $20M' }, { id: '20m_plus', label: '$20M+', aim: '$20M+' }, { id: 'hold', label: 'Holding steady, more profit', hold: true } ],
    '10m_plus': [ { id: 'to_20m', label: 'Up to $20M', aim: 'up to $20M' }, { id: '20m_50m', label: '$20M to $50M', aim: '$20M to $50M' }, { id: '50m_plus', label: '$50M+', aim: '$50M+' }, { id: 'hold', label: 'Holding steady, more profit', hold: true } ]
  };
  function targetsFor(bandId) { return TARGETS[bandId] || []; }
  /* One true line for the report's "What we found", from their band and target. */
  function targetLine(bandId, t) {
    var b = band(bandId); if (!b || !t) return '';
    if (t.hold) return 'You\u2019re aiming to hold steady and make more profit this year. Fixing leaks is the fastest way to do that: more profit from the customers and traffic you already have.';
    return (bandId === 'under_1m' ? 'You\u2019re under $1M' : 'You\u2019re at ' + b.label) + ' and aiming for ' + t.aim + ' this year. Fixing leaks is the fastest way to close that gap without buying more traffic.';
  }
  var QUALS = [
    { id: 'goal_12m', ask: 'What do you want most in the next 12 months?', opts: [
      { id: 'more_revenue_same_traffic', label: 'More revenue from the same traffic' },
      { id: 'higher_margins', label: 'Higher profit margins' },
      { id: 'repeat_customers', label: 'Customers who buy again' },
      { id: 'less_dependence', label: 'Less dependence on me' } ] },
    { id: 'preferred_fix', ask: 'How would you want to fix your leaks?', opts: [
      { id: 'diy_checklist', label: 'On my own with a checklist' },
      { id: 'guided', label: 'With guidance while my team does it' },
      { id: 'done_with_me', label: 'Done with me by an expert' } ] },
    { id: 'urgency', ask: 'How soon do you want this fixed?', opts: [
      { id: 'this_month', label: 'This month' },
      { id: 'this_quarter', label: 'This quarter' },
      { id: 'this_year', label: 'This year' },
      { id: 'exploring', label: 'Just exploring' } ] }
  ];
  var COMMIT = [ { id: 'yes', label: 'Yes' }, { id: 'maybe', label: 'Maybe' }, { id: 'no', label: 'No' } ];

  var POINTS = { fixed: 1, partial: 0.5, leak: 0, na: 0 };
  function isLeakScore(sc) { return sc === 'partial' || sc === 'leak'; }

  /* answers = string of option indexes, one digit per question in Q order (e.g. "021..."). Links made before Dec 2026 have 15 digits:
     the two questions added later are filled in as "not asked". */
  function normalize(answers) {
    if (typeof answers !== 'string') return '';
    if (answers.length === LEGACY_LEN) { for (var i = LEGACY_LEN; i < Q.length; i++) answers += String(naIndex(i)); }
    return answers;
  }
  function valid(answers) {
    answers = normalize(answers);
    if (answers.length !== Q.length) return false;
    for (var i = 0; i < Q.length; i++) {
      var d = answers.charCodeAt(i) - 48;
      if (!(d >= 0 && d < Q[i].opts.length)) return false;
    }
    return true;
  }
  function option(i, answers) { return qv(i).opts[normalize(answers).charCodeAt(i) - 48]; }
  /* Title for an open leak: the softer "partly there" title when the answer was partial. */
  function titleFor(i, answers) { var v = qv(i), op = option(i, answers); return op && op.score === 'partial' ? v.ptitle : v.title; }

  /* Weakest layer = lowest share of points (fixed 1, partial 0.5, leak 0). Not applicable answers are left out of the layer total.
     Ties go to the earlier layer in funnel order (Acquisition first). No open leaks = no weakest layer. */
  function score(answers) {
    var per = LAYERS.map(function () { return { total: 0, points: 0, leaks: [] }; });
    var leaks = 0;
    for (var i = 0; i < Q.length; i++) {
      var sc = option(i, answers).score, L = per[Q[i].layer];
      if (sc === 'na') continue;
      L.total++; L.points += POINTS[sc];
      if (isLeakScore(sc)) { leaks++; L.leaks.push(i); }
    }
    per.forEach(function (p) { p.share = p.total ? p.points / p.total : 1; });
    var weakest = -1, best = 2;
    if (leaks > 0) {
      for (var k = 0; k < per.length; k++) {
        if (per[k].share < best) { best = per[k].share; weakest = k; }
      }
    }
    return { leaks: leaks, per: per, weakest: weakest };
  }

  /* 10% of yearly revenue from customers per month x average order x 12, rounded. */
  function tenPercent(customers, aov) {
    var annual = customers * aov * 12, x = annual * 0.1, step;
    if (x < 10000) step = 100; else if (x < 1000000) step = 1000; else step = 10000;
    return { annual: annual, value: Math.round(x / step) * step };
  }

  /* Leak Score out of 100: fixed 1, partial 0.5, leak 0; not applicable answers left out. */
  function score100(s) {
    var p = 0, t = 0;
    s.per.forEach(function (x) { p += x.points; t += x.total; });
    return t ? Math.round(100 * p / t) : 100;
  }
  function scoreBand(n) {
    if (n >= 90) return 'Very tight';
    if (n >= 70) return 'Tight, a few leaks';
    if (n >= 40) return 'Good base, real leaks to fix';
    return 'Lots of room to grow';
  }
  function band(id) { for (var i = 0; i < BANDS.length; i++) if (BANDS[i].id === id) return BANDS[i]; return null; }
  /* 10% of the midpoint of the revenue band they picked, rounded. */
  function bandTen(id) { var b = band(id); if (!b) return null; return { mid: b.mid, value: Math.round(b.mid * 0.1 / 1000) * 1000 }; }
  /* Qualified = $1M+ AND wants help (guided / done with me) AND ready (fix this month or quarter, OR said yes to fixing a $100K leak in 90 days). */
  function qualified(bandId, fix, urgency, commit) {
    return bandId !== 'under_1m' && !!band(bandId) && (fix === 'guided' || fix === 'done_with_me') && (urgency === 'this_month' || urgency === 'this_quarter' || commit === 'yes');
  }
  /* Conservative estimate that moves with their answers: 10% of revenue (their exact figure if they gave one, else the band midpoint),
     scaled by how much of their weakest layer is still open. Weakest layer fully open = the full 10%; half open = 5%. Rounded. */
  function estimate(bandId, s, exact) {
    var b = band(bandId); if (!b || !s || s.weakest < 0) return null;
    var open = 1 - s.per[s.weakest].share; if (open <= 0) return null;
    var rev = exact && exact >= 10000 ? exact : b.mid;
    var x = rev * 0.1 * open, step = x < 100000 ? 1000 : 10000;
    var value = Math.max(step, Math.round(x / step) * step);
    return { mid: rev, exact: rev !== b.mid || !!exact, floor: !exact && !!b.floor, open: open, openPct: Math.round(open * 100), value: value, monthly: Math.round(value / 12 / 100) * 100 };
  }
  /* Exact revenue typed by the visitor ("1.2m", "850k", "2,400,000"). Returns whole dollars or 0. */
  function parseRevenue(t) {
    t = String(t || '').toLowerCase().replace(/[$,\s]/g, ''); var m = /^(\d+(?:\.\d+)?)(k|m|mm|million)?$/.exec(t); if (!m) return 0;
    var n = parseFloat(m[1]) * (m[2] === 'k' ? 1e3 : m[2] ? 1e6 : 1);
    return n >= 10000 && n <= 5e9 ? Math.round(n) : 0;
  }
  /* Rounded to 2 significant figures for the report link (never the exact number). */
  function roundRevenue(n) { if (!n) return 0; var p = Math.pow(10, Math.max(0, String(Math.round(n)).length - 2)); return Math.round(n / p) * p; }
  /* Open leaks ordered for the report: weakest layer first (then the next weakest), full leaks before partial ones, then question order. */
  function rankedLeaks(answers, s) {
    var order = s.per.map(function (p, k) { return k; }).sort(function (a, b) { return (s.per[a].share - s.per[b].share) || (a - b); });
    var out = [];
    order.forEach(function (k) {
      var ls = s.per[k].leaks.slice().sort(function (a, b) {
        var sa = option(a, answers).score === 'leak' ? 0 : 1, sb = option(b, answers).score === 'leak' ? 0 : 1;
        return (sa - sb) || (a - b);
      });
      out = out.concat(ls);
    });
    return out;
  }

  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }

  window.LEAKS = { VARIANT: VARIANT, LAYERS: LAYERS, LAYER_IDS: LAYER_IDS, Q: Q, DISPLAY: DISPLAY, MODELS: MODELS, setModel: setModel, model: model, qv: qv, skipped: skipped, naIndex: naIndex,
    normalize: normalize, titleFor: titleFor, parseRevenue: parseRevenue, roundRevenue: roundRevenue, LAYER_PROOF: LAYER_PROOF, SECTIONS: SECTIONS, bandProof: bandProof, BANDS: BANDS, BELIEFS: BELIEFS, TARGETS: TARGETS, AUDITS: AUDITS, auditFor: auditFor, auditProof: auditProof, auditCardsHtml: auditCardsHtml, targetsFor: targetsFor, targetLine: targetLine, QUALS: QUALS, COMMIT: COMMIT,
    isLeakScore: isLeakScore, valid: valid, option: option, score: score, score100: score100, scoreBand: scoreBand, band: band, bandTen: bandTen,
    qualified: qualified, estimate: estimate, rankedLeaks: rankedLeaks, tenPercent: tenPercent, money: money };
})();
