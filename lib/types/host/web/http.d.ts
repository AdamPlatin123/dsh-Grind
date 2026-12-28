import type { Books } from '../book/shelf.js';
import type { WebServerLike } from '../http.js';
import { guarded } from '../trust-fence.js';
import type { DeepSeekWeb } from './deepseek.js';
import type { Reader } from './site.js';
export declare const WEB_PREFIX = "/diagnostic-tutor/web";
/** 真正发出去的那句。界面上照原样给他看。 */
export declare const queryOf: (words: string, locale: "zh" | "en") => string;
interface Deps {
    readonly books: Books;
    readonly deepseek: DeepSeekWeb;
    readonly read?: Reader | undefined;
    readonly now?: () => number;
}
export declare function createWebHandler({ books, deepseek, read, now }: Deps): ReturnType<typeof guarded>;
export declare const registerWebHttp: (server: WebServerLike, deps: Deps) => (() => void);
export {};
//# sourceMappingURL=http.d.ts.map