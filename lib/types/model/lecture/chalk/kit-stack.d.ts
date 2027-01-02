import { type Material } from './kit-types.js';
/** 校验位放在 1、2、4、8 这几个位置，第 k 个管住编号里第 k 位是 1 的那些。编号从 1 起。 */
export declare function hamming(data: string): {
    code: number[];
    checks: number[];
};
/** 每个条带每块盘上放什么。`P`、`Q` 是校验。 */
export declare function raidRows(level: string, disks: number, rows: number): string[][];
interface Write {
    readonly op: string;
    readonly block: string;
    readonly hit: boolean;
    readonly memory: number;
    readonly lines: readonly {
        block: string;
        dirty: boolean;
    }[];
    readonly back?: string | undefined;
}
/** 一串读写，看写直达和写回各写了几次内存。两行 Cache，换最久没用的。 */
export declare function writeRun(ops: readonly string[], how: string, lines: number): Write[];
export declare const STACK: readonly Material[];
export {};
//# sourceMappingURL=kit-stack.d.ts.map