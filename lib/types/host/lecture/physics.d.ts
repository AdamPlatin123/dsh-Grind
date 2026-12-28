import type { Element } from '../../model/lecture/elements.js';
import type { LectureView, Step } from '../../model/lecture/types.js';
import type { PlanLesson } from '../../model/course/types.js';
export declare const PHYSICS = "Use the physics / tune actions for a listed subject demonstration only where a standard board tool cannot show the change.";
/** 只说明当前题目能用的实验。参数、时刻和讲课工具用的是同一份表。 */
export declare function modelLine(name: string): string;
export declare function experimentsFor(view?: LectureView, lesson?: PlanLesson, course?: string): string;
/** 给正在备课的导师逐步回报计算结果，跟学生插话时的当前板面分开。 */
export declare function measurements(steps: readonly Step[], onBoard?: ReadonlyMap<string, Element>): string[];
/** 这一段的实验从头到尾停在原地，话里却没说为什么：给导师一句提醒。有一步动起来就不提。 */
export declare function motionless(steps: readonly Step[], onBoard?: ReadonlyMap<string, Element>): string | undefined;
//# sourceMappingURL=physics.d.ts.map