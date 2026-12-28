import { type Params, type Text } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
type Stamp = Page & {
    node: string;
    local: number;
    v: [number, number];
    logical: number;
    received: boolean;
};
export declare function stamps(p: Params): Stamp[];
export declare const clockFilm: {
    at: (p: Params, t: number) => {
        now: Stamp;
        next: Stamp;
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
export declare function partitionTrace(p: Params): {
    mark?: [key: string, zh: string, en: string];
    i: number;
    connected: boolean;
    delivered: boolean;
    a: number;
    b: number;
    read: number | null;
    line: Text;
}[];
export declare const capFilm: {
    at: (p: Params, t: number) => {
        now: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            connected: boolean;
            delivered: boolean;
            a: number;
            b: number;
            read: number | null;
            line: Text;
        };
        next: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            connected: boolean;
            delivered: boolean;
            a: number;
            b: number;
            read: number | null;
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
export declare const tokens: number[], vacant: number[];
export declare function relocate(p: Params): {
    key: number;
    old: number;
    now: number;
}[];
export declare const ringFilm: {
    at: (p: Params, t: number) => {
        now: Page & {
            n: number;
            count: number;
        };
        next: Page & {
            n: number;
            count: number;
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
//# sourceMappingURL=distributed.d.ts.map