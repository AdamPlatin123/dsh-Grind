/**
 * 给导师看本节可用的实验。直接命中、知识点和备课卡合并后只分配一次参数。
 * 可能合用的只给名字和问题，支持下一次在备课卡上点名。
 */
import type { PlanLesson } from '../../model/course/types.js';
import type { LectureView } from '../../model/lecture/types.js';
export declare function demosFor(view: LectureView | undefined, lesson: PlanLesson | undefined, course: string | undefined): string;
//# sourceMappingURL=demos.d.ts.map