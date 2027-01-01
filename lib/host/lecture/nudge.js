import { labHint, omittedModel } from '../../model/lecture/physics/choose.js';
import { unpictured } from '../../model/lecture/pictured.js';
import { unseen } from '../../model/lecture/seen.js';
import { drawingsOn, drawsHere, sideless, undrawnMaterial } from '../../model/lecture/undrawn.js';
import { motionless } from './physics.js';
export function drawingNudge() {
    const times = new Map();
    return (lesson, part, opening, context) => {
        const { kind, title, steps, onBoard } = part;
        const twice = (name) => {
            if (!name)
                return undefined;
            const key = `${lesson} ${name}`, before = times.get(key) ?? 0;
            times.set(key, before + 1);
            return before < 2 ? name : undefined;
        };
        const wrong = sideless(part);
        if (wrong && twice('a tree drawn as a graph'))
            return { undrawn: wrong };
        const lab = drawsHere(steps, onBoard, false) ? undefined : twice(omittedModel(title, steps, opening, context));
        const found = lab ? undefined : undrawnMaterial({ kind, title, steps, onBoard, topic: context[0] });
        const shelved = twice(found?.material.name) && found?.message;
        const shape = unpictured({ kind, steps, onBoard });
        return {
            bare: lab ? labHint(lab) : shelved ?? motionless(steps, onBoard) ?? unseen({ kind, steps, last: part.last, onBoard }),
            undrawn: shape || !drawingsOn(onBoard).length ? shelved ?? shape : undefined,
        };
    };
}
//# sourceMappingURL=nudge.js.map