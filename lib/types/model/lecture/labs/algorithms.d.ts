import type { Params } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
export declare function stepsTable(p: Params): {
    ways: number[];
    calls: number[];
    visits: number[];
};
export declare function stairEvents(p: Params): (Page & {
    i: number;
    value: number;
    cost: number;
    visits: number[];
})[];
export declare const stairFilm: {
    at: (p: Params, t: number) => {
        now: Page & {
            i: number;
            value: number;
            cost: number;
            visits: number[];
        };
        next: Page & {
            i: number;
            value: number;
            cost: number;
            visits: number[];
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
export interface Change {
    counts: number[];
    left: number;
    used: number;
}
export declare const money: (p: Params) => number[];
export declare function coinPlan(p: Params): {
    coins: number[];
    best: Change;
    local: Change;
    trail: Change[];
};
export declare const coinFilm: {
    at: (p: Params, t: number) => {
        now: Page & {
            greedy: Change;
            best: Change | null;
            active: number;
        };
        next: Page & {
            greedy: Change;
            best: Change | null;
            active: number;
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
type QueenPage = Page & {
    cols: number[];
    kind: 'start' | 'place' | 'blocked' | 'back' | 'finish';
    tries: number;
    backs: number;
    step: number;
};
export declare function searchQueens(p: Params): QueenPage[];
export declare const queensFilm: {
    at: (p: Params, t: number) => {
        now: QueenPage;
        next: QueenPage;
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
export declare const models: Collection;
export {};
//# sourceMappingURL=algorithms.d.ts.map