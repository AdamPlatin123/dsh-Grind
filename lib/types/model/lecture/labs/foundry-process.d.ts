import { type Params } from './lab-kit.js';
export type Interval = readonly [number, number];
export declare const stages: readonly [readonly ["覆盖介质", "Dielectric"], readonly ["涂胶", "Coat"], readonly ["曝光", "Expose"], readonly ["显影", "Develop"], readonly ["刻蚀", "Etch"], readonly ["去胶", "Strip"]];
export declare const sizeOf: ([a, b]: Interval) => number;
export declare function clipTo(spans: readonly Interval[], [a, b]: Interval): Interval[];
/** 水平坐标相对下层金属中心。几何量都在晶圆面量，不把光罩原尺寸当成投影尺寸。
 * 只算一条截线上的开口，不由截面宽度推导接触面积或良率。 */
export declare function waferAt(p: Params, t: number): {
    window: Interval;
    pad: Interval;
    clear: Interval[];
    shaded: Interval[];
    holes: Interval[];
    protectedBy: Interval[];
    hits: Interval[];
    dose: number;
    developed: number;
    strip: number;
    etched: number;
    remaining: number;
    coat: number;
    exposed: number;
    light: number;
};
export declare const lithography: import("./definitions.js").LessonLab;
/** M1 两路驱动各带串阻，M2 是公共支线，M3 是高阻接收端。理想金属/过孔，开路不凭空指定电位。 */
export declare function routeAt(p: Params): {
    a: boolean;
    b: boolean;
    z: boolean;
    clash: boolean;
    current: number;
    y: number | null;
    out: number | null;
    logic: string;
};
export declare const potential: (v: number | null, zh: boolean) => string;
export declare const chipvia: import("./definitions.js").LessonLab;
//# sourceMappingURL=foundry-process.d.ts.map