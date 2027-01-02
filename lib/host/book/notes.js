/**
 * EPUB、Markdown 和 txt 变成一份资料：只存字，标题当目录。
 *
 * - 照原文留着：公式还是 LaTeX，代码的缩进不动，导师看得懂。
 * - 代码块里的 `#` 是注释，不是标题。
 * - 图片在别的文件里，跟不过来，只留一句「这里有张图」。
 */
import { isEpub, isMarkdown } from '../../model/book/formats.js';
import { epubBook } from './epub.js';
import { BookError, MAX_BYTES } from './upload.js';
import { CHAPTER, layOut } from './web-book.js';
/** 国内老一点的 txt 多半是 GBK。 */
export function wordsOf(bytes) {
    const [a, b] = bytes;
    const wide = a === 0xff && b === 0xfe ? 'utf-16le' : a === 0xfe && b === 0xff ? 'utf-16be' : undefined;
    if (wide)
        return new TextDecoder(wide).decode(bytes);
    for (const code of ['utf-8', 'gb18030']) {
        try {
            return new TextDecoder(code, { fatal: true }).decode(bytes);
        }
        catch { /* 换一种再认 */ }
    }
    throw new BookError('type');
}
const picture = (alt) => (alt.trim() ? `[图片：${alt.trim()}]` : '[图片]');
/** 公式和代码里的 `<`、`*`、`_` 不是记号，跳过去，只改别的字。 */
const around = (text, change) => text.split(/(\$\$.*?\$\$|\$[^$]+\$|`[^`]+`)/).map((part, i) => (i % 2 ? part : change(part))).join('');
const noPictures = (text) => around(text, (words) => words
    .replace(/!\[([^\]]{0,300})\](?:\([^)]*\)|\[[^\]]{0,300}\])/g, (_, alt) => picture(alt))
    .replace(/!\[\[([^\]]{1,300})\]\]/g, (_, name) => picture(name))
    .replace(/<img\b[^>]*>/gi, (tag) => picture(/\balt\s*=\s*["']([^"']*)/i.exec(tag)?.[1] ?? '')));
/** 目录里的一条只要字，不要记号。 */
const plain = (text) => around(text, (words) => words.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/<\/?[a-z][^<>]*>/gi, '').replace(/\*\*|__/g, '')).replaceAll('`', '').trim();
const SAYS = /[\p{L}\p{N}]/u;
export function markdownLines(text) {
    const all = text.replace(/^\uFEFF?---[ \t]*\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/, '').replace(/^\uFEFF/, '').split(/\r\n?|\n/);
    const out = [];
    let fence;
    let hidden = false;
    for (const [i, raw] of all.entries()) {
        const line = raw.replaceAll('\t', '    ').trimEnd();
        const mark = /^[\s>]*(`{3,}|~{3,})(.*)$/.exec(line);
        if (fence !== undefined) {
            if (line !== '')
                out.push({ text: line });
            if (mark && mark[1].startsWith(fence) && mark[2].trim() === '')
                fence = undefined;
            continue;
        }
        if (hidden || line.trimStart().startsWith('<!--')) {
            hidden = !line.includes('-->');
            continue;
        }
        if (mark && !mark[2].includes('`')) {
            fence = mark[1];
            out.push({ text: line });
            continue;
        }
        // 有的软件把图片整个写在文件末尾，一行几百万个字
        if (/^\s*\[[^\]]+\]:\s*<?data:/i.test(line))
            continue;
        const heading = /^ {0,3}(#{1,6})\s+(.*?)(?:\s+#+)?$/.exec(line);
        if (heading) {
            const title = plain(noPictures(heading[2]));
            if (SAYS.test(title))
                out.push({ text: title, level: heading[1].length });
            continue;
        }
        // 字底下划一道线，也是标题
        const under = /^ {0,3}(=+|-{2,})\s*$/.exec(all[i + 1] ?? '');
        if (under && SAYS.test(line) && !/^\s*(?:[-*+>|]|\d+[.)]\s)/.test(line) && !(all[i - 1] ?? '').trim()) {
            out.push({ text: plain(line), level: under[1].startsWith('=') ? 1 : 2 });
            continue;
        }
        const said = noPictures(line);
        if (SAYS.test(said) || /\S/.test(said.replace(/[-=*_|:\s]/g, '')))
            out.push({ text: said });
    }
    return out;
}
export const textLines = (text) => text.replace(/^\uFEFF/, '').split(/\r\n?|\n/).flatMap((raw) => {
    const line = raw.replaceAll('\t', '    ').trimEnd();
    if (line.trim() === '')
        return [];
    const found = CHAPTER.exec(line);
    return [found ? { text: line.trim(), level: found[1] === '节' ? 2 : 1 } : { text: line }];
});
/** 哪一级标题算「一章」：最大的、不止一个的那一级。全文只有一个大标题的，那是文章的名字。 */
function chaptersFrom(lines, name) {
    const count = new Map();
    for (const { level } of lines)
        if (level !== undefined)
            count.set(level, (count.get(level) ?? 0) + 1);
    const levels = [...count.keys()].sort((a, b) => a - b);
    const top = levels.find((level) => count.get(level) > 1) ?? levels[0];
    const next = levels.find((level) => top !== undefined && level > top);
    const parts = [];
    for (const { text, level } of lines) {
        const row = level === undefined || top === undefined ? { text } : { text, level: level <= top ? 1 : level === next ? 2 : 3 };
        const now = parts.at(-1);
        if (row.level === 1) {
            // 大标题底下没有字，紧接着就是小标题：并到后面那一章里
            if (now?.bare) {
                now.title = text;
                now.rows.push(row);
            }
            else
                parts.push({ title: text, rows: [row], bare: true });
        }
        else if (now) {
            now.rows.push(row);
            now.bare = false;
        }
        else
            parts.push({ title: name, rows: [row], bare: false });
    }
    return parts;
}
/** `id` 由原文件的内容定，和别的资料一样。 */
export function textBook(bytes, id, name, now = new Date()) {
    if (bytes.length > MAX_BYTES.text)
        throw new BookError('heavy');
    if (isEpub(name)) {
        const epub = epubBook(bytes, name);
        return fromText(id, epub.name, now, epub.pages, epub.chapters);
    }
    const words = wordsOf(bytes);
    const lines = isMarkdown(name) ? markdownLines(words) : textLines(words);
    if (!lines.some(({ text }) => SAYS.test(text)))
        throw new BookError('empty');
    const { pages, chapters } = layOut(chaptersFrom(lines, name.replace(/\.[a-z]+$/i, '')));
    // 一个标题都没有的，拿每一段的头几个字当目录，不然没法说要学哪里
    const named = lines.some(({ level }) => level !== undefined) || pages.length < 2 ? chapters
        : pages.map(({ lines: [first] }, i) => { const said = first.runs[0][2].trim(); return { title: said.length > 30 ? `${said.slice(0, 30)}…` : said, level: 1, from: i + 1, to: i + 1 }; });
    return fromText(id, name, now, pages, named);
}
function fromText(id, name, now, pages, chapters) {
    return { pages, book: { v: 1, id, name, kind: 'text', pages: pages.length, chapters, blank: [], tall: 1.414, exam: { likely: false, papers: [] }, article: { likely: false, parts: [] }, addedAt: now.toISOString() } };
}
//# sourceMappingURL=notes.js.map