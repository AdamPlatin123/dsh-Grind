/** 导师听学习者讲完一遍以后交回来的标注：每一句都标到了没有、抄的字对不对得上、指的地方是不是真在板上。 */
import { z } from 'zod';
import type { Circled, HeardBack, LectureView, Retell } from './types.js';
declare const Show: z.ZodObject<{
    target: z.ZodString;
    snippet: z.ZodOptional<z.ZodString>;
    x: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
type Show = z.infer<typeof Show>;
export declare const ListenArgsSchema: z.ZodObject<{
    marks: z.ZodArray<z.ZodObject<{
        line: z.ZodNumber;
        quote: z.ZodOptional<z.ZodString>;
        heard: z.ZodEnum<{
            wrong: "wrong";
            right: "right";
            unclear: "unclear";
        }>;
        note: z.ZodOptional<z.ZodString>;
        show: z.ZodOptional<z.ZodObject<{
            target: z.ZodString;
            snippet: z.ZodOptional<z.ZodString>;
            x: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    missed: z.ZodOptional<z.ZodArray<z.ZodObject<{
        what: z.ZodString;
        note: z.ZodString;
        show: z.ZodOptional<z.ZodObject<{
            target: z.ZodString;
            snippet: z.ZodOptional<z.ZodString>;
            x: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    hard: z.ZodOptional<z.ZodArray<z.ZodString>>;
    why: z.ZodOptional<z.ZodString>;
    say: z.ZodString;
}, z.core.$strict>;
export type ListenArgs = z.infer<typeof ListenArgsSchema>;
/** 导师说的那一处在板上的哪里。说得不对就给一句怎么改。 */
export declare function placeOf({ lecture, segments }: LectureView, { target, snippet, x }: Show): Circled | string;
/** 模型抄原话时常会少个标点、多个空格。找得到就用学习者原来的那几个字。 */
export declare function quoteIn(text: string, quote: string): string | undefined;
/**
 * 对一遍，写成要存的样子。`problems` 里是每一处怎么改；`keep` 是第三次了，尽量收下，丢掉对不上的。
 */
export declare function heardBack({ marks, missed, hard, why, say }: ListenArgs, view: LectureView, { lines }: Pick<Retell, 'lines'>): {
    readonly back: HeardBack;
    readonly problems: string[];
};
export {};
//# sourceMappingURL=listen.d.ts.map