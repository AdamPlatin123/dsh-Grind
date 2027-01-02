import { z } from 'zod';
import type { Action, Circled, Lecture, Segment, ToldLine } from './types.js';
export declare const SAFE_KEY: RegExp;
export declare const LAB_INPUTS = 12;
/** 运行时 fixes 先宽松接收，再由 host 的 salvageFixes 逐支清洗；对调用方的输出仍是已清洗的 Action。 */
export declare const ActionSchema: z.ZodType<Action>;
export declare const StepSchema: z.ZodObject<{
    say: z.ZodString;
    do: z.ZodOptional<z.ZodType<Action, unknown, z.core.$ZodTypeInternals<Action, unknown>>>;
}, z.core.$strict>;
export declare const MAX_STEPS: {
    readonly lesson: 9;
    readonly answer: 5;
};
export declare const MAX_NEEDS = 10;
/** 备课卡。放在 `steps` 前面：先想清楚，再写这一段。 */
export declare const CardSchema: z.ZodObject<{
    kind: z.ZodOptional<z.ZodEnum<{
        solve: "solve";
        past: "past";
        keep: "keep";
        make: "make";
        idea: "idea";
    }>>;
    want: z.ZodString;
    stuck: z.ZodString;
    because: z.ZodString;
    breaks: z.ZodOptional<z.ZodString>;
    words: z.ZodArray<z.ZodObject<{
        word: z.ZodString;
        en: z.ZodOptional<z.ZodString>;
        plain: z.ZodString;
        def: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    needs: z.ZodOptional<z.ZodArray<z.ZodObject<{
        word: z.ZodString;
        plain: z.ZodString;
    }, z.core.$strict>>>;
    see: z.ZodOptional<z.ZodArray<z.ZodObject<{
        what: z.ZodString;
        with: z.ZodString;
        id: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodString]>>;
    }, z.core.$strict>>>;
    try: z.ZodString;
    next: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** 课后笔记。 */
export declare const SheetSchema: z.ZodObject<{
    words: z.ZodArray<z.ZodObject<{
        word: z.ZodString;
        en: z.ZodOptional<z.ZodString>;
        def: z.ZodString;
        tex: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    learned: z.ZodArray<z.ZodString>;
    careful: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export declare const TeachArgsSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        answer: "answer";
        lesson: "lesson";
    }>;
    title: z.ZodString;
    card: z.ZodOptional<z.ZodObject<{
        kind: z.ZodOptional<z.ZodEnum<{
            solve: "solve";
            past: "past";
            keep: "keep";
            make: "make";
            idea: "idea";
        }>>;
        want: z.ZodString;
        stuck: z.ZodString;
        because: z.ZodString;
        breaks: z.ZodOptional<z.ZodString>;
        words: z.ZodArray<z.ZodObject<{
            word: z.ZodString;
            en: z.ZodOptional<z.ZodString>;
            plain: z.ZodString;
            def: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        needs: z.ZodOptional<z.ZodArray<z.ZodObject<{
            word: z.ZodString;
            plain: z.ZodString;
        }, z.core.$strict>>>;
        see: z.ZodOptional<z.ZodArray<z.ZodObject<{
            what: z.ZodString;
            with: z.ZodString;
            id: z.ZodOptional<z.ZodString>;
            at: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodString]>>;
        }, z.core.$strict>>>;
        try: z.ZodString;
        next: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    steps: z.ZodArray<z.ZodObject<{
        say: z.ZodString;
        do: z.ZodOptional<z.ZodType<Action, unknown, z.core.$ZodTypeInternals<Action, unknown>>>;
    }, z.core.$strict>>;
    wonder: z.ZodOptional<z.ZodArray<z.ZodString>>;
    last: z.ZodOptional<z.ZodBoolean>;
    more: z.ZodOptional<z.ZodBoolean>;
    replyTo: z.ZodOptional<z.ZodArray<z.ZodString>>;
    notes: z.ZodOptional<z.ZodObject<{
        words: z.ZodArray<z.ZodObject<{
            word: z.ZodString;
            en: z.ZodOptional<z.ZodString>;
            def: z.ZodString;
            tex: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        learned: z.ZodArray<z.ZodString>;
        careful: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    replan: z.ZodOptional<z.ZodBoolean>;
    correction: z.ZodOptional<z.ZodBoolean>;
    covers: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
    missed: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
    lesson: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type TeachArgs = z.infer<typeof TeachArgsSchema>;
export declare const LocaleSchema: z.ZodEnum<{
    zh: "zh";
    en: "en";
}>;
export declare const CursorSchema: z.ZodObject<{
    segmentId: z.ZodString;
    step: z.ZodNumber;
    playing: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
/** 问的话留这么长就够认出来了，原话在对话里。 */
export declare const QUESTION_MAX = 300;
export declare const CircledSchema: z.ZodType<Circled>;
export declare const ToldLineSchema: z.ZodType<ToldLine>;
export declare const LectureSchema: z.ZodType<Lecture>;
export declare const SegmentSchema: z.ZodType<Segment>;
//# sourceMappingURL=schema.d.ts.map