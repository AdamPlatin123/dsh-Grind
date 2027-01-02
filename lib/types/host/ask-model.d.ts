/** 直接问一次模型，不经过导师的对话。走 DSH 自己的模型服务，用的是学习者自己的额度，所以都要他点了头才来这里。看图认字、挑资料都用它。 */
import type { Context } from '@deepseek-ai/cordis';
export type Failure = {
    readonly code?: string;
    readonly providerRetryAfterMs?: number;
};
type Chunk = {
    readonly type: string;
    readonly text?: string;
    readonly usage?: {
        readonly inputTokens?: number;
        readonly outputTokens?: number;
    };
    readonly reason?: {
        readonly kind: string;
        readonly failure?: Failure;
    };
};
export interface ModelInfo {
    readonly name?: string;
    readonly inputModalities?: readonly string[];
    readonly defaultMaxTokens?: number;
    readonly reasoning?: {
        readonly efforts?: readonly {
            readonly id: string;
        }[];
    };
}
/** DSH 模型服务里用得到的那几样。 */
export interface Llm {
    listProviders(): readonly {
        readonly id: string;
    }[];
    listModels(provider: string): Promise<readonly (ModelInfo & {
        readonly id: string;
    })[]>;
    resolveModelInfo(provider: string, model: string, signal?: AbortSignal): Promise<ModelInfo>;
    prepareCall(config: Record<string, unknown>, signal: AbortSignal, configure: (controls: Record<string, unknown>, model: ModelInfo) => Record<string, unknown>): Promise<{
        readonly config: Record<string, unknown>;
        stream(options: Record<string, unknown>): AsyncIterable<Chunk>;
    }>;
}
export interface Chosen {
    readonly provider: string;
    readonly model: string;
}
export interface Question {
    readonly system: string;
    readonly content: readonly Record<string, unknown>[];
    /** 最多写这么多。模型原地打转时，到这就停。 */
    readonly most: number;
    /** 有的服务不许关掉思考：跳过「不思考」那一档。 */
    readonly think?: boolean;
}
export declare const llmOf: (ctx: Context) => Llm | undefined;
/** 现在用哪个：单独给 DSH-Grind 选过就是那个，没有就是 DSH 里的。 */
export declare const chosenOf: (ctx: Context, own: () => Chosen | null) => Chosen | undefined;
/** 问一次，等它说完。这些活不用多想，想得最少的那一档又快又省。没说完的带着原因抛出来。 */
export declare function askOnce(llm: Llm, by: Chosen, { system, content, most, think }: Question, signal: AbortSignal): Promise<{
    readonly text: string;
    readonly tokens: number;
}>;
/** 用他平时用的那个模型，拿一段字问一句。 */
export type Ask = (system: string, asked: string, signal: AbortSignal) => Promise<string>;
export declare const hostAsk: (ctx: Context, own?: () => Chosen | null, most?: number) => Ask;
export {};
//# sourceMappingURL=ask-model.d.ts.map