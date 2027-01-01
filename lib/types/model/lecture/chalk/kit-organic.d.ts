import { type Material } from './kit-types.js';
/** 官能团的转化：从哪儿到哪儿，要什么（中文、英文）。 */
type Way = readonly [string, string, string, string];
export declare function route(from: string, to: string): Way[] | undefined;
export declare const ORGANIC: readonly Material[];
export {};
//# sourceMappingURL=kit-organic.d.ts.map