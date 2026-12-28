/**
 * 全仓唯一的派生模块：知识点掌握状态、阶段、待答/待判问题、下一题建议。
 *
 * - 纯函数，不依赖宿主或 React。
 * - 掌握状态永远从真实记录的证据计算，不出现任何百分比。
 * - self-rate 和 choice 题的 `solid` 分别按 `claimed` 和 `partial` 算。
 */
import type { Blueprint, ConceptMap, ConceptStatus, Edge, Evidence, Goal, IntakeField, Probe } from './schema.js';
import { type BlueprintView } from './blueprint.js';
export { hasCycle, topologicalOrder } from './graph.js';
export { formatContextSummary, nextHint, TUTOR_SILENT_THRESHOLD } from './summary.js';
export type { ConceptStatus } from './schema.js';
export type { BlueprintView } from './blueprint.js';
export type GoalPhase = 'intake' | 'diagnosing' | 'ready-for-blueprint' | 'blueprint-draft' | 'confirmed';
export type DiagnosisCompleteReason = 'learner-ended' | 'max-probes' | 'all-covered';
export interface ConceptView {
    readonly id: string;
    readonly label: string;
    readonly summary?: string;
    readonly archived?: boolean;
    readonly status: ConceptStatus;
    readonly probeCount: number;
    readonly evidence: readonly Evidence[];
    readonly needsMisconceptionFollowUp?: true;
    /**
     * 这个知识点没有证据、但它的（直接或间接）前置已经判成 gap 时，列出那些前置的 id（M1）。
     * 只标出暂不测的原因，status 仍按证据计算。
     */
    readonly blockedBy?: readonly string[];
}
export interface NextFocus {
    readonly conceptId: string;
    readonly label: string;
    readonly reason: 'follow-up-partial' | 'follow-up-misconception' | 'gap-prerequisite' | 'next-unprobed' | 'everyday-check';
}
export interface GoalView {
    readonly goal: Goal;
    readonly blueprint: BlueprintView | null;
    readonly phase: GoalPhase;
    readonly missingIntake: readonly IntakeField[];
    readonly mapRev: number;
    readonly concepts: readonly ConceptView[];
    readonly edges: readonly Edge[];
    readonly probes: readonly Probe[];
    readonly pendingProbe: Probe | null;
    readonly unjudgedProbe: Probe | null;
    readonly probeCount: number;
    readonly maxProbes: number;
    readonly diagnosisComplete: boolean;
    readonly diagnosisCompleteReason?: DiagnosisCompleteReason;
    readonly nextFocus: NextFocus | null;
    /** 诊断中连续多个学习者回合结束且未调用 tutor_* 工具时为 true（M1，白板据此如实提示）。 */
    readonly tutorSilent?: boolean;
}
/** 从已作答且已判断的 probe 投影出共用 Evidence 列表（按题号顺序）。 */
export declare function evidenceFromProbes(probes: readonly Probe[]): Evidence[];
/** 真实误解保留到后续真实 solid，自述永远不当成 shown。 */
export declare function deriveConceptStatus(evidence: readonly Evidence[]): ConceptStatus;
/** 找出当前尚未捕获到学习者回答的那道题（按协议最多一道）。 */
export declare function findPendingProbe(probes: readonly Probe[]): Probe | null;
/** 找出已捕获回答但导师尚未判断的那道题。 */
export declare function findUnjudgedProbe(probes: readonly Probe[]): Probe | null;
/** 缺哪些自述字段。 */
export declare function missingIntakeFields(goal: Goal): IntakeField[];
/** 已归档、被前置 gap 阻断，或已有非自评判断（含跳过）且无需再追问误解。 */
export declare function isConceptCovered(concept: ConceptView): boolean;
/** 汇总目标、地图、题目与大纲，算出全仓唯一的 GoalView。 */
export declare function deriveGoalView(input: {
    readonly goal: Goal;
    readonly map: ConceptMap | undefined;
    readonly probes: readonly Probe[];
    readonly blueprints?: readonly Blueprint[];
    readonly maxProbes?: number;
}): GoalView;
//# sourceMappingURL=derive.d.ts.map