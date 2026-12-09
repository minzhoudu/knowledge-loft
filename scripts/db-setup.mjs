// Create the database's tables (db/schema.sql) in the database DATABASE_URL
// points at. Run with `pnpm db:setup`, which loads .env.local first.

import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';

const url = process.env.DATABASE_URL;
if (!url) {
    console.error('DATABASE_URL is not set: add it to .env.local (see the README).');
    process.exit(1);
}

const sql = neon(url);
const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');
// One statement per request: drop the comments, split on the semicolons.
const statements = schema
    .replace(/--.*$/gm, '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
for (const statement of statements) await sql.query(statement);
console.log(`Database ready (${statements.length} statements).`);
