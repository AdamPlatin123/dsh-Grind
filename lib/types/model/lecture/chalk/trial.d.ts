import { type Cursor, type Segment } from '../types.js';
import type { Chalk, Revise } from './types.js';
/** The card being edited may be higher on the page. Replay only its target at
 * the playhead where the host will apply the patch, including answer frames. */
export declare function trialBase(segments: readonly Segment[], cursor: Cursor, id: string): Chalk | undefined;
/** Detect edits relative to the selected card, but diff against the host's
 * board before the hand raise. Only conditions are transferred. Re-add a
 * reordered suffix in order because it may determine tie breaking in a graph. */
export declare function trialEdit(selected: Chalk, after: Chalk, before?: Chalk): Revise | undefined;
//# sourceMappingURL=trial.d.ts.map