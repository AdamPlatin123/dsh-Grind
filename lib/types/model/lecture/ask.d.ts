/**
 * 白板上带选项的提问：哪一项是对的，学习者选得对不对。
 *
 * 对错只从导师写的话里来。没写哪项对、又看不出来的，就是「不知道」，界面不打勾也不打叉。
 */
import type { AskAction, Locale, Step } from './types.js';
/** 选哪一项都不算对错的题（问想法、问想先看哪个），导师在 `answer` 里写这个词。 */
export declare const NO_RIGHT = "none";
export declare function withoutPraise(text: string): string;
export declare function explicitVerdict(text: string): boolean | undefined;
/** 以前的课没写哪项对。现成的回应里恰好一句开口就说「对」的，那一项就是对的。 */
export declare function affirmed({ options, replies }: Pick<AskAction, 'options' | 'replies'>): string | undefined;
type Key = Pick<AskAction, 'options' | 'replies' | 'answer'> & Partial<Pick<AskAction, 'question'>>;
/** 对的是哪一项。没有对错、或者看不出来的，是 undefined。 */
export declare function rightOf(ask: Key): string | undefined;
/** 选了这一项对不对。自己写的、跳过的、没有对错的，都不判。 */
export declare function judged(ask: Key, reply: string | null | undefined): boolean | undefined;
/** 首轮、重交、补救后都核对每个选项，不能用一条肯定句代替逐项核对。 */
export declare function answerConflicts(steps: readonly Step[]): string[];
/** 现成的回应开口先说对没对：只听不看的人也要听得明白。导师自己已经说了的不加。 */
export declare function verdictFirst(say: string, right: boolean | undefined, locale: Locale): string;
export {};
//# sourceMappingURL=ask.d.ts.map