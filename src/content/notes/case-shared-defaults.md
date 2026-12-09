---
title: 'Case: accounts on shared data'
kind: case
area: backend
summary: Adding sign-in to a single-user app where every user starts from the same templates and prices.
updated: 2026-12-09
---

**Project:** Dad's Workshop, a CAD and quoting tool for a metal shop.

## The problem

The app started with one user and one price list. Adding accounts meant each user needs their own projects, prices and settings, while templates and default prices stay shared, and new templates or catalog items must still reach people who signed up long ago.

## The approach

- **A null owner means "shared".** Projects, profiles, catalog items and settings got a `user_id`. Rows without one are the defaults, and templates are read-only: saving one makes your own copy.
- **Copy on sign-up.** A Better Auth `user.create.after` hook copies the shared price list and settings. Those hooks run after the sign-up transaction commits, so the foreign key is safe. If a user somehow has no settings, the next load provisions them again.
- **Refer by code, not id.** Every user has rows with the same codes (`PR-60x40x3`), so generators and drawings name profiles by code, and saving maps codes to that owner's ids.
- **Unique per owner, defaults included.** The key became `(user_id, code)` with `NULLS NOT DISTINCT`, because plain Postgres treats every null as different and would allow duplicate shared rows.
- **New defaults find old users.** Each deploy copies any shared row a user is missing, by code, `on conflict do nothing`. It only fills gaps and never touches their prices.
- **Check on every layer.** The proxy only looks for a session cookie; pages load the user; every Server Action checks the user again and filters by `user_id`, because actions are public endpoints. Someone else's project answers like a missing one.

## Result

Templates and default prices stayed shared, each user's edits stay theirs, and the first user to register inherited the projects made before accounts existed.
