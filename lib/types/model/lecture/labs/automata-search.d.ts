import { type Params } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
export declare const letters: (n: number, k: number) => string;
export declare function borders(s: string): number[];
type Frame = Page & {
    i: number;
    j: number;
    checks: number;
    status: 'scan' | 'miss' | 'shift' | 'end';
    found: number;
};
export declare function strings(p: Params): {
    text: string;
    pattern: string;
    pi: number[];
};
export declare function matching(p: Params): Frame[];
export declare const kmpFilm: {
    at: (p: Params, t: number) => {
        now: Frame;
        next: Frame;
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
export declare function doubling(n: number): {
    capacity: number;
    i: number;
    actual: number;
    cost: number;
    copy: number;
    credit: number;
}[];
export type Edge = [number, number];
export declare function cover(n: number, graph: number, start: number): {
    pages: {
        chosen: number[];
        matching: Edge[];
        left: Edge[];
    }[];
    best: number[];
    edges: Edge[];
};
export declare const graphOf: (p: Params) => {
    pages: {
        chosen: number[];
        matching: Edge[];
        left: Edge[];
    }[];
    best: number[];
    edges: Edge[];
};
type Ledger = Page & {
    i: number;
    work: number;
    total: number;
    balance: number;
    limit: number;
};
export declare function accounting(p: Params): Ledger[];
export declare const costFilm: {
    at: (p: Params, t: number) => {
        now: Ledger;
        next: Ledger;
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
export declare const searches: Collection;
export {};
//# sourceMappingURL=automata-search.d.ts.map