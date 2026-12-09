-- The site's database. Safe to run again: it only creates what's missing.
-- Run it with `pnpm db:setup` (reads DATABASE_URL from .env.local), or
-- paste it into the Neon console's SQL editor.

-- Puncture Run's high scores (the lobby arcade).
create table if not exists arcade_scores (
    id bigint generated always as identity primary key,
    -- The run's id from its ticket: a run can only be scored once.
    run_id uuid not null unique,
    initials char(3) not null check (initials ~ '^[A-Z]{3}$'),
    score integer not null check (score > 0),
    created_at timestamptz not null default now()
);

-- The board's query: best first, ties to whoever got there first. With this
-- index, Postgres reads the top ten straight off it instead of sorting the
-- whole table.
create index if not exists arcade_scores_board on arcade_scores (score desc, created_at asc);
