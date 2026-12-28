/**
 * 一句话是不是指着板上的东西说的：「看这个点」「曲线上面」「图里」。
 *
 * 画面没画出来的时候才用它：这样的话留着，学习者会去找一样看不见的东西，还以为是自己漏看了。
 * 只认得出明说的几种，认不全。认不出的，由界面上「这一步没画出来」那一行兜底。
 */
import type { Locale } from './types.js';
export declare const pointsAt: (text: string) => boolean;
/** 换掉指着空处说的那句。照实说没画出来，不装作画面正常。 */
export declare const LOST_SAY: Record<Locale, string>;
//# sourceMappingURL=pointing.d.ts.map