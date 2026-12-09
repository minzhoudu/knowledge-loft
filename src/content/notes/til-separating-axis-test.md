---
title: 'TIL: the separating axis test'
kind: til
area: frontend
summary: A quick, exact way to tell whether two convex shapes overlap, used for drag-to-select.
updated: 2026-12-09
---

A selection rectangle should pick every piece it touches. A tube drawn at an angle is a slanted quad, so "does its bounding box overlap the rectangle?" picks pieces it doesn't touch.

The **separating axis theorem**: two convex shapes don't overlap if and only if there's a line you can project both onto where their shadows don't overlap. For polygons you only need to try the axes perpendicular to their edges.

For a rectangle and a quad that's just four axes: x, y and the quad's two edge normals. Project both shapes on each, compare the min and max, and if any pair is disjoint, they don't touch. Otherwise they do.

"Fully inside" is simpler: every corner of the quad is in the rectangle.
