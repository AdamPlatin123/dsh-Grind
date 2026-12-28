import { type Params, type Text } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
type Delivery = Page & {
    delivered: number;
    applied: number;
    balance: number;
    entries: number;
    ack: boolean;
    phase: Text;
};
export declare function deliveries(p: Params): Delivery[];
export declare const deliveryFilm: {
    at: (p: Params, t: number) => {
        now: Delivery;
        next: Delivery;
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
export declare function buckets(p: Params, n?: number): {
    keys: number[];
    cells: number[][];
    loads: number[];
    tail: number;
    full: number;
};
export declare const shuffleFilm: {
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
export declare const models: Collection;
export {};
//# sourceMappingURL=messaging.d.ts.map