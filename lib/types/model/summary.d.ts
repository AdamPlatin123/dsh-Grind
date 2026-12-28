/**
 * 给模型看的精简状态摘要与工具返回值 `next` 提示（纯函数）。
 */
import type { GoalView } from './derive.js';
/** 每个工具返回值里附带的一句话下一步提示。 */
export declare function nextHint(view: GoalView): string;
/** 诊断中连续多少个有学习者发言的回合结束且未调用 tutor_* 时触发提醒。 */
export declare const TUTOR_SILENT_THRESHOLD = 3;
/** 放进 systemPrompt.context 的精简状态摘要（每步刷新，只保留最近 3 题防膨胀）。 */
export declare function formatContextSummary(view: GoalView, options?: {
    readonly silentTurnCount?: number;
}): string;
//# sourceMappingURL=summary.d.ts.map