/** 删掉的主题还留多久。两端都用，不带 zod。 */
/** 删掉以后，这么多天里还能放回来。 */
export declare const KEEP_DAYS = 30;
/** 还能留几天，0 就是到时候了。日子读不懂的当刚删，宁可多留。 */
export declare function daysKept(deletedAt: string, now?: number): number;
//# sourceMappingURL=kept.d.ts.map