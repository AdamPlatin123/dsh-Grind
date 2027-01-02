import type { Chalk, Revise } from './types.js';
type Drawing = Chalk | Revise;
/** Inspect a solid just once. A conflicting given always wins over a spoken correction. */
export declare function resolveSolidSlice<T extends Drawing>(action: T, say: string, previous?: Chalk, learner?: string): {
    action: T;
    conflict?: string;
};
export {};
//# sourceMappingURL=solid-said.d.ts.map