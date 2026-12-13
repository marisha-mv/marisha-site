# Leak Scorecard (variant `leaks_v1`)

A new scorecard, tested against `/checklist/` (which stays live and untouched).

- `/leaks/`: 15 questions, one per screen, across 5 layers. Quick fix shown on every answer that leaves a leak open. 5 proof screens between questions.
- `/leaks/report/`: the full report, built from the URL (`?a=<15 option digits>&c=<customers a month>&v=<average order>`) plus the first name kept in sessionStorage. No personal data goes in the URL.
- `leaks-data.js`: all questions, options, scoring, quick fixes and proof items. Edit copy here.

## Scoring

Each option is scored `fixed` (1 point), `partial` (0.5), `leak` (0) or `na` (not applicable, counts as 1).
An open leak = any answer scored `partial` or `leak`. Total leaks = count of open leaks (0 to 15).
Layer share = points / questions in that layer. Weakest layer = lowest share; ties go to the earlier layer in this order: Acquisition, Conversion, Order value, Lifetime value, Measurement. No open leaks = no weakest layer.
The dollar figure = 10% of (customers a month × average order × 12), rounded to the nearest $100 under $10K, $1,000 under $1M, $10,000 above. Not shown when the weakest layer is Measurement.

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

  "first_name": "only on email_submitted",
  "email": "only on email_submitted",
  "revenue_band": "under_1m | 1m_3m | 3m_10m | 10m_plus",
  "customers_per_month": 120,
  "aov": 497
}
```

### Suggested Airtable table (one row per event)

| Field | Type |
|---|---|
| event | Single select (completed, email_submitted) |
| timestamp | Date and time |
| session_id | Single line text |
| variant | Single line text |
| page | Single line text |
| one field per question id (15, e.g. `acq_customer_cost`) | Single select (option ids listed in `leaks-data.js`) |
| acquisition_share, conversion_share, order_value_share, lifetime_value_share, measurement_share | Number (decimal) |
| total_leaks | Number |
| weakest_layer | Single select |
| utm_source, utm_medium, utm_campaign, utm_content | Single line text |
| first_name, email | Text / Email |
| revenue_band | Single select |
| customers_per_month, aov | Number |

Question and option ids are stable. If copy changes, keep the ids; if a question's meaning changes, give it a new id and bump the variant (e.g. `leaks_v2`).

## Email capture

The report form posts to the existing `marisha-email-api /api/subscribe` with `magnet: "newsletter"`, `utm_source: "leak_scorecard"`, `utm_campaign: "weak-<layer>"`. That subscribes them and sends the newsletter welcome. It does NOT email them the report yet (needs a new magnet in the backend).

## Social proof count (checked 13 Dec 2026)
No "X founders have taken this" number is shown. Omnisend tag `social_funnel_checklist` (the only scorecard-linked tag) holds only test contacts, and /checklist itself collects no email, so there is no verified count. Add the number once the Airtable research table has real responses.
