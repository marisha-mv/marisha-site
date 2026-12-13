/* Leak Scorecard data (variant leaks_v1), shared by /leaks/ and /leaks/report/.
   Every question and option has a stable id. Option score: "fixed" (1), "partial" (0.5), "leak" (0), "na" (not applicable, counts as fixed).
   An open leak = any answer scored "partial" or "leak". */
(function () {
  var VARIANT = 'leaks_v1';
  var LAYERS = ['Acquisition', 'Conversion', 'Order value', 'Lifetime value', 'Measurement'];
  var LAYER_IDS = ['acquisition', 'conversion', 'order_value', 'lifetime_value', 'measurement'];

  function o(id, label, score) { return { id: id, label: label, score: score }; }

  var Q = [
    { id: 'acq_customer_cost', layer: 0, title: "You don't know what one paying customer really costs you",
      ask: 'What did your last paying customer cost you to get?',
      help: 'Total marketing spend divided by new paying customers. Not cost per click, not cost per lead.',
      opts: [o('to_the_dollar', 'I know it to the dollar', 'fixed'), o('rough_idea', 'I have a rough idea', 'partial'), o('no_idea', 'No idea', 'leak')],
      cost: "Without it, you can't tell which ads make money and which ones lose it.",
      fix: "Add up last month's marketing spend, divide it by new paying customers, and track that number every month." },
    { id: 'acq_reminder_channels', layer: 0, title: 'You rely on email alone',
      ask: 'Before your last launch or webinar, how did you remind people?',
      opts: [o('email_only', 'Email only', 'leak'), o('email_plus_text', 'Email plus text or WhatsApp', 'fixed'), o('email_text_ads', 'Email, text and retargeting ads', 'fixed'), o('not_sure', 'Not sure', 'leak')],
      cost: 'Funnels that reach people in more than one place see 30–50% better engagement and show-up.',
      fix: 'Add one more channel: a text or WhatsApp reminder before your webinar starts or your offer closes.' },
    { id: 'conv_inbox_check', layer: 1, title: 'Your emails are landing in spam',
      ask: 'When did you last check that your emails land in the inbox, not spam or Promotions?',
      opts: [o('last_30_days', 'In the last 30 days', 'fixed'), o('this_year', 'Sometime this year', 'partial'), o('never', 'Never', 'leak'), o('not_sure', 'Not sure', 'leak')],
      cost: 'Every email in spam is a lead you paid for who never sees your offer.',
      fix: 'Ask your email provider to check your sender settings (SPF, DKIM and DMARC), then send a test to a Gmail and an Outlook inbox.' },
    { id: 'conv_webinar_showup', layer: 1, title: 'Fewer than 30% of sign-ups show up to your webinar',
      ask: 'At your last webinar, what share of sign-ups showed up live?',
      opts: [o('30_plus', '30% or more', 'fixed'), o('under_30', 'Under 30%', 'leak'), o('dont_know', "I don't know the number", 'leak'), o('no_webinars', "I don't run webinars", 'na')],
      cost: 'Doubling your show-up rate doubles the revenue from the same ad spend.',
      fix: 'Put a short video on your confirmation page, and send reminders by text as well as email.' },
    { id: 'conv_followup_emails', layer: 1, title: 'No follow-up after the webinar',
      ask: "After your last webinar or offer, how many follow-up emails went to people who didn't buy?",
      opts: [o('zero', '0', 'leak'), o('one_two', '1 or 2', 'leak'), o('three_four', '3 or 4', 'partial'), o('five_plus', '5 or more', 'fixed')],
      cost: "$100K+ per webinar sitting in your “didn't buy yet” list.",
      fix: 'Write 5 short emails after the offer, each answering one real objection: price, time, “will it work for me”, trust, and the deadline.' },
    { id: 'conv_headline_promise', layer: 1, title: "You sell what's inside, not who they'll become",
      ask: 'Read the headline on your main sales page. What does it promise?',
      opts: [o('specific_result', 'A specific result, with a number or a timeframe', 'fixed'), o('vague_result', 'A result, but a vague one', 'partial'), o('whats_inside', "What's inside the product", 'leak'), o('not_sure', 'Not sure', 'leak')],
      cost: '“A better course on Facebook ads” converts at 3%. “The 7-Figure Ad Account Blueprint” converts at 12%.',
      fix: 'Rewrite your headline as the result they get, not the information inside.' },
    { id: 'conv_page_speed', layer: 1, title: 'Your pages are slow',
      ask: "What's your sales page's mobile score on Google PageSpeed Insights?",
      help: 'It takes 30 seconds to check at pagespeed.web.dev.',
      opts: [o('90_plus', '90 or above', 'fixed'), o('50_89', '50 to 89', 'partial'), o('under_50', 'Under 50', 'leak'), o('never_checked', 'Never checked', 'leak')],
      cost: 'Every extra second of loading cuts sales by about 7%.',
      fix: 'Run your sales page through Google PageSpeed Insights and fix the top issues it flags. Image size is usually first.' },
    { id: 'conv_price_position', layer: 1, title: 'You show the price too early',
      ask: 'On your sales page, where does the price first appear?',
      opts: [o('after_value', "After everything they get, and what it's worth", 'fixed'), o('halfway', 'About halfway down', 'partial'), o('near_top', 'Near the top', 'leak'), o('not_sure', 'Not sure', 'leak')],
      cost: '$90K versus $360K in revenue per 1,000 attendees.',
      fix: "Show everything they get, and what it's worth, before the price appears." },
    { id: 'conv_deadline', layer: 1, title: 'Deadlines nobody believes',
      ask: 'On your last offer, what happened when the deadline passed?',
      opts: [o('closed_real_reason', 'It closed, for a real reason', 'fixed'), o('closed_no_reason', 'It closed, but with no real reason given', 'partial'), o('extended', 'It was extended or reopened', 'leak'), o('no_deadline', 'There was no deadline', 'leak')],
      cost: "Weak urgency loses about half your sales to “I'll think about it.”",
      fix: 'Give every deadline a real reason, like a bonus that ends or a start date, and keep it.' },
    { id: 'ov_checkout_addon', layer: 2, title: 'Nothing else to buy at checkout',
      ask: 'On your checkout page, what can someone add with one click?',
      opts: [o('fitting_addon', 'An add-on that fits what they are buying', 'fixed'), o('nothing', 'Nothing', 'leak'), o('not_sure', 'Not sure', 'leak')],
      cost: "You're leaving 60–70% of what each customer could be worth on the table.",
      fix: 'Add one small add-on at checkout that makes the main purchase work better or faster.' },
    { id: 'ov_next_offer', layer: 2, title: 'No upsell or downsell after the first purchase',
      ask: "After someone buys, what's the very next thing they're offered?",
      opts: [o('upsell_and_downsell', 'A higher offer, then a smaller one if they say no', 'fixed'), o('upsell_only', 'A higher offer only', 'partial'), o('nothing', 'Nothing', 'leak'), o('not_sure', 'Not sure', 'leak')],
      cost: 'The best moment to sell is right after someone says yes. Without a next offer, that moment passes.',
      fix: 'Add one upgrade right after purchase, and a smaller option for anyone who says no.' },
    { id: 'ov_last_price_raise', layer: 2, title: "You haven't raised your prices in 2 years",
      ask: 'When did you last raise the price of your main offer?',
      opts: [o('within_2_years', 'In the last 2 years', 'fixed'), o('over_2_years', 'More than 2 years ago', 'leak'), o('never', 'Never', 'leak'), o('not_sure', 'Not sure', 'leak')],
      cost: "Your costs and your results have grown since then. Your price probably hasn't kept up.",
      fix: 'List what has improved since you last set your price, then raise it for new customers first.' },
    { id: 'ltv_emails_last_week', layer: 3, title: 'You barely use your email list',
      ask: "How many emails did you send last week to people who haven't bought yet?",
      opts: [o('zero', '0', 'leak'), o('one', '1', 'partial'), o('two_three', '2 or 3', 'fixed'), o('four_plus', '4 or more', 'fixed')],
      cost: 'A well-used email list adds 20–40% to total revenue.',
      fix: 'Email your list every week: mostly useful, sometimes an offer.' },
    { id: 'ltv_repeat_buyers', layer: 3, title: 'Most customers never buy a second time',
      ask: "Of last year's customers, how many have bought from you a second time?",
      opts: [o('most', 'Most of them', 'fixed'), o('some', 'Some', 'partial'), o('hardly_any', 'Hardly any', 'leak'), o('dont_know', "I don't know", 'leak')],
      cost: 'You paid to win every customer once. If they never buy again, you pay that cost on every sale.',
      fix: 'Decide what your customers should buy next, and offer it to them soon after their first purchase.' },
    { id: 'meas_best_customers_source', layer: 4, title: "You can't see which campaign brings your best customers",
      ask: 'Which campaign brought in your 5 best customers last month?',
      opts: [o('can_name_it', 'I can name it', 'fixed'), o('could_find_out', 'I could find out', 'partial'), o('no_way_to_tell', 'No way to tell', 'leak')],
      cost: 'Without it, you put more money behind what looks good instead of what actually pays.',
      fix: 'Tag every campaign link with UTM codes, then check where your last 20 customers came from.' }
  ];

  /* Proof screens shown between questions. after = index of the question just answered (0-based).
     Only real results already published on the site. */
  var PROOF = [
    { after: 1, layer: 0, items: [
      { big: '60% lower', line: 'cost per customer', who: 'Max Gotzler, Founder, Flowgrade', img: '/img/clients/max_gotzler.jpg' } ] },
    { after: 5, layer: 1, items: [
      { big: '26% → 47%', line: 'webinar show-up, from one 90-second video on the confirmation page' },
      { big: '$127K a month', line: 'recovered by a 48-hour replay sequence' } ] },
    { after: 8, layer: 1, items: [
      { big: '1.7% → 12.5%', line: 'my own Black Friday Lifetime page, after a real 1,500-spot cap and a live claim tracker', who: 'Marisha Lakhiani', img: '/img/close-480.jpg' },
      { big: '1.2% → 2.8%', line: 'conversion', who: 'Alex Pascal, CEO, Coaching.com', img: '/img/clients/alex_pascal.jpg' } ] },
    { after: 11, layer: 2, items: [
      { big: '+$2.4M in 90 days', line: '“Found 3 leaks we didn’t know existed.”', who: 'Ben Croft, Founder, WBECS Group', img: '/img/clients/ben_croft.jpg' } ] },
    { after: 13, layer: 3, items: [
      { big: '$147K, 31 sales', line: 'from one breakup email to 40,000 cold sign-ups' },
      { big: '+$1.8M in year one', line: '', who: 'Rajiv Talreja, Founder, Quantum Leap', img: '/img/clients/rajiv_talreja.jpg' } ] }
  ];

  var POINTS = { fixed: 1, partial: 0.5, leak: 0, na: 1 };
  function isLeakScore(sc) { return sc === 'partial' || sc === 'leak'; }

  /* answers = string of option indexes, one digit per question (e.g. "021..."). */
  function valid(answers) {
    if (typeof answers !== 'string' || answers.length !== Q.length) return false;
    for (var i = 0; i < Q.length; i++) {
      var d = answers.charCodeAt(i) - 48;
      if (!(d >= 0 && d < Q[i].opts.length)) return false;
    }
    return true;
  }
  function option(i, answers) { return Q[i].opts[answers.charCodeAt(i) - 48]; }

  /* Weakest layer = lowest share of points (fixed 1, partial 0.5, leak 0, not applicable 1).
     Ties go to the earlier layer in funnel order (Acquisition first). No open leaks = no weakest layer. */
  function score(answers) {
    var per = LAYERS.map(function () { return { total: 0, points: 0, leaks: [] }; });
    var leaks = 0;
    for (var i = 0; i < Q.length; i++) {
      var sc = option(i, answers).score, L = per[Q[i].layer];
      L.total++; L.points += POINTS[sc];
      if (isLeakScore(sc)) { leaks++; L.leaks.push(i); }
    }
    per.forEach(function (p) { p.share = p.points / p.total; });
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

  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }

  window.LEAKS = { VARIANT: VARIANT, LAYERS: LAYERS, LAYER_IDS: LAYER_IDS, Q: Q, PROOF: PROOF, isLeakScore: isLeakScore,
    valid: valid, option: option, score: score, tenPercent: tenPercent, money: money };
})();
