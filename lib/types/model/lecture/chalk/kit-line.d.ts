/**
 * 导师自己搭的零件，写歪了的自动对齐。只动他自己放的（编号里没有 `/`），素材库里的不碰。
 *
 * 最常见的一种歪：框的 x、y 是正中间，导师却当成左下角写，格子就和尺寸线、刻度错开半格。
 * 哪一种写法说得通，看尺寸线两头、挨着的框、刻度落在哪；有一处说明写的就是正中间，就不动。
 */
import type { Frame, Mark } from './kit-build.js';
/** 写的那个数是中间、小的那条边，还是大的那条边。 */
type Hold = 'mid' | 'low' | 'high';
interface Anchor {
    readonly x: Hold;
    readonly y: Hold;
}
export type Anchors = ReadonlyMap<string, Anchor>;
/** 每一件框该怎么摆。整张图定一次，学生拖条件的时候不会忽左忽右。 */
export declare function anchorsOf(marks: readonly Mark[], frames: readonly Frame[]): Anchors;
export declare function aligned(marks: readonly Mark[], frames: readonly Frame[], anchors: Anchors, fail: (why: string) => never): Mark[];
/** 两个写着字的框搭住了一半，谁也没套着谁：看不出哪句是谁的。 */
export declare function jammed(marks: readonly Mark[]): readonly [string, string] | undefined;
export {};
//# sourceMappingURL=kit-line.d.ts.map