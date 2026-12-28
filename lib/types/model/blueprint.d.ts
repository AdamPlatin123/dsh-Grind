import type { Blueprint, Concept, ConceptStatus, Edge, Goal, LearnerOp } from './schema.js';
type Modules = Blueprint['modules'];
interface MapView {
    readonly concepts: readonly (Concept & {
        readonly status: ConceptStatus;
    })[];
    readonly edges: readonly Edge[];
}
export interface Issue {
    code: string;
    path: string;
    message: string;
    /** 提示涉及的知识点、它的前置和课时，界面据此用标签和课名写本地化提示。 */
    conceptId?: string;
    prerequisiteId?: string;
    lessonId?: string;
}
export declare function schemaIssues(issues: readonly {
    code: string;
    path: readonly PropertyKey[];
    message: string;
}[], prefix?: string): Issue[];
export declare class BlueprintValidationError extends Error {
    readonly issues: Issue[];
    constructor(issues: Issue[]);
}
export declare function requiresLesson(status: ConceptStatus): boolean;
export declare function checkBlueprint(modules: unknown, view: MapView, author?: Blueprint['author']): {
    errors: Issue[];
    warnings: Issue[];
};
export declare function fallbackChangeNote(goal: Goal): string;
export declare function fallbackBlueprint(view: MapView & {
    readonly goal: Goal;
}): Modules;
/** index 是移除源项后在目标列表中的位置，从 0 开始。 */
export declare function applyLearnerOps(modules: Modules, ops: readonly LearnerOp[]): Modules;
export declare function blueprintStats(modules: Modules): {
    lessonCount: number;
    totalMinutes: number;
};
type Version = Pick<Blueprint, 'rev' | 'parentRev' | 'author' | 'changeNote' | 'createdAt'> & ReturnType<typeof blueprintStats>;
export interface BlueprintView {
    latest: Blueprint;
    latestRev: number;
    confirmedRev: number | null;
    warnings: Issue[];
    totalMinutes: number;
    versions: Version[];
}
export declare function blueprintView(blueprints: readonly Blueprint[], goal: Goal, view: MapView): BlueprintView | null;
export {};
//# sourceMappingURL=blueprint.d.ts.map