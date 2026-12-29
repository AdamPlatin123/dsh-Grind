/** 别人发来的课落成一条课程记录；缺的资料找到了，把页码接回去。只算不存，由 `store.ts` 写。 */
import { unpackCourse } from '../../model/course/shared.js';
import { ROUTE_RULES } from '../../model/rules.js';
import { CourseError } from './guards.js';
/** 开始之前只问一句底子。 */
export function withLevel({ course, phase }, told) {
    if (!course.fromOther || phase !== 'draft')
        throw new CourseError('conflict', 'this is only asked before a received course begins');
    return { basics: [told] };
}
/** 路线那句话写给收到的人看，不带原来那位学习者的情况。 */
const NOTE = {
    zh: '我会按你的底子来讲。',
    en: 'I will teach this to fit you.',
};
export function received(sessionId, file) {
    const now = new Date().toISOString();
    const { lessons, ...rest } = unpackCourse(file, now);
    return { v: 1, sessionId, ...rest, createdAt: now, rounds: [], plan: { rev: 1, note: NOTE[file.locale], lessons, rules: ROUTE_RULES, by: 'learner' } };
}
export function withPlaced({ fromOther, books = [], plan }, placed) {
    if (!fromOther || !plan)
        throw new CourseError('conflict', 'this course came with no material to place');
    const found = placed.flatMap(({ lack: id, book, apart }) => {
        const lack = fromOther.lacks.find((one) => one.id === id);
        return lack && !books.some((one) => one.id === book.id) ? [{ lack, book, apart }] : [];
    });
    const pages = new Map(found.flatMap(({ lack, book, apart }) => lack.lessons.map(({ id, from, to }) => [id, { book: book.id, from: from + apart, to: to + apart }])));
    return {
        books: [...books, ...found.map(({ book }) => book)],
        fromOther: { ...fromOther, lacks: fromOther.lacks.filter((one) => !found.some(({ lack }) => lack === one)) },
        plan: { ...plan, lessons: plan.lessons.map((lesson) => (!lesson.pages && pages.has(lesson.id) ? { ...lesson, pages: pages.get(lesson.id) } : lesson)) },
    };
}
//# sourceMappingURL=received.js.map