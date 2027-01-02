/**
 * 这一段该有图却没有，要不要跟导师说一声，说哪一样。
 *
 * 先看有没有现成的实验，再看素材库，最后才是笼统的一句。同一样东西一节课最多提两次：它看过两回都觉得不用，就不再催。
 */
import type { Element, Issue } from '../../model/lecture/check.js';
import type { SegmentKind, Step } from '../../model/lecture/types.js';
interface Part {
    readonly kind: SegmentKind;
    readonly title: string;
    readonly steps: readonly Step[];
    readonly last?: boolean | undefined;
    readonly onBoard: ReadonlyMap<string, Element>;
    readonly question?: string | undefined;
}
/** `bare`：可以晚一段再补的。`undrawn`：没有图就只能凭空想的，哪怕他正等着也值得补这一次。 */
export interface Nudge {
    readonly bare?: string | undefined;
    readonly undrawn?: string | undefined;
}
/** Preserve the step number in feedback from the drawing checks. LocalDrafts
 * uses the same issue list to tell the tutor exactly which steps to resubmit. */
export declare function drawingIssue(hint: string, length: number): Issue;
export declare function drawingNudge(): (lesson: string, part: Part, opening: string, context: readonly (string | undefined)[]) => Nudge;
export {};
//# sourceMappingURL=nudge.d.ts.map