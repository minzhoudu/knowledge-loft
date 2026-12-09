---
title: 'TIL: NULLS NOT DISTINCT'
kind: til
area: backend
summary: A Postgres unique constraint treats every null as different, unless you tell it not to.
updated: 2026-12-09
---

Shared default rows have `user_id = null`, and each user has their own copies. I wanted codes unique per owner, defaults included:

```sql
unique (user_id, code)
```

But in SQL, null isn't equal to null, so two shared rows with the same code both pass. Postgres 15 added a fix:

```sql
unique nulls not distinct (user_id, code)
```

Now all the null-owner rows count as one owner, and the seed's `on conflict do nothing` works for the shared rows too.
