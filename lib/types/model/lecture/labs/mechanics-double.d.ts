import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
type Point = [number, number, number, number];
export declare function pairSystem(p: Params): {
    advance: (z: Point, h: number) => Point;
    derivative: ([x, y, u, v]: Point) => Point;
    state: ([x, y, u, v]: Point) => {
        x: number;
        y: number;
        X: number;
        Y: number;
        energy: number;
        u: number;
        v: number;
    };
    E0: number;
    L: number;
};
export declare function intervals(p: Params): number;
export declare function doublePendulum(p: Params): {
    end: number;
    readonly split: number | undefined;
    h: number;
    limit: string;
    L: number;
    at: (t: number) => {
        a: {
            x: number;
            y: number;
            X: number;
            Y: number;
            energy: number;
            u: number;
            v: number;
        };
        b: {
            x: number;
            y: number;
            X: number;
            Y: number;
            energy: number;
            u: number;
            v: number;
        };
        check: number;
        dx: number;
        drift: number;
        time: number;
        issue: string;
    };
};
export declare const pendulumLimit: (issue: string, zh: boolean) => "这段时间要超过 16000 个粗步，缩短观察时长再试。" | "Over 16000 coarse steps required. Shorten the window." | "能量误差超限，停在上个可靠采样点。" | "Energy drift limit exceeded. Stopped at the preceding sample.";
export declare const twins: Collection;
export {};
//# sourceMappingURL=mechanics-double.d.ts.map