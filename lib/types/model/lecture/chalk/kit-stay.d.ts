/** 图上的东西一样都不许跑到图外面：线弯多少、纸不够大加多少边。 */
import type { Board, Frame, Mark, Pt } from './kit-build.js';
import type { Box, Sheet, Written } from './kit-place.js';
/** 四边各多留多少。 */
export interface Pad {
    readonly l: number;
    readonly r: number;
    readonly t: number;
    readonly b: number;
}
export declare const SNUG: Pad;
/**
 * 线弓多高，按两头距离的几分之几算，0.2 是浅浅一弯。
 * 导师会写成 `bend: 30`，想的是偏 30 度：照倍数画，线就甩出去三十倍远。比 1 大的都当角度换算。
 */
export declare const bowed: (bend: number) => number;
/** 弯线弓起来的那个点，和两头围成的三角就包得住整条线。 */
export declare const knee: (a: Pt, b: Pt, bend: number) => Pt;
/** 照原样弯会弯出去，就弯浅一点；再浅也出去，就换一边弯。 */
export declare function tamed(a: Pt, b: Pt, bend: number, room: Box): number;
/** 一块画板上的线最多画到哪。坐标图到边为止；别的可以用四周留的边，不能出纸。 */
export declare const roomOf: (frame: Frame, { x, y, w, h }: Box, paper: Box) => Box;
export declare const within: ({ x, y, w, h }: Box, p: Pt, slack?: number) => boolean;
/** 画好以后四边各超出纸多少像素。截断过的线不算。 */
export declare function spill(items: readonly Sheet[], texts: readonly Written[], w: number, h: number): Pad;
export declare const roomier: (a: Pad, b: Pad, w: number) => Pad;
/** 占着的几个角上的点。`level`：横竖一样长的画板，弯线弓到哪也算得出来。 */
export declare function spots(mark: Mark, level?: boolean): Pt[];
/** 导师把东西写到了画板外面很远，放大也装不下，图上画不全。只在交图时问：讲过的课照样画，只是那一样露不全。 */
export declare function astray({ frames, marks }: Board): string | undefined;
//# sourceMappingURL=kit-stay.d.ts.map