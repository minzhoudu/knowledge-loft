/**
 * The arcade leaderboard's rules, shared by the cabinet (browser) and the
 * scores API (server), so both agree on what a valid entry is.
 *
 * The browser checks these to give instant feedback; the server checks them
 * again, because anything a browser sends can be made up (see the API).
 */

export type Entry = { initials: string; score: number };

/** How many scores the board shows. */
export const BOARD_SIZE = 10;

/** Three capital letters, like the arcades of old. */
export const INITIALS = /^[A-Z]{3}$/;

/**
 * Three letters leave little room for trouble, but some combinations are
 * still best kept off a public board.
 */
const BLOCKED = new Set([
    'ASS', 'CUM', 'DIK', 'DIC', 'FAG', 'FUC', 'FUK', 'FCK', 'KKK', 'NIG', 'NGR',
    'SEX', 'TIT', 'XXX', 'NAZ',
]); // prettier-ignore

export function allowedInitials(initials: string) {
    return INITIALS.test(initials) && !BLOCKED.has(initials);
}

/**
 * The most a run lasting `seconds` (on the server's clock) could honestly
 * score, worked out from the game's own numbers (game.ts):
 *
 * - Distance: the road tops out at 380 px/s, and a point is 8 px, so at
 *   most 47.5 points a second, and less while it speeds up.
 * - Spare tyres: +100 each when you have all your tyres. Rows of trouble
 *   come at most every 56 px (6.8 a second at top speed), with a spare in
 *   8% of rows: about 0.55 a second on average. Allowing for good luck,
 *   say 1 a second, plus a few.
 *
 * So 150 a second, plus 300 for a lucky start. A real game stays well under
 * it; the server rejects anything over it. It can't catch a made-up score
 * below the line, but it stops "999999" from a console in one line of code.
 */
export function plausibleScore(score: number, seconds: number) {
    return score <= 150 * seconds + 300;
}

/** Whether a score makes the board as it stands. */
export function makesBoard(score: number, entries: readonly Entry[]) {
    return score > 0 && (entries.length < BOARD_SIZE || score > entries[BOARD_SIZE - 1].score);
}
