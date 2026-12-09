import { Game } from './game';
import { scores } from './leaderboard';
import { playArcade } from './sound';

/**
 * The one arcade machine, shared by the cabinet (which runs and draws it)
 * and the HUD (whose touch buttons play it on phones).
 */
export const machine = new Game(playArcade, scores);

/** On-screen steering buttons (touch): held or not. */
export const pad = { left: false, right: false };

/** Entering initials: letter keys are for the machine, not the loft's shortcuts (E, M, F). */
export const typingInitials = () => machine.phase === 'initials';

// Dev-only handle for the browser console, e.g. __arcade.phase
if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
    (window as unknown as { __arcade: Game }).__arcade = machine;
}
