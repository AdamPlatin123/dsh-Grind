import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function machine(p: Params, t: number): {
    codes: number[];
    pc: number;
    stage: number;
    ir: number | undefined;
    op: number;
    arg: number;
    reg: number;
    mem: number;
    addr: number;
    method: string;
    now: number;
};
export declare function pipe(p: Params): {
    code: string[];
    rows: {
        fetch: number;
        decode: number;
        exec: number;
        end: number;
        delay: number;
        states: string[];
    }[];
    end: number;
    stalls: number;
};
export declare function scan(p: Params, t: number): {
    total: number;
    log: {
        row: number;
        col: number;
        addr: number;
        id: number;
        slot: number;
        old: number;
        hit: boolean;
    }[];
    hits: number;
    misses: number;
    cycles: number;
    now: {
        row: number;
        col: number;
        addr: number;
        id: number;
        slot: number;
        old: number;
        hit: boolean;
    } | undefined;
    contents: number[];
};
export declare const models: Collection;
//# sourceMappingURL=processor.d.ts.map