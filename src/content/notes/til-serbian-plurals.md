---
title: 'TIL: Serbian plurals in code'
kind: til
area: frontend
summary: Serbian has three plural forms, chosen by the last digits of the number.
updated: 2026-12-09
---

English has "1 bar, 2 bars". Serbian has three forms: **1 šipka, 3 šipke, 5 šipki**. The app once said "1 šipki", which reads as broken.

The rule looks at the last digits:

- ends in 1, but not 11 → one (`21 deo`)
- ends in 2–4, but not 12–14 → few (`3 dela`, `24 dela`)
- everything else → many (`5 delova`, `11 delova`)

```ts
function plural(n: number, one: string, few: string, many: string) {
  const d = n % 10;
  const dd = n % 100;
  if (d === 1 && dd !== 11) return one;
  if (d >= 2 && d <= 4 && (dd < 12 || dd > 14)) return few;
  return many;
}
```

`Intl.PluralRules('sr')` gives the same categories ("one", "few", "other") if you'd rather not write it.
