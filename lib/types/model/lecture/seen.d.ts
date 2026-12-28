/**
 * 这一段里，学习者眼前有没有东西看。字、式子和名词卡不算，画的、摆的、比的、资料上剪下来的都算。
 *
 * 看得出「没有」，看不出「该不该有」，所以只问导师一句，不替它决定：它觉得一句话就明白，原样再送一次就行。
 */
import type { Element } from './check.js';
import type { SegmentKind, Step } from './types.js';
export declare const SIGHTS: ReadonlySet<string>;
/** 学习者手上还有这么久的课没听，这时请导师重写一遍，他不会多等。 */
export declare const CALM_MS = 90000;
export interface PartLook {
    readonly kind: SegmentKind;
    readonly steps: readonly Step[];
    readonly last?: boolean | undefined;
    readonly onBoard: ReadonlyMap<string, Element>;
}
/** 有东西看就是 undefined；没有，就告诉导师板上现成的有哪几样。 */
export declare function unseen({ kind, steps, last, onBoard }: PartLook): string | undefined;
//# sourceMappingURL=seen.d.ts.map