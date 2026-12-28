/** 只在正上着课的会话里加讲课协议和当前进度；叫醒导师也在这里。 */
import type { Context } from '@deepseek-ai/cordis';
import type { SystemPrompt } from '@deepseek-ai/dsh-system-prompt';
import type { LectureStore } from './store.js';
declare module '@deepseek-ai/dsh-llm/types' {
    interface MessageSourceMap {
        'whiteboard-lecture': {
            readonly kind: 'whiteboard-lecture';
        };
    }
}
export declare function registerPrompt(systemPrompt: Pick<SystemPrompt, 'section' | 'context'>, store: LectureStore, isActive?: (sessionId: string) => boolean): () => void;
export interface WakeResult {
    readonly prompted: boolean;
    readonly reason?: string;
}
export declare const isRunning: (ctx: Context, sessionId: string) => boolean;
/**
 * `steer`：导师闲着就开始，正忙就在它下一步插进去，所以插话不用等它写完手头的课。
 * 它正忙的是另一种模式的事时改用 `followup`，等那一轮结束、换成讲课规则以后再说。
 */
export declare function wake(ctx: Context, sessionId: string, text: string, midTurn?: boolean): WakeResult;
//# sourceMappingURL=prompt.d.ts.map