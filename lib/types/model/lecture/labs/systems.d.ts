import { type Params, type Text } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
type FS = Page & {
    i: number;
    A: boolean;
    B: boolean;
    n: number;
    fd: boolean;
    exists: boolean;
    journal: string;
    reboot: boolean;
};
export declare function directories(p: Params): FS[];
export declare const fileFilm: {
    at: (p: Params, t: number) => {
        now: FS;
        next: FS;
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
export declare function isolation(p: Params): {
    vm: boolean;
    event: number;
    host: boolean;
    kernelA: boolean;
    kernelB: boolean;
    status: boolean[];
    a: boolean;
    b: boolean;
    pidA: number;
    pidB: number;
    outer: string[];
};
export declare function isolateSteps(p: Params): {
    mark?: [key: string, zh: string, en: string];
    i: number;
    line: Text;
}[];
export declare const containerFilm: {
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
export declare const models: Collection;
export {};
//# sourceMappingURL=systems.d.ts.map