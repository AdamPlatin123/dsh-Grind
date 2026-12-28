import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function matrix(rep: number, c: number): number[][];
export declare function characters(p: Params, t: number): {
    current: number[][];
    chi: number[];
    mult: number[];
    rows: number[][];
    k: number;
    value: number;
    dimension: number;
};
type Q = [number, number, number, number];
export declare function turn(p: Params, t: number): {
    theta: number;
    c: number;
    s: number;
    x: number;
    y: number;
    plus: number;
    loop: Q;
    ratio: number;
};
export declare const rotation: Collection;
export {};
//# sourceMappingURL=constructions-rotation.d.ts.map