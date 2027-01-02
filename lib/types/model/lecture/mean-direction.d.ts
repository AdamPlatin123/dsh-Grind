/** 双侧检验取绝对值算尾面积，样本高于还是低于原假设仍由有符号的差决定。
 * 仅拦题面、分子和明确判词能逐一对上的冲突，不推断显著性或单侧备择。 */
import type { Issue } from './check.js';
import type { Step } from './types.js';
export declare function meanDirection(steps: readonly Step[], topic?: string, question?: string): Issue[];
//# sourceMappingURL=mean-direction.d.ts.map