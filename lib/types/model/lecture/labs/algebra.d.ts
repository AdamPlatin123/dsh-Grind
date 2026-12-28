import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const move: (n: number, a: number, j: number) => number;
export declare function compose(n: number, a: number, b: number): number;
export declare const token: (i: number) => string;
export declare function symmetry(p: Params, t: number): {
    n: number;
    r: number;
    stage: number;
    left: number[];
    right: number[];
    equal: boolean;
};
export declare function classes(p: Params): {
    H: number[];
    groups: number[][];
    a: number;
    b: number;
    z: number;
    alt: number;
    ix: (a: number) => number;
    wellDefined: boolean;
    products: (x: number[], y: number[]) => number[];
};
export declare const productsShown: (n: number, t: number) => number;
export declare function ring(p: Params): {
    n: number;
    a: number;
    image: number[];
    ideal: number[];
    inverse: number;
    zero: number;
    divisor: number;
    field: boolean;
};
export declare const models: Collection;
//# sourceMappingURL=algebra.d.ts.map