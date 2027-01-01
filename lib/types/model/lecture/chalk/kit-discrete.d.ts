import { type Material } from './kit-types.js';
type Less = (a: string, b: string) => boolean;
/** 谁在谁下面：整除、包含，或者照给出来的几对推全。 */
export declare function orderOf(items: readonly string[], how: string, pairs: readonly string[]): {
    less: Less;
    bad: string | undefined;
};
export declare const DISCRETE: readonly Material[];
export {};
//# sourceMappingURL=kit-discrete.d.ts.map