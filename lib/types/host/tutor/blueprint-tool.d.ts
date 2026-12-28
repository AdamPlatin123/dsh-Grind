import { z } from 'zod';
import type { SessionLink } from '../../model/schema.js';
import { type DtutorStore } from '../store.js';
import { type ToolFailureGuard } from './guard.js';
export declare const BlueprintArgsSchema: z.ZodObject<{
    expectedRev: z.ZodNumber;
    basedOnRev: z.ZodOptional<z.ZodNumber>;
    changeNote: z.ZodString;
    modules: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        lessons: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            minutes: z.ZodNumber;
            conceptIds: z.ZodArray<z.ZodString>;
            goal: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const BLUEPRINT_DESCRIPTION: string;
export declare function presentBlueprint(raw: unknown): {
    card: "generic";
    title: string;
    kind: "other";
    rawInput: {
        warningCount: null;
        lessonCount: number;
        totalMinutes: number;
        rev: number;
        author: string;
        moduleCount: number;
    };
} | undefined;
export declare function runBlueprint(store: DtutorStore, guard: ToolFailureGuard, { goalId, sessionId }: SessionLink, raw: unknown): Promise<{
    ok: boolean;
    goalId: string;
    rev: number;
    author: "tutor" | "learner" | "fallback";
    moduleCount: number;
    lessonCount: number;
    totalMinutes: number;
    warnings: import("../../model/blueprint.js").Issue[];
    warningCount: number;
    next: string;
}>;
//# sourceMappingURL=blueprint-tool.d.ts.map