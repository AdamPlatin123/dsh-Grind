import type { Circuit } from './plan.js';
/** 离了图就答不了的才算：说了「如图」，或者点名问某个标了号的元件。说得清的道理、条件写全的计算，附不附图由导师定。 */
export declare function needsDiagram(q: string): boolean;
export declare function circuitProblems(q: {
    question: string;
    options: string[];
    answer: string | string[];
    circuit?: Circuit | undefined;
}): string[];
//# sourceMappingURL=quiz.d.ts.map