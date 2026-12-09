---
title: 'Case: live steel prices'
kind: case
area: backend
summary: Keeping a price list current from a shop's public pages, politely and without trusting every number.
updated: 2026-12-09
---

**Project:** Dad's Workshop, a CAD and quoting tool for a metal shop.

## The problem

A quote is only as good as its steel prices, and they move. Typing 30+ prices from a shop's website by hand is the kind of chore that never happens, so the quotes drift.

## The approach

- **Be a good guest.** The shop's `robots.txt` asks for 10 seconds between requests, so requests run one at a time with that delay per host.
- **Read listings, not products.** Four category pages carry every tube and angle with its price, so 30+ prices cost 4 requests, and it stops early once everything is found. Product pages are only a fallback.
- **Compare in the shop's unit.** The shop sells by the bar; the app thinks in din/kg. Comparing after converting and rounding showed eleven tubes "changed" from 144.0 to 144.0. Comparing bar prices within 0.5 din fixed it.
- **Don't trust a big jump.** A change over 40% is held as suspicious with an "apply anyway" button, unless the old price was only an estimate.
- **Let people overrule it.** Every price has a source (estimate, manual, shop), a date that turns amber after 60 days, and a lock. Locked prices aren't looked up.

## Result

One button refreshes the whole price list and reports what changed, what stayed and what wasn't found.
