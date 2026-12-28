import type { Lecture, LectureView, Segment } from './types.js';
/** `segments` 是这个编号下的所有段。旧的在前，最后一个是现在这一遍。 */
export declare function tellingsOf({ lecture, segments }: LectureView): LectureView[];
/** 进度、知识点和笔记照哪一遍算：听完了的最近一遍。都没听完，就是现在这一遍。重讲讲到一半时，上过的课不退回没上过。 */
export declare const bestOf: (tellings: readonly LectureView[]) => LectureView | undefined;
/** 从头重讲：听过的这一遍收进 `past`；一步都没听过的不用留。`last` 是已经用到的最后一个段号。 */
export declare function startedAgain(lecture: Lecture, last: number, rules: number, want: string | undefined): Lecture;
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