import type { Params, Text } from './lab-kit.js';
export type Page = {
    line: Text;
    mark?: [key: string, zh: string, en: string];
};
export declare function film<T extends Page>(make: (p: Params) => T[]): {
    at: (p: Params, t: number) => {
        now: T;
        next: T;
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
export declare const ints: (n: number, first?: number) => number[];
export declare const keyInput: (key: string, zh: string, en: string, v: number) => import("../physics/types.js").Control;
export declare const listControls: (ns: number[]) => import("../physics/types.js").Control[];
export declare const inputs: (p: Params, n: number) => number[];
export declare const say: (zh: boolean, a: string, b: string) => string;
export declare const completion: (zh: string, en: string) => [string, string, string];
//# sourceMappingURL=step-film.d.ts.map