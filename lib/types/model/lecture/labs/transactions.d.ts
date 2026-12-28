import { type Params, type Text } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
export declare function decompose(p: Params): {
    data: string[][];
    left: string[][];
    right: string[][];
    joined: {
        i: number;
        j: number;
        result: string[];
        extra: boolean;
    }[];
    common: number;
    extra: number;
};
export declare const decompFilm: {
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
export declare function nestedCost(p: Params): {
    r: number;
    s: number;
    t: number;
    out: number;
    head: number;
    tail: number;
    inter: number;
    first: number;
    next: number;
    cost: number;
    side: string;
    last: string;
};
export declare const joinFilm: {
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
type LogState = Page & {
    i: number;
    disk: number;
    ram: number | null;
    lsn: number;
    log: number;
    ack: boolean;
    redo: boolean;
    phase: Text;
};
export declare function recovery(p: Params): LogState[];
export declare const walFilm: {
    at: (p: Params, t: number) => {
        now: LogState;
        next: LogState;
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
//# sourceMappingURL=transactions.d.ts.map