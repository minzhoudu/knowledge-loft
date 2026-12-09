---
title: 'TIL: one extrusion, many bars'
kind: til
area: frontend
summary: Draw hundreds of steel tubes in three.js from one 1 mm extrusion per profile.
updated: 2026-12-09
---

Every bar in Dad's Workshop is two 3D points and a profile. For the 3D view I don't build a mesh per bar.

Each profile's real cross-section (square or round tube, L angle, U channel, flat bar) is extruded over **1 mm**, once. Each bar reuses that geometry with a matrix that points its local Z along the bar and scales Z to the bar's length.

Scaling only along the extrusion axis never distorts the section, so a 6 m bar and a 40 mm stub share one geometry. Mitered ends clone it and move only the end vertices.

Outlines come from `EdgesGeometry` with a 25° threshold, so round tubes get no facet lines. With `frameloop="demand"`, the canvas renders only when something changes.
