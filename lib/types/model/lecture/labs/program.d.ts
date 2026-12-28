import type { Collection } from './definitions.js';
import { type Page } from './step-film.js';
import type { Params } from './lab-kit.js';
export declare function costAt(p: Params, t: number): {
    n: number;
    linear: number;
    square: number;
    cross: number;
};
export declare const costHint: (p: Params, t: number, zh: boolean) => "先看小输入，再拖到右边。" | "Start small and drag right." | "两种写法在这里的操作次数相同。" | "Both routines do the same number of operations here." | "规模还小，平方那条少做一些。" | "For this small input, the quadratic one does less work." | "越过交点，平方那条增长更快。" | "Beyond the crossover, the quadratic count grows faster.";
export declare function binding(p: Params, t: number): {
    i: number;
    shared: boolean;
    x: number;
    y: number;
    line: string;
};
type ClosurePage = Page & {
    cells: number[];
    a: number;
    b: number;
    read: number | null;
    active: number;
    owner: string;
};
export declare function closureSteps(p: Params): ClosurePage[];
export declare const closureFilm: {
    at: (p: Params, t: number) => {
        now: ClosurePage;
        next: ClosurePage;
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
//# sourceMappingURL=program.d.ts.map