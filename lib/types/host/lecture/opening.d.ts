import type { TeachArgs } from '../../model/lecture/schema.js';
import type { LectureView } from '../../model/lecture/types.js';
export declare function untouchedBoard({ lecture: l, segments }: LectureView): boolean;
export declare function openingAnswer(view: LectureView, args: TeachArgs): boolean;
/** Formulas belong to the final notes (or a board action). Moving them into a
 * preparatory vocabulary list must not prevent a valid classroom drawing. */
export declare function cardWords(raw: unknown): unknown;
/** 「哪些词他没学过」只是提醒。写得不合格式的那几条拿掉，别的照收，不为它退回整段。 */
export declare function cardNeeds(raw: unknown): unknown[] | undefined;
//# sourceMappingURL=opening.d.ts.map