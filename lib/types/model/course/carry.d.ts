import type { LectureView, LessonSheet } from '../lecture/types.js';
import type { LessonView } from './types.js';
/** 一节课留下的：课后笔记，和开头那个情境。 */
export interface Left {
    readonly sheet: LessonSheet;
    readonly scene?: string | undefined;
    readonly finishedAt?: string | undefined;
}
export interface Heard {
    readonly lesson: LessonView;
    readonly left: Left;
}
export declare function leftBy(lecture: LectureView | undefined, points: readonly string[]): Left | undefined;
/** 漏讲过的课，笔记里可能连没讲到的也写上了。只带能对上已讲要点的词，听完补讲再用整份笔记。 */
export declare function coveredOnly(lesson: LessonView, left: Left): Left;
/** 一节课教过的词，只写名字。 */
export declare const taughtNames: ({ sheet }: Left) => string;
/** 要讲的这一节站在哪几节上。`heard` 照上课的先后排。 */
export declare function standsOn(lesson: LessonView, heard: readonly Heard[]): Heard[];
export declare function leftLine({ lesson, left: { sheet, scene } }: Heard): string;
//# sourceMappingURL=carry.d.ts.map