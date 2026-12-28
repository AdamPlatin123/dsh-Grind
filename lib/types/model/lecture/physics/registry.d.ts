import type { PhysicsAction, TuneAction } from '../types.js';
import { studies } from './study.js';
export { studies };
import type { Metric, Params, PhysicsSpec } from './types.js';
export declare const MODELS: Readonly<Record<string, PhysicsSpec>>;
export declare const modelOf: (name: string) => PhysicsSpec | undefined;
export declare function settings(spec: PhysicsSpec, action: PhysicsAction): Params;
/** 换条件就从头演。只给一个时间则沿用刚才的条件。 */
export declare function tuned(action: PhysicsAction, step: TuneAction): PhysicsAction;
export declare function stopTime(action: PhysicsAction, p: Params, spec: PhysicsSpec): number;
export declare function checkModel(action: PhysicsAction, change?: TuneAction): string[];
/** 消掉负零，极短的时间保留有效数字。 */
export declare function decimal(value: number, digits?: number): string;
export declare const reading: ({ value, digits }: Metric) => string;
export declare function experimentFacts(action: PhysicsAction, sampledAt?: number): string;
//# sourceMappingURL=registry.d.ts.map