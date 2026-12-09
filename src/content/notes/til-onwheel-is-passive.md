---
title: 'TIL: onWheel is passive'
kind: til
area: frontend
summary: React's onWheel can't stop the page from scrolling; zooming a canvas needs a native listener.
updated: 2026-12-09
---

Zooming a drawing with the mouse wheel also scrolled the page. `e.preventDefault()` in React's `onWheel` did nothing, with a console warning.

React attaches wheel and touch listeners as **passive**, which promises the browser they'll never cancel scrolling, so the browser can scroll without waiting for JavaScript. A passive listener can't call `preventDefault`.

The fix is a native listener added in an effect:

```ts
el.addEventListener('wheel', onWheel, { passive: false });
```

Same trick for two-finger gestures on phones: a non-passive `touchmove` cancels only when two touches are down, so one finger still scrolls the page.
