---
title: 'TIL: weighted snapping'
kind: til
area: frontend
summary: Snapping by fixed priority picks the wrong point; weigh the candidates and take the closest.
updated: 2026-12-09
---

My first tape measure always preferred a nearby "nice" point (a bar's end or middle). Measuring a 940 mm post gave 980.2 mm or a slanted 935.4 mm, because some point was always in range.

The fix is **closest wins, with weights**. Each candidate's distance from the pointer is multiplied by how much we like it, and the smallest result wins:

- points (ends, middles, corners) × 0.6
- points level or plumb with the start × 0.2
- edges and centrelines × 1

Nice points still win when you're near them, but a line right under the pointer beats a point a few pixels away. The same idea later handled snapping to the side of a tube that faces the bar being drawn.
