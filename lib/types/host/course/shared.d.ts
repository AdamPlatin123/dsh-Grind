import type { Book, CourseBook, Span } from '../../model/book/types.js';
import type { CourseStore } from './store.js';
/** 刚放的一份没用上：不是同一本；要讲的那几页还没认字；还在读。 */
export interface Unused {
    readonly name: string;
    readonly why: 'other' | 'unread' | 'reading';
}
export interface SharedDeps {
    readonly store: CourseStore;
    readonly reply: (sessionId: string, extra?: Record<string, unknown>) => Record<string, unknown>;
    readonly name: (sessionId: string, topic: string) => void;
    /** 学习者给这门课改的名字。 */
    readonly title?: ((sessionId: string) => string | undefined) | undefined;
    readonly shelf?: (() => Promise<readonly Book[]>) | undefined;
    readonly books?: ((wanted: readonly {
        readonly id: string;
        readonly picks: readonly Readonly<Span>[];
        readonly article?: true | undefined;
    }[]) => Promise<CourseBook[] | undefined>) | undefined;
}
export declare function sharedRoutes({ store, reply, name, title, shelf, books }: SharedDeps): Record<string, (body: unknown) => Promise<Record<string, unknown>>>;
//# sourceMappingURL=shared.d.ts.map