---
title: 'Case: corner joints in steel'
kind: case
area: craft
summary: Teaching a drawing app how welders really join tubes, so the cut list gives true lengths and saw angles.
updated: 2026-12-09
---

**Project:** Dad's Workshop, a CAD and quoting tool for a metal shop.

## The problem

Bars were stored as two endpoints on the centreline. That's fine for a sketch, but a welder cuts real tubes: a 45° miter has a long outer edge and a short inner one, and a crosspiece that stops against a post is shorter than the distance between the post centres. A cut list that ignores this sends you to the saw with wrong numbers.

## The approach

- **Store intent, not geometry.** Each end only carries a flag: mitered, or "fit" (cut to lie flat against whatever it touches). The actual cut is worked out every time from the pieces around it, so it follows when bars move or stretch.
- **One formula for any angle.** The miter plane bisects the corner. With unit directions from the corner, the end reaches `k·s` past the centreline at section offset `s`, where `|k| = cot(φ/2)` and the saw angle is `90° − φ/2`. A 1000 mm frame of 40 mm tube gives 1000 outer and 920 inner. An equilateral triangle gives 60° cuts.
- **Butt joints at any angle, and T joints.** The stopping piece ends where its centreline meets the other piece's facing side, with a slanted cut when it isn't square. Angles sharper than 15° are refused.
- **Three pieces at one corner.** Mitering every pair at a table corner gave three flagged ends that each picked a different partner. Now one pair is mitered per meeting point (the two flattest), and the third stops square under them, like a real leg under a mitered top.
- **One definition of how a section is turned**, shared by the cut maths and the 3D view, so the two can never disagree.

## Result

The cut list shows "gerung 45° / 45° · unutra 920", the 2D and 3D views draw slanted ends, and every ready-made template was audited by a script to be weldable as drawn.
