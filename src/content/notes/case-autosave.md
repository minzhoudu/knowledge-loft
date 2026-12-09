---
title: 'Case: autosave that keeps state'
kind: case
area: frontend
summary: Saving every change in the background without throwing away the editor's mode, selection and undo history.
updated: 2026-12-09
---

**Project:** Dad's Workshop, a CAD and quoting tool for a metal shop.

## The problem

My dad forgot to press Save and lost his work. Autosave was the obvious fix, but the page remounted its workspace on every save (`key={id-updatedAt}`, a simple way to get fresh server data). Saving every second would have thrown him out of edit mode, cleared his selection and wiped undo, every second.

## The approach

- **A quiet save.** The Server Action takes `{ quiet: true }` and skips `revalidatePath`. In Next.js, _any_ `revalidatePath` inside an action makes the response re-render the current page, which remounts everything. I confirmed it in Next's own action handler.
- **Revalidate on the way out.** Quiet saves leave the router cache stale, so when the workspace unmounts it flushes a pending save or revalidates the project. Going back shows the saved version.
- **Debounce, one save in flight.** Save 1 s after the last change. While a save is running, only the newest payload waits. A save marks the project clean only if what it saved is still the latest.
- **Flush when it matters.** "Done" and leaving the page save right away; `beforeunload` warns only in the second between a change and its save.
- **Cancel still works.** The edits may already be stored, so Cancel saves the restored snapshot again.
- **UI state lives outside React.** View and zoom sit in a small module store per project, so even a real remount lands where you were.

## Result

Status reads "Čuvam…", then "Sačuvano ✓ 16:55", or "⚠ Nije sačuvano" with a retry button. No more lost drawings, and editing never notices a save happened.
