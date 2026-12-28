import { type Params, type Text } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
type Vertex = {
    key: number;
    parent: number | null;
    red: boolean;
    level: number;
    balance: number;
};
type Scene = Page & {
    nodes: Vertex[];
    used: number;
    active: number[];
    rotations: number;
    reason: Text;
};
export declare function growTree(p: Params): Scene[];
export declare const rotationFilm: {
    at: (p: Params, t: number) => {
        now: Scene;
        next: Scene;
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
export declare const balanced: Collection;
export {};
//# sourceMappingURL=automata-tree.d.ts.map