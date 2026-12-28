import type { Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function allocation(p: Params, t: number): {
    h: number;
    rest: number;
    wheat: number;
    machines: number;
    cost: number;
    maxX: number;
    maxY: number;
};
export declare function demand(p: Params, t: number): {
    price: number;
    c: number;
    base: number;
    amount: number;
    shift: number;
    move: number;
};
export declare function shortage(p: Params, t: number): {
    eq: number;
    cap: number;
    price: number;
    supplied: number;
    wanted: number;
    traded: number;
    lack: number;
};
export declare function elasticity(p: Params, t: number): {
    c: number;
    a: number;
    b: number;
    quantity: number;
    initial: number;
    dp: number | undefined;
    dq: number | undefined;
    ratio: number | undefined;
};
export declare function balance(p: Params, t: number): {
    year: number;
    index: number;
    nominal: number;
    real: number;
};
export declare function loan(p: Params, t: number): {
    rows: {
        debt: number;
        interest: number;
        principal: number;
    }[];
    k: number;
    payment: number;
    debt: number;
    part: {
        debt: number;
        interest: number;
        principal: number;
    } | undefined;
};
export declare const models: Collection;
//# sourceMappingURL=economics.d.ts.map