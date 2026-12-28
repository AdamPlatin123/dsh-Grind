import type { Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const rad: number;
export declare function sunshine(p: Params, t: number): {
    delta: number;
    noon: number;
    hours: number;
    angle: number;
    lon: number;
    horizon: boolean;
};
export declare function lunar(p: Params, t: number): {
    age: number;
    a: number;
    lit: number;
    wax: boolean;
};
export declare function altitude(p: Params, x: number, y: number): number;
export declare function hill(p: Params, t: number): {
    y: number;
    peak: number;
    lines: {
        z: number;
        rx: number;
        ry: number;
        cross: number | null;
    }[];
};
export declare const dial: (t: number) => string;
export declare function meridian(p: Params, t: number): {
    base: number;
    shift: number;
    raw: number;
    local: number;
    date: number;
    angle: number;
};
export declare const umbra = 2.6;
export declare function shadow(p: Params, t: number): {
    x: number;
    y: number;
    d: number;
    kind: number;
    cover: number;
};
export declare const shadowName: (kind: number, zh: boolean) => "没进本影" | "Outside umbra" | "部分在本影里" | "Partly inside" | "整个在本影里" | "Entirely inside";
export declare const models: Collection;
//# sourceMappingURL=geo.d.ts.map