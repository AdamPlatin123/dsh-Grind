export const SHARED_FORMAT = 'dsh-grind-course';
export const SHARED_VERSION = 1;
export const SHARED_CHAPTERS = 1000;
export const MOST_COURSE = 1000 * 1000;
const lessonOf = ({ kind, title, en, ask, goal, points, minutes, day, unit }) => ({
    kind, title, ...(en === undefined ? {} : { en }), ...(ask === undefined ? {} : { ask }), goal, points: [...points], minutes, day, ...(unit === undefined ? {} : { unit }),
});
const bookOf = ({ id, name, kind, pages, shift, chapters, picks, article, source }, limit) => ({
    id, name: (article?.title || name).slice(0, 200), kind, pages, ...(shift === undefined ? {} : { shift }), chapters: chapters.slice(0, limit).map(({ title, level, from, to }) => ({ title: title.slice(0, 200), level, from, to })), picks: picks.map(([from, to]) => [from, to]),
    ...(article ? { article: true } : {}), ...(source && /^https?:\/\/\S{1,1990}$/.test(source.url) ? { url: source.url } : {}),
});
/** 别人给的课里还缺的资料，再发给下一个人时也要带上，不然页码就断在这里。 */
function booksOf({ books = [], fromOther }) {
    // 目录只用于匹配不同版本的教材。多本书共用预算，选区始终完整保留。
    const missing = fromOther?.lacks ?? [];
    const limit = Math.floor(SHARED_CHAPTERS / Math.max(1, books.length + missing.length));
    return [...books.map(book => bookOf(book, limit)), ...missing.map(({ lessons: _, ...book }) => ({ ...book, chapters: book.chapters.slice(0, limit) }))];
}
/** `topic`：学习者给这门课改过名字的，用改过的。 */
export function packCourse(course, topic = course.topic) {
    const books = booksOf(course);
    const missing = new Map((course.fromOther?.lacks ?? []).flatMap(({ id, lessons }) => lessons.map((one) => [one.id, { book: id, from: one.from, to: one.to }])));
    const file = {
        format: SHARED_FORMAT, v: SHARED_VERSION, topic, kind: course.kind, locale: course.locale,
        lessons: (course.plan?.lessons ?? []).map((lesson) => {
            const pages = lesson.pages ?? missing.get(lesson.id);
            const book = pages ? books.findIndex(({ id }) => id === pages.book) : -1;
            return { ...lessonOf(lesson), ...(pages && book >= 0 ? { pages: { book, from: pages.from, to: pages.to } } : {}) };
        }),
        ...(books.length > 0 ? { books } : {}),
    };
    const fits = () => new TextEncoder().encode(JSON.stringify(file)).length <= MOST_COURSE;
    if (!fits()) {
        for (const book of books)
            book.chapters = [];
        if (!fits())
            throw new Error('course file too large');
    }
    return file;
}
/** 放进来以后的样子：课号重新编，资料先都算缺，认出一份补一份。 */
export function unpackCourse({ topic, kind, locale, lessons, books = [] }, at) {
    const used = lessons.map((lesson, i) => ({ id: `l${i + 1}`, pages: lesson.pages }));
    return {
        topic, kind, locale, lastLesson: lessons.length,
        lessons: lessons.map((lesson, i) => ({ id: `l${i + 1}`, ...lessonOf(lesson) })),
        fromOther: { at, lacks: books.map((book, no) => ({ ...book, lessons: used.flatMap(({ id, pages }) => (pages?.book === no ? [{ id, from: pages.from, to: pages.to }] : [])) })) },
    };
}
/* --------------------------------------------------------- 是不是同一本 */
const plain = (title) => title.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
/** 目录里至少对上这么多条，才敢说是同一本。 */
const ENOUGH = 3;
const MOST = 0.8;
/**
 * 手上这一份和原来那份差几张。同一个文件差 0 张；同一本书、扫描得不一样的，照目录算出差几张；不是同一本就没有。
 * `given`：学习者说「就是这一份」。目录认不出来的，张数一样才信。
 */
export function sheetsApart(was, now, given = false) {
    if (now.id === was.id)
        return 0;
    const last = Math.max(...was.picks.map(([, to]) => to));
    const first = Math.min(...was.picks.map(([from]) => from));
    const fits = (apart) => (first + apart >= 1 && last + apart <= now.pages ? apart : undefined);
    // 「习题」「小结」每章都有，同名的不能拿来对
    const once = (chapters) => {
        const all = chapters.map(({ title, from }) => [plain(title), from]).filter(([title]) => title !== '');
        return new Map(all.filter(([title]) => all.filter(([other]) => other === title).length === 1));
    };
    const [before, after] = [once(was.chapters), once(now.chapters)];
    if (before.size >= ENOUGH && after.size >= ENOUGH) {
        const gaps = [...before].flatMap(([title, from]) => (after.has(title) ? [after.get(title) - from] : []));
        const counts = new Map();
        for (const gap of gaps)
            counts.set(gap, (counts.get(gap) ?? 0) + 1);
        const [apart, times] = [...counts].sort(([, a], [, b]) => b - a)[0] ?? [0, 0];
        return times >= ENOUGH && times >= before.size * MOST ? fits(apart) : undefined;
    }
    return given && now.pages === was.pages ? 0 : undefined;
}
export const shifted = (spans, apart) => spans.map(([from, to]) => [from + apart, to + apart]);
//# sourceMappingURL=shared.js.map