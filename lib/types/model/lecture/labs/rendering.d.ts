import { type Params } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
export declare function pixel(p: Params, k: number, step: number): {
    samples: {
        dx: number;
        dy: number;
        x: number;
        y: number;
        inside: boolean;
        surface: number;
        depth: number;
    }[];
    blue: number;
    red: number;
    empty: number;
};
export declare const rasterFilm: {
    at: (p: Params, t: number) => {
        now: Page & {
            i: number;
        };
        next: Page & {
            i: number;
        };
        i: number;
        end: number;
        f: number;
    };
    clock: {
        duration: (p: Params) => number;
        marks: (p: Params) => import("./lab-kit.js").Moment[];
        frame: (p: Params, t: number, zh: boolean) => string;
        note: (p: Params, t: number, zh: boolean) => string;
        feedback: (p: Params, t: number, zh: boolean) => string;
    };
};
type Vec = [number, number];
export declare const axis: (theta: number) => Vec;
export declare const dot: (a: Vec, b: Vec) => number;
export declare function specular(p: Params, theta: number): {
    reflection: Vec;
    visible: boolean;
    hit: number;
    brightness: number;
    view: Vec;
    light: Vec;
    n: Vec;
};
export declare function traceLight(p: Params, t: number): {
    theta: number;
    peak: number;
    origin: Vec;
    reflection: Vec;
    visible: boolean;
    hit: number;
    brightness: number;
    view: Vec;
    light: Vec;
    n: Vec;
};
export declare const models: Collection;
export {};
//# sourceMappingURL=rendering.d.ts.map