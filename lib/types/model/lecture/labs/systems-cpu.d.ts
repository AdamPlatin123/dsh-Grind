import { type Params, type Text } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
export declare function reorderPlan(p: Params): {
    ready: number[];
    retire: number[];
    resolve: number;
    wrong: boolean;
    branch: number;
    predicted: number;
    valid: number;
    taken: boolean;
    guess: boolean;
    ordered: boolean;
    end: number;
};
export declare const reorderFilm: {
    at: (p: Params, t: number) => {
        now: {
            mark?: [key: string, zh: string, en: string];
            c: number;
            v: {
                ready: number[];
                retire: number[];
                resolve: number;
                wrong: boolean;
                branch: number;
                predicted: number;
                valid: number;
                taken: boolean;
                guess: boolean;
                ordered: boolean;
                end: number;
            };
            squash: boolean;
            committed: number;
            spec: boolean;
            done: boolean[];
            output: number | null;
            line: Text;
        };
        next: {
            mark?: [key: string, zh: string, en: string];
            c: number;
            v: {
                ready: number[];
                retire: number[];
                resolve: number;
                wrong: boolean;
                branch: number;
                predicted: number;
                valid: number;
                taken: boolean;
                guess: boolean;
                ordered: boolean;
                end: number;
            };
            squash: boolean;
            committed: number;
            spec: boolean;
            done: boolean[];
            output: number | null;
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
type State = 'M' | 'E' | 'S' | 'I';
type CachePage = Page & {
    op: string;
    pages: State[][];
    memory: number[][];
    owner: number;
    lineKey: number;
    invalid: number;
    data: number[];
    bus: string;
};
export declare function coherence(p: Params): CachePage[];
export declare const mesiFilm: {
    at: (p: Params, t: number) => {
        now: CachePage;
        next: CachePage;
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
export declare function parallel(p: Params, t: number): {
    n: number;
    a: number;
    b: number;
    span: number;
    now: number;
    speed: number;
    max: number;
    mask: boolean[];
    taken: number;
    paths: number;
    on: boolean;
    f: number;
    util: number;
};
export declare const cpus: Collection;
export {};
//# sourceMappingURL=systems-cpu.d.ts.map