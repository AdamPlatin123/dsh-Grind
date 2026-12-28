import type { CourseBook, Span } from '../../model/book/types.js';
import type { CourseView } from '../../model/course/types.js';
import type { Search } from '../textbooks/search.js';
import type { CourseStore } from './store.js';
export interface TextbookDeps {
    readonly store: CourseStore;
    readonly search: Search | undefined;
    readonly running: (sessionId: string) => boolean;
    readonly books: ((wanted: readonly {
        readonly id: string;
        readonly picks: readonly Readonly<Span>[];
        readonly article?: true | undefined;
    }[]) => Promise<CourseBook[] | undefined>) | undefined;
    readonly reply: (sessionId: string) => Record<string, unknown>;
    /** 选好了，或者说不用书，接着往下走。`own`：带了书的。 */
    readonly chosen: (view: CourseView, own: boolean) => Record<string, unknown>;
}
export declare function textbookRoutes({ store, search, running, books, reply, chosen }: TextbookDeps): {
    /** 选书那一屏还要的几样：能搜什么、主题认不出来时让他自己挑、是不是正在搜。 */
    offer(view: CourseView | undefined): {
        query?: string | undefined;
        choices?: (string | undefined)[][] | undefined;
        searching: boolean;
    };
    routes: {
        '/textbooks/draft': (body: unknown) => Promise<{
            ok: boolean;
        }>;
        '/textbooks/search': (body: unknown) => Promise<Record<string, unknown>>;
        '/textbooks': (body: unknown) => Promise<Record<string, unknown>>;
    };
};
//# sourceMappingURL=textbook-http.d.ts.map