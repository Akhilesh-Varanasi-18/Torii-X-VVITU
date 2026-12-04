'use client'
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
    BRANCH_GROUPS,
    DEFAULT_PROGRAM_KEY,
    buildIntakeView,
    FIELD_LIMITS,
    OTHER_BRANCH,
    ADMISSION_TYPES,
    ROSTER_ELIGIBILITY,
    validateRegistration
} from '../../lib/registration-schema';
import { WHATSAPP_COMMUNITY_URL, isWhatsAppLinkReady } from '../../lib/site-config';

// Shared props for the clean line-icon set
const ico = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' };

// The WhatsApp glyph, used by both join buttons on the success screen.
const WhatsAppGlyph = ({ size = 18 }) => (
    <svg viewBox="0 0 24 24" fill="currentColor" width={size} height={size} aria-hidden="true">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
);

const GENDER_OPTIONS = [
    {
        value: 'Male', label: 'Male',
        icon: (<svg {...ico}><circle cx="10" cy="14" r="5" /><path d="M15 9l5-5m0 0h-4m4 0v4" /></svg>)
    },
    {
        value: 'Female', label: 'Female',
        icon: (<svg {...ico}><circle cx="12" cy="8" r="5" /><path d="M12 13v8M9 18h6" /></svg>)
    }
];

const RESIDENCE_OPTIONS = [
    {
        value: 'Hosteler', label: 'Hosteler',
        icon: (<svg {...ico}><path d="M3 21h18M6 21V4h12v17M9.5 8h.01M14.5 8h.01M9.5 12h.01M14.5 12h.01M11 21v-4h2v4" /></svg>)
    },
    {
        value: 'Day Scholar', label: 'Day Scholar',
        icon: (<svg {...ico}><path d="M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M10 21v-6h4v6" /></svg>)
    }
];

const LAPTOP_OPTIONS = [
    {
        value: 'Yes', label: 'Yes, I have',
        icon: (<svg {...ico}><rect x="3" y="4" width="18" height="12" rx="1.6" /><path d="M2 20h20" /><path d="M9.5 10l2 2 3.5-3.5" /></svg>)
    },
    {
        value: 'No', label: 'No, I don’t',
        icon: (<svg {...ico}><rect x="3" y="4" width="18" height="12" rx="1.6" /><path d="M2 20h20" /><path d="M10 8l4 4M14 8l-4 4" /></svg>)
    }
];

// CRT enrolment question retired per management — options kept (commented) so the
// whole field can be restored in one place if it's ever needed again.
// const CRT_FEE_OPTIONS = [
//     { value: 'Yes', label: 'Yes, enrolled', icon: (<svg {...ico}><circle cx="12" cy="12" r="9" /><path d="M9 12l2 2 4-4" /></svg>) },
//     { value: 'No', label: 'Not yet', icon: (<svg {...ico}><circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" /></svg>) }
// ];

const EMPTY_FORM = {
    fullName: '',
    rollNumber: '',
    collegeEmail: '',
    mobileNumber: '',
    branch: '',
    gender: '',
    residenceType: '',
    hasLaptop: '',
    // paidCrtFee: '', // CRT enrolment retired
    // Free text, shown only when the branch list has no match for the student.
    branchOther: '',
    programKey: DEFAULT_PROGRAM_KEY,
    cgpa: '',
    activeBacklogs: '',
    // Regular vs lateral entry; a lateral-entry student also reports the
    // diploma CGPA, which is their only completed qualification.
    admissionType: '',
    diplomaCgpa: '',
    // Both optional — a blank rank means "not given", never zero.
    eapcetRank: '',
    jeeMainsRank: '',
    jeeAdvancedRank: '',
    timeSlot: '',
    studyYear: ''
};

const ADMISSION_OPTIONS = [
    {
        value: 'Regular',
        label: 'Regular (1st year)',
        icon: (<svg {...ico}><path d="M22 10 12 5 2 10l10 5 10-5Z" /><path d="M6 12v5c0 1 2.7 2.5 6 2.5s6-1.5 6-2.5v-5" /></svg>)
    },
    {
        value: 'Lateral Entry',
        label: 'Lateral Entry (2nd year)',
        icon: (<svg {...ico}><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></svg>)
    }
];

// Fields the server composes from the college's roster on a gated intake. The
// form shows them read-only and never lets the student edit them, and an error
// on one of them is not something they can fix — it means the college's list is
// wrong about them. Mirrors ROSTER_OWNED_FIELDS in app/api/register/route.js.
const ROSTER_OWNED_FIELDS = ['fullName', 'rollNumber', 'residenceType'];

// RETIRED: QUICK_FIELDS. It listed the only three fields a gated student used
// to fill, back when every other value came from a previous registration. This
// gate pre-fills from a college NAME LIST, which carries no contact details or
// marks, so the student fills the ordinary form and every field is visible.
// (Kept only as the historical note above; nothing reads this any more.)
const QUICK_FIELDS = ['cgpa', 'activeBacklogs', 'timeSlot'];

const initialsOf = (name) =>
    String(name || '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('') || '?';


const formatDay = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

// Wraps the first occurrence of the typed text in <mark> so a student can see why
// a suggestion matched (a partial roll number, a middle name, …).
const Highlight = ({ text, query }) => {
    const source = String(text || '');
    const q = String(query || '').trim();
    if (!q) return source;
    const at = source.toLowerCase().indexOf(q.toLowerCase());
    if (at < 0) return source;
    return (
        <>
            {source.slice(0, at)}
            <mark>{source.slice(at, at + q.length)}</mark>
            {source.slice(at + q.length)}
        </>
    );
};

// Custom, theme-styled branch dropdown. A native <select> can't be styled (its
// option list is browser-chrome) and picks its own open direction — this renders a
// branded popover listbox with grouped options instead. Closes on outside-click,
// Escape, or selection.
const BranchSelect = ({ groups, value, onChange, error }) => {
    const [open, setOpen] = useState(false);
    const wrapRef = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        const onDocClick = (e) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
        };
        const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onDocClick);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDocClick);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return (
        <div ref={wrapRef} className={`vvitu-reg-select ${open ? 'is-open' : ''} ${error ? 'has-error' : ''}`}>
            <button
                type="button"
                className="vvitu-reg-select-trigger"
                onClick={() => setOpen((o) => !o)}
                aria-haspopup="listbox"
                aria-expanded={open}
            >
                <span className="vvitu-reg-select-icon">
                    <svg {...ico}><path d="M3 21h18M5 21V6l7-3 7 3v15" /><path d="M9 9h.01M9 13h.01M15 9h.01M15 13h.01M10 21v-4h4v4" /></svg>
                </span>
                <span className={`vvitu-reg-select-value ${value ? '' : 'is-placeholder'}`}>
                    {value || 'Select your branch...'}
                </span>
                <svg className="vvitu-reg-select-chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9l6 6 6-6" />
                </svg>
            </button>

            {open && (
                <div className="vvitu-reg-select-menu" role="listbox" aria-label="Engineering branch">
                    {groups.map((group) => (
                        <div className="vvitu-reg-select-group" key={group.label}>
                            <div className="vvitu-reg-select-group-label">{group.label}</div>
                            {group.options.map((opt) => {
                                const selected = value === opt;
                                return (
                                    <button
                                        type="button"
                                        key={opt}
                                        role="option"
                                        aria-selected={selected}
                                        className={`vvitu-reg-select-option ${selected ? 'is-selected' : ''}`}
                                        onClick={() => { onChange(opt); setOpen(false); }}
                                    >
                                        <span>{opt}</span>
                                        {selected && (
                                            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                                                <polyline points="3 8 6.5 11.5 13 4" />
                                            </svg>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

// The study-year picker — the same branded listbox as BranchSelect above, not a
// native <select>.
//
// It started as a native select on the theory that an OS picker is the fastest
// thing to answer on a phone. On a real phone it was the opposite: the picker
// dismissed itself the instant it opened, so the year — and therefore the
// passout year that is derived from it — could not be answered at all on the
// devices most of these registrations arrive from.
//
// The app was measured out of it first: on a touch tap the select took focus and
// KEPT it for 1.6s, was never remounted, and never moved a pixel. Nothing in
// React was closing it. That leaves the browser's own picker, which we do not
// control — so the fix is to stop depending on it rather than to keep tuning
// around it. Reusing the branch listbox also settles the inconsistency the old
// code acknowledged: a branded popover for branch sitting directly above a
// browser-default select.
const YearSelect = ({ years, value, onChange, error, id }) => {
    const [open, setOpen] = useState(false);
    const wrapRef = useRef(null);
    const selected = years.find((y) => y.key === value) || null;

    useEffect(() => {
        if (!open) return undefined;
        const onDocClick = (e) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
        };
        const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onDocClick);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDocClick);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return (
        <div ref={wrapRef} className={`vvitu-reg-select ${open ? 'is-open' : ''} ${error ? 'has-error' : ''}`}>
            <button
                type="button"
                id={id}
                className="vvitu-reg-select-trigger"
                onClick={() => setOpen((o) => !o)}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-invalid={error ? 'true' : undefined}
            >
                <span className="vvitu-reg-select-icon">
                    <svg {...ico}><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M8 2v4M16 2v4M3 10h18" /></svg>
                </span>
                <span className={`vvitu-reg-select-value ${selected ? '' : 'is-placeholder'}`}>
                    {selected ? selected.label : 'Select your current year...'}
                </span>
                {/* The passout year rides along on the trigger once a year is
                    chosen, so the student can confirm the thing the answer is
                    actually for without reopening the list. */}
                {selected && <span className="vvitu-reg-select-note">{selected.passoutYear} passout</span>}
                <svg className="vvitu-reg-select-chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9l6 6 6-6" />
                </svg>
            </button>

            {open && (
                <div className="vvitu-reg-select-menu" role="listbox" aria-label="Current year of study">
                    {years.map((y) => {
                        const isSel = value === y.key;
                        return (
                            <button
                                type="button"
                                key={y.key}
                                role="option"
                                aria-selected={isSel}
                                className={`vvitu-reg-select-option ${isSel ? 'is-selected' : ''}`}
                                onClick={() => { onChange(y.key); setOpen(false); }}
                            >
                                <span>
                                    {y.label}
                                    <small className="vvitu-reg-select-opt-note">{y.passoutYear} passout</small>
                                </span>
                                {isSel && (
                                    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="3 8 6.5 11.5 13 4" />
                                    </svg>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

// Step 1 of a roster-gated intake: a type-ahead over the college's roster. Suggestions
// show roll · name · branch only; picking one fetches the full pre-fill
// record and hands it up through onPick.
const SEARCH_DEBOUNCE_MS = 220;
const MIN_QUERY = 2;

const ShortlistFinder = ({ programKey, onPick }) => {
    const [query, setQuery] = useState('');
    const [matches, setMatches] = useState([]);
    const [status, setStatus] = useState('idle'); // idle | short | loading | ready | empty | error
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const [picking, setPicking] = useState('');
    const [pickError, setPickError] = useState('');
    const wrapRef = useRef(null);
    const inputRef = useRef(null);
    const requestSeq = useRef(0);

    // Debounced search — only the latest request may update the list.
    useEffect(() => {
        const q = query.trim();
        if (q.length < MIN_QUERY) {
            requestSeq.current += 1;
            setMatches([]);
            setOpen(false);
            setStatus(q ? 'short' : 'idle');
            return undefined;
        }
        setStatus('loading');
        const id = ++requestSeq.current;
        const timer = setTimeout(async () => {
            try {
                const res = await fetch(
                    `/api/register/lookup?program=${encodeURIComponent(programKey)}&q=${encodeURIComponent(q)}`,
                    { cache: 'no-store' }
                );
                const json = await res.json().catch(() => null);
                if (id !== requestSeq.current) return;
                if (!res.ok || !json?.success) {
                    setMatches([]);
                    setOpen(false);
                    setStatus('error');
                    return;
                }
                setMatches(json.matches);
                setActive(json.matches.length ? 0 : -1);
                setOpen(json.matches.length > 0);
                setStatus(json.matches.length ? 'ready' : 'empty');
            } catch {
                if (id === requestSeq.current) {
                    setMatches([]);
                    setOpen(false);
                    setStatus('error');
                }
            }
        }, SEARCH_DEBOUNCE_MS);
        return () => clearTimeout(timer);
    }, [query, programKey]);

    useEffect(() => {
        if (!open) return undefined;
        const onDocClick = (e) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('mousedown', onDocClick);
        return () => document.removeEventListener('mousedown', onDocClick);
    }, [open]);

    const pick = async (match) => {
        if (picking) return;
        setPicking(match.rollNo);
        setPickError('');
        setOpen(false);
        try {
            const res = await fetch(
                `/api/register/lookup?program=${encodeURIComponent(programKey)}&roll=${encodeURIComponent(match.rollNo)}`,
                { cache: 'no-store' }
            );
            const json = await res.json().catch(() => null);
            if (!res.ok || !json?.success) {
                setPickError(json?.message || 'We could not load your details. Please try again.');
                return;
            }
            onPick(json);
        } catch {
            setPickError('Network error — please check your connection and try again.');
        } finally {
            setPicking('');
        }
    };

    const onKeyDown = (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (!matches.length) return;
            e.preventDefault();
            setOpen(true);
            setActive((i) => {
                const n = matches.length;
                return e.key === 'ArrowDown' ? (i + 1) % n : (i - 1 + n) % n;
            });
        } else if (e.key === 'Enter') {
            if (open && active >= 0 && matches[active]) {
                e.preventDefault();
                pick(matches[active]);
            } else {
                e.preventDefault(); // never submits the (not yet unlocked) form
            }
        } else if (e.key === 'Escape') {
            if (open) {
                e.stopPropagation();
                setOpen(false);
            }
        }
    };

    const hints = {
        idle: 'Start typing — your roll number or name will appear below. Pick yourself and your name, roll number and branch fill in automatically.',
        short: 'Keep typing — at least two characters.',
        loading: 'Searching the list…',
        ready: `${matches.length} match${matches.length === 1 ? '' : 'es'} — pick yourself to auto-fill the form.`,
        empty: 'No match on the eligible list. Try your full roll number, or check the spelling of your name.',
        error: 'We could not search the list right now. Please try again in a moment.'
    };

    return (
        <div className="vvitu-reg-finder">
            <div className="vvitu-reg-step-head">
                <span className="vvitu-reg-step-no">1</span>
                <div>
                    <strong>Find yourself on the 2nd year hostel list</strong>
                    <p>Registrations are open only for the shortlisted students. Search by roll number or name.</p>
                </div>
            </div>

            <div ref={wrapRef} className={`vvitu-reg-finder-box ${open ? 'is-open' : ''}`}>
                <div className="vvitu-reg-input-wrap">
                    <span className="vvitu-reg-input-icon">
                        <svg {...ico}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                    </span>
                    <input
                        ref={inputRef}
                        type="text"
                        id="shortlistQuery"
                        value={query}
                        onChange={(e) => { setQuery(e.target.value); setPickError(''); }}
                        onFocus={() => { if (matches.length) setOpen(true); }}
                        onKeyDown={onKeyDown}
                        placeholder="Type your roll number or name…"
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        maxLength={60}
                        role="combobox"
                        aria-label="Search the eligible student list by roll number or name"
                        aria-autocomplete="list"
                        aria-expanded={open}
                        aria-controls="vvitu-reg-suggest"
                        aria-activedescendant={open && active >= 0 ? `vvitu-reg-suggest-${active}` : undefined}
                        autoFocus
                    />
                    {(status === 'loading' || picking) && <span className="vvitu-reg-finder-spinner" aria-hidden="true" />}
                </div>

                <p className={`vvitu-reg-finder-hint is-${status}`} aria-live="polite">
                    {status === 'idle' && (
                        <svg {...ico} width="14" height="14" aria-hidden="true"><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z" /><path d="M9 21h6" /></svg>
                    )}
                    <span>{picking ? 'Loading your details…' : hints[status]}</span>
                </p>

                {open && matches.length > 0 && (
                    <ul id="vvitu-reg-suggest" className="vvitu-reg-suggest" role="listbox" aria-label="Matching students">
                        {matches.map((m, i) => (
                            <li
                                key={m.rollNo}
                                id={`vvitu-reg-suggest-${i}`}
                                role="option"
                                aria-selected={i === active}
                                className={`vvitu-reg-suggest-item ${i === active ? 'is-active' : ''}`}
                                onMouseEnter={() => setActive(i)}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => pick(m)}
                            >
                                <span className="vvitu-reg-suggest-avatar" aria-hidden="true">{initialsOf(m.name)}</span>
                                <span className="vvitu-reg-suggest-main">
                                    {/* Roll number first, then the name. Among 1,400
                                        students several share a name but no two share
                                        a roll, so the roll is what actually tells two
                                        suggestions apart. */}
                                    <strong className="vvitu-reg-suggest-id">
                                        <Highlight text={m.rollNo} query={query.replace(/\s+/g, '')} />
                                        <span className="vvitu-reg-suggest-dash" aria-hidden="true">–</span>
                                        <Highlight text={m.name} query={query} />
                                    </strong>
                                    {m.branch && <small>{m.branch}</small>}
                                </span>
                                <svg className="vvitu-reg-suggest-go" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M5 12h14M13 6l6 6-6 6" />
                                </svg>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {pickError && (
                <div className="vvitu-reg-alert" role="alert">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" />
                    </svg>
                    <span>{pickError}</span>
                </div>
            )}
        </div>
    );
};

// `intakes` — which intakes are open, from Admin → Programs & Courses (the
// programme's status; see withIntakeStatus in lib/registration-schema.js).
// The server enforces the same status on submit.
const RegistrationModal = ({ isOpen, onClose, initialProgramKey, intakes = null }) => {
    // The intake list as it stands now. Named like the module constants it
    // replaces so the rest of this component reads unchanged.
    const { programs: REGISTRATION_PROGRAMS, byKey: PROGRAM_BY_KEY, defaultKey } = useMemo(() => buildIntakeView(intakes), [intakes]);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [regId, setRegId] = useState('');
    const [submitError, setSubmitError] = useState('');
    // Which closed program the user just tried to pick, for the notice.
    const [closedNotice, setClosedNotice] = useState('');
    // The shortlisted student the form was pre-filled for (roster-gated intakes).
    const [identity, setIdentity] = useState(null);

    // Start on the program the caller asked for (the card's "Registrations Open"
    // button) whenever the modal opens; otherwise the first open intake.
    useEffect(() => {
        if (!isOpen) return;
        const key = initialProgramKey && PROGRAM_BY_KEY[initialProgramKey] ? initialProgramKey : defaultKey;
        setFormData((prev) => ({ ...prev, programKey: key }));
    }, [isOpen, initialProgramKey, PROGRAM_BY_KEY, defaultKey]);

    // Reset transient state when the modal closes. The submitted values are
    // cleared too, so reopening starts a fresh registration rather than showing
    // the previous student's details.
    useEffect(() => {
        if (!isOpen) {
            setIsSuccess(false);
            setErrors({});
            setIsSubmitting(false);
            setSubmitError('');
            setRegId('');
            setClosedNotice('');
            setIdentity(null);
            setFormData(EMPTY_FORM);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const program = PROGRAM_BY_KEY[formData.programKey] || PROGRAM_BY_KEY[defaultKey];
    const gated = program.eligibility === ROSTER_ELIGIBILITY;
    // The roster has verified who this is, so the fields it owns stop being
    // questions. Read-only, NOT disabled: a disabled input leaves the tab order
    // and is skipped by screen readers, so the student would never hear their
    // own name read back before submitting it.
    const rosterLocked = gated && Boolean(identity);
    const blocked = Boolean(identity?.alreadyRegistered);
    // A program's own group is only worth showing on the success screen once its
    // invite exists — a "One last step" CTA pointing at a dead link is worse than
    // leaving the step out entirely.
    const groupReady = Boolean(program.whatsappGroup) && isWhatsAppLinkReady(program.whatsappGroup.url);
    const slotLabel = (key) => program.timeSlots?.find((s) => s.key === key)?.label || '';
    const studyYearOption = (key) => program.studyYears?.find((y) => y.key === key) || null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        // Keep numeric fields honest at the keyboard: the phone field is digits
        // only so the +91 prefix stays accurate; CGPA allows one decimal point;
        // backlogs is a small whole number.
        let nextValue = value;
        if (name === 'mobileNumber') {
            nextValue = value.replace(/[^\d]/g, '').slice(0, 10);
        } else if (name === 'cgpa') {
            const [whole = '', ...rest] = value.replace(/[^\d.]/g, '').split('.');
            nextValue = (rest.length ? `${whole}.${rest.join('')}` : whole).slice(0, FIELD_LIMITS.cgpa);
        } else if (name === 'activeBacklogs') {
            nextValue = value.replace(/[^\d]/g, '').slice(0, FIELD_LIMITS.activeBacklogs);
        } else if (name === 'diplomaCgpa') {
            const [whole = '', ...rest] = value.replace(/[^\d.]/g, '').split('.');
            nextValue = (rest.length ? `${whole}.${rest.join('')}` : whole).slice(0, FIELD_LIMITS.cgpa);
        } else if (name === 'eapcetRank' || name === 'jeeMainsRank' || name === 'jeeAdvancedRank') {
            // Ranks are whole numbers; students often paste them with commas.
            nextValue = value.replace(/[^\d]/g, '').slice(0, FIELD_LIMITS[name]);
        }
        setFormData(prev => ({ ...prev, [name]: nextValue }));
        if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
        if (submitError) setSubmitError('');
    };

    const selectValue = (name, value) => {
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
        if (submitError) setSubmitError('');
    };

    // Step 1 done: remember who was picked. Only roll, name, branch and gender come
    // back from the lookup — the rest of the record stays on the server.
    const handlePick = (result) => {
        const student = result.student || {};
        setIdentity({
            rollKey: result.rollKey,
            student,
            alreadyRegistered: Boolean(result.alreadyRegistered),
            registeredAt: result.registeredAt || null
        });
        // Everything the college's list knows. Branch and gender are filled in
        // but stay editable — the college's programme codes do not all map onto
        // the form's branches, so a student has to be able to correct their own.
        // Residence is fixed: this IS the hostel list.
        setFormData((prev) => ({
            ...prev,
            fullName: student.fullName || '',
            rollNumber: student.rollNumber || '',
            branch: student.branch || '',
            gender: student.gender || '',
            residenceType: student.residenceType || 'Hosteler',
            collegeEmail: '',
            mobileNumber: '',
            hasLaptop: '',
            cgpa: '',
            activeBacklogs: '',
            timeSlot: '',
            studyYear: ''
        }));
        setErrors({});
        setSubmitError('');
    };

    const handleResetIdentity = () => {
        setIdentity(null);
        setErrors({});
        setSubmitError('');
        setFormData((prev) => ({ ...EMPTY_FORM, programKey: prev.programKey }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting || blocked) return;

        // Same rules the API enforces — purely for instant feedback; the server
        // re-runs them. A gated student fills in the whole form here (the
        // college's list carries no email, mobile, laptop or marks), so every
        // error is on a field they can actually see and fix.
        const { values, errors: validationErrors } = validateRegistration(formData, intakes);
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            setSubmitError('');
            return;
        }

        setErrors({});
        setSubmitError('');
        setIsSubmitting(true);

        // The same payload either way. On a gated intake the server overwrites
        // name, roll and residence from the roster regardless of what is sent,
        // so there is nothing to strip out here — and sending the roll the
        // student picked is what lets the server find them again.
        const body = gated
            ? { ...values, rollNumber: identity.rollKey }
            : { ...values };

        try {
            const response = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            let result = null;
            try {
                result = await response.json();
            } catch {
                result = null;
            }

            if (!response.ok || !result?.success) {
                // Field-level problems (invalid or already registered) go back onto
                // the inputs; anything else becomes a single banner message.
                if (result?.errors && Object.keys(result.errors).length > 0) {
                    // Errors on fields that are not on the screen (a gated intake's
                    // roll number, or the college list being wrong) are shown in the banner instead.
                    const visible = gated
                        ? Object.fromEntries(Object.entries(result.errors).filter(([field]) => !ROSTER_OWNED_FIELDS.includes(field)))
                        : result.errors;
                    const hiddenMessages = gated
                        ? Object.entries(result.errors).filter(([field]) => ROSTER_OWNED_FIELDS.includes(field)).map(([, msg]) => msg)
                        : [];
                    setErrors(visible);
                    setSubmitError([result.message, ...hiddenMessages].filter(Boolean).join(' ') || 'Please correct the highlighted fields.');
                } else {
                    setSubmitError(result?.message || 'Registration failed. Please try again.');
                }
                return;
            }

            setRegId(result.registrationId);
            // The server echoes what it saved, so the success card can show the
            // details a gated student never typed.
            if (result.saved) setFormData((prev) => ({ ...prev, ...Object.fromEntries(Object.entries(result.saved).filter(([, v]) => v)) }));
            setIsSuccess(true);
        } catch (error) {
            setSubmitError('Network error — please check your connection and try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const renderSegment = (name, options) => (
        <div className={`vvitu-reg-segment ${errors[name] ? 'has-error' : ''}`} role="radiogroup">
            {options.map((opt) => (
                <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={formData[name] === opt.value}
                    className={formData[name] === opt.value ? 'active' : ''}
                    onClick={() => selectValue(name, opt.value)}
                >
                    {opt.icon}
                    <span>{opt.label}</span>
                </button>
            ))}
        </div>
    );

    // "edited" tag next to a label once a pre-filled value has been changed.
    // Academic details, asked in the order that actually makes sense: find out
    // how the student joined FIRST, because that decides which qualification
    // they even have. A regular student reports their B.Tech CGPA; a lateral-
    // entry student joined at 2nd year from a diploma and reports the diploma
    // CGPA instead. Showing both to everyone asks half of them for a number
    // they do not have.
    //
    // Which year the student picked, for a year-spanning intake. Mirrors the
    // same resolution in validateRegistration() — if these two ever disagree,
    // the form would ask a question the server ignores, or hide one it requires.
    const selectedStudyYear = program.studyYears?.find((y) => y.key === formData.studyYear) || null;
    const asksAdmission = Boolean(program.academics)
        && (program.studyYears ? Boolean(selectedStudyYear?.asksAdmissionType) : true);
    // Only lateral when we actually asked. Without this guard a student who
    // picked 2nd year, answered "Lateral Entry", then switched to 3rd year would
    // keep seeing the diploma field for a year where it does not apply.
    const isLateral = asksAdmission && formData.admissionType === 'Lateral Entry';

    const renderAcademicInputs = () => (
        <>
            {/* Asked only where the answer is not already known. A year-spanning
                intake (Moon Coder) asks it in 2nd year alone — that is the year
                lateral students have just arrived with a diploma and no B.Tech
                marks. In 1st year nobody is a lateral yet; by 3rd and Final year
                every lateral has an overall CGPA like everyone else, so the
                answer would change nothing. A fixed-year intake (AI Ready, 2nd
                years) always asks, for the same reason. */}
            {asksAdmission && (
                <div className="vvitu-reg-field">
                    <label>
                        How did you join? <span className="required">*</span>
                        <small className="vvitu-reg-hint"> (Lateral entry = joined in 2nd year)</small>
                    </label>
                    {renderSegment('admissionType', ADMISSION_OPTIONS)}
                    {errors.admissionType && <span className="vvitu-reg-error">{errors.admissionType}</span>}
                </div>
            )}

            {/* Where the question is not asked the student is Regular, so the
                overall-CGPA pair shows straight away rather than waiting on an
                answer that is never coming. */}
            {(!asksAdmission || formData.admissionType) && (
                <div className="vvitu-reg-row-2">
                    <div className="vvitu-reg-field">
                        {isLateral ? (
                            <>
                                <label htmlFor="diplomaCgpa">
                                    Overall Diploma CGPA <span className="vvitu-reg-opt">(optional)</span>
                                </label>
                                <div className="vvitu-reg-input-wrap">
                                    <span className="vvitu-reg-input-icon">
                                        <svg {...ico}><path d="M22 10 12 5 2 10l10 5 10-5Z" /><path d="M6 12v5c0 1 2.7 2.5 6 2.5s6-1.5 6-2.5v-5" /></svg>
                                    </span>
                                    <input
                                        type="text" id="diplomaCgpa" name="diplomaCgpa"
                                        placeholder="e.g. 8.25 (out of 10)"
                                        value={formData.diplomaCgpa} onChange={handleChange}
                                        className={errors.diplomaCgpa ? 'has-error' : ''}
                                        maxLength={FIELD_LIMITS.cgpa}
                                        inputMode="decimal"
                                        autoComplete="off"
                                        aria-invalid={errors.diplomaCgpa ? 'true' : 'false'}
                                    />
                                </div>
                                {errors.diplomaCgpa && <span className="vvitu-reg-error">{errors.diplomaCgpa}</span>}
                            </>
                        ) : (
                            <>
                                <label htmlFor="cgpa">
                                    Overall CGPA <span className="vvitu-reg-opt">(optional)</span>
                                </label>
                                <div className="vvitu-reg-input-wrap">
                                    <span className="vvitu-reg-input-icon">
                                        <svg {...ico}><path d="M22 10 12 5 2 10l10 5 10-5Z" /><path d="M6 12v5c0 1 2.7 2.5 6 2.5s6-1.5 6-2.5v-5" /></svg>
                                    </span>
                                    <input
                                        type="text" id="cgpa" name="cgpa"
                                        placeholder="e.g. 8.25 (out of 10)"
                                        value={formData.cgpa} onChange={handleChange}
                                        className={errors.cgpa ? 'has-error' : ''}
                                        maxLength={FIELD_LIMITS.cgpa}
                                        inputMode="decimal"
                                        autoComplete="off"
                                        aria-invalid={errors.cgpa ? 'true' : 'false'}
                                    />
                                </div>
                                {errors.cgpa && <span className="vvitu-reg-error">{errors.cgpa}</span>}
                            </>
                        )}
                    </div>

                    <div className="vvitu-reg-field">
                        <label htmlFor="activeBacklogs">
                            Number of active backlogs <span className="vvitu-reg-opt">(optional)</span>
                            <small className="vvitu-reg-hint"> (0 if none)</small>
                        </label>
                        <div className="vvitu-reg-input-wrap">
                            <span className="vvitu-reg-input-icon">
                                <svg {...ico}><path d="M9 11.5 11 13.5l4-4" /><rect x="4" y="4" width="16" height="16" rx="2" /></svg>
                            </span>
                            <input
                                type="text" id="activeBacklogs" name="activeBacklogs"
                                placeholder="0"
                                value={formData.activeBacklogs} onChange={handleChange}
                                className={errors.activeBacklogs ? 'has-error' : ''}
                                maxLength={FIELD_LIMITS.activeBacklogs}
                                inputMode="numeric"
                                autoComplete="off"
                                aria-invalid={errors.activeBacklogs ? 'true' : 'false'}
                            />
                        </div>
                        {errors.activeBacklogs && <span className="vvitu-reg-error">{errors.activeBacklogs}</span>}
                    </div>
                </div>
            )}
        </>
    );

    // Entrance ranks. Both optional on purpose: a management-quota student has
    // neither, a lateral-entry student usually has neither, and plenty of
    // students sat only one of the two. Blank stays blank — it is never stored
    // as a rank of zero.
    const renderEntranceRanks = () => (
        <div className="vvitu-reg-field">
            <label>
                Entrance Ranks
                <small className="vvitu-reg-hint"> (Optional — leave blank if not applicable)</small>
            </label>
            <div className="vvitu-reg-row-2">
                <div className="vvitu-reg-field">
                    <label htmlFor="eapcetRank" className="vvitu-reg-sublabel">AP EAPCET / EAMCET Rank</label>
                    <div className="vvitu-reg-input-wrap">
                        <span className="vvitu-reg-input-icon">
                            <svg {...ico}><path d="M4 19h16" /><path d="M7 19V9M12 19V5M17 19v-7" /></svg>
                        </span>
                        <input
                            type="text" id="eapcetRank" name="eapcetRank"
                            placeholder="e.g. 12345"
                            value={formData.eapcetRank} onChange={handleChange}
                            className={errors.eapcetRank ? 'has-error' : ''}
                            maxLength={FIELD_LIMITS.eapcetRank}
                            inputMode="numeric"
                            autoComplete="off"
                            aria-invalid={errors.eapcetRank ? 'true' : 'false'}
                        />
                    </div>
                    {errors.eapcetRank && <span className="vvitu-reg-error">{errors.eapcetRank}</span>}
                </div>

                {/* Mains and Advanced are separate exams. One combined field made
                    a student who sat both choose which rank to lose. */}
                <div className="vvitu-reg-field">
                    <label htmlFor="jeeMainsRank" className="vvitu-reg-sublabel">JEE Mains Rank <span className="vvitu-reg-opt">(if any)</span></label>
                    <div className="vvitu-reg-input-wrap">
                        <span className="vvitu-reg-input-icon">
                            <svg {...ico}><path d="M4 19h16" /><path d="M7 19V9M12 19V5M17 19v-7" /></svg>
                        </span>
                        <input
                            type="text" id="jeeMainsRank" name="jeeMainsRank"
                            placeholder="e.g. 45678"
                            value={formData.jeeMainsRank} onChange={handleChange}
                            className={errors.jeeMainsRank ? 'has-error' : ''}
                            maxLength={FIELD_LIMITS.jeeMainsRank}
                            inputMode="numeric"
                            autoComplete="off"
                            aria-invalid={errors.jeeMainsRank ? 'true' : 'false'}
                        />
                    </div>
                    {errors.jeeMainsRank && <span className="vvitu-reg-error">{errors.jeeMainsRank}</span>}
                </div>

                <div className="vvitu-reg-field">
                    <label htmlFor="jeeAdvancedRank" className="vvitu-reg-sublabel">JEE Advanced Rank <span className="vvitu-reg-opt">(if any)</span></label>
                    <div className="vvitu-reg-input-wrap">
                        <span className="vvitu-reg-input-icon">
                            <svg {...ico}><path d="M4 19h16" /><path d="M7 19V9M12 19V5M17 19v-7" /></svg>
                        </span>
                        <input
                            type="text" id="jeeAdvancedRank" name="jeeAdvancedRank"
                            placeholder="e.g. 7890"
                            value={formData.jeeAdvancedRank} onChange={handleChange}
                            className={errors.jeeAdvancedRank ? 'has-error' : ''}
                            maxLength={FIELD_LIMITS.jeeAdvancedRank}
                            inputMode="numeric"
                            autoComplete="off"
                            aria-invalid={errors.jeeAdvancedRank ? 'true' : 'false'}
                        />
                    </div>
                    {errors.jeeAdvancedRank && <span className="vvitu-reg-error">{errors.jeeAdvancedRank}</span>}
                </div>
            </div>
        </div>
    );

    // The class time slot — exactly one of the offered slots must be chosen.
    // Asked only by an intake that spans years (Moon Coder). It is the single
    // thing that decides the student's passout year, so it is required and it
    // sits at the top of the form — before the details that do not depend on
    // it — rather than being buried among the academics.
    //
    // A list rather than the card grid the time slots use: four options that
    // differ by one word each gain nothing from being tiles. It is the in-page
    // YearSelect listbox, NOT a native <select> — see that component for why the
    // OS picker had to go.
    const renderStudyYear = () => (
        <div className={`vvitu-reg-field ${errors.studyYear ? 'has-error' : ''}`}>
            <label htmlFor="vvitu-reg-studyyear">
                Which year are you in right now? <span className="required">*</span>
                <small className="vvitu-reg-hint"> (This batch is open to every year)</small>
            </label>
            <YearSelect
                id="vvitu-reg-studyyear"
                years={program.studyYears}
                value={formData.studyYear}
                onChange={(key) => selectValue('studyYear', key)}
                error={errors.studyYear}
            />
            {errors.studyYear && <span className="vvitu-reg-error">{errors.studyYear}</span>}
        </div>
    );

    const renderTimeSlots = () => (
        <div className={`vvitu-reg-field vvitu-reg-slots ${errors.timeSlot ? 'has-error' : ''}`}>
            <label id="vvitu-reg-slot-label">
                Choose your class time slot <span className="required">*</span>
                <small className="vvitu-reg-hint"> (Pick one)</small>
            </label>
            <div className="vvitu-reg-slot-grid" role="radiogroup" aria-labelledby="vvitu-reg-slot-label">
                {program.timeSlots.map((slot, i) => {
                    const active = formData.timeSlot === slot.key;
                    return (
                        <button
                            key={slot.key}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            className={`vvitu-reg-slot ${active ? 'active' : ''}`}
                            onClick={() => selectValue('timeSlot', slot.key)}
                        >
                            <span className="vvitu-reg-slot-ic" aria-hidden="true">
                                <svg {...ico}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                            </span>
                            <span className="vvitu-reg-slot-body">
                                <small>Slot {i + 1}</small>
                                <strong>{slot.label}</strong>
                            </span>
                            <span className="vvitu-reg-slot-dot" aria-hidden="true" />
                        </button>
                    );
                })}
            </div>
            {errors.timeSlot && <span className="vvitu-reg-error">{errors.timeSlot}</span>}
        </div>
    );

    const renderSubmitError = () => (
        submitError ? (
            <div className="vvitu-reg-alert" role="alert">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" />
                </svg>
                <span>{submitError}</span>
            </div>
        ) : null
    );

    const renderSubmit = (label, note) => (
        <div className="vvitu-reg-submit-wrap">
            <button type="submit" className="vvitu-reg-submit-btn" disabled={isSubmitting}>
                {isSubmitting ? (
                    <>
                        <span className="vvitu-reg-spinner" />
                        <span>Processing Registration...</span>
                    </>
                ) : (
                    <>
                        <span>{label}</span>
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                    </>
                )}
            </button>
            {note && <span className="vvitu-reg-terms-text">{note}</span>}
        </div>
    );

    return (
        <div className="vvitu-reg-modal-overlay" onClick={(e) => e.stopPropagation()}>
            <div
                className="vvitu-reg-modal-container"
                role="dialog"
                aria-modal="true"
                aria-labelledby="vvitu-reg-title"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    className="vvitu-reg-modal-close"
                    onClick={onClose}
                    aria-label="Close registration modal"
                >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                        <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                </button>

                {!isSuccess ? (
                    <>
                        {/* Header */}
                        <div className="vvitu-reg-modal-header">
                            <div className="vvitu-reg-header-badge">
                                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M22 10 12 5 2 10l10 5 10-5Z" />
                                    <path d="M6 12v5c0 1 2.7 2.5 6 2.5s6-1.5 6-2.5v-5" />
                                </svg>
                                <span>VVITU × ToriiMinds Student Portal</span>
                            </div>
                            <h2 id="vvitu-reg-title">
                                {program.open
                                    ? <>Register for <span>{program.programName}</span></>
                                    : <>Registrations are <span>Closed</span></>}
                            </h2>
                            <p>
                                {program.open
                                    ? `${program.audience}${gated ? ' · hostel list only' : ''}`
                                    : 'Thank you for the overwhelming response — this intake is no longer accepting entries.'}
                            </p>
                        </div>

                        {/* Closed intake: no form at all. The student gets the status of
                            every intake, a way to jump to one that is still open, and the
                            community link where the next intake is announced. */}
                        {!program.open && (
                            <div className="vvitu-reg-closed-card" role="status" aria-live="polite">
                                <div className="vvitu-reg-closed-icon" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="4" y="10" width="16" height="10" rx="2" />
                                        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                                        <path d="M12 14v2" />
                                    </svg>
                                </div>

                                <h3>The {program.programName} intake has closed</h3>
                                <p className="vvitu-reg-closed-sub">
                                    We are no longer accepting registrations
                                    {program.yearLabel ? ` for the ${program.yearLabel} batch` : ''}. If you already
                                    registered, your seat is confirmed — there is nothing more to do.
                                </p>

                                <ul className="vvitu-reg-closed-list">
                                    {REGISTRATION_PROGRAMS.map((p) => (
                                        <li key={p.key} className={p.key === program.key ? 'is-current' : undefined}>
                                            <span className="vvitu-reg-closed-list__main">
                                                <strong>{p.programName}</strong>
                                                <small>{p.audience}</small>
                                            </span>
                                            <span className={`vvitu-reg-closed-list__tag ${p.open ? 'is-open' : ''}`}>
                                                {p.open ? 'Open' : p.intakeClosed ? 'Closed' : 'Coming Soon'}
                                            </span>
                                        </li>
                                    ))}
                                </ul>

                                {/* Only rendered while some other intake is live, so reopening
                                    one never leaves a student stuck on this panel. */}
                                {REGISTRATION_PROGRAMS.some((p) => p.open) && (
                                    <div className="vvitu-reg-closed-switch">
                                        {REGISTRATION_PROGRAMS.filter((p) => p.open).map((p) => (
                                            <button
                                                key={p.key}
                                                type="button"
                                                className="vvitu-reg-closed-switch__btn"
                                                onClick={() => selectValue('programKey', p.key)}
                                            >
                                                Register for {p.programName}
                                                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                    <path d="M5 12h14M13 6l6 6-6 6" />
                                                </svg>
                                            </button>
                                        ))}
                                    </div>
                                )}

                                <div className="vvitu-reg-closed-actions">
                                    {/* Shows as "coming soon" until the community invite
                                        exists — see isWhatsAppLinkReady in site-config. */}
                                    {isWhatsAppLinkReady(WHATSAPP_COMMUNITY_URL) ? (
                                        <a
                                            href={WHATSAPP_COMMUNITY_URL}
                                            target="_blank" rel="noopener noreferrer"
                                            className="vvitu-btn-whatsapp-join"
                                        >
                                            <WhatsAppGlyph size={18} />
                                            <span>Join Official WhatsApp Community</span>
                                        </a>
                                    ) : (
                                        <span className="vvitu-btn-whatsapp-join is-disabled" aria-disabled="true">
                                            <WhatsAppGlyph size={18} />
                                            <span>WhatsApp Community · coming soon</span>
                                        </span>
                                    )}
                                    <button type="button" className="vvitu-btn-done" onClick={onClose}>Close</button>
                                </div>

                                <p className="vvitu-reg-closed-foot">
                                    Every new intake is announced in the ToriiMinds community group first.
                                </p>
                            </div>
                        )}

                        {/* Step 1 (roster-gated intakes): find yourself in the shortlist */}
                        {program.open && gated && !identity && (
                            <ShortlistFinder programKey={program.key} onPick={handlePick} />
                        )}

                        {program.open && gated && identity && (
                            <div className="vvitu-reg-picked" role="status">
                                <span className="vvitu-reg-picked-avatar" aria-hidden="true">{initialsOf(formData.fullName || identity.student.fullName)}</span>
                                <div className="vvitu-reg-picked-main">
                                    <strong>{identity.student.fullName}</strong>
                                    <small>
                                        {identity.student.rollNumber}
                                        {' · '}
                                        <span className="vvitu-reg-picked-ok">
                                            <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
                                            On the list
                                        </span>
                                    </small>
                                </div>
                                <button type="button" className="vvitu-reg-picked-reset" onClick={handleResetIdentity}>
                                    Not you? Search again
                                </button>
                            </div>
                        )}

                        {program.open && gated && !identity && (
                            <div className="vvitu-reg-locked" aria-live="polite">
                                <svg {...ico} width="18" height="18" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
                                <div>
                                    <strong>Find yourself to start.</strong>
                                    <span>This batch is open to the 2nd year hostel list. Type your roll number or your name above and pick yourself — your name, roll number and branch fill in automatically, and you add your contact details and marks.</span>
                                </div>
                            </div>
                        )}

                        {blocked && (
                            <div className="vvitu-reg-already" role="alert">
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <circle cx="12" cy="12" r="9" /><path d="m9 12 2 2 4-4" />
                                </svg>
                                <div>
                                    <strong>Already registered for {program.programName}</strong>
                                    <span>
                                        This roll number completed its {program.programName} registration
                                        {identity.registeredAt ? ` on ${formatDay(identity.registeredAt)}` : ''}. Nothing more to do — see you in class!
                                        If this wasn’t you, please reach out to the ToriiMinds team.
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* RETIRED: the three-field "quick form".
                            At SRKR a gated student re-entered nothing but CGPA,
                            backlogs and a time slot, because every other field
                            came from their earlier SkillUp registration. VVITU's
                            gate is a college roster of names — it carries no
                            email, mobile, laptop or marks — so there is nothing
                            to shortcut and the student fills the ordinary form
                            below, with the four fields the roster does know
                            already filled in. Restore from git history if an
                            intake is ever gated to past registrations again. */}
                        {/* The form. Open-to-all intakes show it straight away;
                            a roster-gated intake shows it once the student has
                            found themselves, with their known fields filled in
                            and the ones the roster owns locked. */}
                        {program.open && (!gated || (identity && !blocked)) && (
                        <form onSubmit={handleSubmit} className="vvitu-reg-form" noValidate>
                            {/* Row 1: Full Name & Roll Number */}
                            <div className="vvitu-reg-row-2">
                                <div className="vvitu-reg-field">
                                    <label htmlFor="fullName">Student Full Name {rosterLocked ? <span className="vvitu-reg-fromlist">from the college list</span> : <span className="required">*</span>}</label>
                                    <div className="vvitu-reg-input-wrap">
                                        <span className="vvitu-reg-input-icon">
                                            <svg {...ico}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                                        </span>
                                        <input
                                            type="text" id="fullName" name="fullName"
                                            placeholder="Enter your full name"
                                            value={formData.fullName} onChange={handleChange}
                                            className={`${errors.fullName ? 'has-error' : ''} ${rosterLocked ? 'is-locked' : ''}`.trim()}
                                            maxLength={FIELD_LIMITS.fullName}
                                            autoComplete="name"
                                            readOnly={rosterLocked}
                                            aria-readonly={rosterLocked ? 'true' : undefined}
                                            aria-invalid={errors.fullName ? 'true' : 'false'}
                                        />
                                    </div>
                                    {errors.fullName && <span className="vvitu-reg-error">{errors.fullName}</span>}
                                </div>

                                <div className="vvitu-reg-field">
                                    <label htmlFor="rollNumber">Roll Number / Reg. ID {rosterLocked ? <span className="vvitu-reg-fromlist">from the college list</span> : <span className="required">*</span>}</label>
                                    <div className="vvitu-reg-input-wrap">
                                        <span className="vvitu-reg-input-icon">
                                            <svg {...ico}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M15 9h3M15 13h3M7 16h10" /></svg>
                                        </span>
                                        <input
                                            type="text" id="rollNumber" name="rollNumber"
                                            placeholder="Enter roll number"
                                            value={formData.rollNumber} onChange={handleChange}
                                            className={`${errors.rollNumber ? 'has-error' : ''} ${rosterLocked ? 'is-locked' : ''}`.trim()}
                                            maxLength={FIELD_LIMITS.rollNumber}
                                            autoComplete="off"
                                            readOnly={rosterLocked}
                                            aria-readonly={rosterLocked ? 'true' : undefined}
                                            aria-invalid={errors.rollNumber ? 'true' : 'false'}
                                        />
                                    </div>
                                    {errors.rollNumber && <span className="vvitu-reg-error">{errors.rollNumber}</span>}
                                </div>
                            </div>

                            {/* Row 2: College Email & Mobile Number */}
                            <div className="vvitu-reg-row-2">
                                <div className="vvitu-reg-field">
                                    <label htmlFor="collegeEmail">College / Institutional Email ID <span className="required">*</span></label>
                                    <div className="vvitu-reg-input-wrap">
                                        <span className="vvitu-reg-input-icon">
                                            <svg {...ico}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
                                        </span>
                                        <input
                                            type="email" id="collegeEmail" name="collegeEmail"
                                            placeholder="Enter college email ID"
                                            value={formData.collegeEmail} onChange={handleChange}
                                            className={errors.collegeEmail ? 'has-error' : ''}
                                            maxLength={FIELD_LIMITS.collegeEmail}
                                            autoComplete="email"
                                            aria-invalid={errors.collegeEmail ? 'true' : 'false'}
                                        />
                                    </div>
                                    {errors.collegeEmail && <span className="vvitu-reg-error">{errors.collegeEmail}</span>}
                                </div>

                                <div className="vvitu-reg-field">
                                    <label htmlFor="mobileNumber">WhatsApp / Mobile Number <span className="required">*</span></label>
                                    <div className="vvitu-reg-input-wrap has-prefix">
                                        <span className="vvitu-reg-input-prefix">+91</span>
                                        <input
                                            type="tel" id="mobileNumber" name="mobileNumber"
                                            placeholder="9876543210"
                                            value={formData.mobileNumber} onChange={handleChange}
                                            className={errors.mobileNumber ? 'has-error' : ''}
                                            maxLength={FIELD_LIMITS.mobileNumber}
                                            inputMode="numeric"
                                            autoComplete="tel-national"
                                            aria-invalid={errors.mobileNumber ? 'true' : 'false'}
                                        />
                                    </div>
                                    {errors.mobileNumber && <span className="vvitu-reg-error">{errors.mobileNumber}</span>}
                                </div>
                            </div>

                            {/* Row 3: Branch */}
                            <div className="vvitu-reg-field">
                                <label>Engineering Branch / Department <span className="required">*</span></label>
                                <BranchSelect
                                    groups={BRANCH_GROUPS}
                                    value={formData.branch}
                                    onChange={(v) => selectValue('branch', v)}
                                    error={errors.branch}
                                />
                                {errors.branch && <span className="vvitu-reg-error">{errors.branch}</span>}

                                {/* Escape hatch: a student whose programme is not on
                                    the list types it here rather than being blocked,
                                    or guessing at a branch that is not theirs. */}
                                {formData.branch === OTHER_BRANCH && (
                                    <div className="vvitu-reg-other-branch">
                                        <label htmlFor="branchOther">
                                            Type your branch <span className="required">*</span>
                                        </label>
                                        <div className="vvitu-reg-input-wrap">
                                            <span className="vvitu-reg-input-icon">
                                                <svg {...ico}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
                                            </span>
                                            <input
                                                type="text" id="branchOther" name="branchOther"
                                                placeholder="e.g. B.Tech - Information Technology"
                                                value={formData.branchOther} onChange={handleChange}
                                                className={errors.branchOther ? 'has-error' : ''}
                                                maxLength={FIELD_LIMITS.branchOther}
                                                autoComplete="off"
                                                aria-invalid={errors.branchOther ? 'true' : 'false'}
                                            />
                                        </div>
                                        {errors.branchOther && <span className="vvitu-reg-error">{errors.branchOther}</span>}
                                    </div>
                                )}
                            </div>

                            {/* Row 4: Gender & Residence Type */}
                            <div className="vvitu-reg-row-2">
                                <div className="vvitu-reg-field">
                                    <label>Gender <span className="required">*</span></label>
                                    {renderSegment('gender', GENDER_OPTIONS)}
                                    {errors.gender && <span className="vvitu-reg-error">{errors.gender}</span>}
                                </div>

                                <div className="vvitu-reg-field">
                                    <label>Residence {rosterLocked ? <span className="vvitu-reg-fromlist">from the college list</span> : <span className="required">*</span>}</label>
                                    {/* Not a question on a hostel-roster intake: every
                                        student on that list is a hosteler, and the
                                        programme is hostelers-only, so asking invites a
                                        wrong answer that would then be overridden by the
                                        server anyway. Shown as a settled fact instead. */}
                                    {rosterLocked
                                        ? <div className="vvitu-reg-fixed-value" role="note">
                                              <svg {...ico} width="15" height="15" aria-hidden="true"><path d="M3 21h18M5 21V8l7-5 7 5v13" /><path d="M10 21v-5h4v5" /></svg>
                                              Hosteler
                                              <small>from the college hostel list</small>
                                          </div>
                                        : renderSegment('residenceType', RESIDENCE_OPTIONS)}
                                    {errors.residenceType && <span className="vvitu-reg-error">{errors.residenceType}</span>}
                                </div>
                            </div>

                            {/* Row 5: Laptop availability (CRT enrolment question retired) */}
                            <div className="vvitu-reg-field">
                                <label>
                                    Do you have a Laptop? <span className="required">*</span>
                                </label>
                                {renderSegment('hasLaptop', LAPTOP_OPTIONS)}
                                {errors.hasLaptop && <span className="vvitu-reg-error">{errors.hasLaptop}</span>}
                            </div>

                            {/* Row 6: Program */}
                            <div className="vvitu-reg-field">
                                <label>
                                    Program <span className="required">*</span>
                                    <small className="vvitu-reg-hint"> (Only open intakes can be selected)</small>
                                </label>
                                <div className="vvitu-reg-year-grid">
                                    {REGISTRATION_PROGRAMS.map((p) => {
                                        const isClosed = !p.open;
                                        const isSelected = !isClosed && formData.programKey === p.key;
                                        return (
                                            <button
                                                key={p.key}
                                                type="button"
                                                className={`vvitu-reg-year-card ${isSelected ? 'active' : ''} ${isClosed ? 'is-closed' : ''}`}
                                                style={isSelected ? { '--year-accent': p.color } : undefined}
                                                aria-disabled={isClosed}
                                                aria-pressed={isSelected}
                                                onClick={() => {
                                                    if (isClosed) { setClosedNotice(p.key); return; }
                                                    setClosedNotice('');
                                                    selectValue('programKey', p.key);
                                                }}
                                            >
                                                {isClosed
                                                    ? <span className="vvitu-reg-year-closed-tag">{p.intakeClosed ? 'Closed' : 'Coming Soon'}</span>
                                                    : <span className="vvitu-reg-year-open-tag">Open</span>}
                                                <div className="vvitu-reg-year-radio">
                                                    <span className={`vvitu-radio-dot ${isSelected ? 'checked' : ''}`} />
                                                    <strong>{p.programName}</strong>
                                                </div>
                                                <span className="vvitu-reg-year-mapped" style={{ color: isClosed ? undefined : p.color }}>
                                                    {p.audience}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                                {closedNotice && PROGRAM_BY_KEY[closedNotice] && (
                                    <div className="vvitu-reg-closed-notice" role="status" aria-live="polite">
                                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            <rect x="4" y="10" width="16" height="10" rx="2" />
                                            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                                        </svg>
                                        <span>
                                            Registrations for <strong>{PROGRAM_BY_KEY[closedNotice].programName}</strong>
                                            {' '}({PROGRAM_BY_KEY[closedNotice].yearLabel}) are now closed.
                                        </span>
                                    </div>
                                )}
                                {errors.programKey && <span className="vvitu-reg-error">{errors.programKey}</span>}
                            </div>

                            {/* Row 7: Current year — only for an intake open to every
                                year, where it is what produces the passout year. */}
                            {program.studyYears && renderStudyYear()}

                            {/* Row 8: Academic details — mandatory for programs that collect them */}
                            {program.academics && (
                                <div className="vvitu-reg-field vvitu-reg-academics">
                                    <label>
                                        Academic Details
                                        <small className="vvitu-reg-hint"> (All optional — fill in what you have)</small>
                                    </label>
                                    {renderAcademicInputs()}
                                    {renderEntranceRanks()}
                                </div>
                            )}

                            {/* Row 9: Class time slot — for programs that offer them */}
                            {program.timeSlots && renderTimeSlots()}

                            {/* Mapped program live preview */}
                            <div
                                className="vvitu-reg-program-preview"
                                style={{ backgroundColor: program.bgColor, borderColor: program.borderColor }}
                            >
                                <div className="vvitu-reg-program-preview-header">
                                    <div className="vvitu-reg-program-icon-box" style={{ color: program.color }}>
                                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M22 10 12 5 2 10l10 5 10-5Z" />
                                            <path d="M6 12v5c0 1 2.7 2.5 6 2.5s6-1.5 6-2.5v-5" />
                                            <path d="M22 10v6" />
                                        </svg>
                                    </div>
                                    <div className="vvitu-reg-program-details">
                                        <div className="vvitu-reg-program-tags">
                                            <span className="vvitu-reg-tag-badge" style={{ color: program.color }}>{program.badge}</span>
                                            {/* A year-spanning intake (Moon Coder) has no single year
                                                to show here — printing the program's nominal one would
                                                tell a final-year hosteler they are in the 2nd-year
                                                batch. Its audience line carries the real rule instead,
                                                and the student picks their year in the form below. */}
                                            {program.studyYears
                                                ? <span className="vvitu-reg-tag-year">{program.audience}</span>
                                                : <span className="vvitu-reg-tag-year">{program.yearLabel}</span>}
                                            {/* Who the batch is for, when that is narrower than the
                                                year. This panel is the confirmation of what is being
                                                registered for, and a year label on its own ("2nd Year
                                                (2025 – 2029)") would let a 2nd-year day scholar fill
                                                the whole form before finding out. */}
                                            {program.eligibilityNote && (
                                                <span className="vvitu-reg-tag-eligibility">{program.eligibilityNote}</span>
                                            )}
                                        </div>
                                        <h4 className="vvitu-reg-program-title">
                                            Assigned Program: <strong style={{ color: program.color }}>{program.programName}</strong>
                                        </h4>
                                    </div>
                                </div>
                                <p className="vvitu-reg-program-desc">{program.description}</p>
                            </div>

                            {renderSubmitError()}

                            {renderSubmit('Complete Registration', null)}
                        </form>
                        )}
                    </>
                ) : (
                    /* SUCCESS STATE */
                    <div className="vvitu-reg-success-card">
                        <div className="vvitu-reg-success-icon-wrap">
                            <svg className="vvitu-reg-success-icon" viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                <path d="m9 11 3 3L22 4" />
                            </svg>
                        </div>

                        <h3>Registration Confirmed!</h3>
                        <p className="vvitu-reg-success-sub">
                            Welcome aboard, <strong>{formData.fullName}</strong>! You have been successfully registered for the <strong>{program.programName}</strong> track at VVITU.
                        </p>

                        <div className="vvitu-reg-id-box">
                            <small>Your Registration ID</small>
                            <strong>{regId}</strong>
                        </div>

                        {/* The program's own group is the one step left, so it sits right
                            under the ID — the loudest thing on the card. */}
                        {groupReady && (
                            <div className="vvitu-reg-group-cta" role="region" aria-labelledby="vvitu-reg-group-title">
                                <p id="vvitu-reg-group-title" className="vvitu-reg-group-cta__title">One last step</p>
                                <p className="vvitu-reg-group-cta__text">
                                    Please join the <strong>{program.whatsappGroup.name}</strong> — the schedule, materials and every
                                    announcement for this track are shared there.
                                </p>
                                <a
                                    href={program.whatsappGroup.url}
                                    target="_blank" rel="noopener noreferrer"
                                    className="vvitu-reg-group-cta__btn"
                                >
                                    <WhatsAppGlyph size={20} />
                                    <span>Join {program.whatsappGroup.name}</span>
                                    <svg className="vvitu-reg-group-cta__arrow" {...ico} width="18" height="18" aria-hidden="true">
                                        <path d="M5 12h14" />
                                        <path d="m13 6 6 6-6 6" />
                                    </svg>
                                </a>
                            </div>
                        )}

                        <div className="vvitu-reg-success-details">
                            {[
                                ['Roll Number', (formData.rollNumber || '').toUpperCase()],
                                // Show what the student actually typed when their
                                // branch was not on the list.
                                ['Branch', formData.branch === OTHER_BRANCH ? formData.branchOther : formData.branch],
                                ['Gender', formData.gender],
                                ['Residence', formData.residenceType],
                                ['Has Laptop', formData.hasLaptop],
                                program.academics ? ['Admission Type', formData.admissionType] : null,
                                // Only one of the two CGPAs was collected.
                                program.academics && !isLateral ? ['Overall CGPA', formData.cgpa] : null,
                                program.academics && isLateral ? ['Overall Diploma CGPA', formData.diplomaCgpa] : null,
                                program.academics ? ['Active Backlogs', formData.activeBacklogs] : null,
                                ['EAPCET Rank', formData.eapcetRank],
                                ['JEE Mains Rank', formData.jeeMainsRank],
                                ['JEE Advanced Rank', formData.jeeAdvancedRank],
                                program.timeSlots ? ['Class Time Slot', slotLabel(formData.timeSlot) || formData.timeSlot] : null,
                                // For a year-spanning intake both of these come from what
                                // the student picked, not from the program — showing the
                                // program's nominal year back to them would contradict
                                // the answer they just gave.
                                program.studyYears ? ['Current Year', studyYearOption(formData.studyYear)?.label] : null,
                                ['Passout Year', program.studyYears
                                    ? studyYearOption(formData.studyYear)?.passoutYear
                                    : program.passoutYear],
                                ['Assigned Program', program.programName]
                            ]
                                .filter((row) => row && row[1] !== undefined && row[1] !== null && row[1] !== '')
                                .map(([label, value]) => (
                                    <div key={label} className="vvitu-reg-success-row"><span>{label}</span><strong>{value}</strong></div>
                                ))}
                        </div>

                        <div className="vvitu-reg-success-actions">
                            {/* Secondary once a program group is shown above; the main action otherwise. */}
                            {isWhatsAppLinkReady(WHATSAPP_COMMUNITY_URL) ? (
                                <a
                                    href={WHATSAPP_COMMUNITY_URL}
                                    target="_blank" rel="noopener noreferrer"
                                    className={`vvitu-btn-whatsapp-join${groupReady ? ' vvitu-btn-whatsapp-join--ghost' : ''}`}
                                >
                                    <WhatsAppGlyph size={18} />
                                    <span>Join Official WhatsApp Community</span>
                                </a>
                            ) : (
                                <span className={`vvitu-btn-whatsapp-join is-disabled${groupReady ? ' vvitu-btn-whatsapp-join--ghost' : ''}`} aria-disabled="true">
                                    <WhatsAppGlyph size={18} />
                                    <span>WhatsApp Community · coming soon</span>
                                </span>
                            )}

                            <button type="button" className="vvitu-btn-done" onClick={onClose}>Done</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default RegistrationModal;
