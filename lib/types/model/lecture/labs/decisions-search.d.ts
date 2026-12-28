import { type Params } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
type NodeCost = {
    id: number;
    g: number;
    h: number;
    path: number[];
};
type Search = Page & {
    frontier: NodeCost[];
    path: number[];
    done: number[];
    winner: NodeCost | null;
};
export declare function mapEdges(p: Params): readonly [readonly [0, 1, number], readonly [0, 2, number], readonly [1, 3, number], readonly [2, 3, number]];
export declare function searchA(p: Params): Search[];
export declare const astarFilm: {
    at: (p: Params, t: number) => {
        now: Search;
        next: Search;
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
type Result = Page & {
    at: number;
    seen: number[];
    skip: number[];
    mins: (number | null)[];
    alpha: number | null;
    best: number | null;
};
export declare const payoffs: (p: Params) => number[];
export declare function game(p: Params): Result[];
export declare const gameFilm: {
    at: (p: Params, t: number) => {
        now: Result;
        next: Result;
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
export declare const gameTree: Collection;
export {};
//# sourceMappingURL=decisions-search.d.ts.map