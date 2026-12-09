---
title: "Case: Dad's Workshop"
kind: case
area: frontend
summary: A small CAD and quoting tool for my dad's metal shop, from sketch to cut list to customer quote.
updated: 2026-12-09
---

**Project:** Dad's Workshop (Ćaletova radionica), a web app for a one-man metal fabrication shop.

## The problem

My dad welds gates, fences, railings, table frames, stairs and car trailers. Every job started as a pencil sketch and a lot of hand calculation: how many 6 m bars to buy, how to cut them, how long the work takes, what to charge. Mistakes in that chain cost real steel.

## The approach

- **Everything is a straight bar.** A project is a list of bars, each a steel profile and two 3D endpoints. That one model is enough to draw blueprints in any view, compute cut lengths, weights and prices, and edit with the mouse. Welded steel work is almost entirely straight sections.
- **Ready-made projects are pure functions.** A gate, a trailer or a staircase is a generator: parameters in, bars and hardware out. The browser runs it live while you type; the server runs it again on save, so stored bars never come from the client.
- **A drawing editor built for steel.** Snapping to the sides of tubes, equal-gap guides, working planes, real miter and butt joints with saw angles, and stretching a frame by typing a new size.
- **A 3D view** with the real tube sections, exploded view and a tape measure.
- **The paperwork.** A cut list with a cutting plan for 6 m bars, a shop sheet to print, and a customer quote that never shows overhead or markup.
- **Live prices** pulled politely from a steel shop's public listings.

## Result

Pick a template and type the sizes, or draw it piece by piece, and the arithmetic is done: blueprint, cutting plan, shop sheet and quote, ready to print. It runs on Next.js 16, React 19, Drizzle and Postgres, with accounts so each user keeps their own projects and prices.
