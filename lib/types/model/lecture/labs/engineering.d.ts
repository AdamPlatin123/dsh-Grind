import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const pieces: string[];
export declare const components: string[];
export declare const impactEdges: readonly [readonly [0, 1], readonly [1, 2], readonly [1, 3], readonly [2, 4], readonly [3, 5]];
export declare function ripple(p: Params, t: number): {
    hops: number[];
    now: boolean[];
    count: number;
    depth: number;
    level: number;
};
type Node = {
    id: number;
    path: number[];
    op: string[];
};
export declare function successors(id: number, recheck: boolean): {
    id: number;
    op: string;
}[];
export declare function checkVoucher(p: Params, t: number): {
    nodes: Node[];
    current: Node;
    edges: {
        from: number;
        to: number;
    }[];
    limit: number;
    complete: boolean;
    bad: Node | undefined;
    proved: boolean;
};
export declare const models: Collection;
export declare function verdict(a: ReturnType<typeof checkVoucher>, zh: boolean): "找到双领" | "Double claim" | "此模型无双领" | "Safe in this model" | "只查了一种顺序" | "One schedule only" | "还在查" | "Searching";
export {};
//# sourceMappingURL=engineering.d.ts.map