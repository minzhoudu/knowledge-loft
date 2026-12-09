---
title: 'Migrations in the deploy'
kind: note
area: backend
summary: Shipping database changes on Vercel and Neon without running scripts by hand.
updated: 2026-12-09
---

On Dad's Workshop I stopped running migrations by hand. The build does it, and it's safer for it.

## How it runs

`npm run build` runs a small deploy script before `next build`. On a production deploy it applies the Drizzle migrations, then an idempotent seed (shared defaults and templates, `on conflict do nothing`). If a migration fails, the build fails, and Vercel keeps serving the previous deployment.

I chose this over a GitHub Action, which would race Vercel's own deploy.

## Previews don't migrate

Preview builds of the `dev` branch skip it, because they may share the production database. The catch: a preview with code that needs a new column fails until `main` is deployed, since Drizzle selects every column it knows about.

## Expand, then contract

The old deployment keeps serving traffic while the new one builds, so for a while old code runs against the new schema. Migrations must be backward compatible: add columns with defaults first, and drop or rename only in a later release.

## Pooled for the app, direct for migrations

On Neon, the app uses the pooled URL (PgBouncer, host ending in `-pooler`), because every serverless instance opens connections and would exhaust Postgres. Migrations use the direct URL: transaction-mode pooling keeps no session state, and migration tools may need `SET` or advisory locks.

## Read what the tool generates

drizzle-kit turned a fixed `id = 1` into `serial` as `ALTER COLUMN id SET DATA TYPE serial`, which Postgres rejects. I rewrote it by hand as a sequence, `setval` and a default.
