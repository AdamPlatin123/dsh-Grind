import type { BraceAction, DeriveAction, TermAction, VersusAction } from './types.js';
export type BitsAction = DeriveAction | TermAction | BraceAction | VersusAction;
/** `key`：画面上那一块的 `data-m`。 */
export interface Bit {
    readonly key: string;
    readonly text: string;
}
export declare const hasBits: (action: {
    readonly type: string;
}) => action is BitsAction;
export declare function bitsOf(action: BitsAction): Bit[];
/** 比字的时候只看字：空白、大小写、记号不算，公式按画出来的样子比（`x^2` 和 x² 是一回事）。 */
export declare const flat: (text: string) => string;
/** 这几个字在哪一块上。有一块正好就是它，就用那一块。 */
export declare function bitWith(action: BitsAction, snippet: string): string | undefined;
//# sourceMappingURL=bits.d.ts.map