import type { Title } from '../../model/book/textbook.js';
import { probe } from './public-web.js';
export declare function candidate(raw: string): URL | undefined;
type Page = Awaited<ReturnType<typeof probe>>;
type Reader = (url: string, options: NonNullable<Parameters<typeof probe>[1]>) => Promise<Page>;
export declare function verify(url: URL, topic: string, subject: Title['subject'], signal: AbortSignal, read?: Reader): Promise<Title | undefined>;
export {};
//# sourceMappingURL=verify.d.ts.map