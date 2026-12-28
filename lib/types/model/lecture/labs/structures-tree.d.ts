import type { Page } from './step-film.js';
import type { Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export interface TreeNode {
    key: number;
    left?: TreeNode | undefined;
    right?: TreeNode | undefined;
}
export interface TreeSlot {
    key: number;
    up: number | null;
    depth: number;
}
export declare function inorder(root?: TreeNode, up?: number | null, depth?: number): TreeSlot[];
export declare const treeInput: (p: Params) => number[];
interface TreePage extends Page {
    slots: TreeSlot[];
    path: number[];
    stage: 'build' | 'seek' | 'replace' | 'finish';
    used: number;
    count: number;
    found: boolean;
}
export declare function treeSteps(p: Params): TreePage[];
export declare const treeFilm: {
    at: (p: Params, t: number) => {
        now: TreePage;
        next: TreePage;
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
export type HeapPage = Page & {
    heap: number[];
    lit: number[];
    removed: number | null;
    swaps: number;
};
export declare function heapSteps(p: Params): HeapPage[];
export declare const heapFilm: {
    at: (p: Params, t: number) => {
        now: HeapPage;
        next: HeapPage;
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
export declare const treeModels: Collection;
export {};
//# sourceMappingURL=structures-tree.d.ts.map