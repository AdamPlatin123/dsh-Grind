import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const solarKm = 695700, chandra = 1.44;
export declare function whiteRadius(m: number): number | null;
export declare function tov(density: number, step?: number): {
    density: number;
    mass: number;
    radius: number;
};
export declare function sequence(): {
    curve: {
        density: number;
        mass: number;
        radius: number;
    }[];
    peak: {
        density: number;
        mass: number;
        radius: number;
    };
};
export declare function compactObject(p: Params, t: number): {
    neutron: true;
    limit: number;
    beyond: boolean;
    density: number;
    mass: number;
    radius: number;
} | {
    density: number;
    mass: number;
    radius: number | null;
    neutron: false;
    limit: number;
    beyond: boolean;
};
export declare const stars: Collection;
//# sourceMappingURL=gravity-star.d.ts.map