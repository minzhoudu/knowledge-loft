---
title: 'Building for one real user'
kind: note
area: craft
summary: What building software for my dad, a welder, taught me about defaults, words and trust.
updated: 2026-12-09
---

Dad's Workshop has exactly one demanding user: my dad, who welds for a living and has no patience for software. Every feature was tried by him, and his reactions were the best design review I've had.

## Follow the habits people already have

The selection rectangle first used AutoCAD's rule: drag right to pick pieces fully inside, drag left to pick anything touched. He reported it as a bug, "left to right skips most things", even with a hint explaining it. He knows Windows, where direction doesn't matter. Now it picks whatever it touches either way, and the CAD mode sits behind Alt.

## Speak their language, literally

Columns of `A·X, B·Y` meant nothing to him. The parts table now leads with length and a direction in words ("upright", "level, left to right", "slanted, 30°"), with coordinates behind a "show position" button. The app speaks Serbian, plurals included.

## Make losing work impossible

He forgot to save and lost a drawing. One loss is enough to stop trusting a tool, so everything now saves itself a second after each change.

## Don't move things he didn't move

A table that jumped under the pointer could make him delete the wrong piece. A 3D camera that refitted itself on every slider move threw away his zoom. Both were fixed by doing less: things stay where the user put them.

## Hide what the customer shouldn't see

The first text quote showed overhead and markup. The printed quote now folds them into material and labour, and the numbers still add up to the total.

## Write it down

Every feature, bug and lesson went into a running notes file as I built it. Several books on this shelf came straight from it.
