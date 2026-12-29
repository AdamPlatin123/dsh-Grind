/** 宿主工具和题库使用同一个声明。学生端只读纯数据，不解析任意脚本或图片。 */
import { z } from 'zod';
export declare const CircuitSchema: z.ZodObject<{
    parts: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodEnum<{
            source: "source";
            resistor: "resistor";
            lamp: "lamp";
            switch: "switch";
            ammeter: "ammeter";
            voltmeter: "voltmeter";
        }>;
        a: z.ZodString;
        b: z.ZodString;
        value: z.ZodOptional<z.ZodNumber>;
        closed: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    wires: z.ZodOptional<z.ZodArray<z.ZodString>>;
    nodes: z.ZodOptional<z.ZodArray<z.ZodObject<{
        at: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>>>;
    find: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        quantity: z.ZodEnum<{
            current: "current";
            voltage: "voltage";
            power: "power";
        }>;
    }, z.core.$strict>>;
    hide: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** 学习者自己接到一半的：可能只剩一个电源。 */
export declare const OwnCircuitSchema: z.ZodObject<{
    wires: z.ZodOptional<z.ZodArray<z.ZodString>>;
    nodes: z.ZodOptional<z.ZodArray<z.ZodObject<{
        at: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>>>;
    find: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        quantity: z.ZodEnum<{
            current: "current";
            voltage: "voltage";
            power: "power";
        }>;
    }, z.core.$strict>>;
    hide: z.ZodOptional<z.ZodString>;
    parts: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodEnum<{
            source: "source";
            resistor: "resistor";
            lamp: "lamp";
            switch: "switch";
            ammeter: "ammeter";
            voltmeter: "voltmeter";
        }>;
        a: z.ZodString;
        b: z.ZodString;
        value: z.ZodOptional<z.ZodNumber>;
        closed: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
}, z.core.$strict>;
//# sourceMappingURL=schema.d.ts.map