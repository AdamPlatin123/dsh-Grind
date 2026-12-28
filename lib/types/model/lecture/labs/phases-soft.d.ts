import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function rods(p: Params, t: number): {
    bars: {
        angle: number;
        x: number;
        y: number;
    }[];
    S: number;
};
export declare function softPath(p: Params, t: number): {
    spots: {
        x: number;
        y: number;
    }[];
    end: {
        x: number;
        y: number;
    };
    time: number;
    distance: number;
    rms: number;
    D: number;
    i: number;
    span: number;
};
export declare const soft: Collection;
//# sourceMappingURL=phases-soft.d.ts.map