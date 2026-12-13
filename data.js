/* Generated from endorsement_catalog.json plus the areas of operation. Edit freely; bump DATA_VERSION when you change it. */
window.DATA_VERSION=1;
window.CATALOG={
 "title": "Endorsement catalog (PPL, Instrument, CPL)",
 "generated": "2026-12-11",
 "source": "Built from NAFI/Sporty's Instructor Guide to FAA Endorsements REV 2.0 (2025). Not yet compared line by line with AC 61-65K (issued 2025-11-14). Entries with verify:true were not in that guide and need checking against the regulation or AC.",
 "notes": [
  "No endorsement wording is included; copy the signed text from AC 61-65K.",
  "Countdown rule used for calendar-month items is conservative: given date plus N months. Confirm how each window is counted.",
  "retentionYears 3 follows 14 CFR 61.189(c) for solo and test endorsements and is applied to all entries; citizenship documents use 5 years (49 CFR 1552.7)."
 ],
 "endorsements": [
  {
   "id": "citizenship",
   "category": "Student pilot: solo",
   "ratings": [
    "PPL"
   ],
   "name": "U.S. citizenship verification",
   "far": [
    "49 CFR 1552.7(a)"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 5,
   "note": "Keep a copy of the document for 5 years, or make the endorsement in the student's and the instructor's logbooks"
  },
  {
   "id": "presolo-knowledge",
   "category": "Student pilot: solo",
   "ratings": [
    "PPL"
   ],
   "name": "Pre-solo aeronautical knowledge test",
   "far": [
    "14 CFR 61.87(b)"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3
  },
  {
   "id": "presolo-training",
   "category": "Student pilot: solo",
   "ratings": [
    "PPL"
   ],
   "name": "Pre-solo flight training",
   "far": [
    "14 CFR 61.87(c)(1)-(2)"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3
  },
  {
   "id": "solo-initial",
   "category": "Student pilot: solo",
   "ratings": [
    "PPL"
   ],
   "name": "Solo flight, initial 90-day",
   "far": [
    "14 CFR 61.87(n)"
   ],
   "validity": {
    "type": "days",
    "value": 90,
    "from": "date_given"
   },
   "retentionYears": 3
  },
  {
   "id": "solo-renewal",
   "category": "Student pilot: solo",
   "ratings": [
    "PPL"
   ],
   "name": "Solo flight, each additional 90-day period",
   "far": [
    "14 CFR 61.87(p)"
   ],
   "validity": {
    "type": "days",
    "value": 90,
    "from": "date_given"
   },
   "retentionYears": 3,
   "repeats": true
  },
  {
   "id": "solo-night",
   "category": "Student pilot: solo",
   "ratings": [
    "PPL"
   ],
   "name": "Pre-solo flight training at night",
   "far": [
    "14 CFR 61.87(o)"
   ],
   "validity": {
    "type": "days",
    "value": 90,
    "from": "training_date"
   },
   "retentionYears": 3,
   "note": "Counted from the date the night training was received"
  },
  {
   "id": "solo-tol-25nm",
   "category": "Student pilot: solo",
   "ratings": [
    "PPL"
   ],
   "name": "Solo takeoffs and landings at another airport within 25 NM",
   "far": [
    "14 CFR 61.93(b)(1)"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3
  },
  {
   "id": "solo-xc-general",
   "category": "Student pilot: solo",
   "ratings": [
    "PPL"
   ],
   "name": "Solo cross-country, general",
   "far": [
    "14 CFR 61.93(c)(1)-(2)"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3
  },
  {
   "id": "solo-xc-specific",
   "category": "Student pilot: solo",
   "ratings": [
    "PPL"
   ],
   "name": "Solo cross-country, specific flight",
   "far": [
    "14 CFR 61.93(c)(3)"
   ],
   "validity": {
    "type": "perFlight"
   },
   "retentionYears": 3
  },
  {
   "id": "solo-xc-repeated",
   "category": "Student pilot: solo",
   "ratings": [
    "PPL"
   ],
   "name": "Repeated solo cross-country within 50 NM",
   "far": [
    "14 CFR 61.93(b)(2)"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3,
   "note": "Per route"
  },
  {
   "id": "solo-classb",
   "category": "Student pilot: solo",
   "ratings": [
    "PPL"
   ],
   "name": "Solo flight in Class B airspace",
   "far": [
    "14 CFR 61.95(a)"
   ],
   "validity": {
    "type": "days",
    "value": 90,
    "from": "date_given",
    "verify": true
   },
   "retentionYears": 3
  },
  {
   "id": "solo-classb-airport",
   "category": "Student pilot: solo",
   "ratings": [
    "PPL"
   ],
   "name": "Solo flight to, from or at an airport in Class B airspace",
   "far": [
    "14 CFR 61.95(b)(1)",
    "14 CFR 91.131(b)(1)"
   ],
   "validity": {
    "type": "days",
    "value": 90,
    "from": "date_given",
    "verify": true
   },
   "retentionYears": 3
  },
  {
   "id": "ppl-knowledge",
   "category": "Private pilot",
   "ratings": [
    "PPL"
   ],
   "name": "Aeronautical knowledge test",
   "far": [
    "14 CFR 61.35(a)(1)",
    "61.103(d)",
    "61.105"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3,
   "result": true,
   "resultValidity": {
    "type": "calendarMonths",
    "value": 24,
    "verify": true
   }
  },
  {
   "id": "ppl-practical",
   "category": "Private pilot",
   "ratings": [
    "PPL"
   ],
   "name": "Flight proficiency / practical test",
   "far": [
    "14 CFR 61.103(f)",
    "61.107",
    "61.109"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3,
   "result": true
  },
  {
   "id": "ppl-prereq",
   "category": "Private pilot",
   "ratings": [
    "PPL"
   ],
   "name": "Prerequisites for practical test",
   "far": [
    "14 CFR 61.39(a)"
   ],
   "validity": {
    "type": "calendarMonths",
    "value": 2,
    "verify": false
   },
   "retentionYears": 3
  },
  {
   "id": "ifr-knowledge",
   "category": "Instrument rating",
   "ratings": [
    "Instrument"
   ],
   "name": "Aeronautical knowledge test",
   "far": [
    "14 CFR 61.35(a)(1)",
    "61.65(a)-(b)"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3,
   "result": true,
   "resultValidity": {
    "type": "calendarMonths",
    "value": 24,
    "verify": true
   }
  },
  {
   "id": "ifr-practical",
   "category": "Instrument rating",
   "ratings": [
    "Instrument"
   ],
   "name": "Flight proficiency / practical test",
   "far": [
    "14 CFR 61.65(a)(6)",
    "61.65(c)-(d)"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3,
   "result": true
  },
  {
   "id": "ifr-prereq",
   "category": "Instrument rating",
   "ratings": [
    "Instrument"
   ],
   "name": "Prerequisites for practical test",
   "far": [
    "14 CFR 61.39(a)"
   ],
   "validity": {
    "type": "calendarMonths",
    "value": 2,
    "verify": false
   },
   "retentionYears": 3
  },
  {
   "id": "cpl-knowledge",
   "category": "Commercial pilot",
   "ratings": [
    "CPL"
   ],
   "name": "Aeronautical knowledge test",
   "far": [
    "14 CFR 61.35(a)(1)",
    "61.123(c)",
    "61.125"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3,
   "result": true,
   "resultValidity": {
    "type": "calendarMonths",
    "value": 24,
    "verify": true
   }
  },
  {
   "id": "cpl-practical",
   "category": "Commercial pilot",
   "ratings": [
    "CPL"
   ],
   "name": "Flight proficiency / practical test",
   "far": [
    "14 CFR 61.123(e)",
    "61.127",
    "61.129"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3,
   "result": true
  },
  {
   "id": "cpl-prereq",
   "category": "Commercial pilot",
   "ratings": [
    "CPL"
   ],
   "name": "Prerequisites for practical test",
   "far": [
    "14 CFR 61.39(a)"
   ],
   "validity": {
    "type": "calendarMonths",
    "value": 2,
    "verify": false
   },
   "retentionYears": 3
  },
  {
   "id": "flight-review",
   "category": "Proficiency",
   "ratings": [
    "PPL",
    "Instrument",
    "CPL"
   ],
   "name": "Flight review",
   "far": [
    "14 CFR 61.56(a), (c)"
   ],
   "validity": {
    "type": "calendarMonths",
    "value": 24,
    "verify": true
   },
   "retentionYears": 3
  },
  {
   "id": "ipc",
   "category": "Proficiency",
   "ratings": [
    "PPL",
    "Instrument",
    "CPL"
   ],
   "name": "Instrument proficiency check",
   "far": [
    "14 CFR 61.57(d)"
   ],
   "validity": {
    "type": "calendarMonths",
    "value": 6,
    "verify": true
   },
   "retentionYears": 3
  },
  {
   "id": "wings-phase",
   "category": "Proficiency",
   "ratings": [
    "PPL",
    "Instrument",
    "CPL"
   ],
   "name": "Completion of a WINGS phase",
   "far": [
    "14 CFR 61.56(e)"
   ],
   "validity": {
    "type": "calendarMonths",
    "value": 24,
    "verify": true
   },
   "retentionYears": 3
  },
  {
   "id": "complex",
   "category": "Aircraft and ratings",
   "ratings": [
    "PPL",
    "Instrument",
    "CPL"
   ],
   "name": "Complex airplane",
   "far": [
    "14 CFR 61.31(e)"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3
  },
  {
   "id": "high-performance",
   "category": "Aircraft and ratings",
   "ratings": [
    "PPL",
    "Instrument",
    "CPL"
   ],
   "name": "High-performance airplane",
   "far": [
    "14 CFR 61.31(f)"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3
  },
  {
   "id": "pressurized",
   "category": "Aircraft and ratings",
   "ratings": [
    "PPL",
    "Instrument",
    "CPL"
   ],
   "name": "Pressurized aircraft (high-altitude)",
   "far": [
    "14 CFR 61.31(g)"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3
  },
  {
   "id": "tailwheel",
   "category": "Aircraft and ratings",
   "ratings": [
    "PPL",
    "Instrument",
    "CPL"
   ],
   "name": "Tailwheel airplane",
   "far": [
    "14 CFR 61.31(i)"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3
  },
  {
   "id": "addl-class",
   "category": "Aircraft and ratings",
   "ratings": [
    "PPL",
    "Instrument",
    "CPL"
   ],
   "name": "Additional category or class rating (other than ATP)",
   "far": [
    "14 CFR 61.63(b) or (c)"
   ],
   "validity": {
    "type": "none"
   },
   "retentionYears": 3
  },
  {
   "id": "retest",
   "category": "Test failure",
   "ratings": [
    "PPL",
    "Instrument",
    "CPL"
   ],
   "name": "Retest after failure of a knowledge or practical test",
   "far": [
    "14 CFR 61.49"
   ],
   "validity": {
    "type": "perRetake"
   },
   "retentionYears": 3
  }
 ]
};
window.AREAS={
 "PPL": {
  "source": "14 CFR 61.107(b)(1), airplane single-engine",
  "items": [
   {
    "name": "Preflight preparation",
    "far": "61.107(b)(1)(i)"
   },
   {
    "name": "Preflight procedures",
    "far": "61.107(b)(1)(ii)"
   },
   {
    "name": "Airport and seaplane base operations",
    "far": "61.107(b)(1)(iii)"
   },
   {
    "name": "Takeoffs, landings, and go-arounds",
    "far": "61.107(b)(1)(iv)"
   },
   {
    "name": "Performance maneuvers",
    "far": "61.107(b)(1)(v)"
   },
   {
    "name": "Ground reference maneuvers",
    "far": "61.107(b)(1)(vi)"
   },
   {
    "name": "Navigation",
    "far": "61.107(b)(1)(vii)"
   },
   {
    "name": "Slow flight and stalls",
    "far": "61.107(b)(1)(viii)"
   },
   {
    "name": "Basic instrument maneuvers",
    "far": "61.107(b)(1)(ix)"
   },
   {
    "name": "Emergency operations",
    "far": "61.107(b)(1)(x)"
   },
   {
    "name": "Night operations",
    "far": "61.107(b)(1)(xi)"
   },
   {
    "name": "Postflight procedures",
    "far": "61.107(b)(1)(xii)"
   }
  ]
 },
 "Instrument": {
  "source": "14 CFR 61.65(c), airplane",
  "items": [
   {
    "name": "Preflight preparation",
    "far": "61.65(c)(1)"
   },
   {
    "name": "Preflight procedures",
    "far": "61.65(c)(2)"
   },
   {
    "name": "Air traffic control clearances and procedures",
    "far": "61.65(c)(3)"
   },
   {
    "name": "Flight by reference to instruments",
    "far": "61.65(c)(4)"
   },
   {
    "name": "Navigation systems",
    "far": "61.65(c)(5)"
   },
   {
    "name": "Instrument approach procedures",
    "far": "61.65(c)(6)"
   },
   {
    "name": "Emergency operations",
    "far": "61.65(c)(7)"
   },
   {
    "name": "Postflight procedures",
    "far": "61.65(c)(8)"
   }
  ]
 },
 "CPL": {
  "source": "14 CFR 61.127(b)(1), airplane single-engine. Multiengine (61.127(b)(2)) adds Multiengine operations: add it as a custom topic.",
  "items": [
   {
    "name": "Preflight preparation",
    "far": "61.127(b)(1)(i)"
   },
   {
    "name": "Preflight procedures",
    "far": "61.127(b)(1)(ii)"
   },
   {
    "name": "Airport and seaplane base operations",
    "far": "61.127(b)(1)(iii)"
   },
   {
    "name": "Takeoffs, landings, and go-arounds",
    "far": "61.127(b)(1)(iv)"
   },
   {
    "name": "Performance maneuvers",
    "far": "61.127(b)(1)(v)"
   },
   {
    "name": "Ground reference maneuvers",
    "far": "61.127(b)(1)(vi)"
   },
   {
    "name": "Navigation",
    "far": "61.127(b)(1)(vii)"
   },
   {
    "name": "Slow flight and stalls",
    "far": "61.127(b)(1)(viii)"
   },
   {
    "name": "Emergency operations",
    "far": "61.127(b)(1)(ix)"
   },
   {
    "name": "High-altitude operations",
    "far": "61.127(b)(1)(x)"
   },
   {
    "name": "Postflight procedures",
    "far": "61.127(b)(1)(xi)"
   }
  ]
 }
};
