import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
type Point = {
    x: number;
    y: number;
};
export declare function area(points: Point[]): number;
export declare function cells(p: Params): {
    lo: number;
    hi: number;
    hull: Point[];
    points: Point[];
    faces: Point[][];
    edges: Point[][];
    repeat: boolean;
    moving: {
        x: number;
        y: number;
    };
    total: number;
};
type Node = {
    poly: Point[];
    at: Point | null;
    bound: number | null;
    best: Point | null;
    value: number | null;
    rule: string;
    parent: number;
    kind: 'empty' | 'cut' | 'integer' | 'split';
};
export declare function searchTree(p: Params): {
    base: Point[];
    rows: Node[];
    root: Point;
    x: number;
    y: number;
    valid: boolean;
    round: number;
    cap: number;
    last: Node;
};
export declare function branchStep(p: Params, t: number): {
    i: number;
    now: Node;
    done: boolean;
    base: Point[];
    rows: Node[];
    root: Point;
    x: number;
    y: number;
    valid: boolean;
    round: number;
    cap: number;
    last: Node;
};
export declare const branchWord: (k: Node["kind"], zh: boolean) => string;
export declare const geometry: Collection;
export {};
//# sourceMappingURL=approximations-cells.d.ts.map