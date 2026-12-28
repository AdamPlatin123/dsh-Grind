import { type Params } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
export declare function filterTokens(p: Params): {
    n: number;
    probabilities: number[];
    token: number;
    initial: number[];
    kOnly: number[];
};
export declare function contextSteps(p: Params): (Page & {
    index: number;
    used: number;
    work: number;
    reset: boolean;
    past: number;
    generated: boolean;
})[];
export declare const kvFilm: {
    at: (p: Params, t: number) => {
        now: Page & {
            index: number;
            used: number;
            work: number;
            reset: boolean;
            past: number;
            generated: boolean;
        };
        next: Page & {
            index: number;
            used: number;
            work: number;
            reset: boolean;
            past: number;
            generated: boolean;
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
export declare const caching: Collection;
//# sourceMappingURL=policy-context.d.ts.map