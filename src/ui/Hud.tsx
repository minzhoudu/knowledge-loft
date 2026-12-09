'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { performAction, useWorld, type FocusTarget } from '@/store/world';
import {
    enterWorld,
    isTouchDevice,
    keepWalking,
    pointerLock,
    releaseMouse,
    resumeFromKey,
    toggleFullscreen,
} from '@/world/player/input';
import { about } from '@/content';
import { typingInitials } from '@/world/arcade/machine';
import { SEATS } from '@/world/seats/seats';
import { lightsOn } from '@/world/switches/state';
import { Clock, EnvironmentControls, useWeatherFeed } from './Clock';
import { useGithubFeed } from './github';
import { ArcadePad } from './ArcadePad';
import { Joystick } from './Joystick';
import { PanelBody, panelTitle } from './sections';

/** Open the map view; the mouse is freed so you can point at rooms. */
function openMap() {
    useWorld.getState().openMap();
    releaseMouse();
}

/** Resume walking with whichever look style is already in use. */
function resume() {
    enterWorld({ preferDrag: useWorld.getState().look === 'drag' });
}

/**
 * Everything 2D drawn over the canvas: start/pause screen, crosshair,
 * inspect prompt, touch controls and content panels. It's plain DOM on
 * purpose: text stays crisp, selectable and accessible, which 3D text never is.
 */
export function Hud() {
    const mode = useWorld((s) => s.mode);
    const touch = useWorld((s) => s.touch);
    const lockFailed = useWorld((s) => s.lockFailed);
    const relocking = useWorld((s) => s.relocking);
    const relockOnClick = useWorld((s) => s.relockOnClick);
    const focused = useWorld((s) => s.focused);
    const openPanel = useWorld((s) => s.openPanel);
    const seatPhase = useWorld((s) => s.seatPhase);
    const seat = useWorld((s) => s.seat);
    const bookPhase = useWorld((s) => s.bookPhase);
    const mapPhase = useWorld((s) => s.mapPhase);
    const constellation = useWorld((s) => s.constellation);
    const shelf = useWorld((s) => s.shelf);
    const sheet = useWorld((s) => s.sheet);
    // Standing still somewhere you only look around: no map, no joystick.
    const standing = !!constellation || !!shelf;
    // Only re-render for the focused door's state, not every door in the world.
    const focusedDoorOpen = useWorld((s) =>
        s.focused?.action.kind === 'door' ? !!s.doors[s.focused.action.door] : false,
    );
    // Re-render when a switch is flipped, so its prompt says what it'll do next.
    useWorld((s) => s.lights);
    useWorld((s) => s.blinds);
    const verb = focused ? actionVerb(focused, focusedDoorOpen) : '';
    useWeatherFeed();
    useGithubFeed();
    // Decides which controls to describe before the visitor has entered.
    const [touchDevice] = useState(isTouchDevice);

    useEffect(() => {
        // Esc resumes in two steps: walking starts when the key goes down, and
        // the mouse is captured when it comes back up. Capturing on the way down
        // loses a race: the browser handles Esc itself right after the page does,
        // sees a captured mouse and releases it again, which reads as a fresh
        // "visitor pressed Esc" and pauses. On the way up, the browser is done.
        let captureOnEscUp = false;

        function onKey(e: KeyboardEvent) {
            const s = useWorld.getState();
            const esc = e.code === 'Escape' && !e.repeat; // holding Esc mustn't toggle the pause over and over
            // Typing into a text box (the kiosk's chat): the keys are letters, not
            // shortcuts. "E" mustn't step you back mid-word. Esc still works.
            const typing =
                e.target instanceof HTMLElement &&
                e.target.closest('input, textarea, [contenteditable="true"]');
            if (typing && e.code !== 'Escape') return;
            // The same at the arcade while you enter your initials (E, M, F are letters too).
            if (s.seat === 'lobby-arcade' && typingInitials() && e.code !== 'Escape') return;
            if (
                e.code === 'Tab' &&
                !s.constellation &&
                !s.shelf &&
                (s.mode === 'exploring' || s.mode === 'map')
            ) {
                // Tab opens and closes the map, as in many games (instead of moving
                // keyboard focus, which means nothing while you walk around).
                e.preventDefault();
                if (e.repeat) return;
                if (s.mode === 'exploring') openMap();
                else s.closeMap();
            } else if (esc && s.mode === 'map') {
                s.closeMap();
            } else if (e.code === 'KeyE' && s.mode === 'exploring' && s.focused) {
                performAction(s.focused.action);
            } else if (s.mode === 'seated' && (esc || (e.code === 'KeyE' && !e.repeat))) {
                // Get up from a desk. The glide back ends in resumeFromKey (SeatCamera).
                s.standUp();
            } else if (s.mode === 'holding' && (esc || (e.code === 'KeyE' && !e.repeat))) {
                // Put the book (or the printed CV) back. The flight home ends in
                // resumeFromKey (CarriedBook, HeldSheet).
                if (s.sheet) s.putDownSheet();
                else s.putBack();
            } else if (esc && s.mode === 'exploring' && s.constellation) {
                // Step out of the constellation. (With the mouse captured, the
                // browser lets go of it too; PointerLook steps out on that instead
                // of pausing, so either way ends here.)
                s.leaveConstellation();
            } else if (esc && s.mode === 'exploring' && s.shelf) {
                // Step back from the bookshelf (the same two routes as above).
                s.leaveShelf();
            } else if (e.code === 'KeyM' && !e.repeat) {
                s.toggleMuted();
            } else if (esc && s.mode === 'reading') {
                s.close();
                keepWalking();
                captureOnEscUp = true;
            } else if (esc && s.mode === 'paused' && !s.relocking) {
                // Esc toggles the pause. (`relocking` skips the very Esc press that
                // released the mouse, in case the browser passes it on to the page.)
                keepWalking();
                captureOnEscUp = true;
            } else if (
                esc &&
                s.mode === 'exploring' &&
                pointerLock.escCaptured &&
                document.pointerLockElement
            ) {
                // Full screen with Esc captured: the browser left the mouse alone, so
                // pausing is up to us. Releasing it ourselves lets Esc resume later.
                releaseMouse();
                s.setMode('paused');
            } else if (e.code === 'KeyF' && !e.repeat) {
                toggleFullscreen();
            } else if (esc && s.mode === 'exploring' && s.look === 'drag') {
                // Pointer lock releases on Esc by itself; drag mode needs to be told.
                s.setMode('paused');
            }
        }
        function onKeyUp(e: KeyboardEvent) {
            if (e.code !== 'Escape' || !captureOnEscUp) return;
            captureOnEscUp = false;
            if (useWorld.getState().mode === 'exploring') resumeFromKey();
        }
        // At the bookshelf, a left click takes the book you're aiming at (E
        // still works too). With the mouse captured, the press itself is the
        // click; looking by drag, the same button also slides the view, so only
        // a press that comes back up without moving counts.
        let press: { moved: number } | null = null;
        const takeAimedBook = () => {
            const s = useWorld.getState();
            if (
                s.mode === 'exploring' &&
                s.shelf === 'browsing' &&
                s.focused?.action.kind === 'book'
            ) {
                performAction(s.focused.action);
            }
        };
        function onPointerDown(e: PointerEvent) {
            if (e.button !== 0 || e.pointerType !== 'mouse') return;
            if (!(e.target instanceof HTMLCanvasElement)) return; // a HUD button, not the world
            if (document.pointerLockElement) takeAimedBook();
            else press = { moved: 0 };
        }
        function onPointerMove(e: PointerEvent) {
            if (press) press.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
        }
        function onPointerUp() {
            if (press && press.moved < 6) takeAimedBook();
            press = null;
        }

        window.addEventListener('keydown', onKey);
        window.addEventListener('keyup', onKeyUp);
        window.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('keyup', onKeyUp);
            window.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
        };
    }, []);

    return (
        <>
            {mode === 'exploring' && (
                <>
                    <div
                        aria-hidden
                        className="pointer-events-none fixed left-1/2 top-1/2 size-1.5 -translate-1/2 rounded-full bg-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.35)]"
                    />
                    {/* Top bar: the clock on the left, buttons on the right. One flex row,
                        so they can't overlap: the buttons keep their size and the clock
                        gives way (and trims itself with an ellipsis) on narrow screens. */}
                    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+16px)] z-30 flex items-center justify-between gap-2 pl-[max(16px,env(safe-area-inset-left,0px))] pr-[max(16px,env(safe-area-inset-right,0px))]">
                        <Clock
                            compact={touch}
                            className="min-w-0 truncate rounded-full bg-panel px-3 py-1.5 text-fg backdrop-blur"
                        />
                        <div className="pointer-events-auto flex shrink-0 gap-2">
                            {!standing && (
                                <button
                                    type="button"
                                    onClick={openMap}
                                    className={`rounded-full bg-panel text-fg backdrop-blur hover:text-accent ${
                                        touch
                                            ? 'px-4 py-2 text-sm font-semibold'
                                            : 'px-3 py-1.5 text-sm'
                                    }`}
                                >
                                    Map
                                    {!touch && (
                                        <kbd className="ml-2 rounded border border-line px-1.5 py-0.5 font-mono text-xs">
                                            Tab
                                        </kbd>
                                    )}
                                </button>
                            )}
                            {touch && (
                                <button
                                    type="button"
                                    onClick={() => useWorld.getState().setMode('paused')}
                                    className="rounded-full bg-panel px-4 py-2 text-sm font-semibold text-fg backdrop-blur"
                                >
                                    Pause
                                </button>
                            )}
                        </div>
                    </div>

                    {relockOnClick && !touch && (
                        <p className="pointer-events-none fixed bottom-[calc(env(safe-area-inset-bottom,0px)+24px)] left-1/2 -translate-x-1/2 rounded-full bg-panel px-3 py-1.5 text-xs text-muted backdrop-blur">
                            Drag to look · click to use the mouse freely
                        </p>
                    )}

                    {focused && !touch && (
                        <div className="pointer-events-none fixed left-1/2 top-[58%] -translate-x-1/2 rounded-lg bg-panel px-3 py-2 text-sm text-fg backdrop-blur">
                            <kbd className="mr-2 rounded border border-line px-1.5 py-0.5 font-mono text-xs">
                                {focused.action.kind === 'book' ? 'Click' : 'E'}
                            </kbd>
                            {verb} · {focused.label}
                        </div>
                    )}

                    {touch && (
                        <>
                            {!standing && <Joystick />}
                            {focused && (
                                <button
                                    type="button"
                                    onClick={() => performAction(focused.action)}
                                    className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+48px)] right-[max(24px,env(safe-area-inset-right,0px))] max-w-[45vw] rounded-2xl bg-accent px-5 py-3 text-left text-sm font-semibold text-black shadow-lg"
                                >
                                    {verb}
                                    <span className="block text-xs font-normal opacity-80">
                                        {focused.label}
                                    </span>
                                </button>
                            )}
                        </>
                    )}
                </>
            )}

            {(mode === 'intro' || mode === 'paused') && (
                <div className="fixed inset-0 grid place-items-center bg-black/35 px-4">
                    <div className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-panel p-6 text-fg backdrop-blur">
                        <Clock className="text-muted" />
                        <h1 className="font-display text-2xl font-bold">
                            {mode === 'intro' ? 'Studio loft' : 'Paused'}
                        </h1>
                        {touchDevice ? (
                            <ul className="flex flex-col gap-1 text-sm text-muted">
                                <li>Left thumb: drag to walk</li>
                                <li>Right thumb: drag to look around</li>
                                <li>
                                    Tap <span className="text-fg">Inspect</span> when you face a
                                    warm-coloured object
                                </li>
                            </ul>
                        ) : (
                            <ul className="flex flex-col gap-1 text-sm text-muted">
                                <li>
                                    <Key>W A S D</Key> walk, <Key>Shift</Key> run
                                </li>
                                <li>
                                    <Key>Mouse</Key> look around
                                </li>
                                <li>
                                    <Key>E</Key> inspect the warm-coloured objects
                                </li>
                                <li>
                                    <Key>M</Key> sound on/off
                                </li>
                                <li>
                                    <Key>Esc</Key> pause, or close what you opened
                                </li>
                                <li>
                                    <Key>F</Key> full screen
                                </li>
                            </ul>
                        )}
                        <button
                            type="button"
                            // Disabled for the second after Esc, while the browser won't
                            // capture the mouse again; the bar fills as it becomes ready.
                            disabled={relocking}
                            onClick={mode === 'intro' ? () => enterWorld() : resume}
                            className="relative overflow-hidden rounded-lg bg-accent px-4 py-2.5 font-semibold text-black transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
                        >
                            {mode === 'intro' ? 'Enter' : 'Resume'}
                            {mode === 'paused' && !touchDevice && (
                                <span className="ml-2 font-mono text-xs font-normal opacity-70">
                                    or Esc
                                </span>
                            )}
                            {relocking && (
                                <span
                                    aria-hidden
                                    className="absolute inset-x-0 bottom-0 h-0.5 origin-left animate-[relock_1.2s_linear_forwards] bg-black/50"
                                />
                            )}
                        </button>
                        <EnvironmentControls />
                        {lockFailed && (
                            <div
                                className="flex flex-col gap-2 rounded-lg border border-line p-3 text-sm"
                                role="status"
                            >
                                <p className="text-muted">
                                    The browser didn&apos;t capture the mouse. Wait a second and try
                                    again, or look around by dragging instead.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => enterWorld({ preferDrag: true })}
                                    className="self-start text-accent underline-offset-4 hover:underline"
                                >
                                    Use drag to look
                                </button>
                            </div>
                        )}
                        <Link
                            href="/quick"
                            className="text-center text-sm text-muted underline-offset-4 hover:underline"
                        >
                            Skip the tour: quick view
                        </Link>
                    </div>
                </div>
            )}

            {mode === 'exploring' && constellation === 'inside' && (
                <button
                    type="button"
                    onClick={() => useWorld.getState().leaveConstellation()}
                    className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+24px)] left-1/2 z-30 -translate-x-1/2 rounded-full bg-panel px-4 py-2 text-sm text-fg backdrop-blur hover:text-accent"
                >
                    {!touch && (
                        <kbd className="mr-2 rounded border border-line px-1.5 py-0.5 font-mono text-xs">
                            Esc
                        </kbd>
                    )}
                    Step out
                </button>
            )}

            {mode === 'exploring' && shelf === 'browsing' && (
                <div
                    // On touch, to the left: the Read button sits bottom right.
                    className={`fixed bottom-[calc(env(safe-area-inset-bottom,0px)+24px)] z-30 flex items-center gap-3 ${
                        touch
                            ? 'left-[max(24px,env(safe-area-inset-left,0px))] flex-col-reverse items-start'
                            : 'left-1/2 -translate-x-1/2'
                    }`}
                >
                    {!focused && (
                        <p className="pointer-events-none whitespace-nowrap rounded-full bg-panel px-3 py-1.5 text-xs text-muted backdrop-blur">
                            {touch
                                ? 'Drag to slide along the shelf'
                                : 'Mouse or WASD to slide along the shelf'}
                        </p>
                    )}
                    <button
                        type="button"
                        onClick={() => useWorld.getState().leaveShelf()}
                        className="whitespace-nowrap rounded-full bg-panel px-4 py-2 text-sm text-fg backdrop-blur hover:text-accent"
                    >
                        {!touch && (
                            <kbd className="mr-2 rounded border border-line px-1.5 py-0.5 font-mono text-xs">
                                Esc
                            </kbd>
                        )}
                        Step back
                    </button>
                </div>
            )}

            {mode === 'seated' && seat === 'lobby-arcade' && seatPhase === 'seated' && (
                <ArcadePad touch={touch} />
            )}

            {mode === 'seated' && seat && seatPhase !== 'leaving' && (
                <button
                    type="button"
                    onClick={() => useWorld.getState().standUp()}
                    className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+24px)] left-1/2 z-30 -translate-x-1/2 rounded-full bg-panel px-4 py-2 text-sm text-fg backdrop-blur hover:text-accent"
                >
                    {!touch && (
                        <kbd className="mr-2 rounded border border-line px-1.5 py-0.5 font-mono text-xs">
                            Esc
                        </kbd>
                    )}
                    {SEATS[seat].leave}
                </button>
            )}

            {mode === 'map' && mapPhase === 'open' && (
                <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+16px)] z-30 flex justify-center px-4">
                    <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-panel px-4 py-2 text-sm text-fg backdrop-blur">
                        <span>Pick a room to jump in</span>
                        <button
                            type="button"
                            onClick={() => useWorld.getState().closeMap()}
                            className="rounded-full border border-line px-3 py-1 text-xs hover:border-accent"
                        >
                            {!touch && <span className="mr-1 font-mono">Esc</span>}
                            Back
                        </button>
                    </div>
                </div>
            )}

            {mode === 'holding' && sheet && sheet !== 'returning' && (
                <div className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+24px)] left-1/2 z-30 flex -translate-x-1/2 items-center gap-2">
                    {about.cv && (
                        <a
                            href={about.cv}
                            download={`${about.name} CV.pdf`}
                            className="whitespace-nowrap rounded-full bg-accent px-4 py-2 text-sm font-semibold text-black hover:brightness-110"
                        >
                            Download PDF <span aria-hidden>↓</span>
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={() => useWorld.getState().putDownSheet()}
                        className="whitespace-nowrap rounded-full bg-panel px-4 py-2 text-sm text-fg backdrop-blur hover:text-accent"
                    >
                        {!touch && (
                            <kbd className="mr-2 rounded border border-line px-1.5 py-0.5 font-mono text-xs">
                                Esc
                            </kbd>
                        )}
                        Put down
                    </button>
                </div>
            )}

            {mode === 'holding' && bookPhase && bookPhase !== 'returning' && (
                <button
                    type="button"
                    onClick={() => useWorld.getState().putBack()}
                    className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+24px)] left-1/2 z-30 -translate-x-1/2 rounded-full bg-panel px-4 py-2 text-sm text-fg backdrop-blur hover:text-accent"
                >
                    {!touch && (
                        <kbd className="mr-2 rounded border border-line px-1.5 py-0.5 font-mono text-xs">
                            Esc
                        </kbd>
                    )}
                    Put back
                </button>
            )}

            {mode === 'reading' && openPanel && (
                <div
                    className="fixed inset-0 flex items-end justify-end bg-black/25 p-4 sm:items-center"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="panel-title"
                >
                    <section className="flex max-h-[85%] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-2xl bg-panel p-6 text-fg backdrop-blur">
                        <div className="flex items-center justify-between gap-4">
                            <h2 id="panel-title" className="font-display text-xl font-bold">
                                {panelTitle(openPanel)}
                            </h2>
                            <button
                                type="button"
                                autoFocus
                                onClick={() => {
                                    useWorld.getState().close();
                                    resume();
                                }}
                                className="shrink-0 rounded-lg border border-line px-3 py-1.5 text-sm hover:border-accent focus-visible:outline-2 focus-visible:outline-accent"
                            >
                                Back to walking
                            </button>
                        </div>
                        <PanelBody panel={openPanel} />
                    </section>
                </div>
            )}
        </>
    );
}

function actionVerb(target: FocusTarget, doorOpen: boolean) {
    if (target.action.kind === 'door') return doorOpen ? 'Close' : 'Open';
    if (target.action.kind === 'sit') return SEATS[target.action.seat].verb;
    if (target.action.kind === 'book') return 'Read';
    if (target.action.kind === 'constellation') return 'Step inside';
    if (target.action.kind === 'shelf') return 'Browse';
    if (target.action.kind === 'print') return 'Print';
    if (target.action.kind === 'sheet') return 'Take';
    if (target.action.kind === 'switch') {
        const { room, what } = target.action;
        if (what === 'blinds') return useWorld.getState().blinds[room] ? 'Raise' : 'Lower';
        return lightsOn(room) ? 'Turn off' : 'Turn on';
    }
    return 'Inspect';
}

function Key({ children }: { children: React.ReactNode }) {
    return (
        <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-xs text-fg">
            {children}
        </kbd>
    );
}
