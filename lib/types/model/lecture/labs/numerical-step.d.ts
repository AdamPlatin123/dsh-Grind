import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function evolution(p: Params, t: number): {
    last: number;
    row: (n: number) => {
        n: number;
        time: number;
        exact: {
            text: string;
            s: number;
            y: string | number;
        };
        euler: {
            text: string;
            s: number;
            y: string | number;
        };
        rk: {
            text: string;
            s: number;
            y: string | number;
        };
    };
    z: number;
    alpha: number;
    beta: number;
    k: number;
    h: number;
    end: number;
    n: number;
    time: number;
    exact: {
        text: string;
        s: number;
        y: string | number;
    };
    euler: {
        text: string;
        s: number;
        y: string | number;
    };
    rk: {
        text: string;
        s: number;
        y: string | number;
    };
};
export declare const discretization: Collection;
//# sourceMappingURL=numerical-step.d.ts.map