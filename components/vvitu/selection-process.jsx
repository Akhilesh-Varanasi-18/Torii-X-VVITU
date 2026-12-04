'use client';
import React, { useRef, useState, useEffect } from 'react';
import { AnimatePresence, motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { SelectionIcon } from './selection-icons';
import { builtInProcesses } from '../../lib/site-view';
import { toSiteProcess } from '../../lib/site-schema';

// The selection process, drawn as a funnel rather than a plain timeline.
//
// A list of eight stages would be accurate but would miss the point: this is a
// SELECTION, and the field narrows three times along the way. So the rail
// physically closes in — the backdrop tapers, each card past a gate pulls its
// right edge further in, and the spine thins — and the three shortlisting gates
// are drawn as bands across the rail rather than as another line of body copy.
//
// Single column at every width, on purpose. An alternating left/right timeline
// looks richer on a desktop, but it splits the eye across the centre line and
// the narrowing stops being readable — and most students open this on a phone,
// where alternating collapses to a single column anyway.
//
// Three layers of motion, in order of how loud they are:
//   1. AMBIENT — drifting orbs, radar rings and two wave bands behind
//      everything. Never competes with the text; it exists so a long scroll
//      through eight stages does not read as a static document.
//   2. SCROLL-LINKED — the spine fills as the rail travels, with a comet head
//      riding the fill. This is the progress bar through the funnel.
//   3. ON-REACH — whichever stage is nearest the middle of the screen is the
//      active one: its node wobbles once and keeps pulsing rings, its card
//      takes the accent border, a sheen sweeps across it and an accent bar
//      grows down its left edge. Exactly one stage is ever active.
//
// Nothing is scroll-jacked: the page scrolls at the speed the reader chose.
//
// Processes come from Admin → Website → Selection Process (`processes`, read
// on the server; shape in lib/site-schema.js toSiteProcess — stage numbers,
// funnel tiers and the meta counts are derived there, never typed in). With
// ONE process the section is exactly the funnel above. With SEVERAL, a cube
// sits above the funnel: each square face is one process, the cube turns to
// the next every few seconds and the funnel below follows the face in front
// (see ProcessCube).

// Stage icons live in selection-icons.jsx, shared with the admin's stage editor.

const IconGate = () => (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m5 7 7 6 7-6" />
        <path d="m5 13 7 6 7-6" opacity="0.45" />
    </svg>
);

// Two seamless wave bands for the ambient layer.
//
// The trick that makes the loop invisible: draw the path over SIX periods
// (2880 user units) inside a 1440-wide viewBox, then slide it left by exactly
// ONE period. At the end of the cycle the path is identical to its start, so
// the animation restarts with no visible jump. Relative curve commands (c / s)
// make the repetition a single .repeat().
const wavePath = (period, amp, baseline) => {
    const q = period / 4;
    const seg = `c ${q} ${-amp} ${q * 2} ${-amp} ${q * 2} 0 s ${q * 2} ${amp} ${q * 2} 0 `;
    return `M 0 ${baseline} ` + seg.repeat(Math.ceil(2880 / period)) + 'L 2880 240 L 0 240 Z';
};

const WAVE_SLOW = wavePath(480, 34, 128);
const WAVE_FAST = wavePath(360, 22, 158);

const FALLBACK = builtInProcesses().map(toSiteProcess);

// ── The cube ────────────────────────────────────────────────────────────────
//
// N square faces arranged round a vertical axis (a prism: 2 faces flip like a
// card, 3 make a triangle, 4 a true cube). Each face is pushed out from the
// centre by its apothem, (face / 2) / tan(π / N), written as a multiple of the
// --sp-face size so one number works at every breakpoint.
//
// `turn` only ever counts up or down, never wraps, so going from the last
// process to the first keeps turning the same way instead of spinning back
// through every face.
//
// Auto-turn runs only while the cube is on screen, not hovered or focused,
// and until the visitor picks a process themselves — after that it is theirs.
// Under prefers-reduced-motion it never turns by itself and switches without
// the rotation.
const TURN_MS = 5200;

function ProcessCube({ processes, active, onPick }) {
    const n = processes.length;
    const angle = 360 / n;
    const depth = n === 2 ? 0.001 : 0.5 / Math.tan(Math.PI / n);
    const [turn, setTurn] = useState(active);
    const [paused, setPaused] = useState(false);
    const [inView, setInView] = useState(false);
    const [picked, setPicked] = useState(false);
    const [mounted, setMounted] = useState(false);
    const prefersReduced = useReducedMotion();
    const reduce = mounted && prefersReduced;
    const blockRef = useRef(null);

    useEffect(() => { setMounted(true); }, []);

    // Face in front for the current turn.
    const front = ((turn % n) + n) % n;
    useEffect(() => { if (front !== active) onPick(front, false); }, [front]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        const el = blockRef.current;
        if (!el) return undefined;
        const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
        io.observe(el);
        return () => io.disconnect();
    }, []);

    const running = mounted && inView && !paused && !picked && !reduce;
    useEffect(() => {
        if (!running) return undefined;
        const t = window.setTimeout(() => setTurn((x) => x + 1), TURN_MS);
        return () => window.clearTimeout(t);
    }, [running, turn]);

    // Shortest way round to face i.
    const goTo = (i) => {
        setPicked(true);
        let delta = i - front;
        if (delta > n / 2) delta -= n;
        if (delta < -n / 2) delta += n;
        setTurn((x) => x + delta);
    };

    const current = processes[front];

    return (
        <div
            className={`vvitu-sp-switch${running ? ' is-running' : ''}`}
            ref={blockRef}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}
        >
            <div className="vvitu-sp-cube-scene" aria-hidden="true">
                <div
                    className={`vvitu-sp-cube${reduce ? ' is-still' : ''}`}
                    style={{ transform: `translateZ(calc(var(--sp-face) * ${-depth})) rotateY(${-turn * angle}deg)` }}
                >
                    {processes.map((p, i) => (
                        <div
                            key={p.key}
                            className={`vvitu-sp-face face-${i % 4}${i === front ? ' is-front' : ''}`}
                            style={{ transform: `rotateY(${i * angle}deg) translateZ(calc(var(--sp-face) * ${depth}))` }}
                            onClick={() => goTo(i)}
                        >
                            <span className="vvitu-sp-face-top">
                                <span className="vvitu-sp-face-index">{String(i + 1).padStart(2, '0')}<small>/{String(n).padStart(2, '0')}</small></span>
                                {p.badge && <span className="vvitu-sp-face-badge">{p.badge}</span>}
                            </span>
                            <span className="vvitu-sp-face-body">
                                <strong>{p.name}</strong>
                                {p.subtitle && <span>{p.subtitle}</span>}
                            </span>
                            <span className="vvitu-sp-face-stats">
                                <span><b>{p.counts.stages}</b>Stages</span>
                                {p.counts.rounds > 0 && <span><b>{p.counts.rounds}</b>Rounds</span>}
                                {p.counts.gates > 0 && <span><b>{p.counts.gates}</b>Gates</span>}
                            </span>
                        </div>
                    ))}
                </div>
                <span className="vvitu-sp-cube-shadow" />
            </div>

            <div className="vvitu-sp-switch-info">
                <span className="vvitu-sp-switch-eyebrow">{n} selection processes running</span>
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={current.key}
                        className="vvitu-sp-switch-current"
                        initial={reduce ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduce ? undefined : { opacity: 0, y: -8 }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        aria-live="polite"
                    >
                        <h3>{current.name}{current.badge && <span className="vvitu-sp-face-badge">{current.badge}</span>}</h3>
                        {current.subtitle && <p className="vvitu-sp-switch-sub">{current.subtitle}</p>}
                        {current.intro && <p className="vvitu-sp-switch-intro">{current.intro}</p>}
                    </motion.div>
                </AnimatePresence>
                <div className="vvitu-sp-switch-tabs" role="tablist" aria-label="Selection processes">
                    {processes.map((p, i) => (
                        <button
                            key={p.key}
                            type="button"
                            role="tab"
                            aria-selected={i === front}
                            className={i === front ? 'is-active' : ''}
                            onClick={() => goTo(i)}
                        >
                            <span className="vvitu-sp-switch-tab-num">{String(i + 1).padStart(2, '0')}</span>
                            <span className="vvitu-sp-switch-tab-name">{p.name}</span>
                            {/* Fills over TURN_MS while the cube is turning by itself. */}
                            {i === front && running && <span key={turn} className="vvitu-sp-switch-progress" style={{ animationDuration: `${TURN_MS}ms` }} />}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

const SelectionProcess = ({ processes }) => {
    const list = processes?.length ? processes : FALLBACK;
    const [active, setActive] = useState(0);
    const process = list[active] || list[0];
    const steps = process.steps;
    const multi = list.length > 1;

    const sectionRef = useRef(null);
    const railRef = useRef(null);
    const rowRefs = useRef([]);
    // A shorter process leaves stale refs behind; trim to this one's stages.
    rowRefs.current.length = steps.length;

    // Which stage is currently nearest the middle of the screen. -1 until the
    // first measurement, which is also what the server renders — so hydration
    // matches and no card flashes an active state before any scrolling.
    const [activeIdx, setActiveIdx] = useState(-1);

    // The ambient layer is expensive to run forever on a phone, so its
    // animations are paused in CSS until the section is actually on screen.
    const [isLive, setIsLive] = useState(false);

    // Ties the spine's fill to how far the rail has travelled up the viewport.
    // The offsets start the fill once the rail's top is about two-thirds up the
    // screen and finish it before the last card leaves, so the line is full
    // exactly when the final stage is being read — not a screen too late.
    const { scrollYProgress } = useScroll({
        target: railRef,
        offset: ['start 78%', 'end 88%']
    });
    const fillHeight = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

    // ── On-reach: pick the one stage closest to the middle of the viewport ──
    //
    // Deliberately NOT an IntersectionObserver per row. An observer fires on
    // crossings, so two tall cards can both be "intersecting" at once and a
    // short gate band can slip between two callbacks — neither gives a single
    // unambiguous answer. Distance-to-centre does, and for eight rows it costs
    // nothing to compute.
    //
    // The observer's only job is deciding whether to listen at all: the scroll
    // handler is attached when the section comes into view and removed when it
    // leaves, so scrolling the rest of the page runs no code from here.
    useEffect(() => {
        const section = sectionRef.current;
        if (!section) return undefined;

        let queued = false;

        const measure = () => {
            queued = false;
            const mid = window.innerHeight / 2;
            let best = -1;
            let bestDist = Infinity;

            rowRefs.current.forEach((el, i) => {
                if (!el) return;
                const r = el.getBoundingClientRect();
                // Skip rows that are entirely off screen, so scrolling past the
                // section cannot hand the highlight to a row nobody can see.
                if (r.bottom < 0 || r.top > window.innerHeight) return;
                const d = Math.abs((r.top + r.bottom) / 2 - mid);
                if (d < bestDist) { bestDist = d; best = i; }
            });

            // Nothing on screen → keep the last highlight rather than dropping
            // every card back to its resting state in the middle of a scroll.
            setActiveIdx((prev) => (best === -1 ? prev : best));
        };

        const onScroll = () => {
            if (queued) return;
            queued = true;
            window.requestAnimationFrame(measure);
        };

        const io = new IntersectionObserver(([entry]) => {
            setIsLive(entry.isIntersecting);
            if (entry.isIntersecting) {
                window.addEventListener('scroll', onScroll, { passive: true });
                window.addEventListener('resize', onScroll, { passive: true });
                measure();
            } else {
                window.removeEventListener('scroll', onScroll);
                window.removeEventListener('resize', onScroll);
            }
        }, { rootMargin: '140px 0px 140px 0px' });

        io.observe(section);

        return () => {
            io.disconnect();
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
        };
    }, []);

    // Reveal used by every card and gate. framer-motion applies the visitor's
    // reduced-motion preference to these itself — measured: with the preference
    // on, every row lands at its final state with no travel. The one thing it
    // does NOT handle is the scroll-linked spine below, which it simply freezes
    // at 0% — that is covered in CSS instead.
    const reveal = (delay = 0) => ({
        initial: { opacity: 0, y: 26 },
        whileInView: { opacity: 1, y: 0 },
        transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] }
    });

    return (
        <section
            id="selection-process"
            className={`vvitu-sp${isLive ? ' is-live' : ''}`}
            ref={sectionRef}
        >
            {/* ── Ambient layer ──────────────────────────────────────────────
                Everything in here is decorative and transform/opacity-only, so
                it composites on the GPU and never reflows the page. Paused
                unless .is-live, and switched off entirely under
                prefers-reduced-motion. */}
            <div className="vvitu-sp-ambient" aria-hidden="true">
                <span className="vvitu-sp-orb vvitu-sp-orb-1" />
                <span className="vvitu-sp-orb vvitu-sp-orb-2" />
                <span className="vvitu-sp-orb vvitu-sp-orb-3" />

                {/* Radar rings — the radiating circles. Three rings per cluster,
                    each starting a third of a cycle apart so the cluster emits
                    continuously instead of in bursts. */}
                <span className="vvitu-sp-radar vvitu-sp-radar-a"><i /><i /><i /></span>
                <span className="vvitu-sp-radar vvitu-sp-radar-b"><i /><i /><i /></span>
                <span className="vvitu-sp-radar vvitu-sp-radar-c"><i /><i /><i /></span>

                <svg className="vvitu-sp-waves" viewBox="0 0 1440 240" preserveAspectRatio="none" focusable="false">
                    <path className="vvitu-sp-wave vvitu-sp-wave-1" d={WAVE_SLOW} />
                    <path className="vvitu-sp-wave vvitu-sp-wave-2" d={WAVE_FAST} />
                </svg>
            </div>

            <div className="vvitu-sp-container">
                <div className="vvitu-section-title">
                    <h2>Selection <span>Process</span></h2>
                    {!multi && process.intro && <p>{process.intro}</p>}
                </div>

                {multi && (
                    <ProcessCube
                        processes={list}
                        active={active}
                        onPick={(i) => { setActive(i); setActiveIdx(-1); }}
                    />
                )}

                <div className="vvitu-sp-meta" role="list">
                    <span role="listitem"><strong>{process.counts.stages}</strong> {process.counts.stages === 1 ? 'Stage' : 'Stages'}</span>
                    {process.counts.rounds > 0 && (<>
                        <i aria-hidden="true" />
                        <span role="listitem"><strong>{process.counts.rounds}</strong> Assessment {process.counts.rounds === 1 ? 'Round' : 'Rounds'}</span>
                    </>)}
                    {process.counts.gates > 0 && (<>
                        <i aria-hidden="true" />
                        <span role="listitem"><strong>{process.counts.gates}</strong> Shortlisting {process.counts.gates === 1 ? 'Gate' : 'Gates'}</span>
                    </>)}
                </div>

                {/* useScroll binds to railRef once, so the ref sits on this stable
                    wrapper; the rail inside remounts when the process changes. */}
                <div className="vvitu-sp-rail-wrap" ref={railRef}>
                <AnimatePresence mode="wait" initial={false}>
                <motion.div
                    key={process.key}
                    className="vvitu-sp-rail"
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                >
                    {/* The funnel itself: a tapering wash behind the cards. Purely
                        decorative — the narrowing is also carried by the card insets,
                        so nothing is lost if this does not paint. */}
                    <div className="vvitu-sp-funnel" aria-hidden="true" />

                    <div className="vvitu-sp-spine" aria-hidden="true">
                        {/* Height is scroll-linked. Under prefers-reduced-motion
                            framer-motion freezes this at 0%, so the stylesheet
                            forces it to full — see the rule on this class. The
                            comet head is a ::after on the fill, so it rides the
                            bottom edge for free. */}
                        <motion.span className="vvitu-sp-spine-fill" style={{ height: fillHeight }} />
                    </div>

                    <ol className="vvitu-sp-list">
                        {steps.map((s, i) => (
                            <li
                                key={s.id}
                                className={[
                                    'vvitu-sp-item',
                                    `tier-${s.tier}`,
                                    s.gate ? 'has-gate' : '',
                                    s.accent ? 'is-accent' : '',
                                    s.isFinal ? 'is-final' : '',
                                    activeIdx === i ? 'is-inview' : ''
                                ].filter(Boolean).join(' ')}
                            >
                                {s.gate && (
                                    <motion.p className="vvitu-sp-gate" {...reveal()} viewport={{ once: true, amount: 0.6 }}>
                                        <IconGate />
                                        <span>{s.gate}</span>
                                    </motion.p>
                                )}

                                <motion.div
                                    className="vvitu-sp-row"
                                    ref={(el) => { rowRefs.current[i] = el; }}
                                    {...reveal()}
                                    viewport={{ once: true, amount: 0.25 }}
                                >
                                    <span className="vvitu-sp-node" aria-hidden="true">
                                        <span className="vvitu-sp-node-icon"><SelectionIcon icon={s.icon} /></span>
                                        <span className="vvitu-sp-node-step">{s.step}</span>
                                    </span>

                                    <article className="vvitu-sp-card">
                                        <header className="vvitu-sp-card-head">
                                            {s.kicker && <span className="vvitu-sp-kicker">{s.kicker}</span>}
                                            <h3 className="vvitu-sp-title">
                                                <span className="vvitu-sp-title-step">{s.step}</span>
                                                {s.title}
                                            </h3>
                                        </header>

                                        {s.badges && (
                                            <ul className="vvitu-sp-badges">
                                                {s.badges.map((b, j) => (
                                                    <li key={`${b.label}-${j}`} className={b.tone ? `is-${b.tone}` : undefined}>
                                                        <small>{b.label}</small>
                                                        <strong>{b.value}</strong>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}

                                        {s.summary && <p className="vvitu-sp-summary">{s.summary}</p>}

                                        {s.chips && (
                                            <div className="vvitu-sp-chips">
                                                <span className="vvitu-sp-chips-label">{s.chipsLabel}</span>
                                                <ul>
                                                    {s.chips.map((c) => <li key={c}>{c}</li>)}
                                                </ul>
                                            </div>
                                        )}

                                        {s.note && (
                                            <p className="vvitu-sp-note">
                                                <svg viewBox="0 0 24 24" width="15" height="15" {...{ fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }} aria-hidden="true">
                                                    <circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" />
                                                </svg>
                                                <span>{s.note}</span>
                                            </p>
                                        )}

                                        {s.channels && (
                                            <ul className="vvitu-sp-channels" aria-label="How this reaches you">
                                                {s.channels.map((c) => <li key={c}>{c}</li>)}
                                            </ul>
                                        )}

                                        {s.outcome && (
                                            <p className="vvitu-sp-outcome">
                                                <svg viewBox="0 0 24 24" width="15" height="15" {...{ fill: 'none', stroke: 'currentColor', strokeWidth: 2.3, strokeLinecap: 'round', strokeLinejoin: 'round' }} aria-hidden="true">
                                                    <path d="m5 13 4 4L19 7" />
                                                </svg>
                                                <span>{s.outcome}</span>
                                            </p>
                                        )}
                                    </article>
                                </motion.div>
                            </li>
                        ))}
                    </ol>
                </motion.div>
                </AnimatePresence>
                </div>
            </div>
        </section>
    );
};

export default SelectionProcess;
