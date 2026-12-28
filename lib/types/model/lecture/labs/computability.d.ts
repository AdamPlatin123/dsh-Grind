import { type Params, type Text } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
type Tape = Page & {
    input: string;
    cells: string[];
    state: string;
    head: number;
    was: number;
    rule: string;
    writes: number;
};
export declare function increment(p: Params): Tape[];
export declare const tapeFilm: {
    at: (p: Params, t: number) => {
        now: Tape;
        next: Tape;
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
export declare function contradict(p: Params): {
    mark?: [key: string, zh: string, en: string];
    i: number;
    expr: string;
    line: Text;
    halt: boolean;
    invert: boolean;
    ends: boolean;
}[];
export declare const diagonalFilm: {
    at: (p: Params, t: number) => {
        now: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            expr: string;
            line: Text;
            halt: boolean;
            invert: boolean;
            ends: boolean;
        };
        next: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            expr: string;
            line: Text;
            halt: boolean;
            invert: boolean;
            ends: boolean;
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
export declare function certificate(p: Params): {
    selected: number[];
    rest: number[];
    conflicts: (readonly [number, number])[];
    enough: boolean;
    size: number;
    edges: (readonly [number, number])[];
    ok: boolean;
};
export declare function verifyGraph(p: Params): {
    mark?: [key: string, zh: string, en: string];
    failed: (readonly [number, number])[];
    i: number;
    line: Text;
    selected: number[];
    rest: number[];
    conflicts: (readonly [number, number])[];
    enough: boolean;
    size: number;
    edges: (readonly [number, number])[];
    ok: boolean;
}[];
export declare const reductionFilm: {
    at: (p: Params, t: number) => {
        now: {
            mark?: [key: string, zh: string, en: string];
            failed: (readonly [number, number])[];
            i: number;
            line: Text;
            selected: number[];
            rest: number[];
            conflicts: (readonly [number, number])[];
            enough: boolean;
            size: number;
            edges: (readonly [number, number])[];
            ok: boolean;
        };
        next: {
            mark?: [key: string, zh: string, en: string];
            failed: (readonly [number, number])[];
            i: number;
            line: Text;
            selected: number[];
            rest: number[];
            conflicts: (readonly [number, number])[];
            enough: boolean;
            size: number;
            edges: (readonly [number, number])[];
            ok: boolean;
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
export declare const models: Collection;
export {};
//# sourceMappingURL=computability.d.ts.map