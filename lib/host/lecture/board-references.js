/** Resolve edits against the board at that step. Never invent a position:
 * a static cut can use an explicit coordinate, subject to the learner's own givens. */
import { bindCue } from './semantic-position.js';
import { resolveSolidSlice } from '../../model/lecture/chalk/solid-said.js';
import { spokenResistor, withoutRepeatedRatings } from '../../model/lecture/chalk/circuit-values.js';
import { alignGraphStart } from '../../model/lecture/chalk/graph-said.js';
import { noteElement } from '../../model/lecture/elements.js';
function referenced(a) {
    return [...a.set?.map(p => p.id) ?? [], ...a.drop ?? [], ...a.focus ?? []];
}
function targetOf(known, reserved, a) {
    const own = known.get(a.target);
    if (own?.type === 'chalk')
        return own;
    if (own || reserved.has(a.target))
        return;
    // An id repeated as both target and changed part is a common level error.
    // Refuse arbitrary names and collisions even if only one drawing is recent.
    const names = referenced(a);
    if (!names.includes(a.target) || a.add?.length || a.vars || a.at !== undefined || a.track !== undefined)
        return;
    const candidates = [...known.values()].filter((e) => e.type === 'chalk' && e.parts.some(p => p.id === a.target));
    const only = candidates[0];
    return candidates.length === 1 && only && names.every(id => only.parts.some(p => p.id === id)) ? only : undefined;
}
function normal(scene, a) {
    const changes = a.set?.map(p => {
        // Repeating an identical kind is redundant. A changed kind is an error.
        if (!p.kind || scene.parts.find(x => x.id === p.id)?.kind !== p.kind)
            return p;
        const { kind: _type, ...fields } = p;
        return fields;
    });
    if (scene.id === a.target && !changes?.some((p, i) => p !== a.set?.[i]))
        return a;
    return { ...a, target: scene.id, ...(changes ? { set: changes } : {}) };
}
// The two circuit renderers call the same single-component pointer by different
// names. Never reinterpret a topology/value change, a path, or a group of parts.
function circuitPointer(known, a) {
    const board = known.get(a.target);
    const id = a.type === 'revise' ? a.focus?.length === 1 && a.focus[0] : a.trace;
    if (!id || id === 'path' || id === 'nodes' || id.startsWith('kcl-'))
        return a;
    if (Object.keys(a).some(k => !['type', 'target', a.type === 'revise' ? 'focus' : 'trace'].includes(k)))
        return a;
    if (a.type === 'revise' && board?.type === 'schematic' && board.circuit.parts.some(p => p.id === id))
        return { type: 'rewire', target: board.id, trace: id };
    if (a.type === 'rewire' && board?.type === 'chalk' && board.domain === 'circuit' && board.parts.some(p => p.id === id))
        return { type: 'revise', target: board.id, focus: [id] };
    return a;
}
// The learner's edit is already on the answer's copy. A tutor may repeat it
// while adding a new edge or pointing at it. Never drop a different definition
// of the same id or hide a duplicate inside the tutor's own transaction.
const samePart = (a, b) => Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));
function afterTrial(a, trial) {
    if (a.target !== trial.target)
        return a;
    const add = a.add?.filter((p, i, all) => a.drop?.includes(p.id) ||
        all.some((q, j) => i !== j && q.id === p.id) || !trial.add?.some(q => samePart(p, q)));
    const drop = a.drop?.filter((id, _, all) => !trial.drop?.includes(id) || trial.add?.some(p => p.id === id) ||
        all.indexOf(id) !== all.lastIndexOf(id));
    if (add?.length === a.add?.length && drop?.length === a.drop?.length)
        return a;
    return { ...a, add: add?.length ? add : undefined, drop: drop?.length ? drop : undefined };
}
export function resolveEdits(steps, onBoard, reserved, cues = new Map(), learner) {
    const details = [];
    if (!cues.size && !steps.some(s => s.do?.type === 'revise' || s.do?.type === 'rewire' || (s.do?.type === 'chalk' && (s.do.domain === 'solid' || s.do.domain === 'circuit'))))
        return { steps, details };
    const known = new Map(onBoard);
    const ids = new Set([...reserved, ...steps.flatMap(s => s.do && 'id' in s.do ? [s.do.id] : [])]);
    const missing = new Set(cues.keys());
    const out = steps.map((step, index) => {
        // stepActions, checkSteps and the player all apply the side drawing first.
        const trial = step.beside?.type === 'revise' ? step.beside : undefined;
        if (trial)
            noteElement(known, trial);
        let a = step.do;
        if (!a)
            return step;
        if (a.type === 'revise' || a.type === 'rewire') {
            const pointer = circuitPointer(known, a);
            if (pointer !== a)
                details.push('Step ' + (index + 1) + ' highlights a single component on "' + a.target + '" with ' + (pointer.type === 'rewire' ? 'rewire.trace' : 'revise.focus') + '.');
            a = pointer;
        }
        if (a.type === 'revise') {
            const base = targetOf(known, ids, a);
            const named = base ? normal(base, a) : a;
            if (a !== named)
                details.push('Step ' + (index + 1) + ' uses target "' + named.target + '". Inside set, identify the part by id and supply changed fields only.');
            a = named;
            if (trial)
                a = afterTrial(a, trial);
        }
        const cue = cues.get(index);
        if (cue && (a.type === 'chalk' || a.type === 'revise')) {
            // 图本身还画不出来时先按写的数放着，让后面的检查去说哪里不对
            const at = bindCue(a, known, cue, step.say) ?? (cue.value === undefined ? undefined : Math.round(cue.value));
            if (at !== undefined) {
                a = { ...a, at };
                missing.delete(index);
                if (cue.value === undefined)
                    details.push('Step ' + (index + 1) + ': ' + cue.name + ' is frame ' + at + '.');
            }
        }
        if (a.type === 'chalk' || a.type === 'revise') {
            const old = a.type === 'revise' ? known.get(a.target) : undefined;
            const previous = old?.type === 'chalk' ? old : undefined;
            const rated = withoutRepeatedRatings(a, previous);
            if (rated !== a)
                details.push('Step ' + (index + 1) + ' keeps the component values. Their units and numbers already appear on the circuit, so omit duplicate notes.');
            a = rated;
            if (a.type === 'revise' && previous?.domain === 'graph') {
                const aligned = alignGraphStart(a, step.say, previous, learner);
                if (aligned !== a)
                    details.push('Step ' + (index + 1) + ' moves the start marker to the named vertex "' + a.focus[0] + '". The edges are unchanged.');
                a = aligned;
            }
            // After removing a branch, do not keep highlighting the previous
            // resistor when the teacher explicitly refers to a different survivor.
            if (a.type === 'revise' && previous?.domain === 'circuit' && a.drop?.length && !a.focus && !a.add && !a.set && !a.vars && !a.compare) {
                const id = spokenResistor(previous.parts, step.say);
                if (id && !a.drop.includes(id) && previous.focus?.[0] !== id) {
                    a = { ...a, focus: [id] };
                    details.push('Step ' + (index + 1) + ' highlights the named remaining resistor "' + id + '".');
                }
            }
            if ((a.type === 'chalk' ? a.domain : previous?.domain) === 'solid') {
                const { action: aligned, conflict } = resolveSolidSlice(a, step.say, previous, learner);
                if (conflict)
                    throw new Error('rejected, nothing was shown to the learner. Fix the items below:\n- step ' + (index + 1) + ': ' + conflict);
                if (aligned !== a)
                    details.push('Step ' + (index + 1) + ': used the stated cut coordinate. Continue from the updated section and its readings.');
                a = aligned;
            }
        }
        if (a.type === 'cross' && !a.snippet)
            known.delete(a.target);
        else if (a.type === 'chalk' || a.type === 'revise' || a.type === 'schematic' || a.type === 'rewire')
            noteElement(known, a);
        return a === step.do ? step : { ...step, do: a };
    });
    if (missing.size)
        throw new Error('rejected, nothing was shown to the learner. Fix the items below:\n' + [...missing].map(i => '- step ' + (i + 1) + ' do.at: No such event on this drawing. Use a valid frame, start, end, visit:n (BFS/DFS) or settle:n (Dijkstra).').join('\n'));
    return { steps: out, details };
}
//# sourceMappingURL=board-references.js.map