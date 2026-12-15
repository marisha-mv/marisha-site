/* The AI Profit Score: questions, scoring and the AI Leverage Matrix (variant ai_v3).
   Pure data + functions so the quiz page, the report page and the QA harness share one source of truth.
   Method notes (what each number means) are shown on the report under "How we worked this out". */
window.AIS = (function () {
  var VARIANT = 'ai_v3';
  /* Content Engine on sale? Flip to true once the $97 Payment Link is on /content-engine/. It switches the report's
     "Build it yourself" box (content plans) and the report email from the build-kit list to the Content Engine page. */
  var CE_LIVE = false;
  function ceUrl(bandName, src) {
    return 'https://marishalakhiani.com/content-engine/?utm_source=ai_score&utm_medium=report&utm_campaign=' +
      encodeURIComponent(String(bandName || '').toLowerCase().replace(/[^a-z0-9]+/g, '-')) + (src ? '&utm_content=' + encodeURIComponent(src) : '');
  }
  function sellsCE(id) { return CE_LIVE && id === 'a1'; }

  /* Revenue bands. mid = conservative midpoint used only for the possible extra sales figure. */
  var BANDS = [
    { id: 'r1', label: 'Under $100K', mid: 60000, cost: 35 },
    { id: 'r2', label: '$100K to $250K', mid: 175000, cost: 45 },
    { id: 'r3', label: '$250K to $500K', mid: 375000, cost: 55 },
    { id: 'r35', label: '$500K to $1M', mid: 750000, cost: 65 },
    { id: 'r4', label: '$1M to $5M', mid: 2500000, cost: 75 },
    { id: 'r5', label: '$5M+', mid: 10000000, cost: 90 }
  ];
  var CONSUMER = 'none';

  /* The 7 areas of a business. auto = share of the hours AI can realistically carry (conservative defaults). */
  var AREAS = [
    { id: 'a1', name: 'Content & marketing', short: 'Content', hint: 'posts, emails, ads, creative', auto: 0.40, lift: [0.01, 0.03] },
    { id: 'a2', name: 'Sales & follow-up', short: 'Sales', hint: 'leads, DMs, calls, proposals, quotes', auto: 0.35, lift: [0.02, 0.05] },
    { id: 'a3', name: 'Customer support & community', short: 'Support', hint: 'questions, tickets, members, returns', auto: 0.45, lift: [0.01, 0.03] },
    { id: 'a4', name: 'Delivery & client work', short: 'Delivery', hint: 'coaching, fulfilment, onboarding, orders, shipping', auto: 0.20, lift: [0.01, 0.03] },
    { id: 'a5', name: 'Ops, admin & reporting', short: 'Ops & admin', hint: 'CRM updates, data, inventory, meetings, dashboards', auto: 0.55, lift: [0, 0] },
    { id: 'a6', name: 'Finance, hiring & HR', short: 'Finance & HR', hint: 'invoices, payroll, hiring', auto: 0.35, lift: [0, 0] },
    { id: 'a7', name: 'Product & building', short: 'Product', hint: 'courses, apps, offers', auto: 0.15, lift: [0, 0] }
  ];

  /* Hours a week per area (whole team incl. you). mid = midpoint used in the maths. */
  var HOURS = [
    { id: 'h0', label: '0', mid: 0 }, { id: 'h1', label: '1 to 3', mid: 2 }, { id: 'h2', label: '4 to 8', mid: 6 },
    { id: 'h3', label: '9 to 15', mid: 12 }, { id: 'h4', label: '16 to 25', mid: 20 }, { id: 'h5', label: '26 to 40', mid: 33 }, { id: 'h6', label: '40+', mid: 45 }
  ];

  /* Repetitive hours a week across the whole team (one easy tap). mid = midpoint used in the maths; Not sure = 15. */
  var REP = [
    { id: 'rp1', label: 'Under 10', mid: 5 }, { id: 'rp2', label: '10 to 25', mid: 17 }, { id: 'rp3', label: '25 to 50', mid: 37 },
    { id: 'rp4', label: '50+', mid: 60 }, { id: 'rpns', label: 'Not sure', mid: 15 }
  ];
  /* What an hour of team time costs (asked, never silently assumed). 'typical' = the default for their revenue band. */
  var COST = [
    { id: 'c1', label: '$25 to $50', mid: 35 }, { id: 'c2', label: '$50 to $100', mid: 75 },
    { id: 'c3', label: '$100 to $200', mid: 150 }, { id: 'c4', label: '$200+', mid: 250 },
    { id: 'cns', label: 'Not sure, use a typical figure for my size', mid: 0 }
  ];
  /* How the repetitive hours are split across the areas they picked, in the order they picked them. */
  var SPLIT = { 1: [1], 2: [0.6, 0.4], 3: [0.5, 0.3, 0.2] };
  /* Share of repetitive work AI can realistically carry. Kept at half, on purpose conservative. */
  var AI_SHARE = 0.5;

  var LEAKS = [
    { id: 'cold', label: 'Leads go cold, follow-up is slow', area: ['a2'] },
    { id: 'content', label: 'Not enough content to feed my channels', area: ['a1'] },
    { id: 'conv', label: 'Low conversion on calls or pages', area: ['a2', 'a1'] },
    { id: 'churn', label: 'Customers churn or ask for refunds', area: ['a3', 'a4'] },
    { id: 'cap', label: "We can't take more clients without hiring", area: ['a4'] },
    { id: 'me', label: 'Everything waits on me', area: ['founder'] },
    { id: 'blind', label: "I can't see clearly what's working", area: ['a5'] }
  ];

  /* Business questions, in order, grouped into 6 sections. type: one | many | hours | text */
  var SECTIONS = ['About your business', 'Your AI today', 'Where your hours go', 'Where your money comes from', 'How ready you are'];
  var Q = [
    { id: 'role', sec: 0, type: 'one', ask: 'Is it your business?', opts: [
      { id: 'owner', label: 'Yes, I own or run it' }, { id: 'employee', label: 'I work in a business (not the owner)' }] },
    { id: 'target', sec: 0, type: 'one', ask: 'Where do you want revenue to be in 12 months?', opts: [
      { id: 'same', label: 'The same, with less work' }, { id: 'p25', label: 'Up about 25%' }, { id: 'x2', label: 'Double' }, { id: 'x3', label: 'Three times or more' }] },
    { id: 'ladder', sec: 1, type: 'one', ask: 'How do you use AI today?', help: 'Pick the one closest to you.', opts: [
      { id: 'l0', label: 'Not really', pts: 0 }, { id: 'l1', label: 'I ask ChatGPT or Claude things now and then', pts: 5 },
      { id: 'l2', label: 'Daily, for writing, research and thinking', pts: 10 }, { id: 'l3', label: 'Projects, custom GPTs or saved prompts with my context', pts: 15 },
      { id: 'l4', label: 'Automations connected to our tools (CRM, email, Slack)', pts: 20 }, { id: 'l5', label: 'Agents run parts of the business without me prompting', pts: 25 }] },
    { id: 'where', sec: 1, type: 'many', max: 7, ask: 'Where do you use AI right now?', help: 'Pick all that apply.', none: 'Nowhere yet' },
    { id: 'moved', sec: 1, type: 'one', ask: 'In the last 90 days, has AI moved a number in your business?', help: 'Be honest. This is the question that matters most.', opts: [
      { id: 'no', label: 'No', pts: 0 }, { id: 'feel', label: "I feel faster, but I can't measure it", pts: 6 },
      { id: 'time', label: 'It measurably saved time', pts: 15 }, { id: 'money', label: 'It moved revenue, conversion or cost', pts: 25 }] },
    { id: 'areas', sec: 2, type: 'many', max: 3, ask: "Which areas eat most of your team's week?", help: 'Pick up to 3. Your whole team, including you.' },
    { id: 'rep', sec: 2, type: 'one', ask: 'Roughly how many hours a week does your team spend on repetitive work?', help: 'The same tasks, done the same way, every week. A rough guess is fine.', repOpts: true },
    { id: 'hourly', sec: 2, type: 'one', ask: 'Roughly what does an hour of your team\'s time cost?', help: 'Salary or contractor cost per hour, averaged. I use it to put a dollar figure on the hours.', costOpts: true },
    { id: 'drivers', sec: 3, type: 'many', max: 2, exact: 2, ask: 'Which 2 areas drive most of your revenue?', help: 'Pick 2.' },
    { id: 'leaks', sec: 3, type: 'many', max: 2, ask: 'Where is revenue leaking right now?', help: 'Pick up to 2.', leakOpts: true },
    { id: 'aimoney', sec: 3, type: 'one', ask: 'Where do you think AI would make you the most money?', help: 'Your gut feeling. I will compare it with what your answers show.', areaOpts: true },
    { id: 'docs', sec: 4, type: 'one', ask: 'For the work that eats your week, could a smart new hire do it from what is written down today?', opts: [
      { id: 'head', label: "No, it's all in my head", pts: 5, mult: 0.6 }, { id: 'partly', label: 'Partly', pts: 12, mult: 0.8 },
      { id: 'sops', label: 'Yes, we have written steps', pts: 19, mult: 0.95 }, { id: 'sopsdata', label: 'Yes, steps plus examples and data in one place', pts: 25, mult: 1 }] },
    { id: 'obstacle', sec: 4, type: 'one', ask: 'What is the biggest thing stopping you right now?', opts: [
      { id: 'what', label: "I don't know what to build" }, { id: 'notime', label: 'No time to set it up' }, { id: 'tried', label: "We tried AI and it didn't stick" },
      { id: 'adopt', label: "My team won't use it" }, { id: 'data', label: 'Worried about data and security' }, { id: 'cost', label: "Not sure it's worth the cost" }] },
    { id: 'pref', sec: 4, type: 'one', ask: 'How would you like to solve it?', opts: [
      { id: 'teach', label: 'Teach me to build it myself' }, { id: 'with', label: 'Build it with me' }, { id: 'for', label: 'Build it for me' }] },
    { id: 'urgency', sec: 4, type: 'one', ask: 'When do you want your first AI system live?', opts: [
      { id: 'd30', label: 'In the next 30 days' }, { id: 'quarter', label: 'This quarter' }, { id: 'year', label: 'This year' }, { id: 'explore', label: 'Just exploring' }] },
    { id: 'note', sec: 4, type: 'text', ask: 'If AI could take one thing off your plate tomorrow, what would it be?', help: 'Optional. Your own words.' }
  ];

  var LADDER_OPTS = Q.filter(function (q) { return q.id === 'ladder'; })[0].opts;

  /* Short path for people who don't run a business yet (the "gentle consumer branch"). */
  var CQ = [
    { id: 'ladder', type: 'one', ask: 'How do you use AI today?', help: 'Pick the one closest to you.', opts: LADDER_OPTS },
    { id: 'moved', type: 'one', ask: 'In the last 90 days, has AI made a real difference to your work or life?', opts: [
      { id: 'no', label: 'No', pts: 0 }, { id: 'feel', label: "I feel faster, but I can't measure it", pts: 6 },
      { id: 'time', label: 'It clearly saves me time', pts: 15 }, { id: 'money', label: 'It helped me earn or save money', pts: 25 }] },
    { id: 'goal', type: 'one', ask: 'What would you most like AI to help you with?', opts: [
      { id: 'job', label: 'Doing my job better' }, { id: 'side', label: 'Starting a business or side project' }, { id: 'life', label: 'Running my life and admin' }, { id: 'learn', label: 'Learning and creating' }] },
    { id: 'pref', type: 'one', ask: 'How do you like to learn?', opts: [
      { id: 'teach', label: 'Show me, I will build it myself' }, { id: 'follow', label: 'Step by step, follow along' }, { id: 'unsure', label: 'Not sure yet' }] }
  ];

  /* The AI system I'd build first for each area, with a real system as the example. No invented numbers. */
  var SYSTEMS = {
    a1: { name: 'Content engine', does: 'Produces the content for every campaign in your voice: pages, emails, ads and posts. It tracks what performs and gets sharper with every campaign.',
      mv: 'Content Studio runs whole campaigns: it produces all the content for each one, from pages to emails to ads, tracks how every piece performs, and gets better every time it produces something.', img: '/img/ai-proof/content-studio-campaign.jpg', imgAlt: 'Content Studio, figures blurred' },
    a2: { name: 'Sales follow-up agent', does: 'Answers new leads fast, scores them, and follows up by email and DM so nobody goes cold.',
      mv: 'CRM: every customer in one record, with an AI companion that answers questions like "who are our 10 highest-paying customers?".', img: '/img/ai-proof/crm-companion.jpg', imgAlt: 'CRM with its AI companion' },
    a3: { name: 'Support and community concierge', does: 'Sorts every question and comment, drafts replies in your voice, and only hands the tricky ones to a person.',
      mv: 'Social Intelligence: an Instagram agent that sorts comments and DMs into sales, support, questions and spam, and drafts replies in the brand voice.', img: '/img/ai-proof/social-intel-local.jpg', imgAlt: 'Social Intelligence dashboard' },
    a4: { name: 'Client onboarding and delivery copilot', does: 'Onboards each client, remembers their context, and prepares your sessions so delivery takes less of you.',
      mv: 'A member companion that remembers each member and turns the content library into a personal coaching relationship.', img: '', imgAlt: '' },
    a5: { name: 'Founder dashboard and reporting agent', does: 'Pulls your numbers into one weekly brief, says what changed and why, and flags what needs you.',
      mv: 'Analyst OS: AI analysts you can ask in plain English, which read the data and say what changed, why, and where to move the money.', img: '', imgAlt: '' },
    a6: { name: 'Finance and hiring ops agent', does: 'Handles invoices, payouts, hiring admin and the follow-ups that eat your week.',
      mv: 'Aira: an AI profit analyst that reads the money side every day: what came in, what it cost after refunds, and which fix is worth the most.', img: '', imgAlt: '' },
    a7: { name: 'Product builder', does: 'Builds internal apps, funnels and tests for you, so ideas ship in days, not months.',
      mv: 'A fleet of AI agents builds and tests my pages and apps, and only ships after I approve.', img: '/img/ai-proof/agent-hq-home.jpg', imgAlt: 'Agent HQ', mine: true }
  };

  /* Build it yourself: plain first steps for each system, shown to owners who want to build it themselves. No tools they must buy, no invented numbers. */
  var BUILD_STEPS = {
    a1: ['Put your 10 best posts, emails and ads in one document, with how each one performed.', 'Write one page on who you sell to, your offer, your voice, and the words you never use.', 'Load both into a Claude Project and ask for one campaign at a time from one idea: the page, the emails and the ads.', 'Every week, paste back what performed and what flopped, so the next campaign starts from your winners.'],
    a2: ['List every place leads come in, and how fast you reply to each today.', 'Write your best follow-up: the first reply, day 2, day 5 and day 10, plus the questions that tell you a lead is serious.', 'Connect your form or CRM to an automation tool so every new lead gets the first reply in minutes, and Claude drafts the rest for you to approve.', 'Track one number each week: how many leads got a reply within the hour.'],
    a3: ['Export your last 100 customer questions and sort them into 5 to 8 types.', 'Write your best answer for each type, and the cases that must go to a person.', 'Load them into a Claude Project and have it draft every reply for your team to approve.', 'Once the drafts need almost no edits, let it handle the simple types on its own.'],
    a4: ['Write down every step from "they paid" to "they got their first result".', 'Turn your intake answers into a one-page client profile.', 'Use a Claude Project with that profile to prepare each session: notes, next steps and the follow-up email.', 'Each week, note which steps still need you, and template those next.'],
    a5: ['Pick the 5 numbers you actually make decisions on.', 'Put them in one sheet that updates every week.', 'Every Monday, give Claude this week and last week and ask: what changed, why, and what needs me.', 'Ask the same questions every week, so real changes stand out.'],
    a6: ['List the admin you repeat every month: invoices, reminders, payouts, hiring emails.', 'Write a template for each one.', 'Use your accounting tool\'s automations, with Claude drafting the messages, so you only approve.', 'Once a month, check what still lands on your desk and template it.'],
    a7: ['Write a one-page spec for the smallest version of what you want built.', 'Use an AI coding tool to build it in a test copy, never on your live site.', 'Test it yourself like a customer, and write down every problem.', 'Ship only after it passes your own checklist.']
  };

  var QUADS = {
    build: { name: 'Build this first', why: 'Takes lots of hours and drives revenue. An AI system here gives you time back and grows sales.' },
    smarter: { name: 'Make it smarter', why: 'Few hours, but it drives revenue. AI here helps you decide and sell better.' },
    automate: { name: 'Automate and forget', why: 'Lots of hours, little revenue. Cheap automation, then stop thinking about it.' },
    leave: { name: 'Leave it', why: 'Few hours, little revenue. Not worth AI money yet.' }
  };

  var SCORE_BANDS = [
    { min: 0, max: 30, name: 'Busy', line: 'AI is a search box for you right now. It has no real business impact yet.' },
    { min: 31, max: 55, name: 'Helpful', line: 'AI saves you minutes, not money. Most of it goes into busywork.' },
    { min: 56, max: 75, name: 'Systemised', line: 'You have real workflows, but they are not yet pointed at the money.' },
    { min: 76, max: 100, name: 'Leveraged', line: 'AI runs revenue-critical work. Now it is about scaling it.' }
  ];

  /* Band line that never contradicts the headline. Daily AI users are not told AI is a search box. */
  var PERSONAL_LINES = {
    Busy: 'AI is a search box for you right now. Here is how to make it do real work for you.',
    Helpful: 'AI saves you minutes. Here is how to make it save you hours.',
    Systemised: 'You have real habits with AI. Now point them at what matters most to you.',
    Leveraged: 'AI already does real work for you. Now it is about going further.'
  };
  function bandLine(sc, a, personal) {
    var name = sc.band.name;
    if (personal) return PERSONAL_LINES[name] || sc.band.line;
    var heavy = ['l2', 'l3', 'l4', 'l5'].indexOf((a && a.ladder) || 'l0') >= 0;
    if (name === 'Busy' && heavy) return 'You use AI a lot. None of it is pointed at the money yet.';
    if (name === 'Helpful' && heavy) return 'You use AI every day, but it saves minutes, not money.';
    return sc.band.line;
  }

  /* The typed note: map their own words to an area so their #1 pain can lead the plan. */
  var NOTE_KEYS = {
    a1: ['content', 'post', 'posts', 'newsletter', 'ads', 'ad copy', 'creative', 'video', 'social', 'instagram', 'linkedin', 'blog', 'copywriting', 'captions'],
    a2: ['lead', 'leads', 'sales', 'follow up', 'follow-up', 'followup', 'dm', 'dms', 'proposal', 'proposals', 'outreach', 'prospect', 'pipeline', 'quotes'],
    a3: ['support', 'ticket', 'tickets', 'customer question', 'customer questions', 'inbox', 'community', 'members', 'reply', 'replies', 'returns', 'refunds'],
    a4: ['onboarding', 'onboard', 'client work', 'delivery', 'fulfilment', 'fulfillment', 'coaching', 'sessions', 'orders', 'shipping'],
    a5: ['report', 'reports', 'reporting', 'dashboard', 'dashboards', 'data', 'admin', 'meetings', 'meeting notes', 'scheduling', 'calendar', 'spreadsheet', 'spreadsheets', 'inventory'],
    a6: ['invoice', 'invoices', 'invoicing', 'payroll', 'bookkeeping', 'accounting', 'finance', 'hiring', 'recruiting', 'hr', 'expenses'],
    a7: ['product', 'course', 'courses', 'app', 'apps', 'website', 'funnel', 'landing page']
  };
  function noteArea(note) {
    var t = ' ' + String(note || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ') + ' ';
    if (t.trim().length < 3) return '';
    var best = '', bestN = 0;
    AREAS.forEach(function (ar) {
      var n = 0; (NOTE_KEYS[ar.id] || []).forEach(function (k) { if (t.indexOf(' ' + k + ' ') >= 0) n++; });
      if (n > bestN) { best = ar.id; bestN = n; }
    });
    return best;
  }

  function band(id) { for (var i = 0; i < BANDS.length; i++) if (BANDS[i].id === id) return BANDS[i]; return null; }
  function qById(id) { for (var i = 0; i < Q.length; i++) if (Q[i].id === id) return Q[i]; return null; }
  function opt(q, id) { if (!q || !q.opts) return null; for (var i = 0; i < q.opts.length; i++) if (q.opts[i].id === id) return q.opts[i]; return null; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function scoreBand(n) { for (var i = 0; i < SCORE_BANDS.length; i++) if (n >= SCORE_BANDS[i].min && n <= SCORE_BANDS[i].max) return SCORE_BANDS[i]; return SCORE_BANDS[0]; }
  function repMid(id) { for (var i = 0; i < REP.length; i++) if (REP[i].id === id) return REP[i].mid; return 15; }
  function hourMid(id) { for (var i = 0; i < HOURS.length; i++) if (HOURS[i].id === id) return HOURS[i].mid; return 0; }
  function leakById(id) { for (var i = 0; i < LEAKS.length; i++) if (LEAKS[i].id === id) return LEAKS[i]; return null; }

  /* The matrix: TIME and MONEY for every area. a = answers object. */
  function matrix(a) {
    var picked = (a.areas || []).slice(0, 3), split = SPLIT[picked.length] || [], repH = repMid(a.rep), rows = [], total = 0;
    AREAS.forEach(function (ar) {
      var k = picked.indexOf(ar.id), h = k >= 0 ? Math.round(repH * split[k] * 10) / 10 : 0;
      rows.push({ id: ar.id, area: ar, hours: h, picked: k >= 0 }); total += h;
    });
    var top1 = picked[0] || '';
    rows.forEach(function (r) {
      var m = 0;
      if ((a.drivers || []).indexOf(r.id) >= 0) m += 3;
      (a.leaks || []).forEach(function (lid) {
        var lk = leakById(lid); if (!lk) return;
        lk.area.forEach(function (x) { if (x === r.id || (x === 'founder' && top1 === r.id)) m += 2; });
      });
      r.money = m;
      r.timeHigh = r.picked;
      r.moneyHigh = m >= 3;
      r.quad = r.timeHigh ? (r.moneyHigh ? 'build' : 'automate') : (r.moneyHigh ? 'smarter' : 'leave');
      r.usesAI = (a.where || []).indexOf(r.id) >= 0;
    });
    return { rows: rows, totalHours: Math.round(total * 10) / 10 };
  }

  function hourly(a) {
    for (var i = 0; i < COST.length; i++) if (COST[i].id === a.hourly && COST[i].mid) return COST[i].mid;
    var b = band(a.band);
    return b ? b.cost : 50;
  }
  function hourlyAsked(a) { for (var i = 0; i < COST.length; i++) if (COST[i].id === a.hourly && COST[i].mid) return true; return false; }
  /* The cost option closest to the typical figure for their band, shown as 'Typical for your size'. */
  function typicalCost(bandId) { var b = band(bandId), c = b ? b.cost : 50; return c < 50 ? 'c1' : (c < 100 ? 'c2' : (c < 200 ? 'c3' : 'c4')); }
  function founderRate(a) {
    var b = band(a.band); if (!b) return 150;
    return Math.round(clamp(b.mid / (50 * 48), 150, 1500));
  }

  /* Money: time value (hours x automatable share x hourly cost x 48 weeks) and a separate, capped revenue upside. */
  function money(a) {
    var m = matrix(a), rate = hourly(a), frate = founderRate(a), b = band(a.band), revMid = b ? b.mid : 0;
    var docs = opt(qById('docs'), a.docs), mult = docs ? docs.mult : 0.6;
    m.rows.forEach(function (r) {
      var rr = rate;
      r.rate = rr;
      r.hoursBack = Math.round(r.hours * AI_SHARE * 10) / 10;
      r.timeLikely = Math.round(r.hours * AI_SHARE * rr * 48);
      r.timeCons = Math.round(r.timeLikely * 0.6);
      var lift = r.area.lift.slice();
      if ((a.leaks || []).indexOf('me') >= 0 && (a.areas || [])[0] === r.id && lift[1] < 0.04) lift = [0.02, 0.04];
      r.upLow = r.moneyHigh ? Math.round(revMid * lift[0]) : 0;
      r.upHigh = r.moneyHigh ? Math.round(revMid * lift[1]) : 0;
      r.rank = (r.timeLikely + (r.upLow + r.upHigh) / 2) * mult + (r.quad === 'build' ? 1e9 : 0) - (r.quad === 'leave' ? 2e9 : 0);
    });
    var upLow = 0, upHigh = 0, tc = 0, tl = 0, hb = 0;
    m.rows.forEach(function (r) { upLow += r.upLow; upHigh += r.upHigh; tc += r.timeCons; tl += r.timeLikely; hb += r.hoursBack; });
    var cap = revMid * 0.10;
    if (upHigh > cap && upHigh > 0) { var k = cap / upHigh; upHigh = Math.round(cap); upLow = Math.round(upLow * k); }
    var ranked = m.rows.slice().sort(function (x, y) { return y.rank - x.rank; });
    var top = ranked.filter(function (r) { return r.quad !== 'leave' && (r.hours > 0 || r.moneyHigh); }).slice(0, 3);
    if (top.length < 3) ranked.forEach(function (r) { if (top.length < 3 && top.indexOf(r) < 0 && (r.hours > 0 || r.money > 0)) top.push(r); });
    /* na: the area id only (never the typed words), carried in the report link so the emailed report ranks the same way. */
    var na = noteArea(a.note) || (/^a[1-7]$/.test(a.na || '') ? a.na : ''), noteRow = null;
    if (na) {
      noteRow = m.rows.filter(function (r) { return r.id === na; })[0] || null;
      if (noteRow) { top = top.filter(function (r) { return r !== noteRow; }); top.unshift(noteRow); top = top.slice(0, 3); noteRow.fromNote = true; }
    }
    var leave = m.rows.filter(function (r) { return r.quad === 'leave' && top.indexOf(r) < 0; });
    return { noteArea: na, matrix: m, rate: rate, founderRate: frate, mult: mult, timeCons: tc, timeLikely: tl, hoursBack: Math.round(hb * 10) / 10, upLow: upLow, upHigh: upHigh, top: top, leave: leave, revMid: revMid };
  }

  /* The AI Profit Score: Usage, Impact, Focus, Readiness, 25 points each. */
  function score(a) {
    var lad = opt(qById('ladder'), a.ladder), mov = opt(qById('moved'), a.moved), docs = opt(qById('docs'), a.docs);
    var usage = lad ? lad.pts : 0;
    var impact = clamp(mov ? mov.pts : 0, 0, 25);
    var m = matrix(a), used = m.rows.filter(function (r) { return r.usesAI; });
    var focus = used.length ? Math.round(25 * used.filter(function (r) { return r.moneyHigh; }).length / used.length) : 0;
    var ready = docs ? docs.pts : 0;
    var total = usage + impact + focus + ready;
    var parts = [{ id: 'usage', name: 'Usage', v: usage }, { id: 'impact', name: 'Impact', v: impact }, { id: 'focus', name: 'Focus', v: focus }, { id: 'readiness', name: 'Readiness', v: ready }];
    var low = parts.slice().sort(function (x, y) { return x.v - y.v; })[0];
    return { total: total, usage: usage, impact: impact, focus: focus, readiness: ready, parts: parts, lowest: low, band: scoreBand(total), usedAreas: used.length };
  }
  function consumerScore(a) {
    var lad = opt({ opts: CQ[0].opts }, a.ladder), mov = opt(CQ[1], a.moved);
    var t = Math.round(((lad ? lad.pts : 0) + (mov ? mov.pts : 0)) * 2);
    return { total: t, band: scoreBand(t) };
  }

  function headline(a, s) {
    var lad = a.ladder || 'l0';
    if ((lad === 'l0' || lad === 'l1')) return "You haven't really started, which means you can start in the right place.";
    if (s.focus < 10 && ['l2', 'l3', 'l4', 'l5'].indexOf(lad) >= 0) return "You're using AI every day. It's keeping you busy, not making you money.";
    if (s.band.name === 'Leveraged') return 'AI is already doing revenue work for you. The next step is scaling it.';
    if (s.band.name === 'Systemised') return "You've built real workflows. Now point them at the money.";
    return 'AI is helping, but mostly with busywork. The money is somewhere else.';
  }

  /* Who sees which next step. */
  /* Who sees which next step. Every $1M+ founder gets the call as the main button, whatever they picked. */
  function segment(a) {
    if (a.band === CONSUMER) return 'consumer';
    if (a.role === 'employee') return 'employee';
    var b = a.band;
    if (b === 'r1') return 'small';
    if (b === 'r4' || b === 'r5') return (a.urgency === 'd30' || a.urgency === 'quarter') ? 'priority' : 'call';
    /* $500K+ gets the AI Leverage Call (Marisha, 14 Dec 2026): one built tool pays back at this size. */
    if (b === 'r35') return 'call';
    return 'learn';
  }

  var CALENDLY = 'https://calendly.com/weconquermedia/15-min-ai-leverage-call-with-marisha-lakhiani';
  /* src = where they first came from (e.g. "ig|agent_keyword"), carried so keyword attribution survives to the booking. */
  function calendlyUrl(scoreBandName, name, email, src, medium) {
    var q = 'utm_source=ai_score&utm_medium=' + encodeURIComponent(medium || 'report') + '&utm_campaign=' + encodeURIComponent(String(scoreBandName || '').toLowerCase());
    if (src) q += '&utm_content=' + encodeURIComponent(String(src).slice(0, 120));
    if (name) q += '&name=' + encodeURIComponent(name);
    if (email) q += '&email=' + encodeURIComponent(email);
    return CALENDLY + '?' + q;
  }
  /* "source|campaign" from the arrival utm, e.g. "ig|agent_keyword". */
  function srcTag(utm) {
    utm = utm || {};
    var a = String(utm.utm_source || 'direct').replace(/[|]/g, '').slice(0, 40), c = String(utm.utm_campaign || '').replace(/[|]/g, '').slice(0, 60);
    return c ? a + '|' + c : a;
  }

  /* "What it's worth", drawn: the repetitive week (how much AI could carry), then team time and possible extra sales as ranges on one scale. */
  function worthHtml(m, a) {
    var e = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var rep = repMid(a.rep), hb = m.hoursBack, keep = Math.max(Math.round((rep - hb) * 10) / 10, 0);
    var pctAI = rep ? Math.max(Math.min(Math.round(hb / rep * 100), 100), 4) : 50;
    var rows = [{ k: 'time', t: 'Team time back', lo: m.timeCons, hi: m.timeLikely,
      n: 'Those hours at ' + (hourlyAsked(a) ? 'your' : 'a typical') + ' $' + m.rate + ' an hour, over 48 working weeks.' }];
    if (m.upHigh > 0) rows.push({ k: 'rev', t: 'Possible extra sales', lo: m.upLow, hi: m.upHigh,
      n: 'A small lift in the areas that drive your revenue. An estimate, not a promise.' });
    var max = Math.max.apply(null, rows.map(function (r) { return r.hi; }).concat([1]));
    var w = function (v) { return Math.max(v / max * 100, 1.5).toFixed(1); };
    return '<div class="worth">' +
      '<div class="wk"><div class="wk-h"><b>Your repetitive work</b><span>about ' + rep + ' hrs a week</span></div>' +
      '<div class="wk-bar" role="img" aria-label="AI could carry about ' + hb + ' of your ' + rep + ' repetitive hours a week" title="AI could carry about ' + hb + ' hrs a week"><i style="width:' + pctAI + '%"></i></div>' +
      '<div class="wk-k"><span><i class="sw ai"></i>AI carries about <b>' + hb + ' hrs</b></span><span><i class="sw"></i>Stays with your team: ' + keep + ' hrs</span></div></div>' +
      rows.map(function (r) {
        return '<div class="wrow wrow-' + r.k + '"><div class="wrow-h"><b>' + r.t + '</b><span class="wv">' + moneyFmt(r.lo) + ' to ' + moneyFmt(r.hi) + ' <small>a year</small></span></div>' +
          '<div class="rbar" role="img" aria-label="' + e(r.t + ': ' + moneyFmt(r.lo) + ' to ' + moneyFmt(r.hi) + ' a year') + '" title="' + e(moneyFmt(r.lo) + ' to ' + moneyFmt(r.hi) + ' a year') + '"><i class="lo" style="width:' + w(r.lo) + '%"></i><i class="hi" style="width:' + (Math.max(r.hi - r.lo, 0) / max * 100).toFixed(1) + '%"></i></div>' +
          '<p class="wnote">' + e(r.n) + '</p></div>';
      }).join('') +
      '<div class="wk-k wk-key"><span><i class="sw lo"></i>Low end</span><span><i class="sw hi"></i>High end</span></div></div>';
  }

  var CONSUMER_TIPS = {
    job: ['Pick the one task you repeat every week and write down the steps.', 'Turn those steps into a saved Claude project with examples of good work.', 'Use it every time, and improve the instructions when it gets something wrong.'],
    side: ['Write down who you help and what you sell in one paragraph.', 'Use Claude to draft your first offer page and 10 posts from that paragraph.', 'Spend your saved time talking to real customers.'],
    life: ['List the admin you hate most: bills, bookings, emails.', 'Set up one saved prompt for each, with your own examples.', 'Review it once a week and keep what works.'],
    learn: ['Pick one skill to learn this month.', 'Ask Claude to build you a 4-week plan with weekly projects.', 'Share what you make. Feedback is the fastest teacher.']
  };
  function consumerTips(goal) { return CONSUMER_TIPS[goal] || ['Pick one task you repeat every week.', 'Write down the steps and turn them into a saved prompt.', 'Use it every time and improve it as you go.']; }

  var OBJECTIONS = {
    what: "You don't need to know what to build. That's what your matrix is for: start with the system in the top box, and leave the rest.",
    notime: "That's exactly why the first system should give you hours back. Build the one that frees up your week first, then use that time to build the next.",
    tried: "You didn't fail at AI. You used a tool where you needed a system. ChatGPT is something you visit. A system runs where the work happens, on your own steps, data and voice, with an owner and a number it moves.",
    adopt: "Build it into the tools your team already uses, start with the task they hate most, and give each system one owner. People adopt what makes their day easier.",
    data: 'Build inside your own accounts, on business plans that don\'t train on your data, and keep a person checking anything customer-facing before it goes out.',
    cost: 'Start with the system that pays for itself fastest. Your matrix already shows which one that is, and roughly what it is worth.'
  };

  /* Encode answers for the report URL (no personal data). */
  function encode(a) { try { return btoa(unescape(encodeURIComponent(JSON.stringify(a)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } catch (e) { return ''; } }
  function decode(s) {
    try { s = String(s || '').replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return JSON.parse(decodeURIComponent(escape(atob(s)))); } catch (e) { return null; }
  }
  function moneyFmt(n) {
    n = Math.round(n || 0);
    if (n >= 1000000) return '$' + (Math.round(n / 100000) / 10).toString().replace(/\.0$/, '') + 'M';
    if (n >= 10000) return '$' + Math.round(n / 1000) + 'K';
    if (n >= 1000) return '$' + (Math.round(n / 100) / 10).toString().replace(/\.0$/, '') + 'K';
    return '$' + n;
  }

  return { VARIANT: VARIANT, BANDS: BANDS, CONSUMER: CONSUMER, AREAS: AREAS, HOURS: HOURS, REP: REP, COST: COST, hourlyAsked: hourlyAsked, typicalCost: typicalCost, SPLIT: SPLIT, AI_SHARE: AI_SHARE, LEAKS: LEAKS, SECTIONS: SECTIONS, Q: Q, CQ: CQ,
    SYSTEMS: SYSTEMS, QUADS: QUADS, SCORE_BANDS: SCORE_BANDS, OBJECTIONS: OBJECTIONS, CALENDLY: CALENDLY,
    band: band, qById: qById, opt: opt, matrix: matrix, money: money, score: score, consumerScore: consumerScore, headline: headline,
    BUILD_STEPS: BUILD_STEPS, srcTag: srcTag, worthHtml: worthHtml, repMid: repMid,
    CE_LIVE: CE_LIVE, ceUrl: ceUrl, sellsCE: sellsCE,
    segment: segment, calendlyUrl: calendlyUrl, bandLine: bandLine, noteArea: noteArea, consumerTips: consumerTips, hourly: hourly, founderRate: founderRate, encode: encode, decode: decode, moneyFmt: moneyFmt, scoreBand: scoreBand };
})();
