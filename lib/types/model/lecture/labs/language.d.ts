import type { Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function attachment(p: Params, t: number): {
    noun: boolean;
    join: number;
    reveal: number;
    target: string;
    paraphrase: string;
    gloss: string;
};
export declare const dial: (min: number) => string;
export declare function reading(p: Params, t: number): {
    start: number;
    end: number;
    bell: number;
    now: number;
    relation: "after" | "before" | "edge" | "inside";
    seen: boolean;
    read: number;
};
export declare function wording(p: Params, t: number, zh: boolean): "铃还没响" | "The phone has not rung yet" | "铃响时还没开始读" | "The call came before the reading." | "铃响时已经读完这一段" | "The call came after the reading." | "同一分钟里，先后还分不清" | "Same minute. The order is unclear." | "铃响时我正在读书" | "I was reading when the phone rang.";
export declare function wordParts(p: Params, t: number): {
    reverse: boolean;
    level: number;
    bits: string[];
    inner: readonly [0, 1] | readonly [1, 2];
    intermediate: string;
    form: string;
    meaning: string;
    zh: string;
    stage: string;
    en: string;
};
export declare const models: Collection;
//# sourceMappingURL=language.d.ts.map