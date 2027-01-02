import type { Board, Frame, Ink, Mark, Pt } from './kit-build.js';
import { type Pad } from './kit-stay.js';
export interface Box {
    readonly x: number;
    readonly y: number;
    readonly w: number;
    readonly h: number;
}
interface Base {
    id: string;
    owner: string;
    tone: Ink;
}
export type Sheet = Base & ({
    k: 'line';
    d: string;
    dash: boolean;
    w: number;
    fill: boolean;
    clip?: string | undefined;
    heads: readonly string[];
} | {
    k: 'dot';
    x: number;
    y: number;
    r: number;
    hollow: boolean;
    mark?: Mark | undefined;
} | {
    k: 'rect';
    x: number;
    y: number;
    w: number;
    h: number;
    rx: number;
    fill: boolean;
    dash: boolean;
} | {
    k: 'oval';
    x: number;
    y: number;
    rx: number;
    ry: number;
    fill: boolean;
    dash: boolean;
} | {
    k: 'text';
    x: number;
    y: number;
    text: string;
    size: number;
    strong: boolean;
    halo: boolean;
} | {
    k: 'cross';
    x: number;
    y: number;
} | {
    k: 'thing';
    x: number;
    y: number;
    size: number;
    what: string;
});
/** `room`：这块画板上的线最多画到哪，再过去就截断。 */
export interface Panel extends Box {
    readonly room: Box;
    readonly frame: Frame;
    readonly px: (p: Pt) => Pt;
    readonly back: (p: Pt) => Pt;
}
export interface Paper {
    readonly w: number;
    readonly h: number;
    readonly panels: readonly Panel[];
    readonly rules: readonly Sheet[];
    readonly items: readonly Sheet[];
    readonly clashes: readonly string[];
    /** 框里放不下、挪出去以后压到别的框上的字，还有比整张图还宽的字：只给测试看，不拿去退导师。 */
    readonly strays: readonly string[];
    /** 四边各还有多少像素伸在纸外面，摆好以后该全是 0。 */
    readonly over: Pad;
}
export interface Written {
    readonly box: Box;
    readonly text: string;
}
/** 摆一遍，有东西伸到纸外面就按伸出去的多少加边再摆，直到全在纸里。 */
export declare function place(board: Board, w: number, narrow?: boolean): Paper;
export {};
//# sourceMappingURL=kit-place.d.ts.map