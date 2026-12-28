import { type Params, type Text } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function substitution(p: Params): {
    arg: string;
    inner: string;
    clash: boolean;
    name: string;
    captured: boolean;
    input: (v: string) => string;
    after: string;
    final: string;
    protect: boolean;
};
export declare function lambdaSteps(p: Params): {
    mark?: [key: string, zh: string, en: string];
    i: number;
    term: string;
    free: string;
    line: Text;
}[];
export declare const lambdaFilm: {
    at: (p: Params, t: number) => {
        now: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            term: string;
            free: string;
            line: Text;
        };
        next: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            term: string;
            free: string;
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
export declare function varianceCheck(p: Params): {
    store: "Cat" | "Animal";
    view: "Cat" | "Animal";
    read: boolean;
    write: boolean;
    readOK: boolean;
    writeOK: boolean;
    safe: boolean;
    candidate: string;
    admits: boolean;
    fits: boolean;
};
export declare function typeSteps(p: Params): {
    mark?: [key: string, zh: string, en: string];
    i: number;
    rule: string;
    line: Text;
}[];
export declare const typeFilm: {
    at: (p: Params, t: number) => {
        now: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            rule: string;
            line: Text;
        };
        next: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            rule: string;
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
export declare const languages: Collection;
//# sourceMappingURL=compiler-types.d.ts.map