import { type Material } from './kit-types.js';
/** 循环一轮轮跑下来，每一轮结束时变量是多少。跑过 12 轮还不停就算不停。 */
export declare function runLoop(init: readonly string[], test: string, body: readonly string[]): {
    names: string[];
    rows: number[][];
} | string;
interface Line {
    readonly does: 'log' | 'promise' | 'timeout';
    readonly says: string;
    readonly wait: number;
}
export declare const readLines: (lines: readonly string[]) => (Line | undefined)[];
export declare const orderOf: (lines: readonly Line[]) => Line[];
/** UTF-8 每个字占哪几个字节。 */
export declare const bytesOf: (one: string) => string[];
export declare function joinOf(left: readonly string[], right: readonly string[], how: string): (readonly [string, string, string])[];
export declare const SCRIPT: readonly Material[];
export {};
//# sourceMappingURL=kit-script.d.ts.map