/** 列出 DSH 工作区里可以直接当教材的文件。只看目录项和大小，不读文件内容。 */
import { readdir, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { isPaged, isText } from '../../model/book/formats.js';
const SKIP = new Set(['node_modules', '__pycache__', 'dist', 'build', 'target', 'vendor']);
const MAX_DEPTH = 8;
const MAX_VISITED = 20_000;
export const WORKSPACE_LIMIT = 500;
/** 和 /import 认的格式同一套规则：Word、PPT、PDF 和原生读的 EPUB、Markdown、txt。 */
export const importable = (name) => isPaged(name) || isText(name);
export async function listWorkspaceFiles(cwd, limit = WORKSPACE_LIMIT) {
    const root = resolve(cwd);
    const cap = Math.max(0, Math.floor(limit));
    const found = [];
    let visited = 0;
    const walk = async (dir, depth) => {
        if (depth > MAX_DEPTH || found.length > cap || visited >= MAX_VISITED)
            return;
        let entries;
        try {
            entries = await readdir(dir, { withFileTypes: true });
        }
        catch {
            return;
        }
        entries.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
        for (const entry of entries) {
            if (found.length > cap || visited >= MAX_VISITED)
                return;
            visited += 1;
            if (entry.name.startsWith('.') || SKIP.has(entry.name))
                continue;
            const full = join(dir, entry.name);
            // 不跟符号链接：工作区里的链接可能指到外面去。
            if (entry.isSymbolicLink())
                continue;
            if (entry.isDirectory()) {
                await walk(full, depth + 1);
                continue;
            }
            if (!entry.isFile() || !importable(entry.name))
                continue;
            let size = 0;
            try {
                const info = await stat(full);
                if (!info.isFile())
                    continue;
                size = info.size;
            }
            catch {
                continue;
            }
            const relative = full.slice(root.length).replace(/^[\\/]+/, '').replace(/\\/g, '/');
            found.push({ path: full, name: entry.name, relative, size });
        }
    };
    await walk(root, 0);
    // 多看见一份才知道是「刚好 500」还是「超过 500」；只多留一个元素，不读内容。
    const truncated = found.length > cap;
    const files = found.slice(0, cap).sort((a, b) => (a.relative < b.relative ? -1 : a.relative > b.relative ? 1 : 0));
    return { root, files, truncated, limit: cap };
}
//# sourceMappingURL=workspace.js.map