/** 以前把公式当成标题存下来的幻灯片，再放一次时把目录重认一遍。几乎一张一条的才是照每张的题目认的，书签里带的不动。 */
import { chaptersOf, isDeck, isFormula } from '../../model/book/outline.js';
/** `change`：改存着的这一份。回 undefined 是不改。 */
export async function renamed(had, change) {
    if (had.index || had.chapters.length <= had.pages / 2 || !had.chapters.some(({ title }) => isFormula(title)))
        return had;
    const made = await change(({ book, pages }) => (book.kind === 'slides' || isDeck(pages) ? { pages: [...pages], book: { ...book, chapters: chaptersOf(pages, [], 'slides', book.shift) } } : undefined));
    return made?.book ?? had;
}
//# sourceMappingURL=rename.js.map