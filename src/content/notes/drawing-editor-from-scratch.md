---
title: 'A drawing editor from scratch'
kind: note
area: frontend
summary: When to skip the canvas library, and the pieces a domain-specific editor needs in SVG and React.
updated: 2026-12-09
---

For Dad's Workshop I built the 2D editor myself instead of using Konva, Fabric.js, tldraw or Excalidraw. Those give you pan, zoom, hit testing, dragging and undo: about a third of the job. The rest was domain logic no library has: bars stored as 3D points shown in three views, working planes, snapping to tube sides, mm dimensions, and a link to the cut list. With dozens to a few hundred pieces, SVG plus React is fast enough, and every piece stays a DOM element. A library pays off for thousands of objects (canvas) or a real 3D scene.

## The pieces that mattered

- **View mode and edit mode.** Nothing changes by accident. "Edit" takes a snapshot, "Cancel" restores it.
- **Pan and zoom live in the `viewBox`.** Wheel zoom needs a native, non-passive listener: React's `onWheel` is passive and can't stop the page from scrolling.
- **Tolerances in screen pixels.** `pxSize = max(vb.w / clientWidth, vb.h / clientHeight)` turns "8 px" into millimetres at any zoom.
- **One gesture, one undo step.** History entries carry a merge key; changes with the same key in a row replace the present instead of pushing.
- **Snapping by weighted distance**, not fixed priority (see the TIL).
- **Spacing guides like Figma.** Show the clear gap to the nearest neighbour each side, turn green when equal, and skip neighbours that touch the moving piece, or a gate's infill blocks every direction.
- **Working planes.** A side view stacks the left and right sides of a table on top of each other. Planes are found by clustering pieces whose depth ranges overlap, thickness included. Clustering by exact depth split one table side in two.
- **Measure only sideways.** Overall sizes read 1040 instead of 1000 because the bounds added half the tube's width along its own length too.

## Keep the drawing still

Any text above a canvas that changes during a drag must keep its height. A hint going from two lines to one moved the drawing 37 px under the pointer, and drawn bars came out slanted.
