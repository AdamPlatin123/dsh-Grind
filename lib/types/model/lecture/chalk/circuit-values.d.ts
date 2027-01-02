import type { Chalk, Part, Revise } from './types.js';
export type Unit = 'Ω' | 'V' | 'A' | 'F' | 's';
export interface Given {
    value: number;
    unit: Unit;
    start: number;
    end: number;
    left: string;
    right: string;
    id?: string | undefined;
    symmetric: boolean;
}
export declare function clean(text: string): string;
export declare function givens(text: string): Given[];
/** Ordinary circuit symbols take notes. A live part already labels its own value.
 * Remove only an exact duplicate with a matching unit. Keep conflicts for validation. */
export declare function withoutRepeatedRatings(a: Chalk | Revise, prior?: Chalk): Chalk | Revise;
/** A cue about one labelled resistor, never a computed equivalent resistance.
 * Ambiguous labels, comparisons and hypothetical values must not pick a part. */
export declare function spokenResistor(parts: readonly {
    id: string;
    kind: string;
    value?: unknown;
}[], say: string, trace?: string): string | undefined;
export declare function listRs(g: Given[]): {
    id: string;
    kind: string;
    value: number;
}[];
export declare function resistance(value: number, id: string, a: string, b: string): Part;
export declare function supplyPart(value: number, id?: string, a?: string, b?: string): Part;
export declare function connected(g: Given[]): Part[] | undefined;
/** A resistor named by an already supplied value in the question is a
 * reference to that part. It must not create another resistor. */
export declare function withoutReferences(all: Given[]): Given[];
//# sourceMappingURL=circuit-values.d.ts.map