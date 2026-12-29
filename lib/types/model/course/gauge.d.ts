import type { Course, CourseView, PlanLesson } from './types.js';
/** 还记得、有点忘、忘光了。一节课带得多深也是这三种。 */
export type Depth = 'kept' | 'rusty' | 'lost';
export declare const DEPTHS: readonly Depth[];
/** `out`：学习者说这一块不考。 */
export type Heap = Depth | 'out';
export interface Block {
    id: string;
    name: string;
    question: string;
    options: string[];
    right: number;
    /** 第一步为什么是它。看结果时给他看，考前那一页也用它。 */
    why: string;
    /** 想不起来这几块，这一块就做不了。只写排在前面的。 */
    needs?: string[] | undefined;
    /** 往年卷子上的哪个考点。 */
    topic?: string | undefined;
    /** 导师估的：一张 100 分的卷子里，这一块大约占几分。放了往年卷子的，照卷子上印的算。 */
    marks?: number | undefined;
    /** 选了第几项。null 是想不起来了，没有就是没答。 */
    said?: number | null | undefined;
    /** 学习者自己挪到了哪一堆。 */
    moved?: Heap | undefined;
    /** 速通：学习者自己说这次一定要过（`in`），或者先放下（`later`）。定下来以后每一块都写上。 */
    put?: 'in' | 'later' | undefined;
}
export interface Gauge {
    blocks: Block[];
    /** 学习者补的一句：还考什么。 */
    more?: string | undefined;
    /** 后面的不答了，没答的都按有点忘来讲。 */
    skippedAt?: string | undefined;
    /** 学习者说就照这个排。 */
    settledAt?: string | undefined;
}
/** 每种大约带多久，单位分钟。估的，只用来告诉学习者大概要多少时间。 */
export declare const DEPTH_MINUTES: Readonly<Record<Depth, number>>;
/** 带着过一遍的那种复习：学过的人，和速通的人。没学过又不赶时间的，照普通的课从头教。 */
export declare const goesOver: (course: Course) => boolean;
/** 这门课排课之前要不要先看看忘了多少。标准题还没答时也算要，导师好趁那时候先出题。升级以前已经答过摸底题的，照旧直接排课。 */
export declare const wantsGauge: (course: Course) => boolean;
export declare const gaugeDue: (course: Course) => boolean;
/** 带了往年卷子的，只看学习者挑了的那几摞。 */
export declare const blocksOf: ({ gauge, exam }: Pick<Course, "gauge" | "exam">) => Block[];
/** 因为前面的想不起来，就没问的那几块。 */
export declare function unreached(blocks: readonly Block[]): ReadonlySet<string>;
export declare function heapOf(block: Block, missed: ReadonlySet<string>): Heap;
type Told = Pick<Course, 'gauge' | 'exam' | 'basics' | 'kind' | 'locale' | 'topic'>;
export interface Placed {
    readonly block: Block;
    readonly heap: Heap;
    /** 没问，因为前面有一块想不起来。 */
    readonly guessed: boolean;
    /** 大约带几分钟。不考的是 0。 */
    readonly minutes: number;
    /** 大约占几分。没有往年卷子、导师也没估的，就没有。 */
    readonly marks?: number | undefined;
    /** 速通时装不下，或者他自己说先放下。 */
    readonly later: boolean;
}
/** 每一块在哪一堆、要多久。普通复习照本来的先后；速通按先后排好，先放下的在最后。 */
export declare function placed(course: Told): Placed[];
/** 分数是不是照卷子上印的算的。有一块是估的，就说是估的。 */
export declare const marksPrinted: (course: Pick<Course, "gauge" | "exam">) => boolean;
/** 接下来该问哪一块。都问完了，或者说了后面的不答了，就没有；没学过的人一块都不问。 */
export declare function nextBlock(course: Told): Block | undefined;
export declare const minutesOf: (list: readonly Pick<Placed, "minutes" | "later">[]) => number;
/** 带着过一遍的那种课：听完就算过完，做不做题随他。 */
export declare const isWalk: ({ depth }: Pick<PlanLesson, "depth">) => boolean;
/** 这一节现在讲多细。 */
export declare const depthNow: ({ depth, pace }: Pick<PlanLesson, "depth" | "pace">) => Depth | undefined;
/** 嫌慢就一带而过，没跟上就再细一层。 */
export declare const paced: (depth: Depth, to: "faster" | "slower") => Depth;
/** 考前那一页上的一块：什么样的题、第一步做什么、为什么；当时选错了的，写上选成了什么。 */
export interface FirstStep {
    readonly name: string;
    readonly question: string;
    readonly step: string;
    readonly why: string;
    readonly mixed?: string; /** 速通时先放下、没过的。 */
    readonly later?: true;
}
/** 过完了的那几块，照带的先后；速通时先放下的跟在后面，考前至少看一眼第一步。 */
export declare function firstSteps({ course, lessons }: Pick<CourseView, 'course' | 'lessons'>): FirstStep[];
/** 这一节开头要回头问哪几块：前面刚过的几节里，忘得多的先问。不用问就是空的。 */
export declare function askBack(lessons: readonly PlanLesson[], id: string, blocks: readonly Block[]): Block[];
export {};
//# sourceMappingURL=gauge.d.ts.map