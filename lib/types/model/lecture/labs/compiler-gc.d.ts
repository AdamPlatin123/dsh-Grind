import { type Params, type Text } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
export declare const links: readonly [readonly [0, 1], readonly [1, 2], readonly [2, 1], readonly [2, 3], readonly [3, 0], readonly [0, 3], readonly [1, 3]];
type Heap = Page & {
    roots: number[];
    live: number[];
    marked: number[];
    dead: number[];
    counts: number[];
    current: number;
    title: Text;
};
export declare function collect(p: Params): Heap[];
export declare const garbageFilm: {
    at: (p: Params, t: number) => {
        now: Heap;
        next: Heap;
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
export declare const memory: Collection;
export {};
//# sourceMappingURL=compiler-gc.d.ts.map