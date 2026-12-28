import type { Course, PlanLesson } from './types.js';
export interface Schedule {
    readonly totalMinutes: number;
    /** 第 1–7 天为第一周。空周仍保留，末周可能不足七天。 */
    readonly weekly?: {
        readonly low: number;
        readonly high: number;
        readonly minutes: number[];
    };
    /** 今天或明天是相对回答时的日期。只在确认前按从今日开始的草稿提示。 */
    readonly exam?: {
        readonly day: 1 | 2;
        readonly late: number;
        readonly lastDay: number;
        readonly fresh: boolean;
    };
}
export declare function examDay(course: Course): 1 | 2 | undefined;
export declare function scheduleOf(course: Course, lessons: readonly Pick<PlanLesson, 'minutes' | 'day'>[]): Schedule;
export declare function timingNote({ weekly, exam }: Schedule): string;
//# sourceMappingURL=schedule.d.ts.map