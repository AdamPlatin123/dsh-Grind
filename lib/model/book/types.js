import { bareName } from './formats.js';
export const onlyWords = (kind) => kind === 'web' || kind === 'text';
export const BOOK_ID = /^b[0-9a-f]{10}$/;
/** 一门课最多带几份，课本和卷子加起来算。有的教材一章一个文件，所以给得宽一些。 */
export const MAX_BOOKS = 24;
// 页码仍校验为安全整数。文件大小由宿主配置决定。
export const MAX_PAGES = Number.MAX_SAFE_INTEGER;
/** 大多数页都没有字，就算扫描的。 */
export const SCANNED = 0.8;
/** 扫描的，一页都还没认：先认几页，才谈得上学。 */
export const unreadYet = ({ scan, blank, pages }) => scan !== undefined && scan.todo.length === scan.all.length && blank.length >= pages * SCANNED;
export const lineText = ({ runs }) => runs.map(([, , text]) => text).join('');
/** 书上印的页码。前面几张没有印，就没有。 */
export function printedOf({ shift }, page) {
    return shift !== undefined && page > shift ? page - shift : undefined;
}
/** 「第 5 页」「PDF 第 7 页」「第 7 张」：说的都是学习者翻得到的那个数。印的页码认不出来时，说清是文件里的第几页。 */
export function pageName(book, from, to = from, locale = 'zh') {
    const [a, b] = [printedOf(book, from), printedOf(book, to)];
    const printed = a !== undefined && b !== undefined;
    const range = printed ? (a === b ? `${a}` : `${a}–${b}`) : from === to ? `${from}` : `${from}–${to}`;
    const file = !printed && book.kind === 'pdf' ? 'PDF ' : '';
    if (onlyWords(book.kind))
        return locale === 'zh' ? `第 ${range} 段` : `part ${range}`;
    if (locale === 'zh')
        return `${file}第 ${range} ${(book.kind === 'slides' && !printed) || book.kind === 'photos' ? '张' : '页'}`;
    return book.kind === 'photos' ? `photo ${range}` : book.kind === 'slides' && !printed ? `slide ${range}` : `${file}p. ${range}`;
}
/** 这一份叫什么。论文写它印在上面的题目，文件名常常只是一串数字。 */
export const nameOfBook = ({ name, article }) => article?.title ?? name;
/** 书名去掉后缀，太长就截短。 */
export function shortName(name, most = 24) {
    const plain = bareName(name).trim() || name;
    return plain.length > most ? `${plain.slice(0, most - 1)}…` : plain;
}
/** 挨着的、重叠的并成一段，按先后排好。 */
export function mergeSpans(spans) {
    const out = [];
    for (const [from, to] of [...spans].sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
        const last = out.at(-1);
        if (last && from <= last[1] + 1)
            last[1] = Math.max(last[1], to);
        else
            out.push([from, to]);
    }
    return out;
}
export const countPages = (spans) => mergeSpans(spans).reduce((sum, [from, to]) => sum + to - from + 1, 0);
export const within = (spans, from, to = from) => mergeSpans(spans).some(([a, b]) => from >= a && to <= b);
//# sourceMappingURL=types.js.map