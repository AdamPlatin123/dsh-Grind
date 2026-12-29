/**
 * 学习者自己写在白板上的：画的线、涂的重点、打的字。
 * 和讲课记录分开存。导师看不到，存成网页、把课发给别人时也不带。
 */
import { z } from 'zod';
export declare const JotSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    dots: z.ZodArray<z.ZodNumber>;
    id: z.ZodString;
    at: z.ZodString;
    color: z.ZodEnum<{
        ink: "ink";
        blue: "blue";
        red: "red";
        green: "green";
        amber: "amber";
    }>;
    on: z.ZodOptional<z.ZodString>;
    side: z.ZodOptional<z.ZodEnum<{
        left: "left";
        right: "right";
    }>>;
    unit: z.ZodNumber;
    kind: z.ZodLiteral<"pen">;
}, z.core.$strip>, z.ZodObject<{
    dots: z.ZodArray<z.ZodNumber>;
    id: z.ZodString;
    at: z.ZodString;
    color: z.ZodEnum<{
        ink: "ink";
        blue: "blue";
        red: "red";
        green: "green";
        amber: "amber";
    }>;
    on: z.ZodOptional<z.ZodString>;
    side: z.ZodOptional<z.ZodEnum<{
        left: "left";
        right: "right";
    }>>;
    unit: z.ZodNumber;
    kind: z.ZodLiteral<"mark">;
}, z.core.$strip>, z.ZodObject<{
    kind: z.ZodLiteral<"lit">;
    id: z.ZodString;
    at: z.ZodString;
    color: z.ZodEnum<{
        ink: "ink";
        blue: "blue";
        red: "red";
        green: "green";
        amber: "amber";
    }>;
    spots: z.ZodArray<z.ZodString>;
    words: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    text: z.ZodString;
    id: z.ZodString;
    at: z.ZodString;
    color: z.ZodEnum<{
        ink: "ink";
        blue: "blue";
        red: "red";
        green: "green";
        amber: "amber";
    }>;
    on: z.ZodOptional<z.ZodString>;
    side: z.ZodOptional<z.ZodEnum<{
        left: "left";
        right: "right";
    }>>;
    unit: z.ZodNumber;
    kind: z.ZodLiteral<"text">;
}, z.core.$strip>], "kind">;
export type Jot = z.infer<typeof JotSchema>;
export type StrokeJot = Extract<Jot, {
    kind: 'pen' | 'mark';
}>;
export type LitJot = Extract<Jot, {
    kind: 'lit';
}>;
export type TextJot = Extract<Jot, {
    kind: 'text';
}>;
/** 一堂课的笔记放一条记录里。 */
export declare const MOST_JOTS = 3000;
export declare const JotBookSchema: z.ZodObject<{
    sessionId: z.ZodString;
    jots: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        dots: z.ZodArray<z.ZodNumber>;
        id: z.ZodString;
        at: z.ZodString;
        color: z.ZodEnum<{
            ink: "ink";
            blue: "blue";
            red: "red";
            green: "green";
            amber: "amber";
        }>;
        on: z.ZodOptional<z.ZodString>;
        side: z.ZodOptional<z.ZodEnum<{
            left: "left";
            right: "right";
        }>>;
        unit: z.ZodNumber;
        kind: z.ZodLiteral<"pen">;
    }, z.core.$strip>, z.ZodObject<{
        dots: z.ZodArray<z.ZodNumber>;
        id: z.ZodString;
        at: z.ZodString;
        color: z.ZodEnum<{
            ink: "ink";
            blue: "blue";
            red: "red";
            green: "green";
            amber: "amber";
        }>;
        on: z.ZodOptional<z.ZodString>;
        side: z.ZodOptional<z.ZodEnum<{
            left: "left";
            right: "right";
        }>>;
        unit: z.ZodNumber;
        kind: z.ZodLiteral<"mark">;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodLiteral<"lit">;
        id: z.ZodString;
        at: z.ZodString;
        color: z.ZodEnum<{
            ink: "ink";
            blue: "blue";
            red: "red";
            green: "green";
            amber: "amber";
        }>;
        spots: z.ZodArray<z.ZodString>;
        words: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        text: z.ZodString;
        id: z.ZodString;
        at: z.ZodString;
        color: z.ZodEnum<{
            ink: "ink";
            blue: "blue";
            red: "red";
            green: "green";
            amber: "amber";
        }>;
        on: z.ZodOptional<z.ZodString>;
        side: z.ZodOptional<z.ZodEnum<{
            left: "left";
            right: "right";
        }>>;
        unit: z.ZodNumber;
        kind: z.ZodLiteral<"text">;
    }, z.core.$strip>], "kind">>;
}, z.core.$strip>;
export type JotBook = z.infer<typeof JotBookSchema>;
/** 界面攒一小会儿送一次：新写的、改过的放 `put`，擦掉的放 `drop`。 */
export declare const JotChange: z.ZodObject<{
    put: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        dots: z.ZodArray<z.ZodNumber>;
        id: z.ZodString;
        at: z.ZodString;
        color: z.ZodEnum<{
            ink: "ink";
            blue: "blue";
            red: "red";
            green: "green";
            amber: "amber";
        }>;
        on: z.ZodOptional<z.ZodString>;
        side: z.ZodOptional<z.ZodEnum<{
            left: "left";
            right: "right";
        }>>;
        unit: z.ZodNumber;
        kind: z.ZodLiteral<"pen">;
    }, z.core.$strip>, z.ZodObject<{
        dots: z.ZodArray<z.ZodNumber>;
        id: z.ZodString;
        at: z.ZodString;
        color: z.ZodEnum<{
            ink: "ink";
            blue: "blue";
            red: "red";
            green: "green";
            amber: "amber";
        }>;
        on: z.ZodOptional<z.ZodString>;
        side: z.ZodOptional<z.ZodEnum<{
            left: "left";
            right: "right";
        }>>;
        unit: z.ZodNumber;
        kind: z.ZodLiteral<"mark">;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodLiteral<"lit">;
        id: z.ZodString;
        at: z.ZodString;
        color: z.ZodEnum<{
            ink: "ink";
            blue: "blue";
            red: "red";
            green: "green";
            amber: "amber";
        }>;
        spots: z.ZodArray<z.ZodString>;
        words: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        text: z.ZodString;
        id: z.ZodString;
        at: z.ZodString;
        color: z.ZodEnum<{
            ink: "ink";
            blue: "blue";
            red: "red";
            green: "green";
            amber: "amber";
        }>;
        on: z.ZodOptional<z.ZodString>;
        side: z.ZodOptional<z.ZodEnum<{
            left: "left";
            right: "right";
        }>>;
        unit: z.ZodNumber;
        kind: z.ZodLiteral<"text">;
    }, z.core.$strip>], "kind">>;
    drop: z.ZodArray<z.ZodString>;
}, z.core.$strip>;
export type JotChange = z.infer<typeof JotChange>;
//# sourceMappingURL=jots.d.ts.map