import type { Params } from './types.js';
/** 教师和学生都能精确停到同一帧；条件改变后重新求时间。 */
export interface Moment {
    key: string;
    zh: string;
    en: string;
    t: number;
}
export declare function moments(name: string, p: Params, end: number): Moment[];
//# sourceMappingURL=moments.d.ts.map