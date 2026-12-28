import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function slopeMap(p: Params): {
    x: number;
    y: number;
    b: number;
    height: number;
    gx: number;
    gy: number;
    length: number;
    rate: number;
    toward: number;
    angle: number;
};
export declare function tangency(p: Params, t: number): {
    a: number;
    b: number;
    r: number;
    m: number;
    x: number;
    y: number;
    theta: number;
    level: number;
    derivative: number;
    peak: number;
    low: number;
    high: number;
};
export declare function sliceRegion(p: Params, t: number): {
    a: number;
    b: number;
    q: number;
    u: number;
    row: boolean;
    weighted: boolean;
    coord: number;
    lower: number;
    upper: number;
    line: number;
    swept: number;
    total: number;
};
export declare function flow(p: Params, x: number, y: number): {
    u: number;
    v: number;
} | null;
export declare function arc(p: Params, t: number): {
    x: number;
    y: number;
    d: number;
    r: number;
    a: number;
    b: number;
    theta: number;
    singular: boolean;
    inside: boolean;
    swirl: boolean;
    valid: boolean;
    circulation: number | null;
    flux: number | null;
    curl: number;
    div: number;
    green: boolean;
};
export declare const vectors: Collection;
//# sourceMappingURL=differential-fields.d.ts.map