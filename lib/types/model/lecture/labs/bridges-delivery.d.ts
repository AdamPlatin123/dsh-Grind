import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function release(p: Params, t: number): {
    rows: {
        live: boolean;
        share: number;
        n: number;
        mixed: number;
        affected: number;
        diff: number;
        rollback: boolean;
    }[];
    latest: {
        live: boolean;
        share: number;
        n: number;
        mixed: number;
        affected: number;
        diff: number;
        rollback: boolean;
    } | undefined;
    requests: number;
    extra: number;
    total: number;
    failed: boolean;
    step: number;
    ci: boolean;
};
export declare const delivery: Collection;
//# sourceMappingURL=bridges-delivery.d.ts.map