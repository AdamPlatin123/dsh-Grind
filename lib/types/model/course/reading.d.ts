/**
 * 读一篇论文：同一篇，不同的人要的不是一回事。开头问三句（为什么读、熟不熟、有多少时间），这里把答案变成给导师的几行话：这个人该怎么教。
 *
 * - 界面上的选项就是这里的字，答案照字认回来。他自己写的话认不出，原样留在答案里给导师看，这里不替他猜。
 * - 只说这个人用得上的，别的走法不写给导师，免得它混着用。通用的规矩在 `PAPER_PROTOCOL`。
 */
import type { Locale } from '../lecture/types.js';
import type { Course } from './types.js';
export type Purpose = 'curious' | 'grasp' | 'class' | 'exam' | 'present' | 'build' | 'judge';
export type Footing = 'never' | 'heard' | 'basics' | 'field';
export type Room = 'quarter' | 'hour' | 'tomorrow' | 'days';
export interface Reader {
    readonly purpose?: Purpose | undefined;
    readonly footing?: Footing | undefined;
    readonly room?: Room | undefined;
}
interface Choices<K extends string> {
    readonly question: string;
    readonly options: Readonly<Record<K, string>>;
}
/** 开头的三道题。 */
export declare const READING: Readonly<Record<Locale, {
    readonly purpose: Choices<Purpose>;
    readonly footing: Choices<Footing>;
    readonly room: Choices<Room>;
}>>;
export declare const readerOf: ({ basics, locale }: Pick<Course, "basics" | "locale">) => Reader;
/** 说好了时间的，这几节加起来最多多少分钟。小测另算，所以不放宽。 */
export declare const ROOM_MINUTES: Readonly<Partial<Record<Room, number>>>;
/** 给导师的几行：这个人为什么读、站在哪、有多少时间，所以怎么教。 */
export declare function readerLines(course: Pick<Course, 'basics' | 'locale'>): string[];
export {};
//# sourceMappingURL=reading.d.ts.map