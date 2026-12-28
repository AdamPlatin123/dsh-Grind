import type { Params } from './lab-kit.js';
export declare function polynomial(p: Params, t: number): {
    training: {
        x: number;
        y: number;
    }[];
    validation: {
        x: number;
        y: number;
    }[];
    deg: number;
    predict: (x: number) => number;
    coefficients: number[];
    train: number;
    valid: number;
};
export declare const cloud: readonly [readonly [0, 1], readonly [1, 3], readonly [2, 2], readonly [5, 1], readonly [6, 3], readonly [11, 2]];
export type Point = readonly [number, number];
export declare const dist2: (a: Point, b: Point) => number;
export declare function lloyd(p: Params): {
    centers: Point[];
    owner: number[];
    score: number;
    moved: boolean;
    stable: boolean;
    ties: number[];
}[];
type Item = {
    x: number;
    y: number;
    label: number;
};
type Classifier = (x: number, y: number) => number;
export declare function samples(swap: boolean): {
    x: number;
    y: number;
    label: number;
}[];
export declare function classify(p: Params): {
    training: {
        x: number;
        y: number;
        label: number;
    }[];
    validation: {
        x: number;
        y: number;
        label: number;
    }[];
    read: Classifier;
    bad: Item[];
    miss: Item[];
    k: number;
};
export {};
//# sourceMappingURL=learning-fit.d.ts.map