/**
 * 学习者想多学一点：只加几节，或者把某几节拆细，别的课原样不动。
 *
 * 导师只交新的几节，说清跟在哪一节后面、换掉哪几节；放到哪、后面的日子往后挪几天，都在这里算。
 */
import type { PlanLesson } from './types.js';
export interface AddTo {
    readonly after?: string | undefined;
    readonly insteadOf?: readonly string[] | undefined;
}
/**
 * 加好的整条路线；放不进去时是一句给导师看的原因。
 * `fixed`：日子不能往后推，比如考试就在那天。新课只能排在前后两节之间的日子里。
 */
export declare function addLessons(plan: readonly PlanLesson[], started: ReadonlySet<string>, fresh: readonly PlanLesson[], { after, insteadOf }: AddTo, fixed?: boolean): PlanLesson[] | string;
//# sourceMappingURL=add.d.ts.map