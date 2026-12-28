import { type Params } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
export declare const words: (zh: boolean) => string[];
export declare function lookup(p: Params): {
    parts: {
        indexes: number[];
        score: number;
        i: number;
    }[];
    sorted: {
        indexes: number[];
        score: number;
        i: number;
    }[];
    top: {
        indexes: number[];
        score: number;
        i: number;
    }[];
    indices: number[];
    visible: number[];
    found: boolean;
    complete: boolean;
};
export declare const retrievalFilm: {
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
export declare const language: Collection;
//# sourceMappingURL=learners-context.d.ts.map