---
title: 'TIL: first-fit decreasing'
kind: til
area: backend
summary: A simple bin-packing rule that plans how to cut pieces from 6 m steel bars.
updated: 2026-12-09
---

Steel tube comes in 6 m bars. Given a list of pieces, how many bars do you buy, and how do you cut them? That's bin packing, which is NP-hard to solve perfectly, but a simple greedy rule gets close:

1. Sort the pieces longest first.
2. Put each piece in the first bar with room left, adding the saw blade's width (the kerf) per cut.
3. If none has room, start a new bar.

**First-fit decreasing** never uses more than about 11/9 of the optimal number of bars, and on real cut lists it's usually at or near the best possible. Pieces longer than a bar are flagged for a splice.

The printed plan groups the result the way a welder reads it: "8 × 740", and "Bars 1–7" when several bars are cut the same.
