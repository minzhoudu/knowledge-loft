import { neon } from '@neondatabase/serverless';
import { BOARD_SIZE, type Entry } from './rules';

/**
 * Where the arcade's scores live. Server only (the scores API).
 *
 * In production: Postgres (Neon), one table, created by db/schema.sql.
 * DATABASE_URL comes from the host's settings (Vercel adds it when you
 * connect a Neon database), or .env.local to use the real one locally.
 *
 * Without DATABASE_URL in development, an in-memory list stands in, so the
 * leaderboard works out of the box; it's gone when the dev server restarts.
 * Without it in production there's no leaderboard at all (the cabinet just
 * shows its own best), rather than a list that empties now and then: a
 * serverless host runs many short-lived copies of the server, each with its
 * own memory.
 *
 * Why Neon's driver: a normal Postgres client keeps a TCP connection open,
 * but serverless functions come and go by the request, and thousands of
 * them would each open their own. This driver sends each query as one HTTP
 * request instead: nothing to keep open, nothing to run out of.
 */

export type Store = {
    /** The top of the board, best first (ties: whoever got there first). */
    top(): Promise<Entry[]>;
    /**
     * Add a run's score. Each run counts once: a run id that's already in
     * returns null. Otherwise, where it landed on the board (0 = first), or
     * -1 if it didn't make it.
     */
    add(runId: string, initials: string, score: number): Promise<{ rank: number } | null>;
};

export function getStore(): Store | null {
    const url = process.env.DATABASE_URL;
    if (url) return postgres(url);
    if (process.env.NODE_ENV === 'development') return memory;
    return null;
}

function postgres(url: string): Store {
    // Tagged templates send the values separately from the SQL text (a
    // parameterised query), so nothing a visitor sends is ever run as SQL.
    const sql = neon(url);
    const top = async () =>
        (await sql`
            select initials, score from arcade_scores
            order by score desc, created_at asc
            limit ${BOARD_SIZE}
        `) as Entry[];
    return {
        top,
        async add(runId, initials, score) {
            const inserted = await sql`
                insert into arcade_scores (run_id, initials, score)
                values (${runId}, ${initials}, ${score})
                on conflict (run_id) do nothing
                returning id
            `;
            if (!inserted.length) return null;
            const id = inserted[0].id as string;
            const board = (await sql`
                select id from arcade_scores
                order by score desc, created_at asc
                limit ${BOARD_SIZE}
            `) as { id: string }[];
            return { rank: board.findIndex((r) => String(r.id) === String(id)) };
        },
    };
}

type Row = Entry & { runId: string; at: number };
// On globalThis, so editing a file (hot reload re-runs modules) keeps the scores.
const rows: Row[] = ((globalThis as { __arcadeScores?: Row[] }).__arcadeScores ??= []);
const ranked = () => [...rows].sort((a, b) => b.score - a.score || a.at - b.at);

const memory: Store = {
    async top() {
        return ranked()
            .slice(0, BOARD_SIZE)
            .map(({ initials, score }) => ({ initials, score }));
    },
    async add(runId, initials, score) {
        if (rows.some((r) => r.runId === runId)) return null;
        rows.push({ runId, initials, score, at: Date.now() });
        const rank = ranked().findIndex((r) => r.runId === runId);
        return { rank: rank < BOARD_SIZE ? rank : -1 };
    },
};
