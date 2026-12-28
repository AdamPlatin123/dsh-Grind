import type { PhysicsAction, Locale } from '../types.js';
import type { Params } from './types.js';
/** 只记录物理坐标。尺寸、像素、学生第一次打开白板的设备不参与比较。 */
export interface Scale {
    min: number;
    max: number;
    step: number;
    unit: string;
    start: number;
}
/** 尺长只用已给条件定，与角度、真实落点、飞行时间无关。保留猜过头的余地。 */
export declare function landingScale(p: Params): Scale;
export declare function scaleOf(name: string, p: Params): Scale | undefined;
export declare function checkPrediction(action: PhysicsAction): string | null;
export declare function predictionFits(action: PhysicsAction, values: readonly number[]): boolean;
/** y 从水面起算，向上为正。用语言描述方向，避免负的「水深」。 */
export declare function positionText(model: string, value: number, zh: boolean, fluid?: number): string;
export declare function comparePosition(action: PhysicsAction, values: readonly number[], locale: Locale): {
    close: boolean;
    text: string;
};
//# sourceMappingURL=prediction.d.ts.map