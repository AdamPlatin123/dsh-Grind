import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const strings: readonly [readonly ["RAIN", "TRAIN"], readonly ["CART", "CARAT"], readonly ["TONE", "NOTE"], readonly ["ABA", "AA"], readonly ["", "CAT"]];
export declare function align(p: Params, t: number): {
    a: "" | "RAIN" | "CART" | "TONE" | "ABA";
    b: "TRAIN" | "CARAT" | "NOTE" | "AA" | "CAT";
    naive: number;
    filled: number;
    total: number;
    table: number[][];
    path: {
        x: number;
        y: number;
        top: string;
        bottom: string;
    }[];
    trace: {
        x: number;
        y: number;
        top: string;
        bottom: string;
    }[];
    top: string;
    bottom: string;
    i: number;
    j: number;
    values: number[];
    optimal: number;
};
export declare function amplify(p: Params, t: number): {
    on: boolean[];
    amp: number[];
    step: number;
    mean: number;
    prob: number[];
    success: number;
};
export declare const models: Collection;
//# sourceMappingURL=bridges.d.ts.map