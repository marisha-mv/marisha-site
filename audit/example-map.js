/* Example map for a made-up business (real competitor facts, checked Dec 2026). Shown only via "See an example map". */
window.EXAMPLE_MAP = {
 "business": "Example: a kids' gut-health test kit + app",
 "oneLine": "A $149 at-home gut test for kids, sold to parents straight from Meta ads.",
 "thesis": "You sell a lab test straight from ads into a market where the leader owns the science story. Win on what nobody here does: teach parents live, then sell the test, the retest and the family kit.",
 "assumptions": [
  "Made-up example business for the workshop. Competitor facts are real, checked December 2026.",
  "No emails go out today (from your answers).",
  "Upsell take rates are guesses until you have data."
 ],
 "funnelType": {
  "name": "Webinar funnel",
  "what": "A no-cost weekly class for parents, with the kit offered at the end.",
  "why": [
   "$149 needs trust a cold ad can't build",
   "Parents search the symptom, not the test",
   "Nobody in this market teaches live"
  ],
  "second": {
   "name": "Quiz funnel",
   "why": "For parents who won't attend live: 'What's your child's gut type?'"
  },
  "example": {
   "name": "Tiny Health upgrade page",
   "url": "https://www.tinyhealth.com/tiny-upgrade-summer-reset",
   "look": "How the second test is sold as 'see what's working'."
  }
 },
 "stages": [
  {
   "key": "seen",
   "name": "Get seen",
   "now": "Meta ads to the kit page",
   "status": "weak",
   "leak": {
    "size": "Small",
    "line": "One hook for everyone; ads tire fast"
   },
   "steps": [
    {
     "name": "Meta ads, 5 new hooks",
     "price": "",
     "status": "change",
     "why": "Hooks name the parent's moment"
    },
    {
     "name": "Partner gut-health coaches",
     "price": "",
     "status": "new",
     "why": "They teach your buyers and sell no test"
    }
   ]
  },
  {
   "key": "email",
   "name": "Get their email",
   "now": "Nothing yet",
   "status": "missing",
   "leak": {
    "size": "Big",
    "line": "No no-cost step, so cold parents leave and you keep nothing"
   },
   "steps": [
    {
     "name": "Weekly live class",
     "price": "$0",
     "status": "new",
     "why": "Nobody in this market teaches live"
    },
    {
     "name": "Gut-type quiz",
     "price": "$0",
     "status": "new",
     "why": "For parents who won't attend live"
    }
   ]
  },
  {
   "key": "first",
   "name": "First sale",
   "now": "Test kit + app, $149",
   "status": "have",
   "leak": {
    "size": "none",
    "line": ""
   },
   "steps": [
    {
     "name": "Test kit + app",
     "price": "$149",
     "status": "have",
     "why": "$100 under the leader"
    },
    {
     "name": "Order bump: 2nd child's kit",
     "price": "+$99",
     "status": "new",
     "why": "The market sells family kits"
    }
   ]
  },
  {
   "key": "bigger",
   "name": "Bigger first order",
   "now": "Nothing yet",
   "status": "missing",
   "leak": {
    "size": "Big",
    "line": "Nothing to buy after checkout"
   },
   "steps": [
    {
     "name": "Upsell: 1-year plan, 2 retests",
     "price": "+$199",
     "status": "new",
     "why": "Answers 'did it work?'"
    },
    {
     "name": "Downsell: 1 retest",
     "price": "+$99",
     "status": "new",
     "why": "For parents not ready for a year"
    }
   ]
  },
  {
   "key": "back",
   "name": "Come back + bring friends",
   "now": "Nothing yet",
   "status": "missing",
   "leak": {
    "size": "Big",
    "line": "Silent weeks-long wait for results"
   },
   "steps": [
    {
     "name": "7 follow-up emails",
     "price": "",
     "status": "new",
     "why": "Most sales from a no-cost step come here"
    },
    {
     "name": "Family membership, day 30",
     "price": "$19/mo",
     "status": "new",
     "why": "Recipes, app coaching, monthly live Q&A"
    },
    {
     "name": "Share-a-result ask",
     "price": "",
     "status": "new",
     "why": "Parent stories beat a bigger rival"
    }
   ]
  }
 ],
 "ladder": [
  {
   "name": "Weekly live class",
   "price": 0,
   "per": "once",
   "kind": "free",
   "status": "new",
   "fromPrice": 0,
   "why": "Teaches first, earns the email"
  },
  {
   "name": "Family membership",
   "price": 19,
   "per": "month",
   "kind": "continuity",
   "status": "new",
   "fromPrice": 0,
   "why": "Keeps families after results arrive"
  },
  {
   "name": "2nd child's kit (bump)",
   "price": 99,
   "per": "once",
   "kind": "bump",
   "status": "new",
   "fromPrice": 0,
   "why": "Easy yes for parents of 2+"
  },
  {
   "name": "1 retest (downsell)",
   "price": 99,
   "per": "once",
   "kind": "downsell",
   "status": "new",
   "fromPrice": 0,
   "why": "Keeps the 'not a year yet' parents"
  },
  {
   "name": "Test kit + app",
   "price": 149,
   "per": "once",
   "kind": "core",
   "status": "have",
   "fromPrice": 0,
   "why": "Your one offer today"
  },
  {
   "name": "1-year plan, 2 retests",
   "price": 199,
   "per": "once",
   "kind": "upsell",
   "status": "new",
   "fromPrice": 0,
   "why": "The leader's whole model is the retest"
  }
 ],
 "value": {
  "period": "the first 30 days",
  "now": [
   {
    "item": "Test kit",
    "price": 149,
    "share": 100
   }
  ],
  "next": [
   {
    "item": "Test kit",
    "price": 149,
    "share": 100
   },
   {
    "item": "Order bump: 2nd child's kit",
    "price": 99,
    "share": 20
   },
   {
    "item": "Upsell: 1-year plan",
    "price": 199,
    "share": 15
   },
   {
    "item": "Downsell: 1 retest",
    "price": 99,
    "share": 10
   },
   {
    "item": "Family membership, month 1",
    "price": 19,
    "share": 10
   }
  ],
  "note": "Shares are guesses until you have data. About 1 in 10 buyers take an upsell; 20 to 30% on the best ones."
 },
 "leaks": [
  {
   "rank": 1,
   "stage": "Bigger first order",
   "title": "Nothing to buy after checkout",
   "size": "Big",
   "fix": "1-year plan as upsell, 1-retest downsell",
   "impact": "About +$40 per customer"
  },
  {
   "rank": 2,
   "stage": "Get their email",
   "title": "Ads go straight to a $149 page",
   "size": "Big",
   "fix": "Weekly live class; send ads there. Test the quiz next.",
   "impact": "Every visitor becomes an email you can follow up"
  },
  {
   "rank": 3,
   "stage": "Come back",
   "title": "No follow-up emails",
   "size": "Big",
   "fix": "7 lead emails + 'while you wait' buyer emails",
   "impact": "Most sales from a no-cost step come through emails"
  }
 ],
 "market": {
  "line": "At-home gut tests for children, sold to parents (US first).",
  "stage": "Stage 4 of 5: rivals compete on lab method. Lead with a better way to use the test.",
  "awareness": "Parents know the problem, not the solution. Teach before you sell.",
  "size": "DTC microbiome testing is about $1.3 to 1.8B a year (2025), depending on the report."
 },
 "competitors": [
  {
   "name": "Tiny Health",
   "url": "https://www.tinyhealth.com",
   "entry": "Straight to test; practitioner flyers",
   "first": "$249 test",
   "ladder": "$399/yr membership (2 tests), 3-kit $646, 4-kit $795, extra kits $169",
   "learn": "Copy the retest + family ladder"
  },
  {
   "name": "InnerBuddies",
   "url": "https://www.innerbuddies.com",
   "entry": "2-minute self-check quiz",
   "first": "About $129 to $199",
   "ladder": "Gut health membership",
   "learn": "Copy the quiz entry"
  },
  {
   "name": "Mito Health",
   "url": "https://mitohealth.com",
   "entry": "Straight to test",
   "first": "$249 ($199 members)",
   "ladder": "$9/month membership",
   "learn": "A small membership makes the test feel cheaper"
  }
 ],
 "gap": {
  "everyone": [
   "Lead with lab science",
   "Send ads straight to the test",
   "Leave parents alone with a report"
  ],
  "nobody": [
   "Teaches parents live every week",
   "Turns results into a week-1 plan",
   "Sells the test as the next step after learning"
  ],
  "you": [
   "$100 under the leader",
   "An app that guides the changes",
   "A founder parents can see"
  ],
  "line": "The gut test that comes with a weekly live class and a plain-English plan."
 },
 "copy": {
  "headline": "Why your child's tummy aches keep coming back",
  "sub": "A no-cost 45-minute class for parents, every Tuesday at 8pm."
 },
 "thisWeek": [
  "Add the 1-year plan as an upsell after checkout",
  "Book your first live class and write its page",
  "Write the 7 follow-up emails",
  "Point your ads at the class",
  "Message 3 gut-health coaches about an affiliate deal"
 ],
 "sources": [
  {
   "label": "Tiny Health: tests and memberships",
   "url": "https://www.tinyhealth.com/membership"
  },
  {
   "label": "Tiny Health: upgrade offer",
   "url": "https://www.tinyhealth.com/tiny-upgrade-summer-reset"
  },
  {
   "label": "InnerBuddies: kids' test guide and quiz",
   "url": "https://www.innerbuddies.com/blogs/gut-health/microbiome-test-for-children"
  },
  {
   "label": "Mito Health: test and $9/month membership",
   "url": "https://mitohealth.com/products/tinyhealth-gut-health-test"
  }
 ]
};
