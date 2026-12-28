import type { LessonView } from './types.js';
export type Settled = (lessonId: string, quizNo: number, index: number) => boolean;
export declare function oftenLines(lessons: readonly LessonView[], settled: Settled): string[];
//# sourceMappingURL=evidence.d.ts.map