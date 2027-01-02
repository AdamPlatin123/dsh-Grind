import { type Material } from './kit-types.js';
/** 模 2 除法：遇到 1 就异或一次除数，最后剩下的几位就是 CRC。 */
export declare function crcRun(data: string, gen: string): {
    steps: {
        at: number;
        rest: string;
    }[];
    rest: string;
};
/** 128 位地址写全，再把每组前面的零和最长的一串全零组省掉。 */
export declare function shortIpv6(text: string): {
    full: string[];
    cut: string[];
    from: number;
    many: number;
    short: string;
} | undefined;
export declare const TALK: readonly Material[];
//# sourceMappingURL=kit-talk.d.ts.map