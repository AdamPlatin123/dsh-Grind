/**
 * 开课前问基础：听出「这门课我一点没学过」，和给没学过的人留一条好走的路。
 *
 * 以前只认点了「完全没接触过」那一个选项的。自己写「大三，概率论学过，数理统计没学过」的人，照样被拿这门课的术语一题题地考。
 */
import type { Locale } from '../lecture/types.js';
/** 只有本人起点的回答可以决定是否略过术语摸底，目的、时间和考试目标不参与。 */
export declare const asksBackground: (question: string) => boolean;
/** 学习者自己写的话里，说没说这门课一点没学过。说的是别的课（「微积分没学过」）、只是学得不够的，都不算。 */
export declare function saysNever(answer: string, topic: string): boolean;
/** 每道问「会不会」的题，程序都给一个出口：一个都没见过的人不用硬选。 */
export declare const NONE_YET: Record<Locale, string>;
interface Asked {
    question: string;
    options: readonly string[];
    multi?: boolean | undefined;
    newcomer?: boolean | undefined;
    before?: boolean | undefined;
    none?: string | undefined;
}
export declare function withWayOut<T extends Asked>(question: T, locale: Locale): T & Asked;
/** 一点没学过的人，还值得问的题：想拿它做什么这一类，和学这门课要用到的底子。这门课自己的东西不拿来考他。 */
export declare function forNewcomer<T extends Asked>(questions: readonly T[]): T[];
/** 跳过未问的相邻术语题，保留未知。必要先修和用途题不跟着跳过。 */
export declare function skipped(questions: readonly Asked[], at: number, said: string | null): null[];
/** 旧版会把下一题的“都没学过”自动填满。无法证明本人答过的，保留存档，不转述成自述。 */
export declare function unasked(questions: readonly Asked[], answers: readonly (string | null)[]): Set<number>;
export declare function toldIn({ questions, answers, skippedFrom }: {
    questions: readonly Asked[];
    answers?: readonly (string | null)[] | undefined;
    skippedFrom?: number | undefined;
}): {
    question: string;
    answer: string | null;
}[];
export {};
//# sourceMappingURL=level.d.ts.map