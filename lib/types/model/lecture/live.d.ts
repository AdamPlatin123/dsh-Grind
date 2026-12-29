import type { Action, AdjustAction, CircuitAction, Locale, MoleculeAction, RayAction } from './types.js';
export type LiveAction = MoleculeAction | CircuitAction | RayAction;
export declare const isLive: (action: Action | undefined) => action is LiveAction;
export declare const sayLive: (action: LiveAction, guess: readonly number[], locale: Locale) => {
    readonly close: boolean;
    readonly text: string;
};
/** 收到的这份猜测对不对得上：分子是两个方向，电路是每个灯的亮度，光线是一个角度。 */
export declare function liveFits(action: LiveAction, guess: readonly number[]): boolean;
/** 要猜的话，还缺什么、有没有把答案写在外面。 */
export declare function checkLiveGuess(action: LiveAction): string | null;
export declare function checkLive(action: LiveAction): string[];
/** `target` 已经带上了前面几次改动。 */
export declare function checkAdjust(target: LiveAction, action: AdjustAction): string[];
/** 改动以后的样子。没提到的照旧。 */
export declare function adjusted<T extends LiveAction>(action: T, { show, wiring, volts, out, angle, from, to }: AdjustAction): T;
/** 图上算出来的数，写给导师看：说话、答问都照它，不用自己算。`closed`：开关合着没有，讲稿里的都合着。 */
export declare function factsOf(action: LiveAction, closed?: boolean): string;
/** 说出口的度数、电流得和图上的一致。`states`：这一步动之前和动之后的样子。只认写成数字的，拿不准的不管。 */
export declare function checkSaid(states: readonly LiveAction[], say: string): string | null;
//# sourceMappingURL=live.d.ts.map