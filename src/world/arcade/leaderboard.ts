import { makesBoard, type Entry } from '@/leaderboard/rules';

/**
 * The cabinet's side of the high-score table: fetching the board, getting
 * a ticket when a game starts, and sending in a score (see the scores API).
 *
 * The game (game.ts) stays plain and offline: it only asks this object
 * whether a score makes the board, hands over the initials, and reads the
 * entries to draw them. Everything here fails quietly: no network, no
 * database, and the cabinet is just a cabinet with its own best score.
 */

export type Scores = {
    /** A game is starting: get its ticket. */
    start(): void;
    /** Whether this score goes on the board (it needs the board, and a ticket for this run). */
    qualifies(score: number): boolean;
    submit(initials: string, score: number): void;
    /** The top ten, or null when there's no board (offline, or not loaded yet). */
    readonly entries: readonly Entry[] | null;
    /** Where your last score landed on the board, or -1. */
    readonly mine: number;
    readonly saving: boolean;
};

let entries: Entry[] | null = null;
let ticket: Promise<string | null> | null = null;
let haveTicket = false;
let mine = -1;
let saving = false;

/** Load (or refresh) the board. */
export async function loadBoard() {
    try {
        const res = await fetch('/api/arcade/scores', { cache: 'no-store' });
        const data = (await res.json()) as { entries: Entry[] | null };
        entries = data.entries;
    } catch {
        // offline: keep whatever we had
    }
}

export const scores: Scores = {
    start() {
        mine = -1;
        haveTicket = false;
        ticket = fetch('/api/arcade/run', { method: 'POST' })
            .then((r) => (r.ok ? r.json() : null))
            .then((d: { ticket?: string } | null) => {
                haveTicket = !!d?.ticket;
                return d?.ticket ?? null;
            })
            .catch(() => null);
    },
    qualifies(score) {
        return !!entries && haveTicket && makesBoard(score, entries);
    },
    submit(initials, score) {
        const pending = ticket;
        ticket = null;
        haveTicket = false;
        if (!pending) return;
        saving = true;
        pending
            .then(async (t) => {
                if (!t) return;
                const res = await fetch('/api/arcade/scores', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ticket: t, initials, score }),
                });
                if (!res.ok) return;
                const data = (await res.json()) as { entries: Entry[]; rank: number };
                entries = data.entries;
                mine = data.rank;
            })
            .catch(() => {})
            .finally(() => (saving = false));
    },
    get entries() {
        return entries;
    },
    get mine() {
        return mine;
    },
    get saving() {
        return saving;
    },
};
