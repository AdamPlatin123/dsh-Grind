/**
 * 白板上带选项的提问：哪一项是对的，学习者选得对不对。
 *
 * 对错只从导师写的话里来。没写哪项对、又看不出来的，就是「不知道」，界面不打勾也不打叉。
 */
import type { AskAction, AskFix, AskFollow, AskFollowAttempt, Locale, Segment, Step } from './types.js';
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
/**
 * 答错后的定点补讲与追问题。附件是可选增强：单条写坏只丢这一条，不能带累原题。
 */
export declare const MOST_FIXES = 3;
/** 从原始附件里挑出能安全展示的错因分支；坏分支、重复分支、超量分支直接忽略。`sound`：再核一遍里面的算式。 */
export declare function salvageFixes(ask: Pick<AskAction, 'options' | 'replies' | 'answer' | 'question'>, raw: unknown, sound?: (fix: AskFix) => boolean): AskFix[] | undefined;
/** 只给真实选错的选项取分支；答对、跳过、自由输入和写坏的附件都没有。 */
export declare function fixFor(ask: AskAction, reply: string | null | undefined): AskFix | undefined;
export declare function followResult(follow: AskFollow, reply: string | null | undefined): boolean | undefined;
/** 这道题此刻是否还开着一条没作答的追问。写坏或不存在的附件不算门。 */
export declare function openFollowup(segment: Segment): string | undefined;
export declare function attemptOf(segment: Pick<Segment, 'steps' | 'reply' | 'followup' | 'fixBypassed'>, ask: AskAction): {
    fix: AskFix;
    attempt?: AskFollowAttempt | undefined;
} | undefined;
/** 首轮、重交、补救后都核对每个选项，不能用一条肯定句代替逐项核对。 */
export declare function answerConflicts(steps: readonly Step[]): string[];
/** 现成的回应开口先说对没对：只听不看的人也要听得明白。导师自己已经说了的不加。 */
export declare function verdictFirst(say: string, right: boolean | undefined, locale: Locale): string;
export {};
//# sourceMappingURL=ask.d.ts.map