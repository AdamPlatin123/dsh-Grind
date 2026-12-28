import type { Lecture, LectureView, RaisedHand, Segment } from './types.js';
/** 旧课只有一只举起的手。后来每次发问各有一个号，兼容字段只显示最近一次。 */
export declare function handsOf({ hands, raised, asked, question, point, mends }: Lecture): RaisedHand[];
/** 对每次回应只销它回答的那笔。旧记录没有 replyTo，按当时能知道的先后顺序还原。 */
export declare function pendingParts(segments: readonly Segment[]): {
    written: Segment[];
    promises: Segment[];
};
export declare function pending(view: LectureView): {
    hands: RaisedHand[];
    written: Segment[];
    promises: Segment[];
    ids: string[];
};
export declare function pendingLine(view: LectureView): string;
//# sourceMappingURL=pending.d.ts.map