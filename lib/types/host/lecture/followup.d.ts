import type { AskFollowAttempt, AskFollowMove, Segment } from '../../model/lecture/types.js';
export type FollowupChange = {
    readonly ok: true;
    readonly changed: boolean;
    readonly followup?: AskFollowAttempt | undefined;
} | {
    readonly ok: false;
    readonly code: 'conflict' | 'invalid-input';
    readonly message: string;
};
export declare function advanceFollowup(segment: Segment, move: AskFollowMove, now: string): FollowupChange;
//# sourceMappingURL=followup.d.ts.map