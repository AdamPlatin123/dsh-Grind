import type { Collection } from './definitions.js';
import type { Params } from './lab-kit.js';
import { type Page } from './step-film.js';
export declare function bounds(p: Params): (Page & {
    lo: number;
    hi: number;
    mid: number;
    linear: number;
    sorted: boolean;
})[];
export declare const boundFilm: {
    at: (p: Params, t: number) => {
        now: Page & {
            lo: number;
            hi: number;
            mid: number;
            linear: number;
            sorted: boolean;
        };
        next: Page & {
            lo: number;
            hi: number;
            mid: number;
            linear: number;
            sorted: boolean;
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
export type SortStep = Page & {
    ids: number[];
    lo: number;
    hi: number;
    keys: number[];
    pivot: number;
    buffer: number[];
    count: number;
    kind: 'merge' | 'partition' | 'done' | 'start';
};
export declare function sortSteps(p: Params): SortStep[];
export declare const sortFilm: {
    at: (p: Params, t: number) => {
        now: SortStep;
        next: SortStep;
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
export declare const orderModels: Collection;
//# sourceMappingURL=algorithms-order.d.ts.map