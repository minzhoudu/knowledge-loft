---
title: 'TIL: printing with a portal'
kind: til
area: frontend
summary: Print a clean A4 sheet or PDF from a React app with no PDF library.
updated: 2026-12-09
---

For shop sheets and customer quotes, I skipped PDF libraries and server rendering. The browser's print dialog already offers "Save as PDF", on phones too.

The trick is not to restyle the app for paper. The sheet renders twice: once in an on-screen preview, and once through `createPortal` straight into `<body>` as `.print-root`. The print CSS then hides everything else, roughly:

```css
@media print {
  body > *:not(.print-root) {
    display: none;
  }
  @page {
    size: A4;
    margin: 12mm;
  }
  .print-root {
    print-color-adjust: exact;
  }
}
```

It prints exactly what's on screen, saved or not. To check the layout without printing, copy the `@media print` rules into a screen `<style>`.
