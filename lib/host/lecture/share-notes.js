import { illustrations } from './art.js';
import { lessonModels } from './player.js';
const OWN = 'notes';
/** 板上摆过的书页，卷子和论文上剪下来的也算。 */
function pagesIn(segments) {
    const all = segments.flatMap(({ steps }) => steps.flatMap(({ do: action }) => {
        if (action?.type === 'page')
            return [[action.book, action.page]];
        if (action?.type !== 'exam' && action?.type !== 'clip')
            return [];
        const { book, cuts = [] } = action;
        return book === undefined ? [] : cuts.map(({ page }) => [book, page]);
    }));
    return new Map(all.map(([book, no]) => [`${book}:${no}`, [book, no]]));
}
export async function notesOf({ lecture, segments }, { jots, look, points, pictures, pages }) {
    const kept = segments.filter(({ dropped }) => !dropped).map((segment) => ({ ...segment, sessionId: OWN }));
    const photos = {};
    for (const pick of new Set(kept.flatMap(({ steps }) => steps.flatMap(({ do: action }) => (action?.type === 'picture' ? [action.pick] : []))))) {
        const picture = await pictures.read(pick);
        if (picture)
            photos[pick] = picture;
    }
    const sheets = {};
    for (const [key, [book, no]] of pagesIn(kept)) {
        // 书删掉了、这一页翻不出来，就留着上面写的是哪本书第几页
        const page = await pages?.page(book, no).catch(() => undefined);
        if (!page)
            continue;
        const png = await pages?.picture(book, no).catch(() => undefined);
        sheets[key] = { page, src: png ? `data:image/png;base64,${png.toString('base64')}` : null };
    }
    const art = await illustrations(lessonModels(kept));
    return {
        v: 1, jots, look, ...(points ? { points } : {}), pictures: photos, sheets, ...(Object.keys(art).length > 0 ? { art } : {}),
        view: { lecture: { v: 1, sessionId: OWN, topic: lecture.topic, locale: lecture.locale, createdAt: lecture.createdAt, ...(lecture.finishedAt ? { finishedAt: lecture.finishedAt } : {}) }, segments: kept },
    };
}
//# sourceMappingURL=share-notes.js.map