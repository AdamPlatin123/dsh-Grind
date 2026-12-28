import type { Page } from './step-film.js';
import type { Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
type Table = Map<number, number>;
export declare const home: (key: number, m: number) => number;
type HashPage = Page & {
    cells: Table;
    cap: number;
    old: Table;
    prior: number;
    stage: 'put' | 'resize' | 'get';
    key: number;
    trail: number[];
    hit: boolean;
    probes: number;
    moved: number;
};
export declare function hashSteps(p: Params): HashPage[];
export declare const hashFilm: {
    at: (p: Params, t: number) => {
        now: HashPage;
        next: HashPage;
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
type LanePage = Page & {
    used: number;
    stack: number[];
    queue: number[];
    popped: number[];
    served: number[];
    kind: 'in' | 'out' | 'wait';
};
export declare function lanes(p: Params): LanePage[];
export declare const laneFilm: {
    at: (p: Params, t: number) => {
        now: LanePage;
        next: LanePage;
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
type ArrayPage = Page & {
    size: number;
    cap: number;
    prior: number;
    copied: number;
    writes: number;
    moving: boolean;
};
export declare function arraySteps(p: Params): ArrayPage[];
export declare const arrayFilm: {
    at: (p: Params, t: number) => {
        now: ArrayPage;
        next: ArrayPage;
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
export declare const linearModels: Collection;
export {};
//# sourceMappingURL=structures-linear.d.ts.map