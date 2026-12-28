import type { Step } from '../types.js';
type Topic = string | undefined;
export declare const aboutTerms: (s: string) => boolean;
export declare const normalizeTopic: (s: Topic) => string;
export declare const supports: RegExp;
export declare const powerTransfer: (s: string) => boolean;
export declare const irqBoundary: RegExp;
export declare const sendAllowance: (s: string) => boolean;
/** 单链路传播速度固定。先移去明确不计的耗时，再看实际要计入的部分。 */
export declare function singleLink(text: string): boolean;
export declare function applicable(name: string, text: string, context: string, named?: boolean): boolean;
/** inputs 从当前一句排到课题，context 只消歧，不单凭整门课召回。 */
export declare function selectModels(inputs: readonly Topic[], context?: readonly Topic[], unit?: string): string[];
export declare const matches: (...topics: Topic[]) => string[];
export declare const modelFor: (text: string) => string | undefined;
export declare function omittedModel(title: string, steps: readonly Step[], opening: string, context?: readonly Topic[]): string | undefined;
/** 有现成的实验能演，这一段却没用上：请导师看看讲变化的那一步该不该演出来。 */
export declare const labHint: (model: string) => string;
export {};
//# sourceMappingURL=choose.d.ts.map