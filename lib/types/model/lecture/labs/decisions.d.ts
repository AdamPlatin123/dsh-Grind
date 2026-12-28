import { type Text, type Params } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
export declare function cells(p: Params): (Page & {
    i: number;
    inside: number;
    stopped: boolean;
    cross: number;
})[];
export declare const cellFilm: {
    at: (p: Params, t: number) => {
        now: Page & {
            i: number;
            inside: number;
            stopped: boolean;
            cross: number;
        };
        next: Page & {
            i: number;
            inside: number;
            stopped: boolean;
            cross: number;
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
type Gate = Page & {
    i: number;
    action: Text;
    result: Text;
    accepted: boolean;
};
export declare function trustRows(p: Params): Gate[];
export declare const gateFilm: {
    at: (p: Params, t: number) => {
        now: Gate;
        next: Gate;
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
//# sourceMappingURL=decisions.d.ts.map