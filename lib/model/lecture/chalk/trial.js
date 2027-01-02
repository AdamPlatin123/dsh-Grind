import { boardThrough } from '../board-through.js';
import { stepActions } from '../types.js';
import { inspect, revise } from './state.js';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const structural = (s) => [s.parts.map(p => Object.entries(p).filter(([k, v]) => v !== undefined).sort()), s.vars ?? [], s.at, s.track || false];
/** The card being edited may be higher on the page. Replay only its target at
 * the playhead where the host will apply the patch, including answer frames. */
export function trialBase(segments, cursor, id) {
    let base;
    for (const part of boardThrough(segments, cursor))
        for (const a of part.steps.flatMap(stepActions)) {
            if ('id' in a && a.id === id) {
                if (base || a.type !== 'chalk' || (a.guess && !Object.hasOwn(part.guesses ?? {}, id)))
                    return;
                base = a;
            }
            if (a.type === 'cross' && a.target === id && !a.snippet)
                return;
            if (a.type === 'revise' && a.target === id) {
                if (!base)
                    return;
                const next = revise(base, a);
                if (!next.ok)
                    return;
                base = next.scene;
            }
        }
    return base;
}
/** Detect edits relative to the selected card, but diff against the host's
 * board before the hand raise. Only conditions are transferred. Re-add a
 * reordered suffix in order because it may determine tie breaking in a graph. */
export function trialEdit(selected, after, before = selected) {
    if (selected.id !== after.id || selected.domain !== after.domain || same(structural(selected), structural(after)))
        return;
    if (before.id !== after.id || before.domain !== after.domain)
        return;
    // An omitted clock on the selected drawing means the end. On a patch it
    // would instead keep the other card's position.
    if (before.at !== undefined && after.at === undefined) {
        const target = inspect(after);
        if (!target.ok)
            return;
        after = { ...after, at: target.study.end ?? 0 };
    }
    const patch = { type: 'revise', target: before.id, compare: true };
    const set = [], drop = [];
    let i = 0;
    for (const a of before.parts) {
        const b = after.parts[i];
        if (!b || a.id !== b.id || a.kind !== b.kind || Object.keys(a).some(k => a[k] !== undefined && b[k] === undefined)) {
            drop.push(a.id);
            continue;
        }
        i++;
        const change = { id: a.id };
        for (const [k, v] of Object.entries(b))
            if (!same(a[k], v) && v !== undefined)
                change[k] = v;
        if (Object.keys(change).length > 1)
            set.push(change);
    }
    if (set.length)
        patch.set = set;
    if (drop.length)
        patch.drop = drop;
    if (i < after.parts.length)
        patch.add = after.parts.slice(i);
    if (after.vars || before.vars)
        patch.vars = after.vars ?? [];
    if (after.at !== undefined)
        patch.at = after.at;
    if (after.track !== before.track)
        patch.track = after.track ?? false;
    patch.focus = after.focus ?? [];
    const result = revise(before, patch);
    if (result.ok && same(structural(result.scene), structural(after)) && JSON.stringify(patch).length <= 12000)
        return patch;
}
//# sourceMappingURL=trial.js.map