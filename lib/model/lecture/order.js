/** 把各段讲课排成一条线：回答插话的段落，插在它接的那一步后面。 */
import { stepKey } from './types.js';
export function orderBeats(segments, anchors, shown) {
    const out = [];
    const sorted = [...segments].sort((a, b) => a.seq - b.seq);
    const answers = new Map();
    for (const segment of sorted) {
        const anchor = segment.kind === 'answer' ? (segment.anchor ?? anchors.get(segment.id)) : undefined;
        if (anchor !== undefined)
            answers.set(anchor, [...(answers.get(anchor) ?? []), segment]);
    }
    const push = (segment, part) => {
        segment.steps.forEach((step, index) => {
            const key = stepKey(segment.id, index);
            out.push({ key, segment, step, index, part });
            for (const answer of answers.get(key) ?? [])
                push(answer, part);
        });
    };
    for (const segment of sorted) {
        if (segment.kind !== 'lesson')
            continue;
        if (segment.dropped && !shown.has(stepKey(segment.id, 0)))
            continue;
        push(segment, segment.id);
    }
    return out;
}
//# sourceMappingURL=order.js.map