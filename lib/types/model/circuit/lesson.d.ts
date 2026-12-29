import type { Circuit, Schematic } from './plan.js';
export interface Rewire {
    type: 'rewire';
    target: string;
    /** 变更一个已有数或开关状态。重新连线时传整张图。 */
    change?: {
        id: string;
        value?: number | undefined;
        closed?: boolean | undefined;
    } | undefined;
    circuit?: Circuit | undefined;
    trace?: string | undefined;
}
export declare function rewired(old: Schematic, move: Rewire): Schematic;
export declare function nodeOf(d: Circuit, trace?: string): string | undefined;
export declare function checkDrawing(old: Schematic, move?: Rewire): string[];
export declare function diagramFacts(d: Circuit, trace?: string): string;
export declare function checkDCGuess(action: Schematic): string | null;
export declare function predictDC(action: Schematic, guess: readonly number[], locale: 'zh' | 'en'): {
    close: boolean;
    text: string;
};
/** 只拦明指某一元件的确定读数。比较换路前后的语句允许沿用上一拍。 */
export declare function checkDCWords(now: Schematic, say: string, prior?: Schematic): string | null;
//# sourceMappingURL=lesson.d.ts.map