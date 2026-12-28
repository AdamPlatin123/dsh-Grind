/**
 * 关系图的方框按名字自动配一张小图。名字要整个对上才配，对不上就只写字，不猜。
 * 画的是什么由这里定，图本身在 `client/ui/things.tsx`。
 */
import type { DiagramAction } from './types.js';
export declare const THINGS: readonly ["sun", "moon", "earth", "ground", "person", "people", "astronaut", "cpu", "ram", "lamp", "torch", "bulb", "laptop", "phone", "server", "file", "coins", "shop", "factory", "bank", "drop", "ice", "cloud", "tree"];
export type Thing = (typeof THINGS)[number];
/** 每个方框配什么图，按编号。整张图一起看：同一个名字放在不同的图里，意思会不一样。 */
export declare function thingsOf({ nodes, edges }: Pick<DiagramAction, 'nodes' | 'edges'>, values?: readonly {
    readonly value: string;
}[]): ReadonlyMap<string, Thing>;
interface Placed {
    readonly id: string;
    readonly x: number;
    readonly y: number;
    readonly w: number;
    readonly h: number;
}
/** 光从哪个方向来，按度数：0 是右边，90 是下边。 */
export declare function lightAngle(boxes: readonly Placed[], things: ReadonlyMap<string, Thing>, id: string): number | undefined;
export {};
//# sourceMappingURL=things.d.ts.map