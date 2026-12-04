'use client';

import { useState } from 'react';
import { PROCESS_LIMITS, BADGE_TONES, validateProcess, toSiteProcess } from '../../../../lib/site-schema';
import { SELECTION_ICONS, SELECTION_ICON_KEYS, SelectionIcon } from '../../selection-icons';
import { useAdmin } from '../admin-context';
import { IconCheckCircle, IconAlert, IconEye, IconEyeOff, IconFunnel } from '../../dashboard/dashboard-icons';
import {
    IconPlus, IconX, IconPencil, OrderArrows, Toggle, TagsField, DeleteButton, moveItem, fieldError,
} from '../catalog/catalog-fields';

// Admin → Website → Selection Process. Any number of processes; each is built
// end to end as an ordered list of stages. On the site one process shows as
// the funnel; two or more turn on a cube, one after another, in this order.
//
// Stage numbers ("01"), funnel widths and the "N Stages · N Rounds · N Gates"
// counts are worked out from the stages themselves (toSiteProcess) — the admin
// never types them, so they can't go stale.

const L = PROCESS_LIMITS;
const n = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
let uid = 0;
const k = () => `s${++uid}`;

const blankStep = () => ({
    k: k(), id: '', title: '', kicker: '', icon: 'form', gate: '', accent: false, isFinal: false,
    badges: [], summary: '', chipsLabel: '', chips: [], note: '', channels: [], outcome: '',
});

const toFormStep = (s) => ({
    ...blankStep(),
    ...s,
    k: k(),
    badges: (s.badges || []).map((b) => ({ k: k(), label: b.label, value: b.value, tone: b.tone || '' })),
    chips: s.chips || [],
    channels: s.channels || [],
});

const EMPTY = { name: '', subtitle: '', badge: '', intro: '', visible: true, steps: [] };

const toPayload = (f) => ({
    name: f.name, subtitle: f.subtitle, badge: f.badge, intro: f.intro, visible: f.visible,
    steps: f.steps.map(({ k: _k, badges, ...s }) => ({ ...s, badges: badges.map(({ label, value, tone }) => ({ label, value, tone })) })),
});

export default function ProcessesManager({ processes, onChanged }) {
    const { unauthorized } = useAdmin();
    const [view, setView] = useState('list');
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(EMPTY);
    const [open, setOpen] = useState(() => new Set());
    const [errors, setErrors] = useState({});
    const [banner, setBanner] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [busyId, setBusyId] = useState(null);
    const [order, setOrder] = useState(null);

    const list = order || processes;
    const live = processes.filter((p) => p.visible).length;

    const set = (patch) => setForm((f) => ({ ...f, ...patch }));
    const setStep = (i, patch) => setForm((f) => ({ ...f, steps: f.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
    const toggleOpen = (key, force) => setOpen((o) => {
        const n = new Set(o);
        if (force === true || (force === undefined && !n.has(key))) n.add(key); else n.delete(key);
        return n;
    });

    const startAdd = () => {
        const first = blankStep();
        setForm({ ...EMPTY, steps: [first] }); setOpen(new Set([first.k]));
        setEditing(null); setErrors({}); setBanner(null); setView('form');
    };
    const startEdit = (p) => {
        setForm({ name: p.name, subtitle: p.subtitle, badge: p.badge, intro: p.intro, visible: p.visible, steps: p.steps.map(toFormStep) });
        setOpen(new Set()); setEditing(p); setErrors({}); setBanner(null); setView('form');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const cancel = () => { setEditing(null); setErrors({}); setView('list'); };

    const addStep = () => {
        const s = blankStep();
        set({ steps: [...form.steps, s] });
        toggleOpen(s.k, true);
    };

    const submit = async () => {
        if (submitting) return;
        setBanner(null);
        const payload = toPayload(form);
        const { ok, errors: found, value } = validateProcess(payload);
        if (!ok) {
            setErrors(found);
            // Open every stage that has a problem, so nothing is hidden behind a fold.
            form.steps.forEach((s, i) => { if (Object.keys(found).some((e) => e.startsWith(`steps.${i}.`))) toggleOpen(s.k, true); });
            setBanner({ type: 'error', text: 'Please fix the highlighted fields.' });
            return;
        }
        setSubmitting(true);
        try {
            const res = await fetch(editing ? `/api/admin/site/processes/${editing.id}` : '/api/admin/site/processes', {
                method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value),
            });
            if (res.status === 401) { unauthorized(); return; }
            const json = await res.json().catch(() => null);
            if (!res.ok || !json?.success) {
                if (json?.errors) setErrors(json.errors);
                throw new Error(json?.message || 'Could not save the process.');
            }
            setBanner({ type: 'success', text: editing ? `Saved ${value.name}. The website shows it straight away.` : `${value.name} is added${value.visible ? ' and live on the website' : ' (hidden)'}.` });
            setEditing(null); setView('list');
            await onChanged();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (e) {
            setBanner({ type: 'error', text: e.message || 'Network error. Please try again.' });
        } finally {
            setSubmitting(false);
        }
    };

    const patch = async (p, action) => {
        setBusyId(p.id); setBanner(null);
        try {
            const res = await fetch(`/api/admin/site/processes/${p.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) });
            if (res.status === 401) { unauthorized(); return; }
            if (!res.ok) setBanner({ type: 'error', text: 'Could not update that process.' });
            await onChanged();
        } finally { setBusyId(null); }
    };

    const remove = async (p) => {
        if (!window.confirm(`Delete “${p.name}” and all its stages permanently?`)) return;
        setBusyId(p.id); setBanner(null);
        try {
            const res = await fetch(`/api/admin/site/processes/${p.id}`, { method: 'DELETE' });
            if (res.status === 401) { unauthorized(); return; }
            if (!res.ok) setBanner({ type: 'error', text: 'Could not delete that process.' });
            if (editing?.id === p.id) cancel();
            await onChanged();
        } finally { setBusyId(null); }
    };

    const move = async (i, d) => {
        const next = moveItem(list, i, d);
        if (next === list) return;
        setOrder(next);
        try {
            const res = await fetch('/api/admin/site/processes/order', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: next.map((p) => p.id) }) });
            if (res.status === 401) { unauthorized(); return; }
            if (!res.ok) {
                const json = await res.json().catch(() => null);
                setBanner({ type: 'error', text: json?.message || 'Could not save the new order.' });
            }
            await onChanged();
        } finally { setOrder(null); }
    };

    // What the site will derive from the stages as they stand.
    const derived = toSiteProcess({ steps: form.steps.map((s) => ({ ...s, gate: s.gate.trim() })) });
    const err = (name) => fieldError(errors, name);

    return (
        <div className="ann-mgr-panel is-page evm cat">
            <div className="ann-mgr-head">
                <div className="ann-mgr-head-title">
                    <span className="ann-mgr-head-icon"><IconFunnel /></span>
                    <div>
                        <h3>Selection Process</h3>
                        <p>Each process is a list of stages, start to finish. One process shows as the funnel; with two or more switched on, the site turns between them on a cube, in this order.</p>
                    </div>
                </div>
            </div>

            <div className="ann-mgr-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={view === 'list'} className={view === 'list' ? 'is-active' : ''} onClick={() => setView('list')}>
                    All Processes ({processes.length})
                </button>
                <button type="button" role="tab" aria-selected={view === 'form'} className={view === 'form' ? 'is-active' : ''} onClick={() => (editing ? setView('form') : startAdd())}>
                    {editing ? 'Edit Process' : 'Add Process'}
                </button>
            </div>

            <div className="ann-mgr-body">
                {banner && (
                    <div className={`ann-form-banner ${banner.type}`} role="status">
                        {banner.type === 'success' ? <IconCheckCircle /> : <IconAlert />}
                        <span>{banner.text}</span>
                    </div>
                )}

                {view === 'form' ? (
                    <div className="ann-form evm-form cat-form">
                        {editing && (
                            <div className="evm-editing">
                                <IconPencil />
                                <span>Editing <strong>{editing.name}</strong></span>
                                <button type="button" className="ann-link-btn" onClick={cancel}>Cancel</button>
                            </div>
                        )}

                        <section className="cat-section">
                            <h4 className="evm-section-title">Process</h4>
                            <div className="cat-grid-2">
                                <div className="ann-field-stack">
                                    <div className="ann-field">
                                        <label htmlFor="wp-name">Process name <span className="req">*</span> <span className="ann-optional">(on the cube face)</span></label>
                                        <input id="wp-name" type="text" maxLength={L.name.max} placeholder="e.g. AI Ready Engineers" value={form.name} onChange={(e) => set({ name: e.target.value })} />
                                        {err('name')}
                                    </div>
                                    <div className="evm-row">
                                        <div className="ann-field">
                                            <label htmlFor="wp-sub">Subtitle <span className="ann-optional">(optional)</span></label>
                                            <input id="wp-sub" type="text" maxLength={L.subtitle.max} placeholder="e.g. 2nd Year · 2029 Passouts" value={form.subtitle} onChange={(e) => set({ subtitle: e.target.value })} />
                                            {err('subtitle')}
                                        </div>
                                        <div className="ann-field">
                                            <label htmlFor="wp-badge">Status badge <span className="ann-optional">(optional)</span></label>
                                            <input id="wp-badge" type="text" maxLength={L.badge.max} placeholder="e.g. Ongoing" value={form.badge} onChange={(e) => set({ badge: e.target.value })} />
                                            {err('badge')}
                                        </div>
                                    </div>
                                </div>
                                <div className="ann-field-stack">
                                    <div className="ann-field">
                                        <label htmlFor="wp-intro">Introduction <span className="ann-optional">(the line under the heading)</span><span className="evm-count">{form.intro.length}/{L.intro.max}</span></label>
                                        <textarea id="wp-intro" rows={3} maxLength={L.intro.max} placeholder="e.g. Eight stages from the orientation to the final list…" value={form.intro} onChange={(e) => set({ intro: e.target.value })} />
                                        {err('intro')}
                                    </div>
                                    <Toggle id="wp-visible" checked={form.visible} onChange={(v) => set({ visible: v })} label="Show on the website" hint="Off keeps it here without showing it." />
                                </div>
                            </div>
                        </section>

                        <section className="cat-section">
                            <h4 className="evm-section-title">
                                Stages <span className="req">*</span>
                                <span className="cat-section-note">
                                    {n(derived.counts.stages, 'stage')} · {n(derived.counts.rounds, 'assessment round')} · {n(derived.counts.gates, 'shortlisting gate')} — numbered automatically, top to bottom
                                </span>
                            </h4>
                            {form.steps.length > 1 && (
                                <div className="web-steps-tools">
                                    <button type="button" className="ann-link-btn" onClick={() => setOpen(new Set(form.steps.map((s) => s.k)))}>Open all</button>
                                    <button type="button" className="ann-link-btn" onClick={() => setOpen(new Set())}>Close all</button>
                                </div>
                            )}
                            <div className="web-steps">
                                {form.steps.map((s, i) => {
                                    const isOpen = open.has(s.k);
                                    const hasError = Object.keys(errors).some((e) => e.startsWith(`steps.${i}.`));
                                    const f = (name) => err(`steps.${i}.${name}`);
                                    return (
                                        <div key={s.k} className={`web-step ${isOpen ? 'is-open' : ''} ${hasError ? 'has-error' : ''}`}>
                                            {s.gate.trim() && <div className="web-step-gate">▼ Gate: {s.gate}</div>}
                                            <div className="web-step-head">
                                                <OrderArrows index={i} count={form.steps.length} label={s.title || `stage ${i + 1}`} onMove={(d) => set({ steps: moveItem(form.steps, i, d) })} />
                                                <button type="button" className="web-step-toggle" onClick={() => toggleOpen(s.k)} aria-expanded={isOpen}>
                                                    <span className={`web-step-icon ${s.accent ? 'is-accent' : ''} ${s.isFinal ? 'is-final' : ''}`}><SelectionIcon icon={s.icon} /></span>
                                                    <span className="web-step-title">
                                                        <small>Stage {String(i + 1).padStart(2, '0')}{s.kicker ? ` · ${s.kicker}` : ''}</small>
                                                        <strong>{s.title || 'Untitled stage'}</strong>
                                                    </span>
                                                    <span className="web-step-flags">
                                                        {s.accent && <span className="cat-status-pill is-open">Round</span>}
                                                        {s.isFinal && <span className="cat-status-pill is-coming-soon">Final</span>}
                                                        {(s.badges[0]?.value) && <span className="web-step-date">{s.badges[0].value}</span>}
                                                    </span>
                                                    <span className="web-step-chevron" aria-hidden="true">{isOpen ? '▴' : '▾'}</span>
                                                </button>
                                                <button type="button" className="evm-icon-btn is-danger" disabled={form.steps.length === 1} onClick={() => set({ steps: form.steps.filter((_, j) => j !== i) })} aria-label={`Remove stage ${i + 1}`} title="Remove stage"><IconX /></button>
                                            </div>

                                            {isOpen && (
                                                <div className="web-step-body">
                                                    <div className="evm-row">
                                                        <div className="ann-field">
                                                            <label htmlFor={`ws-t-${s.k}`}>Stage title <span className="req">*</span></label>
                                                            <input id={`ws-t-${s.k}`} type="text" maxLength={L.stepTitle.max} placeholder="e.g. Round 1 — Online Coding Assessment" value={s.title} onChange={(e) => setStep(i, { title: e.target.value })} />
                                                            {f('title')}
                                                        </div>
                                                        <div className="ann-field">
                                                            <label htmlFor={`ws-k-${s.k}`}>Kicker <span className="ann-optional">(small line above)</span></label>
                                                            <input id={`ws-k-${s.k}`} type="text" maxLength={L.kicker.max} placeholder="e.g. First assessment" value={s.kicker} onChange={(e) => setStep(i, { kicker: e.target.value })} />
                                                            {f('kicker')}
                                                        </div>
                                                    </div>

                                                    <div className="ann-field">
                                                        <label>Icon</label>
                                                        <div className="cat-icons web-step-icons">
                                                            {SELECTION_ICON_KEYS.map((key) => (
                                                                <button key={key} type="button" className={`cat-icon ${s.icon === key ? 'is-active' : ''}`} onClick={() => setStep(i, { icon: key })} title={SELECTION_ICONS[key].label} aria-label={`${SELECTION_ICONS[key].label} icon`} aria-pressed={s.icon === key}>
                                                                    <SelectionIcon icon={key} />
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>

                                                    <div className="cat-node-flags web-step-flags-row">
                                                        <Toggle id={`ws-a-${s.k}`} checked={s.accent} onChange={(v) => setStep(i, { accent: v })} label="Assessment round" hint="Highlighted, and counted in “Assessment Rounds”." />
                                                        <Toggle id={`ws-f-${s.k}`} checked={s.isFinal} onChange={(v) => setStep(i, { isFinal: v })} label="Final stage" hint="The finish-line look." />
                                                    </div>

                                                    <div className="ann-field">
                                                        <label htmlFor={`ws-g-${s.k}`}>Shortlisting gate <span className="ann-optional">(optional — a band above this stage; the funnel narrows here)</span></label>
                                                        <input id={`ws-g-${s.k}`} type="text" maxLength={L.gate.max} placeholder="e.g. Only Round 1 shortlisted students continue" value={s.gate} onChange={(e) => setStep(i, { gate: e.target.value })} />
                                                        {f('gate')}
                                                    </div>

                                                    <div className="ann-field">
                                                        <label>Details <span className="ann-optional">(date, mode, duration… — the first one shows on the cube list)</span><span className="evm-count">{s.badges.length}/{L.badges.max}</span></label>
                                                        <div className="web-rows">
                                                            {s.badges.map((b, j) => (
                                                                <div key={b.k} className="web-row web-row--badge">
                                                                    <OrderArrows index={j} count={s.badges.length} label={b.label || `detail ${j + 1}`} onMove={(d) => setStep(i, { badges: moveItem(s.badges, j, d) })} />
                                                                    <input type="text" aria-label="Label" maxLength={L.badgeLabel.max} placeholder="Label, e.g. Date" value={b.label} onChange={(e) => setStep(i, { badges: s.badges.map((x, q) => (q === j ? { ...x, label: e.target.value } : x)) })} />
                                                                    <input type="text" aria-label="Value" maxLength={L.badgeValue.max} placeholder="Value, e.g. Tue, 17 Nov 2026" value={b.value} onChange={(e) => setStep(i, { badges: s.badges.map((x, q) => (q === j ? { ...x, value: e.target.value } : x)) })} />
                                                                    <select className="cat-select" aria-label="Look" value={b.tone} onChange={(e) => setStep(i, { badges: s.badges.map((x, q) => (q === j ? { ...x, tone: e.target.value } : x)) })}>
                                                                        {BADGE_TONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                                                                    </select>
                                                                    <button type="button" className="evm-icon-btn is-danger" onClick={() => setStep(i, { badges: s.badges.filter((_, q) => q !== j) })} aria-label={`Remove detail ${j + 1}`} title="Remove"><IconX /></button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                        {s.badges.length < L.badges.max && (
                                                            <button type="button" className="dash-btn web-add" onClick={() => setStep(i, { badges: [...s.badges, { k: k(), label: '', value: '', tone: '' }] })}><IconPlus /> Add detail</button>
                                                        )}
                                                        {f('badges')}
                                                    </div>

                                                    <div className="ann-field">
                                                        <label htmlFor={`ws-s-${s.k}`}>Description <span className="ann-optional">(optional)</span><span className="evm-count">{s.summary.length}/{L.summary.max}</span></label>
                                                        <textarea id={`ws-s-${s.k}`} rows={3} maxLength={L.summary.max} value={s.summary} onChange={(e) => setStep(i, { summary: e.target.value })} />
                                                        {f('summary')}
                                                    </div>

                                                    <div className="web-row-chips">
                                                        <div className="ann-field">
                                                            <label htmlFor={`ws-cl-${s.k}`}>Chips heading</label>
                                                            <input id={`ws-cl-${s.k}`} type="text" maxLength={L.chipsLabel.max} placeholder="e.g. Topics" value={s.chipsLabel} onChange={(e) => setStep(i, { chipsLabel: e.target.value })} />
                                                            {f('chipsLabel')}
                                                        </div>
                                                        <TagsField id={`ws-c-${s.k}`} label="Chips" value={s.chips} max={L.chips.max} maxLength={L.chip.max} onChange={(v) => setStep(i, { chips: v })} placeholder="e.g. Arrays — press Enter" error={errors[`steps.${i}.chips`]} />
                                                    </div>

                                                    <div className="ann-field">
                                                        <label htmlFor={`ws-n-${s.k}`}>Note <span className="ann-optional">(optional — an info box)</span><span className="evm-count">{s.note.length}/{L.note.max}</span></label>
                                                        <textarea id={`ws-n-${s.k}`} rows={2} maxLength={L.note.max} value={s.note} onChange={(e) => setStep(i, { note: e.target.value })} />
                                                        {f('note')}
                                                    </div>

                                                    <TagsField id={`ws-ch-${s.k}`} label="How students hear about it" value={s.channels} max={L.channels.max} maxLength={L.channel.max} onChange={(v) => setStep(i, { channels: v })} placeholder="e.g. Email, WhatsApp Community — press Enter" error={errors[`steps.${i}.channels`]} />

                                                    <div className="ann-field">
                                                        <label htmlFor={`ws-o-${s.k}`}>Outcome <span className="ann-optional">(optional — a green tick line)</span></label>
                                                        <input id={`ws-o-${s.k}`} type="text" maxLength={L.outcome.max} placeholder="e.g. Students who clear Round 1 are shortlisted for Round 2." value={s.outcome} onChange={(e) => setStep(i, { outcome: e.target.value })} />
                                                        {f('outcome')}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                            {form.steps.length < L.steps.max && (
                                <button type="button" className="dash-btn web-add" onClick={addStep}><IconPlus /> Add stage</button>
                            )}
                            {err('steps')}
                        </section>

                        <div className="ann-form-footer evm-footer web-sticky-footer">
                            <span className="ann-form-hint">{editing ? 'Changes show on the website as soon as they are saved.' : 'New processes are added after the others.'}</span>
                            {editing && <button type="button" className="dash-btn" onClick={cancel} disabled={submitting}>Cancel</button>}
                            <button type="button" className="dash-btn dash-btn--primary" disabled={submitting} onClick={submit}>
                                {submitting ? 'Saving…' : editing ? 'Save Changes' : 'Add Process'}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="evm-list">
                        <div className="evm-list-head">
                            <p className="evm-help">
                                {processes.length} {processes.length === 1 ? 'process' : 'processes'} · {live} shown on the website
                                {live > 1 ? ' — they turn on a cube in this order.' : live === 1 ? ' as the funnel.' : ' — the section is hidden until one is switched on.'}
                            </p>
                            <button type="button" className="dash-btn dash-btn--primary" onClick={startAdd}><IconPlus /> Add Process</button>
                        </div>
                        {processes.length === 0 ? (
                            <div className="ann-history-empty">No selection processes. Use “Add Process” to build one, stage by stage.</div>
                        ) : list.map((p, i) => {
                            const busy = busyId === p.id || order !== null;
                            const d = toSiteProcess(p).counts;
                            return (
                                <div key={p.id || p.key} className={`evm-card cat-card ${p.visible ? '' : 'is-hidden'}`}>
                                    <OrderArrows index={i} count={list.length} label={p.name} disabled={busy} onMove={(delta) => move(i, delta)} />
                                    <span className="web-proc-square" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                                    <div className="evm-card-info">
                                        <div className="evm-card-top">
                                            {p.badge && <span className="cat-status-pill is-open">{p.badge}</span>}
                                            {p.visible
                                                ? <span className="ann-history-live"><IconCheckCircle /> Shown</span>
                                                : <span className="evm-card-hidden"><IconEyeOff /> Hidden</span>}
                                        </div>
                                        <strong className="evm-card-title">{p.name}</strong>
                                        <span className="evm-card-meta">{[p.subtitle, n(d.stages, 'stage'), d.rounds ? n(d.rounds, 'round') : null, d.gates ? n(d.gates, 'gate') : null].filter(Boolean).join(' · ')}</span>
                                    </div>
                                    <div className="evm-card-actions cat-card-actions">
                                        <button type="button" className="dash-btn" disabled={busy} onClick={() => startEdit(p)}><IconPencil /> Edit</button>
                                        <button type="button" className="dash-btn" disabled={busy} onClick={() => patch(p, p.visible ? 'hide' : 'show')} title={p.visible ? 'Hide from the website' : 'Show on the website'}>
                                            {p.visible ? <><IconEyeOff /> Hide</> : <><IconEye /> Show</>}
                                        </button>
                                        <DeleteButton disabled={busy} onClick={() => remove(p)} label={`Delete ${p.name}`} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
