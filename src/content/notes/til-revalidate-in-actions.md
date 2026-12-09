---
title: 'TIL: revalidatePath in actions'
kind: til
area: frontend
summary: Any revalidatePath in a Next.js Server Action re-renders the page you're on.
updated: 2026-12-09
---

In a Next.js Server Action, calling `revalidatePath` for **any** path, even `/`, marks the action as having revalidated, and its response then carries a fresh render of the **current** page.

That's usually what you want after a form submit. For autosave it was a disaster: the fresh render remounted my editor every second, losing edit mode, the selection and undo history.

The fix: autosave calls the action with `{ quiet: true }`, which skips `revalidatePath`. Because the client's router cache is now stale, the editor revalidates once when it unmounts, so going back shows the saved version.

I confirmed the behaviour in Next's own source (`action-handler.js`) rather than guessing. With Next.js 16 changing fast, the code in `node_modules` is the real documentation.
