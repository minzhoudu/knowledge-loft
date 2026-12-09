---
title: 'TIL: keep clicked content still'
kind: til
area: frontend
summary: When a click changes the layout above it, measure at the click and scroll the difference back before paint.
updated: 2026-12-09
---

Picking a row in a parts table changed a panel _above_ it from many fields to a short summary. The table moved about 120 px, the next Ctrl+click hit a different row, and Backspace deleted the wrong piece. The browser's scroll anchoring didn't help.

The fix: on `pointerdown` or `keydown` inside the table, remember its position on screen. For the next 700 ms, a `useLayoutEffect` with no dependencies (it runs after every render, before paint) scrolls the window by however much the table moved.

My first version compared with the position from the last render. After the user scrolled (which causes no render), that value was stale and one click threw the page 1000 px. The anchor must be measured **at the interaction**, and expire soon after, so unrelated later renders never move the page.
