import { type Params, type Text } from './lab-kit.js';
import type { Collection } from './definitions.js';
export type Branch = {
    label: string;
    id: number;
    left?: Branch;
    right?: Branch;
};
export declare function syntax(p: Params): {
    tokens: RegExpMatchArray;
    source: string;
    tree: Branch;
    code: {
        id: number;
        name: string;
        line: string;
        result: number;
    }[];
    out: {
        place: string;
        value: number;
    };
};
export declare const parseFilm: {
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
type Operand = string | number;
type Inst = {
    key: string;
    op: string;
    left: Operand;
    right: Operand;
};
export declare const written: (q: Inst) => string;
export declare function program(p: Params): {
    raw: Inst[];
    folded: {
        left: string | number;
        right: string | number;
        key: string;
        op: string;
    }[];
    pruned: {
        left: string | number;
        right: string | number;
        key: string;
        op: string;
    }[];
    live: Set<Operand>;
    run: (list: Inst[]) => number;
    result: number;
};
type Allocation = {
    reg: string[];
    slot: string;
    stores: number;
    loads: number;
    event: Text;
};
export declare function assignRegisters(p: Params): Allocation[];
export declare const optimFilm: {
    at: (p: Params, t: number) => {
        now: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            list: Inst[];
            a: Allocation | undefined;
            line: Text;
        };
        next: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            list: Inst[];
            a: Allocation | undefined;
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
//# sourceMappingURL=compiler.d.ts.map