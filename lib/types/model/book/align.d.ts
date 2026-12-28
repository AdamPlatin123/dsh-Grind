import type { InkRow } from './ink.js';
import type { PageLine } from './types.js';
export interface Aligned {
    readonly lines: PageLine[]; /** 这一页的位置靠得住。 */
    readonly sure: boolean;
}
export declare function alignLines(given: readonly string[], measured: readonly InkRow[]): Aligned;
//# sourceMappingURL=align.d.ts.map