import type { Course, CourseView, LessonView } from './types.js';
/** 正等着导师出题，或者等学习者答题。不归这里管的就是 undefined。 */
export declare function gaugeHint({ course, phase, asking }: CourseView): string | undefined;
/** 该排课了：复习的照评估结果排；没学过的从头教，最多先问一两道底子。 */
export declare function reviewPlanHint(course: Course): string | undefined;
/** 排课时整张单子都给；上课以后每一节只带自己那几块，见 `walkBrief`。 */
export declare function gaugeLines(course: Course): string[];
/** 哪一种复习。速通的，讲课时也要记得还剩多少时间、哪几块先放下了。 */
export declare function reviewLines(course: Course): string[];
/** 课表里一行后面的几个字。 */
export declare const walkMark: ({ depth, pace, blocks }: Pick<LessonView, "depth" | "pace" | "blocks">) => string;
/** 要带的那一节：带多深，这几块当时答成什么样，开头要不要先回头问。 */
export declare function walkBrief(course: Course, lessons: readonly LessonView[], { id, depth, pace, blocks: own }: LessonView): string;
/** 带着过的一节都备好了，没有小测要出。 */
export declare const walkReady: (lesson: LessonView, asksLast: boolean) => string | undefined;
//# sourceMappingURL=gauge-guide.d.ts.map