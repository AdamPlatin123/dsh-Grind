import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function gauss(p: Params, t: number, x?: number, y?: number): {
    radius: number;
    probe: boolean;
    boundary: boolean;
    Q: number;
    count: number;
    Ex: number;
    Ey: number;
    E: number;
    V: number;
    flux: number;
};
export declare const electrostatic: Collection;
//# sourceMappingURL=electric-field.d.ts.map