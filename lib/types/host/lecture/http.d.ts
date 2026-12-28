/** 白板界面用的接口：读进度、开课、报告讲到哪、回答提问、插话、请导师接着准备。 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { WakeResult } from './prompt.js';
import type { LectureStore } from './store.js';
export declare const API_PREFIX = "/diagnostic-tutor/lecture";
type Handler = (req: IncomingMessage, res: ServerResponse, peer?: unknown) => Promise<void>;
export interface WebServerLike {
    register(route: {
        kind: 'prefix';
        path: string;
        auth: 'required';
        handler: Handler;
    }): () => void;
}
export interface HttpDeps {
    readonly store: LectureStore;
    readonly wake: (sessionId: string, text: string) => WakeResult;
    readonly running: (sessionId: string) => boolean;
    /** 这个会话还在教学模式。切走以后，迟到的进度报告不能再叫导师备课。 */
    readonly teaching?: (sessionId: string) => boolean;
    /** 听了一步、答了一题，记进当天的活跃度。 */
    readonly onStudied?: (what: 'steps' | 'answers') => void;
}
export declare function createHandler({ store, wake, running, teaching, onStudied }: HttpDeps): Handler;
export {};
//# sourceMappingURL=http.d.ts.map