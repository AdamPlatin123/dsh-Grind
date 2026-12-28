export class SaveError extends Error {
    code;
    constructor(code) {
        super(code);
        this.code = code;
    }
}
const FOLDER = { zh: '学习笔记', en: 'Study notes' };
const TRIES = 50;
/** 主题是学习者随便写的，去掉文件名里不能用的字。 */
export function fileName(topic) {
    const name = topic.replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').replace(/\s+/g, ' ').trim().replace(/^[.\s]+/, '').slice(0, 60).trim();
    return name || 'notes';
}
export async function saveNotes(ctx, sessionId, topic, locale, text) {
    const session = ctx.get('agents')?.get(sessionId)?.session;
    const cwd = session?.header?.cwd;
    const find = (name) => ctx.get(name);
    const files = find('fs');
    if (!session || !cwd || !files)
        throw new SaveError('no-workspace');
    const policy = find('sandboxPolicy')?.resolve({ session });
    if (policy?.mode === 'read-only')
        throw new SaveError('read-only');
    try {
        for (let no = 1; no <= TRIES; no += 1) {
            const path = `${FOLDER[locale]}/${fileName(topic)}${no === 1 ? '' : ` ${no}`}.md`;
            const target = await files.resolve(path, { cwd });
            if (await files.stat(target))
                continue;
            await files.writeText(target, text, { kind: 'createIfAbsent' }, undefined, policy);
            return path;
        }
    }
    catch (error) {
        if (error.code === 'FS_SANDBOX_DENIED')
            throw new SaveError('read-only');
        ctx.logger.warn(`[diagnostic-tutor] could not save the notes: ${String(error)}`);
    }
    throw new SaveError('failed');
}
//# sourceMappingURL=save-notes.js.map