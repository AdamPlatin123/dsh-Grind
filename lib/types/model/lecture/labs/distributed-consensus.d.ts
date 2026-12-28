import { type Params, type Text } from './lab-kit.js';
import { type Page } from './step-film.js';
import type { Collection } from './definitions.js';
type Round = Page & {
    logs: string[];
    commit: number;
    term: number;
    leader: string;
    votes: number;
    event: Text;
    online: boolean;
};
export declare function elect(p: Params): Round[];
export declare const raftFilm: {
    at: (p: Params, t: number) => {
        now: Round;
        next: Round;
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
export declare function overlap(p: Params): {
    n: number;
    f: number;
    q: number;
    both: number;
    honest: number;
    live: boolean;
};
export declare const votesFilm: {
    at: (p: Params, t: number) => {
        now: {
            mark?: [key: string, zh: string, en: string];
            line: Text;
            i: number;
        };
        next: {
            mark?: [key: string, zh: string, en: string];
            line: Text;
            i: number;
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
export declare const consensus: Collection;
export {};
//# sourceMappingURL=distributed-consensus.d.ts.map