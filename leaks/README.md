# Leak Scorecard (variant `leaks_v2`)

A new scorecard, tested against `/checklist/` (which stays live and untouched).

- `/leaks/`: revenue-band cards on the landing page start the quiz. Then (v2.1): "What are you aiming for this year?" (target ladder for their band), proof matched to the band, "What's your biggest business challenge right now?" (the misdiagnosis question, answers mapped to the 5 layers), 15 leak questions by layer (one tap each; the quick fix for an open leak shows at the top of the next screen, so there is no extra tap; a mirror line on 3 key ones: customer cost, follow-up emails, repeat buyers), a section screen after each of the first 4 layers (tracker + proof, authority screen after Conversion), 3 qualifiers, an optional note, then an analysis loader that asks one commitment question. Then the teaser (leaks found big, Leak Score secondary, payoff free, layer bars blurred) and a first name + email gate. About 5 minutes in testing (28 taps).
- `/leaks/report/`: built from the URL (`?a=<15 option digits>&b=<band index>&k=<challenge index>&t=<target index within the band's ladder>&f=<fix index>&u=<urgency index>&c=<commitment index>`) plus first name and email kept in sessionStorage. No personal data goes in the URL. CTA by audience: qualified = band $1M+ AND wants guidance or done with me AND ready (this month or this quarter, OR yes to the 90-day commitment question): "You're a fit" + "Book 15 minutes with me" at /apply/thank-you/?book=1 (name and email prefilled; score, leaks and weakest layer passed to Calendly as utm_campaign / utm_content). Other $1M+ (DIY, just exploring, or not ready): "See if the audit is a fit for you" → /apply/. Under $1M: the $19 Claude skills pack. `VIDEO_READY` adds the video button for everyone.
- `leaks-data.js`: questions, options, mirrors, bands, beliefs, qualifiers, section proof, scoring. `leaks-app.js`: the quiz flow and the webhook. Edit copy in these two files.
- Testimonials are always labelled as Marisha's: "My clients", "MY CLIENT · Name", and "MY RESULT" for her own Black Friday result.


## Panel update (13 Dec 2026)
- First step after the revenue band: "How do you mostly sell?" (webinar | evergreen | ecom | calls | other). Questions that don't fit are not asked and scored not applicable, which is left OUT of the layer total (not counted as fixed): ecom skips webinar show-up and price position; calls gets a sales-call show-up question and skips price position; evergreen and other skip webinar show-up. Some questions are reworded per model (`vary` in leaks-data.js).
- 17 questions in Q order (`a=` has 17 digits; old 15-digit links still work, the 2 new questions read as not asked). New: `acq_channels` (Acquisition) and `meas_weekly_numbers` (Measurement), so no layer is decided by one question. `acq_reminder_channels` moved to Conversion. Display order = `DISPLAY`.
- Partial answers use `ptitle` (quick fix, report, email top_leaks, booking page), never the leak stated as fact.
- Report URL adds `m=<model index>` and optional `r=<revenue rounded to 2 significant figures>` (from the optional exact-revenue box on the last screen; replaces the band midpoint in the estimate).
- Webhook adds `sales_model` and `revenue_exact`. `answers` has 17 keys.
- Report order: weakest layer + $ estimate + CTA, then the 80% trap, then top 3 fixes, then layer scores / other leaks / what a scorecard can't see, collapsed. Proof on the report = one client + one audit matched to the weakest layer (`LAYER_PROOF`).
- Routes: qualified $1M+ book; $1M+ DIY = skills first, audit second; other $1M+ apply; under $1M with help wanted + ready = skills + "When you pass $1M, apply here"; other under $1M = skills. Zero leaks = top-tier message, softer call option. $1M+ closes state: "The audit is $10,000. If I don't find at least $100,000 a year, you don't pay."
- 90-day question skipped when already qualified. Lowest band label is now "Lots of room to grow".

## Scoring

Each option is scored `fixed` (1 point), `partial` (0.5), `leak` (0) or `na` (not applicable, counts as 1).
An open leak = any answer scored `partial` or `leak`. Total leaks = count of open leaks (0 to 15).
Layer share = points / questions in that layer. Weakest layer = lowest share; ties go to the earlier layer in this order: Acquisition, Conversion, Order value, Lifetime value, Measurement. No open leaks = no weakest layer.
Leak Score = round(100 × points / 15). Bands: 0-39 Leaking heavily, 40-69 Strong foundations, real leaks, 70-89 Tight, a few leaks, 90-100 Very tight. Calibration: the middle option everywhere scores 40.
The dollar figure (an estimate that moves with their answers) = band midpoint × 10% × the share of their weakest layer that is still open (1 - layer share), rounded (to $1,000 under $100K, else $10,000). Midpoints: Under $1M = $500K, $1M-3M = $2M, $3M-10M = $6.5M, $10M+ = $10M (the bottom of that band, said on the report). The report shows the maths and a monthly figure (value / 12) tied to their urgency answer. Not shown when the weakest layer is Measurement or there are no open leaks.

GA4 events: leaks_start, leaks_answer (q_id, q_index, step, steps, score), leaks_exit (step, step_type, q_id; sent once with transport beacon when the tab is hidden or closed before the result), leaks_complete, leaks_email, report_view, report_cta.

## Research webhook

Set `LEAKS_WEBHOOK_URL` at the top of the script in `/leaks/index.html`. Empty = disabled (current state).
Sent fire-and-forget with `navigator.sendBeacon` (falls back to `fetch` with `keepalive`, `no-cors`). Body is JSON sent as `text/plain`, so the receiver should parse the raw body as JSON.

Two events per person, sharing `session_id`:

1. `completed`: when the last question is answered, with or without an email.
2. `email_submitted`: when they submit the report form. Same fields plus contact fields.

```json
{
  "event": "completed | email_submitted",
  "timestamp": "2026-12-13T10:15:00.000Z",
  "session_id": "uuid",
  "variant": "leaks_v1",
  "page": "/leaks/",
  "answers": {
    "acq_customer_cost": "rough_idea",
    "acq_reminder_channels": "email_plus_text",
    "conv_inbox_check": "last_30_days",
    "conv_webinar_showup": "no_webinars",
    "conv_followup_emails": "zero",
    "conv_headline_promise": "specific_result",
    "conv_page_speed": "50_89",
    "conv_price_position": "after_value",
    "conv_deadline": "closed_real_reason",
    "ov_checkout_addon": "nothing",
    "ov_next_offer": "upsell_only",
    "ov_last_price_raise": "within_2_years",
    "ltv_emails_last_week": "two_three",
    "ltv_repeat_buyers": "some",
    "meas_best_customers_source": "can_name_it"
  },
  "layer_scores": {
    "acquisition":    { "points": 1.5, "total": 2, "share": 0.75,  "open_leaks": 1 },
    "conversion":     { "points": 5.5, "total": 7, "share": 0.786, "open_leaks": 2 },
    "order_value":    { "points": 1.5, "total": 3, "share": 0.5,   "open_leaks": 2 },
    "lifetime_value": { "points": 1.5, "total": 2, "share": 0.75,  "open_leaks": 1 },
    "measurement":    { "points": 1,   "total": 1, "share": 1,     "open_leaks": 0 }
  },
  "total_leaks": 6,
  "weakest_layer": "order_value",
  "utm": { "utm_source": "instagram", "utm_campaign": "leak" },

  "revenue_band": "under_1m | 1m_3m | 3m_10m | 10m_plus (both events)",
  "target_band": "what they aim for this year; ladder depends on revenue_band. under_1m: to_1m | 1m_3m | 3m_plus | hold; 1m_3m: 3m_5m | 5m_10m | 10m_plus | hold; 3m_10m: to_10m | 10m_20m | 20m_plus | hold; 10m_plus: to_20m | 20m_50m | 50m_plus | hold (v2.1+)",
  "belief_layer": "their answer to \"What's your biggest business challenge right now?\" mapped to a layer: acquisition | conversion | order_value | lifetime_value | measurement | not_sure",
  "goal_12m": "more_revenue_same_traffic | higher_margins | repeat_customers | less_dependence",
  "preferred_fix": "diy_checklist | guided | done_with_me",
  "urgency": "this_month | this_quarter | this_year | exploring",
  "open_note": "free text, up to 500 characters, empty if skipped",
  "commit_90d": "yes | maybe | no",
  "score_100": 54,
  "score_band": "Strong foundations, real leaks",
  "qualified": true,

  "first_name": "only on email_submitted",
  "email": "only on email_submitted"
}
```

### Airtable (live)

Base `Leak Scorecard Research` (app9Ye9eBp6aTwg0r), table `Responses`. The automation `Leak Scorecard → Responses` (wfl72qiM8QoWMXJAU) receives the webhook and keeps one row per session: the `completed` event creates it, `email_submitted` updates the same row. Columns: every field above, one column per question id, Leak score, Score band, Qualified.

Question and option ids are stable. If copy changes, keep the ids; if a question's meaning changes, give it a new id and bump the variant (e.g. `leaks_v2`).

## Email capture

The report form posts to the existing `marisha-email-api /api/subscribe` with `magnet: "newsletter"`, `utm_source: "leak_scorecard"`, `utm_campaign: "weak-<layer>"`. That subscribes them and sends the newsletter welcome. It does NOT email them the report yet (needs a new magnet in the backend).

## Social proof count (checked 13 Dec 2026)
No "X founders have taken this" number is shown. Omnisend tag `social_funnel_checklist` (the only scorecard-linked tag) holds only test contacts, and /checklist itself collects no email, so there is no verified count. Add the number once the Airtable research table has real responses.

## Audit findings proof (v2.1, approved 13 Dec 2026)

`AUDITS` in `leaks-data.js`: Augment Business School (Lifetime value), Prep Expert, Dr. Shaan Patel (Conversion), Well-Oiled Operations (Acquisition). These are results FOUND in her audits, not achieved results: always labelled "found in my audit". Shown as text cards under "What my audits found" on the landing page and the report, and as proof on the matching layer's section screen. Wording is exact and approved; do not edit without her OK.
