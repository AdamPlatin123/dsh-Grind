import type { Part } from './types.js';
export type More = Record<string, number | string | boolean>;
/** 方块电阻，横着或竖着，字写在旁边。 */
export declare const resistor: (id: string, x: number, y: number, text: string, upright?: boolean, more?: More) => Part[];
export declare const wire: (id: string, points: readonly string[], more?: More) => Part;
export declare const ground: (id: string, x: number, y: number, more?: More) => Part[];
/** 接点：线和线在这里连着。 */
export declare const joint: (id: string, x: number, y: number, more?: More) => Part;
/** 引出去的端子，字写在外侧。 */
export declare const pin: (id: string, x: number, y: number, text: string, side: "left" | "right" | "above" | "below", more?: More) => Part[];
/** 电容：竖着接就是上下两块板。板间空 0.24，引线自己接到 ±0.12。 */
export declare const capacitor: (id: string, x: number, y: number, text: string, upright?: boolean, more?: More) => Part[];
/** 线圈：长 1.2，引线接到 ±0.6。 */
export declare const inductor: (id: string, x: number, y: number, text: string, upright?: boolean, more?: More) => Part[];
/** 竖着的电源，半径 0.42，引线接到 ±0.42；受控的画成菱形。up 是正端（或电流）朝上。 */
export declare const source: (id: string, x: number, y: number, text: string, kind: "V" | "I", controlled?: boolean, more?: More, side?: "left" | "right", up?: boolean) => Part[];
/** 三极管：基极引线到 (x−0.5s, y)，集电极 (x+0.5s, y+0.7)，发射极 (x+0.5s, y−0.7)；s = −1 左右翻过来，PNP 上下翻过来。 */
export declare const transistor: (id: string, x: number, y: number, s?: 1 | -1, pnp?: boolean, more?: More) => Part[];
/** MOS 管：栅极引线到 (x−0.6s, y)，漏极 (x+0.45s, y+0.7)，源极 (x+0.45s, y−0.7)；P 沟道栅极上画小圈。 */
export declare const mosfet: (id: string, x: number, y: number, s?: 1 | -1, pmos?: boolean, more?: More) => Part[];
/** 二极管：中心在 (x, y)，三角指着电流的方向，引线接到 ±0.25。 */
export declare const diode: (id: string, x: number, y: number, way: "right" | "left" | "up" | "down", more?: More) => Part[];
/** 运放：两个输入在 (x, y±0.55)，输出在 (x+2, y)；flip 时正输入在上面。 */
export declare const opamp: (id: string, x: number, y: number, flip?: boolean, more?: More) => Part[];
/** 一小段波形，画在端子旁边，给人看是正着还是倒着。 */
export declare const ripple: (id: string, x: number, y: number, w: number, h: number, up: boolean, tone: string, more?: More) => Part[];
//# sourceMappingURL=kit-symbols.d.ts.map