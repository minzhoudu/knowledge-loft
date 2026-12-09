import { connection } from 'next/server';
import { z } from 'zod';
import { limiter } from '@/leaderboard/rate-limit';
import { allowedInitials, INITIALS, plausibleScore } from '@/leaderboard/rules';
import { getStore } from '@/leaderboard/store';
import { hasSecret, readTicket } from '@/leaderboard/ticket';

/**
 * The arcade's high-score table.
 *
 * GET /api/arcade/scores: the top ten, best first.
 * POST /api/arcade/scores: add a score ({ ticket, initials, score }).
 *
 * The board is read fresh from the database on every request, not cached:
 * the query is tiny (ten rows off an index), it's only asked for when
 * someone's in the lobby, and a cached board would hide your own new score
 * for a while after you'd set it.
 *
 * A score is accepted only with a genuine ticket from when the run started
 * (POST /api/arcade/run), once per ticket, and only if it's possible in the
 * time since. The browser checks the same rules first (leaderboard/rules.ts)
 * so honest players never see a rejection; these checks are for the rest.
 */

export async function GET() {
    // Make it clear this is per-request (no prerendering at build time):
    // without a database, nothing here would tell Next.js otherwise.
    await connection();
    const store = getStore();
    if (!store || !hasSecret()) return Response.json({ entries: null });
    try {
        return Response.json({ entries: await store.top() });
    } catch {
        return Response.json({ entries: null }); // database down: no board for now
    }
}

const Body = z.object({
    ticket: z.string().max(500),
    initials: z.string().regex(INITIALS),
    score: z.number().int().min(1).max(10_000_000),
});

const allow = limiter(30, 10 * 60 * 1000);

export async function POST(request: Request) {
    const store = getStore();
    if (!store) return Response.json({ error: 'offline' }, { status: 503 });
    if (!allow(request)) return Response.json({ error: 'slow-down' }, { status: 429 });

    const parsed = Body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: 'bad-request' }, { status: 400 });
    const { ticket, initials, score } = parsed.data;

    const run = readTicket(ticket);
    if (!run) return Response.json({ error: 'bad-ticket' }, { status: 403 });
    if (!plausibleScore(score, run.seconds)) {
        return Response.json({ error: 'implausible' }, { status: 422 });
    }
    if (!allowedInitials(initials)) {
        return Response.json({ error: 'initials' }, { status: 422 });
    }

    try {
        const added = await store.add(run.run, initials, score);
        if (!added) return Response.json({ error: 'used-ticket' }, { status: 409 });
        return Response.json({ entries: await store.top(), rank: added.rank });
    } catch {
        return Response.json({ error: 'unavailable' }, { status: 503 });
    }
}
