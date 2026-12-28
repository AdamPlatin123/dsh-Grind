import type { HttpDeps } from './http.js';
export declare function readBlueprint({ store }: HttpDeps, params: URLSearchParams): {
    ok: boolean;
    blueprint: {
        v: 1;
        goalId: string;
        rev: number;
        author: "tutor" | "learner" | "fallback";
        modules: {
            id: string;
            title: string;
            lessons: {
                id: string;
                title: string;
                minutes: number;
                conceptIds: string[];
                goal: string;
            }[];
        }[];
        changeNote: string;
        createdAt: string;
        parentRev?: number | undefined;
    };
};
export declare function previewBlueprint({ store }: HttpDeps, raw: unknown): {
    lessonCount: number;
    totalMinutes: number;
    ok: boolean;
    modules: {
        id: string;
        title: string;
        lessons: {
            id: string;
            title: string;
            minutes: number;
            conceptIds: string[];
            goal: string;
        }[];
    }[];
    warnings: import("../model/blueprint.js").Issue[];
};
/** 诊断已结束、还没有大纲时，请导师起草。导师正在跑就不重复发消息。 */
export declare function requestDraft({ store, prompt, tutorRunning }: HttpDeps, raw: unknown): {
    promptReason?: string;
    ok: boolean;
    prompted: boolean;
};
export declare function writeBlueprint({ store, prompt }: HttpDeps, path: '/blueprint/edit' | '/blueprint/confirm' | '/blueprint/replan', raw: unknown): Promise<{
    ok: boolean;
    view: import("../model/derive.js").GoalView;
} | {
    promptReason?: string;
    ok: boolean;
    prompted: boolean;
    view?: never;
}>;
//# sourceMappingURL=http-blueprint.d.ts.map