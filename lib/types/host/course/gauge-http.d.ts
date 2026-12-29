import type { CourseView } from '../../model/course/types.js';
import type { WakeResult } from '../lecture/prompt.js';
import type { AheadSide } from './ahead.js';
export declare function gaugeRoutes({ store, lectures, running, wake, reply }: AheadSide & {
    readonly reply: (sessionId: string, extra?: Partial<WakeResult>) => Record<string, unknown>;
}): {
    carryOn: (view: CourseView) => Partial<WakeResult>;
    routes: {
        '/gauge/answer': (body: unknown) => Promise<Record<string, unknown>>;
        '/gauge/move': (body: unknown) => Promise<Record<string, unknown>>;
        '/gauge/skip': (body: unknown) => Promise<Record<string, unknown>>;
        '/gauge/settle': (body: unknown) => Promise<Record<string, unknown>>;
        /** 「没跟上」的那句话由白板举手去问，这里只记下后面要讲细些。「快点」不打断正在听的，后面没听的请导师重写短些。 */
        '/gauge/pace': (body: unknown) => Promise<Record<string, unknown>>;
    };
};
//# sourceMappingURL=gauge-http.d.ts.map