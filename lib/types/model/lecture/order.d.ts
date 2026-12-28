import type { Segment, Step } from './types.js';
export interface Beat {
    readonly key: string;
    readonly segment: Segment;
    readonly step: Step;
    readonly index: number;
    /** 这一拍属于哪一段课。插话的回答算在被打断的那段课里。 */
    readonly part: string;
}
export declare function orderBeats(segments: readonly Segment[], anchors: ReadonlyMap<string, string>, shown: ReadonlySet<string>): Beat[];
//# sourceMappingURL=order.d.ts.map