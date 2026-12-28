import type { Context } from '@deepseek-ai/cordis';
import { z } from 'zod';
declare module '@deepseek-ai/dsh-session-projection/types' {
    interface SessionProjectionMap {
        dtutor: SessionProjectionSummaryExcluded<number>;
    }
}
declare const stateSchema: z.ZodObject<{
    rev: z.ZodNumber;
    tutorCalls: z.ZodArray<z.ZodString>;
}, z.core.$strip>;
type BoardSignal = z.infer<typeof stateSchema>;
export declare const boardSignal: {
    key: "dtutor";
    stateVersion: number;
    stateSchema: z.ZodObject<{
        rev: z.ZodNumber;
        tutorCalls: z.ZodArray<z.ZodString>;
    }, z.core.$strip>;
    init: () => BoardSignal;
    apply(state: BoardSignal, event: import("@deepseek-ai/dsh-session").SessionEvent): BoardSignal;
    wire: {
        summary: false;
        viewSchema: z.ZodNumber;
        view: (state: BoardSignal) => number;
    };
};
export declare function mountBoardSignal(ctx: Context): void;
export {};
//# sourceMappingURL=board-signal.d.ts.map