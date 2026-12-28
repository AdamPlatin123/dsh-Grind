import { type Params } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
type Route = Page & {
    edge: number;
    round: number;
    values: number[];
    old: number;
    target: number;
};
export declare function gridValues(p: Params): Route[];
export declare const gridFilm: {
    at: (p: Params, t: number) => {
        now: Route;
        next: Route;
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
type Bandit = Page & {
    played: number;
    win: number;
    hits: number[];
    tries: number[];
    preference: number;
    after: number;
    total: number;
};
export declare function explore(p: Params): Bandit[];
export declare const banditFilm: {
    at: (p: Params, t: number) => {
        now: Bandit;
        next: Bandit;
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
export declare function transformed(p: Params, t: number): {
    points: {
        x: number;
        y: number;
    }[];
    ratio: number;
    origin: {
        x: number;
        y: number;
    };
    tip: {
        x: number;
        y: number;
    };
};
export declare const models: Collection;
export {};
//# sourceMappingURL=policy.d.ts.map