import { type Params, type Text } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
type Row = Page & {
    mode: number;
    indices: number[];
    cursor: number;
    mapped: (number | null)[];
    kept: number[];
    sum: number;
    counter: number;
};
export declare function higherTrace(p: Params): Row[];
export declare function resolveCall(p: Params): {
    declared: string;
    type: string;
    param: string;
    signature: string;
    owner: string;
    override: boolean;
};
export declare function dispatchSteps(p: Params): {
    mark?: [key: string, zh: string, en: string];
    i: number;
    line: Text;
}[];
export declare const mapFilm: {
    at: (p: Params, t: number) => {
        now: Row;
        next: Row;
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
export declare const callFilm: {
    at: (p: Params, t: number) => {
        now: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            line: Text;
        };
        next: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            line: Text;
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
export declare const paradigms: Collection;
export {};
//# sourceMappingURL=computability-paradigms.d.ts.map