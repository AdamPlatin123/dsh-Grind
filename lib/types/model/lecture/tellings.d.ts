import type { Cursor, Lecture, LectureView, Segment } from './types.js';
/** `segments` 是这个编号下的所有段。旧的在前，最后一个是现在这一遍。 */
export declare function tellingsOf({ lecture, segments }: LectureView): LectureView[];
/** 进度、知识点和笔记照哪一遍算：听完了的最近一遍。都没听完，就是现在这一遍。重讲讲到一半时，上过的课不退回没上过。 */
export declare const bestOf: (tellings: readonly LectureView[]) => LectureView | undefined;
/** 从头重讲：听过的这一遍收进 `past`；一步都没听过的不用留。`last` 是已经用到的最后一个段号。 */
export declare function startedAgain(lecture: Lecture, last: number, rules: number, want: string | undefined): Lecture;
/** 眼前的位置仍供举手和板书用。只有它落后或切到回答时，才另存正课的位置。 */
export declare function keepAhead({ lecture, segments }: LectureView, part: Segment, cursor: Cursor): Cursor | undefined;
/** 回头重听时，重排和续讲也要保留听了一半的那一段。 */
export declare function keepThrough({ lecture, segments }: LectureView): number;
/** 只在重新打开时把板书和举手的位置一起移回最远处，不计作新听的一步。回答先听完。 */
export declare function resumeLesson({ lecture, segments }: LectureView): Lecture;
export interface Halfway {
    /** 听到过的最后一段，和它是第几段。 */
    readonly upto: Segment;
    readonly part: number;
    /** 备好了、还没听过的。 */
    readonly ahead: readonly Segment[];
}
/** 这一遍上到一半，停在哪。翻回去重听的，按听到过的最远处算。还没开始听、已经听完的都没有。 */
export declare function halfwayOf(view: LectureView): Halfway | undefined;
//# sourceMappingURL=tellings.d.ts.map