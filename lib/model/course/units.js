/** 课不多时不用分单元。 */
export const UNIT_FREE = 4;
/**
 * 导师写了单元名，就按名字归；同名的挨在一起才算一个单元。
 * 以前排的课没有单元名：每次测试收住一个单元，名字从测试的标题里找，比如「阶段测验一：向量和方程组」。
 */
export function unitsOf(lessons) {
    const groups = [];
    const start = (name, from) => { const list = []; groups.push({ name, lessons: list, from }); return list; };
    if (lessons.some(({ unit }) => unit)) {
        let now = [];
        lessons.forEach((lesson, i) => {
            if (i === 0 || (lesson.unit && lesson.unit !== groups.at(-1)?.name))
                now = start(lesson.unit, i);
            now.push(lesson);
        });
        return groups;
    }
    let now = start(undefined, 0);
    lessons.forEach((lesson, i) => {
        now.push(lesson);
        if (lessons.length <= UNIT_FREE || lesson.kind !== 'test' || now.length < 3 || i === lessons.length - 1)
            return;
        now = start(undefined, i + 1);
    });
    if (groups.length > 1)
        for (const group of groups)
            group.name = group.lessons.at(-1)?.title.split(/[：:]\s*/).slice(1).join('：') || undefined;
    return groups;
}
/** 换了日子或顺序以后，落在别的单元中间的那一节，跟着前一节走，一个单元不会被切成两半。 */
export function tidyUnits(lessons) {
    const closed = new Set();
    let now;
    return lessons.map((lesson) => {
        if (!lesson.unit || lesson.unit === now)
            return lesson;
        if (closed.has(lesson.unit))
            return { ...lesson, unit: now };
        if (now)
            closed.add(now);
        now = lesson.unit;
        return lesson;
    });
}
//# sourceMappingURL=units.js.map