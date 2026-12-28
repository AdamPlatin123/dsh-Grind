import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const words: readonly [readonly ["ABACAB", "BACB"], readonly ["ABACAB", "DDDD"], readonly ["ABACAB", "ABAC"]];
export declare function lengthTrace(p: Params, t: number): {
    a: "ABACAB";
    b: "BACB" | "DDDD" | "ABAC";
    w: number;
    h: number;
    n: number;
    row: number;
    col: number;
    value: number;
    match: boolean;
    store: (number | null)[][];
    rowNames: (number | null)[];
    slots: number;
    position: number;
};
export declare function primeDemo(p: Params, t: number): {
    k: number;
    n: number;
    d: number;
    s: number;
    rows: {
        a: number;
        residues: number[];
        pass: boolean;
    }[];
    rejected: boolean;
    limit: number;
};
export declare function balls(p: Params, t: number): {
    k: number;
    rows: {
        switched: boolean;
        answer: boolean;
        correct: boolean;
    }[];
    all: boolean;
    count: number;
    blind: number;
};
export declare const protocols: Collection;
//# sourceMappingURL=assessments-proof.d.ts.map