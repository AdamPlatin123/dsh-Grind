import { type Material } from './kit-types.js';
/** 共晶相图里一个点：在哪个区，两相各自的成分。 */
export declare function eutectic(c: number, T: number, { TA, TB, TE, cE, ca, cb, ca0, cb0 }: {
    TA: number;
    TB: number;
    TE: number;
    cE: number;
    ca: number;
    cb: number;
    ca0: number;
    cb0: number;
}): {
    zone: number;
    ends?: [number, number];
};
/** 铁碳相图（不画包晶那一小角）里一个点。 */
export declare function ironCarbon(c: number, T: number): {
    zone: number;
    ends?: [number, number];
};
/** 晶面和立方晶胞的交线多边形（按顺序）。 */
export declare function cutCube(h: number, k: number, l: number): [number, number, number][];
export declare const METAL: readonly Material[];
//# sourceMappingURL=kit-metal.d.ts.map