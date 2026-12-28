import { type Params, type Text } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function tlsTrace(p: Params): {
    mark?: [key: string, zh: string, en: string];
    i: number;
    message: Text;
    line: Text;
    traffic: boolean;
    verified: boolean;
    app: boolean;
    stop: boolean;
}[];
export declare const tlsFilm: {
    at: (p: Params, t: number) => {
        now: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            message: Text;
            line: Text;
            traffic: boolean;
            verified: boolean;
            app: boolean;
            stop: boolean;
        };
        next: {
            mark?: [key: string, zh: string, en: string];
            i: number;
            message: Text;
            line: Text;
            traffic: boolean;
            verified: boolean;
            app: boolean;
            stop: boolean;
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
export declare function httpPlan(p: Params): {
    rtt: number;
    start: number;
    small: number;
    large: number;
    end: number;
    body: number;
    first: number;
    fresh: boolean;
    validate: boolean;
    unchanged: boolean;
    objects: number;
};
export declare function requests(p: Params): {
    mark?: [key: string, zh: string, en: string];
    time: number;
    title: Text;
    line: Text;
}[];
export declare const httpFilm: {
    at: (p: Params, t: number) => {
        now: {
            mark?: [key: string, zh: string, en: string];
            time: number;
            title: Text;
            line: Text;
        };
        next: {
            mark?: [key: string, zh: string, en: string];
            time: number;
            title: Text;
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
export declare function delivered(p: Params, index: number): {
    large: number;
    small: number;
    time: number;
};
export declare const network: Collection;
//# sourceMappingURL=transactions-network.d.ts.map