import { type Material } from './kit-types.js';
/** 一天里白天多长（小时）。 */
export declare const dayLength: (lat: number, sun: number) => number;
/** 光源和挡光的球连成一条轴，轴上本影、半影的半宽。 */
export declare const shade: (d: number, R: number, r: number, far: number) => {
    umbra: number;
    pen: number;
    tip: number;
};
export declare const SKY: readonly Material[];
//# sourceMappingURL=kit-sky.d.ts.map