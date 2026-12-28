import type { Slip } from '../../model/course/slips.js';
import type { CourseView } from '../../model/course/types.js';
import type { LectureStore } from '../lecture/store.js';
import type { CourseStore } from './store.js';
/** 说得出是哪几次：在哪、题目、当时选了什么。 */
export declare function slipsText({ course: { locale }, lessons }: CourseView, slips: readonly Slip[]): string;
/** 头一回错的不算。以前错过、后来又答对两次的，也当头一回。 */
export declare function wrongAgain(store: CourseStore, lectures: LectureStore, key: string, segmentId: string, choice: string): {
    mends: string;
    text: string;
} | undefined;
/** 学习者请导师讲这一个知识点，它又是反复错的：这一回就算专门去补的。 */
export declare function mendsOf(store: CourseStore, key: string, point: number): string | undefined;
//# sourceMappingURL=again.d.ts.map