import type { WebServerLike } from '../http.js';
import { guarded } from '../trust-fence.js';
import type { BookSide } from './mount.js';
export declare const BOOK_PREFIX = "/diagnostic-tutor/book";
/** `used`：有没有哪门课还带着这一份。带着的不删。 */
export declare function createBookHandler({ books, scans, used, uploadBytes, workspaceFiles }: Pick<BookSide, 'books' | 'scans' | 'used' | 'uploadBytes' | 'workspaceFiles'>): ReturnType<typeof guarded>;
export declare const registerBookHttp: (server: WebServerLike, side: Pick<BookSide, "books" | "scans" | "used" | "uploadBytes" | "workspaceFiles">) => (() => void);
//# sourceMappingURL=http.d.ts.map