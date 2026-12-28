import type { Params } from './lab-kit.js';
import type { Page } from './step-film.js';
import type { Collection } from './definitions.js';
export declare const joins: readonly [readonly [0, 1], readonly [2, 3], readonly [4, 5], readonly [6, 7], readonly [0, 2], readonly [4, 6], readonly [0, 4]];
export declare function ancestors(parent: number[], key: number): number[];
export declare const roots: (parent: number[]) => number[];
type UFPage = Page & {
    parent: number[];
    path: number[];
    hops: number;
    used: number;
    stage: 'join' | 'find' | 'compress' | 'again';
};
export declare function unionSteps(p: Params): UFPage[];
export declare const unionFilm: {
    at: (p: Params, t: number) => {
        now: UFPage;
        next: UFPage;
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
//# sourceMappingURL=structures.d.ts.map