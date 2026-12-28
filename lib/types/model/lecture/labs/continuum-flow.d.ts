import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function viscous(p: Params, t: number): {
    R: number;
    U: number;
    Re: number;
    Q: number;
    angle: number;
    v: number;
    cp: number;
    profile: (y: number) => number;
    laminar: boolean;
};
export declare function flowHeight(x: number, b: number): number;
export declare const channels: Collection;
//# sourceMappingURL=continuum-flow.d.ts.map