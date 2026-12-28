import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function classAxes(p: Params): {
    vx: number;
    vy: number;
    f: number;
    g: number;
    points: {
        x: number;
        y: number;
        s: number;
        cls: number;
    }[];
    tied: boolean;
    normal: boolean;
    kept: number;
    variance: number;
};
export declare function jacobian(p: Params, n: number): {
    m: number;
    log: number | null;
    sign: number;
    text: string;
};
type Point = {
    x: number;
    y: number;
};
export declare const rounds = 8;
export declare function posterior(y: number, a: number, beta: number, k: number): number;
export declare function diffuse(p: Params): Point[][];
export declare function cloudFrame(p: Params, t: number): {
    index: number;
    now: Point[];
    k: number;
    clouds: Point[][];
    x: number;
    prob: number;
};
export declare const models: Collection;
export {};
//# sourceMappingURL=learners.d.ts.map