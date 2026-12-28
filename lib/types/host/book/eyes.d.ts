import type { PageLine } from '../../model/book/types.js';
export interface Eyes {
    readonly ready: () => boolean;
    /** 认这几页，一行一行的，先后不一定对。认不出来的页，对应的是空的。 */
    readonly read: (pdf: string, pages: readonly number[]) => Promise<ReadonlyMap<number, readonly PageLine[]>>;
    /** 几张照片按顺序拼成一份 PDF，一张一页。 */
    readonly photos: (files: readonly string[], pdf: string) => Promise<void>;
}
export declare function macEyes(): Eyes;
export declare const noEyes: Eyes;
//# sourceMappingURL=eyes.d.ts.map