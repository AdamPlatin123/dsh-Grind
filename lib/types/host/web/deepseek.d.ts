/**
 * 直连 DeepSeek 的网页搜索和网页抓取。
 *
 * - 按次收费，从学习者自己的 DeepSeek 账号或钥匙里扣。所以只有他点了写着价钱的按钮才会来这里，导师和程序都不会自己调。
 * - 钥匙不经我们的手存：每次向 DSH 的登录服务要一份只能发往 DeepSeek 的请求头，用完就丢，不记日志，出错时也不带出来。
 * - 发出去的只有学习者看得见的那句搜索词，或者他要读的网址。不带课题原话，也不填 `ori_question`。
 * - 接口说明：https://api-docs.deepseek.com/zh-cn/guides/search
 */
import type { Context } from '@deepseek-ai/cordis';
export type WebTrouble = 'no-key' | 'no-balance' | 'busy' | 'refused' | 'failed';
export declare class DeepSeekError extends Error {
    readonly code: WebTrouble;
    constructor(code: WebTrouble);
}
export interface Hit {
    readonly title: string;
    readonly url: string;
    readonly about: string;
    readonly text: string;
    readonly date?: string | undefined;
}
export interface DeepSeekWeb {
    /** 这个 DSH 能不能直连：有登录服务，而且登录过或填了钥匙。只问有没有，不取出来。 */
    ready(): Promise<boolean>;
    search(query: string, signal: AbortSignal): Promise<Hit[]>;
    read(url: string, signal: AbortSignal): Promise<{
        readonly title: string;
        readonly text: string;
    }>;
}
export declare function hostDeepSeek(ctx: Context, send?: typeof fetch): DeepSeekWeb;
//# sourceMappingURL=deepseek.d.ts.map