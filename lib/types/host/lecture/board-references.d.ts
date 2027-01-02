/** Resolve edits against the board at that step. Never invent a position:
 * a static cut can use an explicit coordinate, subject to the learner's own givens. */
import { type Cues } from './semantic-position.js';
import { type Element } from '../../model/lecture/elements.js';
import type { Step } from '../../model/lecture/types.js';
export declare function resolveEdits(steps: Step[], onBoard: ReadonlyMap<string, Element>, reserved: ReadonlySet<string>, cues?: Cues, learner?: string): {
    steps: Step[];
    details: string[];
};
//# sourceMappingURL=board-references.d.ts.map