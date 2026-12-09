import { limiter } from '@/leaderboard/rate-limit';
import { getStore } from '@/leaderboard/store';
import { issueTicket } from '@/leaderboard/ticket';

/**
 * POST /api/arcade/run: a game of Puncture Run is starting. Returns a
 * signed ticket (see leaderboard/ticket.ts) that comes back with the score.
 */

// A game takes at least a few seconds; 30 starts in 10 minutes is plenty.
const allow = limiter(30, 10 * 60 * 1000);

export async function POST(request: Request) {
    if (!getStore()) return Response.json({ error: 'offline' }, { status: 503 });
    if (!allow(request)) return Response.json({ error: 'slow-down' }, { status: 429 });
    const ticket = issueTicket();
    if (!ticket) return Response.json({ error: 'offline' }, { status: 503 });
    return Response.json({ ticket });
}
