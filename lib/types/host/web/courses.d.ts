export interface GuideCourse {
    readonly id: string;
    readonly title: string;
    readonly school: string;
    readonly need: string;
    /** 1–5，0 是指南没写。指南里有一门打了 6 颗星，按 5 算。 */
    readonly hard: number;
    readonly hours: string;
    readonly site: string;
    /** 指南里介绍这门课的那一页。 */
    readonly page: string;
}
export declare function coursesFor(words: string, locale: 'zh' | 'en'): GuideCourse[];
export declare function siteOfCourse(id: string, locale: 'zh' | 'en'): {
    readonly title: string;
    readonly url: string;
} | undefined;
//# sourceMappingURL=courses.d.ts.map