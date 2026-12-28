import { type Params } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
export declare function trialCases(p: Params, rev: number): {
    x: number;
    result: boolean;
    expected: boolean;
    pass: boolean;
}[];
type CheckRun = Page & {
    tested: number;
    good: number;
    bad: number | null;
    results: ReturnType<typeof trialCases>;
    identified: boolean;
};
export declare function bisectRevisions(p: Params): CheckRun[];
export declare const testFilm: {
    at: (p: Params, t: number) => {
        now: CheckRun;
        next: CheckRun;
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
export type Revision = 'A' | 'B' | 'C' | 'D' | 'M' | 'E' | 'F';
type Commit = {
    id: Revision;
    parents: Revision[];
    files: string;
};
type Graph = Page & {
    nodes: Commit[];
    head: Revision;
    main: Revision;
    index: string;
    work: string;
};
export declare function graphSteps(p: Params): Graph[];
export declare function reachable(nodes: Commit[], head: Revision, main: Revision): Set<Revision>;
export declare const graphFilm: {
    at: (p: Params, t: number) => {
        now: Graph;
        next: Graph;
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
export declare const quality: Collection;
export {};
//# sourceMappingURL=rendering-quality.d.ts.map