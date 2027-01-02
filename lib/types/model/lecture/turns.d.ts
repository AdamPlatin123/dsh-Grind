import { saidIn } from './talk.js';
import type { LessonCard, Segment, Step } from './types.js';
export declare function stillTheirs(card: LessonCard | undefined, before: readonly Segment[], steps: readonly Step[]): string | undefined;
/** 备课时列出来的、看不出他会的那几个词，还没说到的提醒导师先用他会的话讲。说到过就不再提。 */
export declare function stillNew({ needs }: LessonCard, parts: Parameters<typeof saidIn>[0]): string | undefined;
/** 收下一段之后提醒导师的几句：还没轮到他自己做、没学过的词。 */
export declare function reminders(card: LessonCard | undefined, before: readonly Segment[], part: Pick<Segment, 'title' | 'steps'>): {
    turn?: string;
    needs?: string;
};
/**
 * 话说得短，一段就只有半分钟。导师按段数估，以为讲够了，其实才用掉一半时间，目标也没做完整。
 * 所以按真正说的话来算，每段告诉它用了几分钟、下课前要做完的是什么。时间快到了就不说了，不催它凑长。
 */
export declare function pacing(planned: {
    readonly minutes: number;
    readonly goal: string;
} | undefined, before: readonly Segment[], steps: readonly Step[]): string | undefined;
//# sourceMappingURL=turns.d.ts.map