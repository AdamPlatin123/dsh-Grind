import { type Params } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
export declare function vectorBlocks(p: Params): {
    i: number;
    context: number | null;
    prefix: string;
}[];
export declare const modeFilm: {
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
export declare function arithmetic(p: Params): {
    a: number;
    b: number;
    alice: number;
    bob: number;
    sent: number;
    returned: number;
};
export declare const keysFilm: {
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
export declare function verification(p: Params): {
    message: string;
    salt: string;
    original: string;
    received: string;
    verifies: boolean;
    matched: boolean;
};
export declare const digestFilm: {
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
export declare const primitives: Collection;
//# sourceMappingURL=messaging-primitives.d.ts.map