import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const pairWord: (i: number) => string;
export declare function square(p: Params): {
    id: boolean;
    failed: number;
    eta: number[];
    all: {
        f: number;
        w: number;
        top: number;
        left: number;
        right: number;
        bottom: number;
        same: boolean;
    }[];
    now: {
        f: number;
        w: number;
        top: number;
        left: number;
        right: number;
        bottom: number;
        same: boolean;
    };
    errors: {
        f: number;
        w: number;
        top: number;
        left: number;
        right: number;
        bottom: number;
        same: boolean;
    }[];
    natural: boolean;
};
export declare const models: Collection;
//# sourceMappingURL=foundations.d.ts.map