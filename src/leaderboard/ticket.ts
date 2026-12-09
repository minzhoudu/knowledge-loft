import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

/**
 * Run tickets: the server's note of when a game started. Server only.
 *
 * The browser can't be trusted with the score, but the server can at least
 * know how long the run took: it hands out a ticket when the game starts,
 * and the score comes back with it. A minute-long run can't score like an
 * hour-long one (see plausibleScore in rules.ts), and each ticket counts
 * once.
 *
 * Storing tickets would need the database for every game started, scored
 * or not. Instead the ticket carries its own facts (a run id and the start
 * time), signed with a secret only the server knows (HMAC-SHA256). Change
 * one digit of the time and the signature no longer matches; making a new
 * signature takes the secret. The same idea as a JWT, without the library.
 */

/** A ticket is good for an hour: longer than anyone's best run. */
const MAX_AGE_MS = 60 * 60 * 1000;

function secret() {
    const s = process.env.ARCADE_SECRET;
    if (s) return s;
    // Locally, any fixed string will do. In production a guessable secret
    // would let anyone sign their own tickets, so there it must be set.
    return process.env.NODE_ENV === 'development' ? 'local-dev-only' : null;
}

export function hasSecret() {
    return secret() !== null;
}

const sign = (payload: string, key: string) =>
    createHmac('sha256', key).update(payload).digest('base64url');

export function issueTicket(now = Date.now()) {
    const key = secret();
    if (!key) return null;
    const payload = Buffer.from(JSON.stringify({ run: randomUUID(), at: now })).toString(
        'base64url',
    );
    return `${payload}.${sign(payload, key)}`;
}

/** The run a ticket is for and how long ago it started, or null if it's not genuine or too old. */
export function readTicket(ticket: string, now = Date.now()) {
    const key = secret();
    const [payload, signature] = ticket.split('.');
    if (!key || !payload || !signature) return null;
    const expected = Buffer.from(sign(payload, key));
    const given = Buffer.from(signature);
    // A constant-time compare: an ordinary === stops at the first wrong
    // character, and timing that could leak the signature bit by bit.
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    try {
        const { run, at } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as {
            run: string;
            at: number;
        };
        const age = now - at;
        if (typeof run !== 'string' || !(age >= 0 && age <= MAX_AGE_MS)) return null;
        return { run, seconds: age / 1000 };
    } catch {
        return null;
    }
}
