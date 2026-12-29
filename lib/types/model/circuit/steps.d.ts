import type { Circuit } from './plan.js';
import type { Solved } from './solve.js';
export interface Reason {
    title: string;
    text: string;
    tex?: string;
    parts: string[];
    /** 两组端点按导线连通性上色、加形状；不能把电位恰好相同的两个节点画成接通。 */
    pins?: string[];
    lifted?: {
        circuit: Circuit;
        result: Solved;
    } | undefined;
}
export declare function reading(d: Circuit, s: Solved, zh: boolean): Reason[];
//# sourceMappingURL=steps.d.ts.map