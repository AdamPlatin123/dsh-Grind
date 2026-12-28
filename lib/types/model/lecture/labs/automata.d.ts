import { type Params, type Text } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
export declare const stateList: (mask: number, d: number) => number[];
export declare const binary: (n: number, length: number) => string;
export declare function buildDfa(d: number): {
    mask: number;
    to: number[];
}[];
export declare function traceDfa(p: Params): {
    mark?: [key: string, zh: string, en: string];
    mask: number;
    states: number[];
    word: string;
    prev: number;
    i: number;
    rows: {
        mask: number;
        to: number[];
    }[];
    accept: boolean;
    line: Text;
}[];
export declare const dfaFilm: {
    at: (p: Params, t: number) => {
        now: {
            mark?: [key: string, zh: string, en: string];
            mask: number;
            states: number[];
            word: string;
            prev: number;
            i: number;
            rows: {
                mask: number;
                to: number[];
            }[];
            accept: boolean;
            line: Text;
        };
        next: {
            mark?: [key: string, zh: string, en: string];
            mask: number;
            states: number[];
            word: string;
            prev: number;
            i: number;
            rows: {
                mask: number;
                to: number[];
            }[];
            accept: boolean;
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
type StackStep = Page & {
    i: number;
    source: string;
    stack: number[];
    err: boolean;
    rule: string;
    match: number;
    accept: boolean;
};
export declare const bracketInput: (p: Params) => string;
export declare function parseWord(p: Params): StackStep[];
export declare const stackFilm: {
    at: (p: Params, t: number) => {
        now: StackStep;
        next: StackStep;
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
//# sourceMappingURL=automata.d.ts.map